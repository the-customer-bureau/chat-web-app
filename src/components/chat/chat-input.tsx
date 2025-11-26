"use client";

import { useRef, useState } from "react";
import type { ChatStatus } from "ai";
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
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input";
import { Suggestions, Suggestion } from "@/components/ai-elements/suggestion";
import { toast } from "sonner";

interface ChatInputProps {
  onSubmit: (message: PromptInputMessage) => void | Promise<void>;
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

export function ChatInput({ onSubmit, status, disabled }: ChatInputProps) {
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
          <PromptInputSubmit
            disabled={disabled || (!text && !isLoading)}
            status={status}
          />
        </PromptInputFooter>
      </PromptInput>
    </div>
  );
}
