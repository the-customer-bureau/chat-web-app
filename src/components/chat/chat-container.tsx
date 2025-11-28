"use client";

import { useCallback, useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { Message } from "@langchain/langgraph-sdk";
import type { FileUIPart, UIMessage } from "@/lib/message-adapter";
import type { MessageMetadata } from "@/hooks/use-langgraph-chat";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { PageToolbar } from "@/components/layout/page-toolbar";
import { ChatMessages } from "./chat-messages";
import { ChatInput, type ChatInputRef } from "./chat-input";
import {
  useLangGraphChat,
  getCachedThread,
} from "@/hooks/use-langgraph-chat";
import { Loader2, History, Plus, HelpCircle } from "lucide-react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";

interface PromptInputMessage {
  text: string;
  files: Array<{
    url: string;
    mediaType?: string;
    filename?: string;
  }>;
}

export function ChatContainer() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const threadIdParam = searchParams.get("thread");

  // Track thread ID in local state, synced with URL
  const [threadId, setThreadId] = useState<string | null>(threadIdParam);

  // Sync threadId from URL changes
  useEffect(() => {
    setThreadId(threadIdParam);
  }, [threadIdParam]);

  // Track fetched thread state for initial values
  const [fetchedThreadState, setFetchedThreadState] = useState<
    { messages: Message[] } | undefined
  >(undefined);

  // Fetch thread state when mounting with a threadId
  // This ensures we have previous messages when rejoining a stream
  useEffect(() => {
    if (!threadIdParam) {
      setFetchedThreadState(undefined);
      return;
    }

    // First check cache for instant display
    const cached = getCachedThread(threadIdParam);
    if (cached?.values) {
      setFetchedThreadState(cached.values as { messages: Message[] });
    }

    // Then fetch fresh state from server (handles mid-stream refresh)
    const fetchThreadState = async () => {
      try {
        const response = await fetch("/api/threads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "get", threadId: threadIdParam }),
        });
        if (response.ok) {
          const data = await response.json();
          if (data.state?.values?.messages) {
            setFetchedThreadState(data.state.values as { messages: Message[] });
          }
        }
      } catch (error) {
        console.error("Failed to fetch thread state:", error);
      }
    };

    fetchThreadState();
  }, [threadIdParam]);

  // Use fetched state (or cached) as initial values
  const initialValues = fetchedThreadState;

  // Handle thread ID updates from the hook
  const handleThreadId = useCallback(
    (newThreadId: string) => {
      if (newThreadId && newThreadId !== threadId) {
        setThreadId(newThreadId);
        router.replace(`/?thread=${newThreadId}`, { scroll: false });
      }
    },
    [threadId, router]
  );

  const {
    messages,
    status,
    sendMessage,
    startNewChat,
    stop,
    getMessagesMetadata,
    setBranch,
    editMessage,
    regenerateMessage,
    stream,
  } = useLangGraphChat({
    threadId,
    onThreadId: handleThreadId,
    // Provide fetched/cached values for instant display and mid-stream refresh
    initialValues,
  });

  const handleNewChat = useCallback(() => {
    startNewChat();
    setThreadId(null);
    router.replace("/", { scroll: false });
  }, [startNewChat, router]);

  const handleSubmit = useCallback(
    async (message: PromptInputMessage) => {
      // Convert files to FileUIPart format
      const fileUIParts: FileUIPart[] = message.files.map((f) => ({
        type: "file" as const,
        url: f.url,
        mediaType: f.mediaType,
        filename: f.filename,
      }));

      // Simple submit without optimistic thread creation for now
      sendMessage({
        text: message.text,
        files: fileUIParts.length > 0 ? fileUIParts : undefined,
      });
    },
    [sendMessage]
  );

  const handleStop = useCallback(() => {
    stop();
  }, [stop]);

  // Branching handlers
  const handleEditMessage = useCallback(
    (message: UIMessage, newText: string) => {
      editMessage(message, newText);
    },
    [editMessage]
  );

  const handleRegenerateMessage = useCallback(
    (message: UIMessage) => {
      regenerateMessage(message);
    },
    [regenerateMessage]
  );

  const handleGetMessageMetadata = useCallback(
    (message: UIMessage): MessageMetadata | undefined => {
      return getMessagesMetadata(message);
    },
    [getMessagesMetadata]
  );

  const handleSetBranch = useCallback(
    (branch: string) => {
      setBranch(branch);
    },
    [setBranch]
  );

  const hasMessages = messages.length > 0;
  // Show loading when we have a threadId but no messages yet (stream resuming or loading)
  const isLoadingThread = !!threadId && !hasMessages && status !== "error";

  // Ref for the chat input to focus after animation
  const chatInputRef = useRef<ChatInputRef>(null);

  const handleLayoutAnimationComplete = useCallback(() => {
    chatInputRef.current?.focus();
  }, []);

  // Toolbar buttons - hide "New Chat" on welcome state since we're already there
  const toolbarButtons = [
    {
      icon: <History className="h-4 w-4" />,
      label: "History",
      href: "/history",
    },
    // Only show New Chat button when we have messages (not on welcome/empty state)
    ...(hasMessages
      ? [
          {
            icon: <Plus className="h-4 w-4" />,
            label: "New Chat",
            onClick: handleNewChat,
          },
        ]
      : []),
    {
      icon: <HelpCircle className="h-4 w-4" />,
      label: "Help",
      href: "/help",
    },
  ];

  // Show welcome state when no messages and not loading
  const showWelcome = !hasMessages && !isLoadingThread;

  return (
    <LayoutGroup>
      <div className="flex h-screen flex-col">
        {/* Main content with top padding for floating nav */}
        <div className="flex flex-1 flex-col min-h-0 pt-20">
          {/* Toolbar beneath nav */}
          <PageToolbar buttons={toolbarButtons} />

          {showWelcome ? (
            // Welcome state - content higher on page
            <div className="flex flex-1 flex-col items-center px-4 pt-[15vh]">
              <div className="w-full max-w-2xl flex flex-col items-center">
                {/* Welcome greeting */}
                <AnimatePresence>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                    className="mb-8 text-center"
                  >
                    <h1 className="text-4xl font-semibold text-foreground">
                      Simon, what can I do for you today?
                    </h1>
                  </motion.div>
                </AnimatePresence>

                {/* Centered input with suggestions below */}
                <motion.div
                  layout
                  layoutId="chat-input"
                  transition={{
                    layout: { duration: 0.5, ease: [0.32, 0.72, 0, 1] },
                  }}
                  className="w-full"
                >
                  <ChatInput
                    onSubmit={handleSubmit}
                    onStop={handleStop}
                    status={status}
                    disabled={false}
                    suggestionsPosition="below"
                    autoFocus
                  />
                </motion.div>
              </div>
            </div>
          ) : (
            // Chat state - messages with input at bottom
            <>
              <Conversation className="flex-1">
                <ConversationContent className="mx-auto w-full max-w-5xl px-4">
                  {hasMessages ? (
                    <ChatMessages
                      messages={messages}
                      status={status}
                      onEditMessage={handleEditMessage}
                      onRegenerateMessage={handleRegenerateMessage}
                      getMessageMetadata={handleGetMessageMetadata}
                      onSetBranch={handleSetBranch}
                      stream={stream}
                    />
                  ) : isLoadingThread ? (
                    <div className="flex h-full items-center justify-center">
                      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    </div>
                  ) : null}
                </ConversationContent>
                <ConversationScrollButton />
              </Conversation>

              {/* Input at bottom */}
              <motion.div
                layout
                layoutId="chat-input"
                transition={{
                  layout: { duration: 0.5, ease: [0.32, 0.72, 0, 1] },
                }}
                onAnimationComplete={handleLayoutAnimationComplete}
                className="shrink-0 bg-background px-4 pb-8 pt-2"
              >
                <ChatInput
                  ref={chatInputRef}
                  onSubmit={handleSubmit}
                  onStop={handleStop}
                  status={status}
                  disabled={false}
                  suggestionsPosition="above"
                  autoFocus
                />
              </motion.div>
            </>
          )}
        </div>
      </div>
    </LayoutGroup>
  );
}
