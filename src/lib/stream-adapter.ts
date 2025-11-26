import type { LangGraphMessage } from "@/types";
import type { UIMessage, TextUIPart, FileUIPart } from "ai";
import { nanoid } from "nanoid";

// Custom tool invocation part type for LangGraph compatibility
export interface ToolInvocationPart {
  type: "tool-invocation";
  toolCallId: string;
  toolName: string;
  input: unknown;
  state: "streaming" | "call" | "result";
  output?: unknown;
  errorText?: string;
}

// Extended message part type
export type ExtendedMessagePart = UIMessage["parts"][number] | ToolInvocationPart;

// Transform LangGraph messages to AI SDK UIMessage format
export function transformLangGraphMessage(msg: LangGraphMessage): UIMessage {
  const parts: ExtendedMessagePart[] = [];
  const role = msg.type === "human" ? "user" : "assistant";

  // Handle string content
  if (typeof msg.content === "string") {
    if (msg.content.trim()) {
      parts.push({
        type: "text",
        text: msg.content,
      } as TextUIPart);
    }
  }
  // Handle content blocks (v1.1 format)
  else if (Array.isArray(msg.content)) {
    for (const block of msg.content) {
      if (block.type === "text") {
        parts.push({
          type: "text",
          text: block.text,
        } as TextUIPart);
      } else if (block.type === "tool_use") {
        parts.push({
          type: "tool-invocation",
          toolCallId: block.id,
          toolName: block.name,
          input: block.input,
          state: "call",
        } as ToolInvocationPart);
      } else if (block.type === "tool_result") {
        // Tool results are typically handled separately
        const content =
          typeof block.content === "string"
            ? block.content
            : JSON.stringify(block.content);

        parts.push({
          type: "tool-invocation",
          toolCallId: block.tool_use_id,
          toolName: "tool",
          input: {},
          state: "result",
          output: content,
          errorText: block.is_error ? content : undefined,
        } as ToolInvocationPart);
      } else if (block.type === "image_url") {
        // Handle image_url blocks from LangGraph
        const url = block.image_url.url;
        parts.push({
          type: "file",
          url: url,
          mediaType: url.startsWith("data:image/png") ? "image/png" :
                     url.startsWith("data:image/jpeg") ? "image/jpeg" :
                     url.startsWith("data:image/gif") ? "image/gif" :
                     url.startsWith("data:image/webp") ? "image/webp" :
                     "image/png", // default
        } as FileUIPart);
      }
    }
  }

  // Handle tool_calls on the message directly
  if (msg.tool_calls && msg.tool_calls.length > 0) {
    for (const toolCall of msg.tool_calls) {
      parts.push({
        type: "tool-invocation",
        toolCallId: toolCall.id,
        toolName: toolCall.name,
        input: toolCall.args,
        state: "call",
      } as ToolInvocationPart);
    }
  }

  return {
    id: msg.id || nanoid(),
    role,
    parts: parts as UIMessage["parts"],
  };
}

// Transform an array of LangGraph messages to UIMessages
export function transformLangGraphMessages(
  messages: LangGraphMessage[]
): UIMessage[] {
  return messages
    .filter((msg) => msg.type === "human" || msg.type === "ai")
    .map(transformLangGraphMessage);
}
