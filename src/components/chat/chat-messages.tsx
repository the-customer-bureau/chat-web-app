"use client";

import { useState } from "react";
import type { UIMessage, ChatStatus, FileUIPart } from "ai";
import {
  Message,
  MessageContent,
  MessageActions,
  MessageAction,
  MessageResponse,
  MessageAttachments,
  MessageAttachment,
} from "@/components/ai-elements/message";
import { Loader } from "@/components/ai-elements/loader";
import { MessageParts } from "./message-parts";
import { Copy, Pencil, X, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface ChatMessagesProps {
  messages: UIMessage[];
  status: ChatStatus;
  onEditMessage?: (messageId: string, newText: string) => void;
}

export function ChatMessages({
  messages,
  status,
  onEditMessage,
}: ChatMessagesProps) {
  const isStreaming = status === "streaming";
  const isSubmitted = status === "submitted";

  // Edit state
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  const getMessageText = (message: UIMessage): string => {
    return message.parts
      .filter((p): p is { type: "text"; text: string } => p.type === "text")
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

  const handleSaveEdit = (messageId: string) => {
    if (onEditMessage && editText.trim()) {
      onEditMessage(messageId, editText.trim());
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

        // Get file attachments for user messages
        const fileAttachments = message.parts.filter(
          (p): p is FileUIPart => p.type === "file"
        );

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
                    parts={message.parts}
                    isStreaming={isCurrentlyStreaming}
                  />
                  {/* Show loader while streaming until text content appears */}
                  {isCurrentlyStreaming && !message.parts.some(p => p.type === "text") && (
                    <Loader />
                  )}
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
                        handleSaveEdit(message.id);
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
                      onClick={() => handleSaveEdit(message.id)}
                      disabled={!editText.trim()}
                    >
                      <Check className="h-4 w-4 mr-1" />
                      Save & Submit
                    </Button>
                  </div>
                </div>
              ) : (
                // User message - render text directly
                <MessageResponse>
                  {getMessageText(message)}
                </MessageResponse>
              )}
            </MessageContent>

            {/* Actions for assistant messages */}
            {isAssistant && !isCurrentlyStreaming && message.parts.length > 0 && (
              <MessageActions>
                <MessageAction
                  tooltip="Copy"
                  onClick={() => handleCopy(getMessageText(message))}
                >
                  <Copy className="h-3.5 w-3.5" />
                </MessageAction>
              </MessageActions>
            )}

            {/* Actions for user messages */}
            {!isAssistant && editingMessageId !== message.id && (
              <MessageActions className="ml-auto">
                <MessageAction
                  tooltip="Copy"
                  onClick={() => handleCopy(getMessageText(message))}
                >
                  <Copy className="h-3.5 w-3.5" />
                </MessageAction>
                {onEditMessage && (
                  <MessageAction
                    tooltip="Edit"
                    onClick={() => handleStartEdit(message)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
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
