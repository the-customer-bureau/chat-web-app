"use client";

import type {
  MessagePart,
  TextUIPart,
  FileUIPart,
  ToolUIPart,
  ReasoningPart,
} from "@/lib/message-adapter";
import { MessageResponse } from "@/components/ai-elements/message";
import {
  Tool,
  ToolHeader,
  ToolContent,
  ToolInput,
  ToolOutput,
} from "@/components/ai-elements/tool";
import {
  ChainOfThought,
  ChainOfThoughtStep,
} from "@/components/ai-elements/chain-of-thought";
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from "@/components/ai-elements/reasoning";

// Helper to extract tool name from ToolUIPart type (e.g., "tool-invocation-search" -> "search")
function getToolName(part: ToolUIPart): string {
  return part.type.replace("tool-invocation-", "");
}

interface MessagePartsProps {
  parts: MessagePart[];
  isStreaming?: boolean;
}

export function MessageParts({
  parts,
  isStreaming = false,
}: MessagePartsProps) {
  return (
    <>
      {parts.map((part, index) => {
        const key = `part-${index}`;

        switch (part.type) {
          case "text": {
            const textPart = part as TextUIPart;
            return (
              <MessageResponse key={key}>
                {textPart.text}
              </MessageResponse>
            );
          }

          case "file": {
            const filePart = part as FileUIPart;
            if (filePart.mediaType?.startsWith("image/")) {
              return (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={key}
                  src={filePart.url}
                  alt={filePart.filename || "Image"}
                  className="max-w-sm rounded-lg"
                />
              );
            }
            // For other file types, show a link
            return (
              <a
                key={key}
                href={filePart.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline"
              >
                {filePart.filename || "Download file"}
              </a>
            );
          }

          case "reasoning": {
            const reasoningPart = part as ReasoningPart;
            const isReasoningStreaming =
              reasoningPart.state === "streaming" ||
              (isStreaming && index === parts.length - 1);
            return (
              <Reasoning
                key={key}
                defaultOpen={true}
                isStreaming={isReasoningStreaming}
              >
                <ReasoningTrigger />
                <ReasoningContent>{reasoningPart.text}</ReasoningContent>
              </Reasoning>
            );
          }

          case "step-start": {
            // Chain of thought step marker - typically indicates a new agentic step
            return (
              <ChainOfThought key={key} defaultOpen={true}>
                <ChainOfThoughtStep label="Processing step" status="active" />
              </ChainOfThought>
            );
          }

          default: {
            // Handle tool-invocation-* types (e.g., "tool-invocation-search")
            if (part.type.startsWith("tool-invocation-")) {
              const toolPart = part as ToolUIPart;
              const toolName = getToolName(toolPart);
              const showOutput =
                toolPart.state === "output-available" ||
                toolPart.state === "output-error";
              return (
                <Tool key={key} defaultOpen={false}>
                  <ToolHeader
                    title={toolName}
                    type={toolPart.type}
                    state={toolPart.state}
                  />
                  <ToolContent>
                    <ToolInput input={toolPart.input} />
                    {showOutput && (
                      <ToolOutput
                        output={toolPart.output}
                        errorText={toolPart.errorText}
                      />
                    )}
                  </ToolContent>
                </Tool>
              );
            }
            return null;
          }
        }
      })}
    </>
  );
}
