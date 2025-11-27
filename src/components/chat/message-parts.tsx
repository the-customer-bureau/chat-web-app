"use client";

import type {
  MessagePart,
  TextUIPart,
  FileUIPart,
  ToolInvocationPart,
  ReasoningPart,
} from "@/lib/message-adapter";
import {
  CodeBlock,
  CodeBlockCopyButton,
} from "@/components/ai-elements/code-block";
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

function getToolState(
  part: ToolInvocationPart
): "input-streaming" | "input-available" | "output-available" {
  const state = part.state;
  if (state === "streaming") return "input-streaming";
  if (state === "result") return "output-available";
  return "input-available";
}

interface MessagePartsProps {
  parts: MessagePart[];
  isStreaming?: boolean;
}

// Detect code blocks in text and render them with syntax highlighting
function renderTextWithCodeBlocks(text: string): React.ReactNode[] {
  const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = codeBlockRegex.exec(text)) !== null) {
    // Add text before code block
    if (match.index > lastIndex) {
      const textBefore = text.slice(lastIndex, match.index);
      parts.push(
        <span key={`text-${key++}`} className="whitespace-pre-wrap">
          {renderTextWithCitations(textBefore)}
        </span>
      );
    }

    // Add code block
    const language = match[1] || "plaintext";
    const code = match[2].trim();
    parts.push(
      <CodeBlock
        key={`code-${key++}`}
        code={code}
        language={language as Parameters<typeof CodeBlock>[0]["language"]}
        className="my-2"
      >
        <CodeBlockCopyButton />
      </CodeBlock>
    );

    lastIndex = match.index + match[0].length;
  }

  // Add remaining text
  if (lastIndex < text.length) {
    parts.push(
      <span key={`text-${key++}`} className="whitespace-pre-wrap">
        {renderTextWithCitations(text.slice(lastIndex))}
      </span>
    );
  }

  return parts.length > 0
    ? parts
    : [
        <span key="text" className="whitespace-pre-wrap">
          {text}
        </span>,
      ];
}

// Detect inline citations [source](url) pattern
function renderTextWithCitations(text: string): React.ReactNode[] {
  // Simple citation pattern: [n] or [source]
  const citationRegex = /\[(\d+|[^\]]+)\](?:\(([^)]+)\))?/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = citationRegex.exec(text)) !== null) {
    // Add text before citation
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    // Add citation
    const citationText = match[1];
    const url = match[2];

    if (url) {
      parts.push(
        <a
          key={`citation-${key++}`}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline inline-flex items-center gap-0.5"
          title={citationText}
        >
          [{citationText}]
        </a>
      );
    } else {
      // Just a reference without URL
      parts.push(
        <span
          key={`ref-${key++}`}
          className="text-xs text-muted-foreground bg-muted px-1 rounded"
        >
          [{citationText}]
        </span>
      );
    }

    lastIndex = match.index + match[0].length;
  }

  // Add remaining text
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length > 0 ? parts : [text];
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
              <div
                key={key}
                className="prose prose-sm dark:prose-invert max-w-none"
              >
                {renderTextWithCodeBlocks(textPart.text)}
              </div>
            );
          }

          case "tool-invocation": {
            const toolPart = part as ToolInvocationPart;
            const toolState = getToolState(toolPart);
            return (
              <Tool key={key} defaultOpen={false}>
                <ToolHeader
                  title={toolPart.toolName}
                  type={`tool-invocation-${toolPart.toolName}`}
                  state={toolState}
                />
                <ToolContent>
                  <ToolInput input={toolPart.input} />
                  {toolState === "output-available" && (
                    <ToolOutput
                      output={toolPart.output}
                      errorText={toolPart.errorText}
                    />
                  )}
                </ToolContent>
              </Tool>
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

          default:
            return null;
        }
      })}
    </>
  );
}
