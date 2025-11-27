"use client";

import { useRef, useState } from "react";
import type { ChatStatus, FileUIPart } from "@/lib/message-adapter";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputBody,
  PromptInputFooter,
  PromptInputTools,
  PromptInputSubmit,
  PromptInputAttachments,
  PromptInputAttachment,
  PromptInputActionMenu,
  PromptInputActionMenuTrigger,
  PromptInputActionMenuContent,
  PromptInputActionAddAttachments,
  PromptInputSpeechButton,
  usePromptInputAttachments,
} from "@/components/ai-elements/prompt-input";
import { Suggestions, Suggestion } from "@/components/ai-elements/suggestion";
import { Button } from "@/components/ui/button";
import { Square } from "lucide-react";
import { toast } from "sonner";

interface PromptInputMessage {
  text: string;
  files: FileUIPart[];
}

interface ChatInputProps {
  onSubmit: (message: PromptInputMessage) => void | Promise<void>;
  onStop?: () => void;
  status: ChatStatus;
  disabled?: boolean;
}

// Placeholder suggestions - these would come from backend in production
const PLACEHOLDER_SUGGESTIONS = [
  "What can you help me with?",
  "Explain how this works",
  "Help me write code",
  "Summarize this for me",
];

// Custom submit button that checks attachments context
function ChatSubmitButton({
  disabled,
  status,
  text,
  onStop,
}: {
  disabled?: boolean;
  status: ChatStatus;
  text: string;
  onStop?: () => void;
}) {
  const attachments = usePromptInputAttachments();
  const isStreaming = status === "streaming";
  const hasContent = text.trim().length > 0 || attachments.files.length > 0;

  // Show stop button when streaming
  if (isStreaming && onStop) {
    return (
      <Button
        type="button"
        size="icon-sm"
        variant="destructive"
        onClick={onStop}
        aria-label="Stop generating"
      >
        <Square className="size-4" />
      </Button>
    );
  }

  return (
    <PromptInputSubmit
      disabled={disabled || isStreaming || !hasContent}
      status={status}
    />
  );
}

export function ChatInput({
  onSubmit,
  onStop,
  status,
  disabled,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [text, setText] = useState("");

  const isLoading = status === "submitted" || status === "streaming";

  const handleSubmit = async (message: PromptInputMessage) => {
    if (!message.text.trim() && message.files.length === 0) {
      return;
    }
    setShowSuggestions(false);
    setText("");
    await onSubmit(message);
  };

  const handleSuggestionClick = (suggestion: string) => {
    handleSubmit({ text: suggestion, files: [] });
  };

  const handleError = (err: { code: string; message: string }) => {
    toast.error(err.message);
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-3">
      {/* Suggestions - shown when no messages or explicitly enabled */}
      {showSuggestions && (
        <Suggestions>
          {PLACEHOLDER_SUGGESTIONS.map((suggestion) => (
            <Suggestion
              key={suggestion}
              suggestion={suggestion}
              onClick={handleSuggestionClick}
            />
          ))}
        </Suggestions>
      )}

      {/* Main input */}
      <PromptInput
        onSubmit={handleSubmit}
        onError={handleError}
        globalDrop
        multiple
        maxFiles={5}
        maxFileSize={10 * 1024 * 1024}
      >
        <PromptInputAttachments className="order-first">
          {(attachment) => <PromptInputAttachment data={attachment} />}
        </PromptInputAttachments>
        <PromptInputBody>
          <PromptInputTextarea
            ref={textareaRef}
            onChange={(e) => setText(e.target.value)}
            value={text}
            placeholder="Ask me anything..."
            disabled={disabled || isLoading}
            autoFocus
          />
        </PromptInputBody>
        <PromptInputFooter>
          <PromptInputTools>
            <PromptInputActionMenu>
              <PromptInputActionMenuTrigger />
              <PromptInputActionMenuContent>
                <PromptInputActionAddAttachments />
              </PromptInputActionMenuContent>
            </PromptInputActionMenu>
            <PromptInputSpeechButton
              onTranscriptionChange={setText}
              textareaRef={textareaRef}
            />
          </PromptInputTools>
          <ChatSubmitButton
            disabled={disabled}
            status={status}
            text={text}
            onStop={onStop}
          />
        </PromptInputFooter>
      </PromptInput>
    </div>
  );
}
