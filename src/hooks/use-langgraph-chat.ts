"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage, type FileUIPart } from "ai";
import { useCallback, useState, useEffect, useMemo, useRef } from "react";
import { nanoid } from "nanoid";

interface UseLangGraphChatOptions {
  initialThreadId?: string;
  initialMessages?: UIMessage[];
  onThreadCreated?: (threadId: string) => void;
}

export function useLangGraphChat({
  initialThreadId,
  initialMessages = [],
  onThreadCreated,
}: UseLangGraphChatOptions = {}) {
  // Generate a stable chat ID
  const chatIdRef = useRef<string>(initialThreadId || nanoid());
  const [threadId, setThreadId] = useState<string | undefined>(initialThreadId);

  // Update chatId when loading a different thread
  useEffect(() => {
    if (initialThreadId && initialThreadId !== threadId && initialThreadId !== chatIdRef.current) {
      chatIdRef.current = initialThreadId;
    }
  }, [initialThreadId, threadId]);

  const chatId = chatIdRef.current;

  // Sync threadId state when initialThreadId prop changes
  useEffect(() => {
    setThreadId(initialThreadId);
  }, [initialThreadId]);

  // Use ref to access threadId in transport without causing recreations
  const langGraphThreadIdRef = useRef(threadId);
  useEffect(() => {
    langGraphThreadIdRef.current = threadId;
  }, [threadId]);

  // Refs for callbacks
  const onThreadCreatedRef = useRef(onThreadCreated);
  useEffect(() => {
    onThreadCreatedRef.current = onThreadCreated;
  }, [onThreadCreated]);

  const setThreadIdRef = useRef((newThreadId: string) => {
    setThreadId(newThreadId);
    onThreadCreatedRef.current?.(newThreadId);
  });

  // Custom fetch that captures X-Thread-Id header
  const customFetch = useCallback(async (url: RequestInfo | URL, init?: RequestInit) => {
    const response = await fetch(url, init);
    const responseThreadId = response.headers.get("X-Thread-Id");
    if (responseThreadId && responseThreadId !== langGraphThreadIdRef.current) {
      setThreadIdRef.current(responseThreadId);
    }
    return response;
  }, []);

  // Memoize transport
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        fetch: customFetch,
        prepareSendMessagesRequest: ({ messages, body, headers, credentials, api }) => {
          const lastMessage = messages[messages.length - 1];
          const text =
            lastMessage?.parts
              ?.filter((p): p is { type: "text"; text: string } => p.type === "text")
              .map((p) => p.text)
              .join("") || "";

          const fileParts = lastMessage?.parts?.filter(
            (p): p is FileUIPart => p.type === "file"
          );

          return {
            body: {
              ...body,
              threadId: langGraphThreadIdRef.current,
              message: {
                text,
                files: fileParts?.map((f) => ({
                  url: f.url,
                  mediaType: f.mediaType,
                  filename: f.filename,
                })),
              },
            },
            headers,
            credentials,
            api,
          };
        },
      }),
    [customFetch]
  );

  const chat = useChat({
    id: chatId,
    messages: initialMessages,
    transport,
    onError: (error) => {
      console.error("[LangGraph Chat] Error:", error);
    },
  });

  // Update messages when initialMessages prop changes
  useEffect(() => {
    if (initialMessages.length > 0 && chat.setMessages) {
      chat.setMessages(initialMessages);
    }
  }, [initialMessages, chat.setMessages]);

  const startNewChat = useCallback(() => {
    setThreadId(undefined);
    chat.setMessages([]);
    chatIdRef.current = nanoid();
  }, [chat]);

  return {
    ...chat,
    threadId,
    setThreadId,
    startNewChat,
  };
}
