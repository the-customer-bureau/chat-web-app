"use client";

import { useStream } from "@langchain/langgraph-sdk/react";
import {
  uiMessageReducer,
  type UIMessage as GenUIMessage,
  type RemoveUIMessage,
} from "@langchain/langgraph-sdk/react-ui";
import type { Message } from "@langchain/langgraph-sdk";
import { useCallback, useMemo, useRef } from "react";
import {
  adaptMessages,
  type UIMessage,
  type ChatStatus,
  type FileUIPart,
} from "@/lib/message-adapter";

// State type for the LangGraph agent
type AgentState = {
  messages: Message[];
  /** UI messages for generative UI components */
  ui?: GenUIMessage[];
  [key: string]: unknown;
};

// Type bag for useStream generic parameters
// These can be customized based on your backend implementation
type StreamBag = {
  /** Type for state updates */
  UpdateType: {
    messages?: Message[] | Message;
    ui?: GenUIMessage[];
  };
  /** Type for interrupt values from human-in-the-loop */
  InterruptType: unknown;
  /** Type for custom events from the backend (generative UI messages) */
  CustomEventType: GenUIMessage | RemoveUIMessage | (GenUIMessage | RemoveUIMessage)[];
};

// Checkpoint structure for branching
interface Checkpoint {
  checkpoint_id: string;
  checkpoint_ns: string;
  checkpoint_map?: Record<string, unknown>;
}

// Metadata returned by useStream for each message
export interface MessageMetadata {
  branch?: string;
  branchOptions?: string[];
  firstSeenState?: {
    parent_checkpoint?: Checkpoint;
  };
}

// Cached thread data structure
export interface CachedThreadData {
  threadId: string;
  values: AgentState;
  timestamp: number;
}

// Local storage key for thread cache
const THREAD_CACHE_KEY = "langgraph:thread-cache";
// Cache expiry time (1 hour)
const CACHE_EXPIRY_MS = 60 * 60 * 1000;

interface UseLangGraphChatOptions {
  threadId?: string | null;
  onThreadId?: (threadId: string) => void;
  onError?: (error: Error) => void;
  onFinish?: () => void;
  /** Initial values for cached thread display */
  initialValues?: AgentState;
}

interface SendMessageOptions {
  text: string;
  files?: FileUIPart[];
}

// Get the API URL - must be absolute for useStream
function getApiUrl(): string {
  if (typeof window !== "undefined") {
    return `${window.location.origin}/api/langgraph`;
  }
  // Fallback for SSR (shouldn't be used since this is a client component)
  return "http://localhost:3000/api/langgraph";
}

// Helper: Get thread cache from localStorage
export function getThreadCache(): Map<string, CachedThreadData> {
  if (typeof window === "undefined") return new Map();

  try {
    const cached = window.localStorage.getItem(THREAD_CACHE_KEY);
    if (!cached) return new Map();

    const parsed = JSON.parse(cached) as Record<string, CachedThreadData>;
    const now = Date.now();
    const cache = new Map<string, CachedThreadData>();

    // Filter out expired entries
    for (const [key, value] of Object.entries(parsed)) {
      if (now - value.timestamp < CACHE_EXPIRY_MS) {
        cache.set(key, value);
      }
    }

    return cache;
  } catch {
    return new Map();
  }
}

// Helper: Get cached thread data
export function getCachedThread(threadId: string): CachedThreadData | null {
  const cache = getThreadCache();
  return cache.get(threadId) ?? null;
}

