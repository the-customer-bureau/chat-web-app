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
import { Copy, RotateCcw, ChevronLeft, ChevronRight, Pencil, X, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { BranchesState, BranchIndexState } from "@/hooks/use-langgraph-chat";

interface ChatMessagesProps {
  messages: UIMessage[];
  status: ChatStatus;
  onRegenerate?: () => void;
  isRegenerating?: boolean;
  isEditing?: boolean;
  showLoadingSkeleton?: boolean;
  onEditMessage?: (messageId: string, newText: string) => void;
  // Branching props (assistant)
  branches?: BranchesState;
  branchIndices?: BranchIndexState;
  onSelectBranch?: (userMessageId: string, branchIndex: number) => void;
  // Branching props (human)
  humanBranches?: BranchesState;
  humanBranchIndices?: BranchIndexState;
  onSelectHumanBranch?: (positionKey: string, branchIndex: number) => void;
}

export function ChatMessages({
  messages,
  status,
  onRegenerate,
  isRegenerating = false,
  isEditing = false,
  showLoadingSkeleton = false,
  onEditMessage,
  branches = {},
  branchIndices = {},
  onSelectBranch,
  humanBranches = {},
  humanBranchIndices = {},
  onSelectHumanBranch,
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

  // Helper to find the user message ID that precedes an assistant message
  const findPrecedingUserMessageId = (assistantIndex: number): string | undefined => {
    for (let i = assistantIndex - 1; i >= 0; i--) {
      if (messages[i].role === "user") {
        return messages[i].id;
      }
    }
    return undefined;
  };

  return (
    <div className="flex flex-col gap-6">
      {messages.map((message, index) => {
        const isLast = index === messages.length - 1;
        const isAssistant = message.role === "assistant";
        const isCurrentlyStreaming = isLast && isAssistant && isStreaming;

        // Get branching info for assistant messages
        const precedingUserMessageId = isAssistant ? findPrecedingUserMessageId(index) : undefined;
        const messageBranches = precedingUserMessageId ? branches[precedingUserMessageId] || [] : [];
        const currentBranchIndex = precedingUserMessageId ? branchIndices[precedingUserMessageId] || 0 : 0;
        const hasBranches = messageBranches.length > 1;

        // Get branching info for human messages
        const humanMessagePosition = !isAssistant
          ? messages.slice(0, index + 1).filter(m => m.role === "user").length
          : 0;
        const humanPositionKey = `human-${humanMessagePosition}`;
        const humanMessageBranches = !isAssistant ? humanBranches[humanPositionKey] || [] : [];
        const currentHumanBranchIndex = !isAssistant ? humanBranchIndices[humanPositionKey] || 0 : 0;
        const hasHumanBranches = humanMessageBranches.length > 1;

        // Get file attachments for user messages
        const fileAttachments = message.parts.filter(
          (p): p is FileUIPart => p.type === "file"
        );

        // Use stable keys to prevent remounting when switching branches
        // For assistant messages, use preceding user message ID; for user messages, use position key
        const stableKey = isAssistant
          ? `assistant-${precedingUserMessageId || index}`
          : humanPositionKey;

        return (
          <Message key={stableKey} from={message.role}>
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
                  {/* Show loader while streaming */}
                  {isCurrentlyStreaming && message.parts.length === 0 && (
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
                {/* Branch navigation */}
                {hasBranches && precedingUserMessageId && onSelectBranch && (
                  <div className="flex items-center gap-1 mr-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => {
                        const newIndex = currentBranchIndex > 0 ? currentBranchIndex - 1 : messageBranches.length - 1;
                        onSelectBranch(precedingUserMessageId, newIndex);
                      }}
                      disabled={messageBranches.length <= 1}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span className="sr-only">Previous version</span>
                    </Button>
                    <span className="text-xs text-muted-foreground min-w-[3rem] text-center">
                      {currentBranchIndex + 1} / {messageBranches.length}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => {
                        const newIndex = currentBranchIndex < messageBranches.length - 1 ? currentBranchIndex + 1 : 0;
                        onSelectBranch(precedingUserMessageId, newIndex);
                      }}
                      disabled={messageBranches.length <= 1}
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                      <span className="sr-only">Next version</span>
                    </Button>
                  </div>
                )}

                <MessageAction
                  tooltip="Copy"
                  onClick={() => handleCopy(getMessageText(message))}
                >
                  <Copy className="h-3.5 w-3.5" />
                </MessageAction>
                {isLast && onRegenerate && (
                  <MessageAction
                    tooltip="Regenerate"
                    onClick={onRegenerate}
                    disabled={isRegenerating}
                  >
                    <RotateCcw className={`h-3.5 w-3.5 ${isRegenerating ? "animate-spin" : ""}`} />
                  </MessageAction>
                )}
              </MessageActions>
            )}

            {/* Actions for user messages */}
            {!isAssistant && editingMessageId !== message.id && (
              <MessageActions className="ml-auto">
                {/* Human message version navigation */}
                {hasHumanBranches && onSelectHumanBranch && (
                  <div className="flex items-center gap-1 mr-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => {
                        const newIndex = currentHumanBranchIndex > 0 ? currentHumanBranchIndex - 1 : humanMessageBranches.length - 1;
                        onSelectHumanBranch(humanPositionKey, newIndex);
                      }}
                      disabled={humanMessageBranches.length <= 1}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span className="sr-only">Previous version</span>
                    </Button>
                    <span className="text-xs text-muted-foreground min-w-[3rem] text-center">
                      {currentHumanBranchIndex + 1} / {humanMessageBranches.length}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => {
                        const newIndex = currentHumanBranchIndex < humanMessageBranches.length - 1 ? currentHumanBranchIndex + 1 : 0;
                        onSelectHumanBranch(humanPositionKey, newIndex);
                      }}
                      disabled={humanMessageBranches.length <= 1}
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                      <span className="sr-only">Next version</span>
                    </Button>
                  </div>
                )}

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

      {/* Show loader when waiting for response OR during regeneration/editing */}
      {(isSubmitted || showLoadingSkeleton) && (
        <Message from="assistant">
          <MessageContent>
            <Loader />
          </MessageContent>
        </Message>
      )}
    </div>
  );
}
