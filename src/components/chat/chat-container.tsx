"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { UIMessage, FileUIPart } from "ai";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Header } from "@/components/layout/header";
import { ChatMessages } from "./chat-messages";
import { ChatInput } from "./chat-input";
import { useLangGraphChat } from "@/hooks/use-langgraph-chat";
import { useThreads } from "@/hooks/use-threads";
import { transformLangGraphMessages } from "@/lib/stream-adapter";
import { MessageSquare } from "lucide-react";
import type { PromptInputMessage } from "@/components/ai-elements/prompt-input";

export function ChatContainer() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const threadIdParam = searchParams.get("thread");

  const [initialMessages, setInitialMessages] = useState<UIMessage[]>([]);
  const { getThreadState } = useThreads({ autoFetch: false });

  const {
    messages,
    status,
    sendMessage,
    regenerate,
    isRegenerating,
    isEditing,
    editMessage,
    showLoadingSkeleton,
    threadId,
    startNewChat,
    // Branching (assistant)
    branches,
    branchIndices,
    selectBranch,
    loadBranchesFromHistory,
    // Branching (human)
    humanBranches,
    humanBranchIndices,
    selectHumanBranch,
  } = useLangGraphChat({
    initialThreadId: threadIdParam || undefined,
    initialMessages,
    onThreadCreated: (newThreadId) => {
      // Update URL with new thread ID
      router.replace(`/?thread=${newThreadId}`, { scroll: false });
    },
  });

  // Load existing thread messages if threadId is in URL
  useEffect(() => {
    const loadThread = async () => {
      if (threadIdParam) {
        const state = await getThreadState(threadIdParam);
        if (state?.values?.messages) {
          const uiMessages = transformLangGraphMessages(state.values.messages);
          setInitialMessages(uiMessages);
        }
        // Load branches from checkpoint history
        loadBranchesFromHistory(threadIdParam);
      }
    };
    loadThread();
  }, [threadIdParam, getThreadState, loadBranchesFromHistory]);

  const handleNewChat = useCallback(() => {
    startNewChat();
    setInitialMessages([]);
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

      // Send message using AI SDK V6 format
      sendMessage({
        text: message.text,
        files: fileUIParts.length > 0 ? fileUIParts : undefined,
      });
    },
    [sendMessage]
  );

  const handleRegenerate = useCallback(() => {
    regenerate();
  }, [regenerate]);

  const handleEditMessage = useCallback(
    (messageId: string, newText: string) => {
      editMessage(messageId, newText);
    },
    [editMessage]
  );

  // Include editing/regenerating states to prevent empty state flash during operations
  const hasMessages = messages.length > 0 || isEditing || isRegenerating || showLoadingSkeleton;

  return (
    <div className="flex h-screen flex-col">
      <Header onNewChat={handleNewChat} />

      <div className="flex flex-1 flex-col min-h-0">
        <Conversation className="flex-1">
          <ConversationContent className="mx-auto w-full max-w-5xl px-4">
            {hasMessages ? (
              <ChatMessages
                messages={messages}
                status={status}
                onRegenerate={handleRegenerate}
                isRegenerating={isRegenerating}
                isEditing={isEditing}
                showLoadingSkeleton={showLoadingSkeleton}
                onEditMessage={handleEditMessage}
                branches={branches}
                branchIndices={branchIndices}
                onSelectBranch={selectBranch}
                humanBranches={humanBranches}
                humanBranchIndices={humanBranchIndices}
                onSelectHumanBranch={selectHumanBranch}
              />
            ) : (
              <ConversationEmptyState
                title="How can I help you today?"
                description="Start a conversation by typing a message or selecting a suggestion below."
                icon={<MessageSquare />}
              />
            )}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>

        {/* Input at bottom */}
        <div className="shrink-0 bg-background px-4 pb-4 pt-2">
          <ChatInput
            onSubmit={handleSubmit}
            status={status}
            disabled={false}
          />
        </div>
      </div>
    </div>
  );
}
