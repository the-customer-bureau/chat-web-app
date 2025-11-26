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
// Note: Tool calls are not included - they're handled during streaming only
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
      // Note: tool_use and tool_result blocks are intentionally not included
      // Tool calls are only rendered during streaming, not when loading from history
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