// Helper: Save thread to cache
export function cacheThread(threadId: string, values: AgentState): void {
  if (typeof window === "undefined") return;

  try {
    const cache = getThreadCache();
    cache.set(threadId, {
      threadId,
      values,
      timestamp: Date.now(),
    });

    // Convert Map to object for JSON serialization
    const obj: Record<string, CachedThreadData> = {};
    cache.forEach((value, key) => {
      obj[key] = value;
    });

    window.localStorage.setItem(THREAD_CACHE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore storage errors (quota exceeded, etc.)
  }
}

// Helper: Generate optimistic thread ID
export function generateOptimisticThreadId(): string {
  return crypto.randomUUID();
}

export function useLangGraphChat({
  threadId,
  onThreadId,
  onError,
  onFinish,
  initialValues,
}: UseLangGraphChatOptions = {}) {
  // Keep a ref to the current threadId for use in callbacks
  const threadIdRef = useRef<string | null | undefined>(threadId);
  threadIdRef.current = threadId;

  // Assistant ID from environment variable (defaults to "agent")
  const assistantId = process.env.NEXT_PUBLIC_LANGGRAPH_ASSISTANT_ID || "agent";

  const stream = useStream<AgentState, StreamBag>({
    apiUrl: getApiUrl(),
    assistantId,
    threadId: threadId ?? undefined,
    onThreadId,
    messagesKey: "messages",
    // Show cached data immediately while history loads
    initialValues,
    // Automatically resume ongoing runs after page refresh
    // This stores run ID in sessionStorage under `lg:stream:${threadId}`
    reconnectOnMount: true,
    // Enable fetching state history for branching support
    fetchStateHistory: true,
    onError: (error) => {
      console.error("[LangGraph Chat] Error:", error);
      onError?.(error instanceof Error ? error : new Error(String(error)));
    },
    onFinish: (state) => {
      // Cache thread state for instant display on next visit
      const currentThreadId = threadIdRef.current;
      if (currentThreadId && state?.values) {
        cacheThread(currentThreadId, state.values as AgentState);
      }
      onFinish?.();
    },
    // Event callbacks for custom events from the backend
    // Handle generative UI messages sent via push_ui_message
    onCustomEvent: (event, options) => {
      console.log("[LangGraph] Custom event:", event);
      // Use uiMessageReducer to process UI messages and update state
      options.mutate((prev) => {
        const ui = uiMessageReducer(prev?.ui ?? [], event);
        return { ...prev, ui };
      });
    },
    onUpdateEvent: (data) => {
      console.log("[LangGraph] Update event:", data);
    },
  });

  // Transform LangGraph messages to UI format
  const messages: UIMessage[] = useMemo(() => {
    return adaptMessages(stream.messages);
  }, [stream.messages]);

  // Map LangGraph loading state to ChatStatus
  // "submitted" = loading but no assistant response yet
  // "streaming" = loading and receiving assistant response
  const status: ChatStatus = useMemo(() => {
    if (stream.error) return "error";
    if (stream.isLoading) {
      // Check if we have an assistant message being generated
      const lastMessage = stream.messages[stream.messages.length - 1];
      const hasAssistantContent = lastMessage?.type === "ai" &&
        (typeof lastMessage.content === "string"
          ? lastMessage.content.length > 0
          : Array.isArray(lastMessage.content) && lastMessage.content.length > 0);

      return hasAssistantContent ? "streaming" : "submitted";
    }
    return "idle";
  }, [stream.error, stream.isLoading, stream.messages]);

  // Submit a new message
  const sendMessage = useCallback(
    ({ text, files }: SendMessageOptions) => {
      // Build the input for LangGraph
      // LangGraph expects messages in a specific format for the agent
      const messageInput = {
        type: "human" as const,
        content:
          files && files.length > 0
            ? [
                { type: "text" as const, text },
                ...files.map((file) => ({
                  type: "image_url" as const,
                  image_url: { url: file.url },
                })),
              ]
            : text,
      };

      // Submit with streamResumable for robust stream handling
      stream.submit(
        { messages: [messageInput] },
        {
          streamResumable: true,
          optimisticValues(prev: AgentState | undefined) {
            const prevMessages = prev?.messages ?? [];
            const optimisticMessage: Message = {
              type: "human",
              content: text,
              id: crypto.randomUUID(),
            };
            return { ...prev, messages: [...prevMessages, optimisticMessage] };
          },
        }
      );
    },
    [stream]
  );

  // Stop the current stream
  const stop = useCallback(() => {
    stream.stop();
  }, [stream]);

  // Start a new chat (clear messages and reset thread)
  const startNewChat = useCallback(() => {
    // The useStream hook doesn't have a built-in clear method,
    // so we signal the parent to reset the threadId
    onThreadId?.(undefined as unknown as string);
  }, [onThreadId]);

  // Get message metadata for branching
  // Returns branch info and parent checkpoint for edit/regenerate
  const getMessagesMetadata = useCallback(
    (message: UIMessage): MessageMetadata | undefined => {
      // Find the corresponding LangGraph message
      const lgMessage = stream.messages.find((m) => m.id === message.id);
      if (!lgMessage) return undefined;
      return stream.getMessagesMetadata(lgMessage) as MessageMetadata | undefined;
    },
    [stream]
  );

  // Set branch for viewing different conversation branches
  const setBranch = useCallback(
    (branch: string) => {
      stream.setBranch(branch);
    },
    [stream]
  );

  // Edit a user message (creates a new branch)
  const editMessage = useCallback(
    (message: UIMessage, newContent: string) => {
      const metadata = getMessagesMetadata(message);
      const parentCheckpoint = metadata?.firstSeenState?.parent_checkpoint;

      if (!parentCheckpoint?.checkpoint_id) {
        console.warn("[LangGraph Chat] Cannot edit: no parent checkpoint found");
        return;
      }

      // Ensure checkpoint fields have default values
      const checkpoint = {
        checkpoint_id: parentCheckpoint.checkpoint_id,
        checkpoint_ns: parentCheckpoint.checkpoint_ns || "",
        checkpoint_map: parentCheckpoint.checkpoint_map || {},
      };

      // Optimistic update: replace the edited message and remove messages after it
      const optimisticOptions = {
        optimisticValues(prev: AgentState | undefined) {
          const prevMessages = prev?.messages ?? [];
          const messageIndex = prevMessages.findIndex((m) => m.id === message.id);

          if (messageIndex === -1) {
            // Message not found, just add new message
            return {
              ...prev,
              messages: [
                ...prevMessages,
                { type: "human" as const, content: newContent, id: crypto.randomUUID() },
              ],
            };
          }

          // Keep messages before the edited one, add the edited message
          const messagesBeforeEdit = prevMessages.slice(0, messageIndex);
          const editedMessage: Message = {
            type: "human",
            content: newContent,
            id: crypto.randomUUID(),
          };

          return { ...prev, messages: [...messagesBeforeEdit, editedMessage] };
        },
      };

      stream.submit(
        { messages: [{ type: "human", content: newContent }] },
        { checkpoint, streamResumable: true, ...optimisticOptions }
      );
    },
    [stream, getMessagesMetadata]
  );

  // Regenerate an assistant message (creates a new branch)
  const regenerateMessage = useCallback(
    (message: UIMessage) => {
      const metadata = getMessagesMetadata(message);
      const parentCheckpoint = metadata?.firstSeenState?.parent_checkpoint;

      // Optimistic update: remove the assistant message being regenerated
      const optimisticOptions = {
        streamResumable: true,
        optimisticValues(prev: AgentState | undefined) {
          const prevMessages = prev?.messages ?? [];
          // Remove the last AI message (the one being regenerated)
          const messagesWithoutLast = prevMessages.filter(
            (m) => m.id !== message.id
          );
          return { ...prev, messages: messagesWithoutLast };
        },
      };

      if (!parentCheckpoint?.checkpoint_id) {
        // Still submit but without checkpoint - this creates a new run instead of branching
        stream.submit(undefined, optimisticOptions);
        return;
      }

      // Ensure checkpoint fields have default values
      const checkpoint = {
        checkpoint_id: parentCheckpoint.checkpoint_id,
        checkpoint_ns: parentCheckpoint.checkpoint_ns || "",
        checkpoint_map: parentCheckpoint.checkpoint_map || {},
      };

      // Submit with undefined input to regenerate from the checkpoint
      stream.submit(undefined, { checkpoint, ...optimisticOptions });
    },
    [stream, getMessagesMetadata]
  );

  // Get interrupt state (for human-in-the-loop)
  const interrupt = stream.interrupt;

  // Resume from interrupt
  const resumeFromInterrupt = useCallback(
    (value?: unknown) => {
      stream.submit(undefined, { command: { resume: value ?? true } });
    },
    [stream]
  );

  return {
    // Core state
    messages,
    status,
    // threadId is managed by the parent via onThreadId callback
    isLoading: stream.isLoading,
    error: stream.error,

    // Actions
    sendMessage,
    stop,
    startNewChat,

    // Branching support
    getMessagesMetadata,
    setBranch,
    editMessage,
    regenerateMessage,

    // Interrupt support (human-in-the-loop)
    interrupt,
    resumeFromInterrupt,

    // Raw stream access for advanced use cases
    stream,
  };
}
