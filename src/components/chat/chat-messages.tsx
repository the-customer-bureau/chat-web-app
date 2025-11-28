"use client";

import { useState } from "react";
import type { useStream } from "@langchain/langgraph-sdk/react";
import type {
  UIMessage,
  ChatStatus,
  FileUIPart,
  TextUIPart,
} from "@/lib/message-adapter";
import type { MessageMetadata } from "@/hooks/use-langgraph-chat";
import { useChatSettings } from "@/contexts/chat-settings-context";
import { GenerativeUI } from "./generative-ui";
import {
  Message,
  MessageContent,
  MessageActions,
  MessageAction,
  MessageResponse,
  MessageAttachments,
  MessageAttachment,
  ServerSideBranchProvider,
  MessageBranchSelector,
  MessageBranchPrevious,
  MessageBranchNext,
  MessageBranchPage,
} from "@/components/ai-elements/message";
import { Loader } from "@/components/ai-elements/loader";
import { MessageParts } from "./message-parts";
import { Copy, Pencil, X, Check, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

// Type for the stream returned by useStream
type StreamType = ReturnType<typeof useStream>;

interface ChatMessagesProps {
  messages: UIMessage[];
  status: ChatStatus;
  // Branching props
  onEditMessage?: (message: UIMessage, newText: string) => void;
  onRegenerateMessage?: (message: UIMessage) => void;
  getMessageMetadata?: (message: UIMessage) => MessageMetadata | undefined;
  onSetBranch?: (branch: string) => void;
  /** Stream object for rendering generative UI components */
  stream?: StreamType;
}

export function ChatMessages({
  messages,
  status,
  onEditMessage,
  onRegenerateMessage,
  getMessageMetadata,
  onSetBranch,
  stream,
}: ChatMessagesProps) {
  const { settings } = useChatSettings();
  const isStreaming = status === "streaming";
  const isSubmitted = status === "submitted";

  // Edit state
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  const getMessageText = (message: UIMessage): string => {
    return message.parts
      .filter((p): p is TextUIPart => p.type === "text")
      .map((p) => p.text)
      .join("\n");
  };

  const handleStartEdit = (message: UIMessage) => {
    const text = getMessageText(message);
    setEditingMessageId(message.id);
    setEditText(text);
  };

  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setEditText("");
  };

  const handleSaveEdit = (message: UIMessage) => {
    if (onEditMessage && editText.trim()) {
      onEditMessage(message, editText.trim());
    }
    setEditingMessageId(null);
    setEditText("");
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Failed to copy");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {messages.map((message, index) => {
        const isLast = index === messages.length - 1;
        const isAssistant = message.role === "assistant";
        const isCurrentlyStreaming = isLast && isAssistant && isStreaming;

        // Get branching metadata for this message (only if branching is enabled)
        const metadata = settings.branchingEnabled ? getMessageMetadata?.(message) : undefined;
        const hasBranches = settings.branchingEnabled && metadata?.branchOptions && metadata.branchOptions.length > 1;

        // Get file attachments for user messages
        const fileAttachments = message.parts.filter(
          (p): p is FileUIPart => p.type === "file"
        );

        // Filter parts based on display settings
        const filteredParts = message.parts.filter((part) => {
          if (part.type === "reasoning" && !settings.reasoningVisible) return false;
          if (part.type.startsWith("tool-invocation-") && !settings.toolCallsVisible) return false;
          return true;
        });

        // Check if there are UI messages for this assistant message
        const hasUIMessages = stream &&
          (stream.values as { ui?: Array<{ metadata?: { message_id?: string } }> })?.ui?.some(
            (ui) => ui.metadata?.message_id === message.id
          );

        // Skip rendering assistant messages with no visible content (when not streaming)
        // But keep rendering if there are generative UI messages for this message
        if (isAssistant && !isCurrentlyStreaming && filteredParts.length === 0 && !hasUIMessages) {
          return null;
        }

        return (
          <Message key={message.id} from={message.role}>
            {/* File attachments for user messages */}
            {message.role === "user" && fileAttachments.length > 0 && (
              <MessageAttachments>
                {fileAttachments.map((file, i) => (
                  <MessageAttachment
                    key={`${message.id}-file-${i}`}
                    data={{
                      type: "file",
                      url: file.url,
                      mediaType: file.mediaType,
                      filename: file.filename,
                    }}
                  />
                ))}
              </MessageAttachments>
            )}

            <MessageContent>
              {isAssistant ? (
                <>
                  <MessageParts
                    parts={filteredParts}
                    isStreaming={isCurrentlyStreaming}
                  />
                  {/* Render generative UI components sent by the backend */}
                  {stream && (
                    <GenerativeUI stream={stream} messageId={message.id} />
                  )}
                  {/* Show loader while streaming until visible content appears */}
                  {isCurrentlyStreaming &&
                    !filteredParts.some((p) => p.type === "text" || p.type === "reasoning") && <Loader />}
                </>
              ) : editingMessageId === message.id ? (
                // User message - edit mode
                <div className="flex flex-col gap-2 w-full">
                  <Textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    className="min-h-[80px] resize-none"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                        handleSaveEdit(message);
                      } else if (e.key === "Escape") {
                        handleCancelEdit();
                      }
                    }}
                  />
                  <div className="flex gap-2 justify-end">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleCancelEdit}
                    >
                      <X className="h-4 w-4 mr-1" />
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleSaveEdit(message)}
                      disabled={!editText.trim()}
                    >
                      <Check className="h-4 w-4 mr-1" />
                      Save & Submit
                    </Button>
                  </div>
                </div>
              ) : (
                // User message - render text directly
                <MessageResponse>{getMessageText(message)}</MessageResponse>
              )}
            </MessageContent>

            {/* Actions for assistant messages */}
            {isAssistant && !isCurrentlyStreaming && filteredParts.length > 0 && (
              <MessageActions>
                {/* Branch navigation using official AI Elements components */}
                {hasBranches && onSetBranch && (
                  <ServerSideBranchProvider
                    branch={metadata?.branch}
                    branchOptions={metadata?.branchOptions}
                    onBranchChange={onSetBranch}
                  >
                    <MessageBranchSelector from="assistant">
                      <MessageBranchPrevious />
                      <MessageBranchPage />
                      <MessageBranchNext />
                    </MessageBranchSelector>
                  </ServerSideBranchProvider>
                )}
                <MessageAction
                  onClick={() => handleCopy(getMessageText(message))}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </MessageAction>
                {/* Regenerate button for last assistant message (when branching enabled) */}
                {settings.branchingEnabled && isLast && onRegenerateMessage && (
                  <MessageAction
                    onClick={() => onRegenerateMessage(message)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Regenerate
                  </MessageAction>
                )}
              </MessageActions>
            )}

            {/* Actions for user messages */}
            {!isAssistant && editingMessageId !== message.id && (
              <MessageActions className="ml-auto">
                {/* Branch navigation using official AI Elements components */}
                {hasBranches && onSetBranch && (
                  <ServerSideBranchProvider
                    branch={metadata?.branch}
                    branchOptions={metadata?.branchOptions}
                    onBranchChange={onSetBranch}
                  >
                    <MessageBranchSelector from="user">
                      <MessageBranchPrevious />
                      <MessageBranchPage />
                      <MessageBranchNext />
                    </MessageBranchSelector>
                  </ServerSideBranchProvider>
                )}
                <MessageAction
                  onClick={() => handleCopy(getMessageText(message))}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </MessageAction>
                {settings.branchingEnabled && onEditMessage && (
                  <MessageAction
                    onClick={() => handleStartEdit(message)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </MessageAction>
                )}
              </MessageActions>
            )}
          </Message>
        );
      })}

      {/* Show loader when waiting for response */}
      {isSubmitted && (
        <Message from="assistant">
          <MessageContent>
            <Loader />
          </MessageContent>
        </Message>
      )}
    </div>
  );
}
