import type { Message } from "@langchain/langgraph-sdk";

// UI-friendly message types (compatible with ai-elements components)
// These mirror the AI SDK types but are owned by us

export type MessageRole = "user" | "assistant";

export type ChatStatus = "idle" | "submitted" | "streaming" | "error";

export interface TextUIPart {
  type: "text";
  text: string;
}

export interface FileUIPart {
  type: "file";
  url: string;
  mediaType?: string;
  filename?: string;
}

export interface ToolInvocationPart {
  type: "tool-invocation";
  toolCallId: string;
  toolName: string;
  input: unknown;
  state: "streaming" | "call" | "result";
  output?: unknown;
  errorText?: string;
}

export interface ReasoningPart {
  type: "reasoning";
  text: string;
  state?: "streaming" | "done";
}

export interface StepStartPart {
  type: "step-start";
}

export type MessagePart =
  | TextUIPart
  | FileUIPart
  | ToolInvocationPart
  | ReasoningPart
  | StepStartPart;

export interface UIMessage {
  id: string;
  role: MessageRole;
  parts: MessagePart[];
}

// Content block types from LangGraph messages
interface TextBlock {
  type: "text";
  text: string;
}

interface ToolUseBlock {
  type: "tool_use";
  id: string;
  name: string;
  input: Record<string, unknown>;
}

interface ToolResultBlock {
  type: "tool_result";
  tool_use_id: string;
  content: string | Record<string, unknown>;
  is_error?: boolean;
}

interface ImageUrlBlock {
  type: "image_url";
  image_url: {
    url: string;
  };
}

type ContentBlock = TextBlock | ToolUseBlock | ToolResultBlock | ImageUrlBlock;

// Transform a single LangGraph Message to our UIMessage format
export function adaptMessage(msg: Message): UIMessage {
  const parts: MessagePart[] = [];
  const role: MessageRole = msg.type === "human" ? "user" : "assistant";

  // Handle string content
  if (typeof msg.content === "string") {
    if (msg.content.trim()) {
      parts.push({
        type: "text",
        text: msg.content,
      });
    }
  }
  // Handle content blocks array
  else if (Array.isArray(msg.content)) {
    for (const block of msg.content as ContentBlock[]) {
      if (block.type === "text") {
        parts.push({
          type: "text",
          text: block.text,
        });
      } else if (block.type === "image_url") {
        const url = block.image_url.url;
        parts.push({
          type: "file",
          url: url,
          mediaType: inferMediaType(url),
        });
      } else if (block.type === "tool_use") {
        parts.push({
          type: "tool-invocation",
          toolCallId: block.id,
          toolName: block.name,
          input: block.input,
          state: "call",
        });
      }
      // tool_result blocks are typically in tool messages, not shown directly
    }
  }

  return {
    id: msg.id || generateId(),
    role,
    parts,
  };
}

// Transform an array of LangGraph Messages to UIMessages
export function adaptMessages(messages: Message[]): UIMessage[] {
  return messages
    .filter((msg) => msg.type === "human" || msg.type === "ai")
    .map(adaptMessage);
}

// Helper to infer media type from data URL
function inferMediaType(url: string): string {
  if (url.startsWith("data:image/png")) return "image/png";
  if (url.startsWith("data:image/jpeg")) return "image/jpeg";
  if (url.startsWith("data:image/jpg")) return "image/jpeg";
  if (url.startsWith("data:image/gif")) return "image/gif";
  if (url.startsWith("data:image/webp")) return "image/webp";
  if (url.startsWith("data:image/svg")) return "image/svg+xml";
  // Default for URLs without data: prefix
  if (url.includes(".png")) return "image/png";
  if (url.includes(".jpg") || url.includes(".jpeg")) return "image/jpeg";
  if (url.includes(".gif")) return "image/gif";
  if (url.includes(".webp")) return "image/webp";
  return "image/png"; // default
}

// Simple ID generator (replacement for nanoid in this module)
function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

// Helper to extract text content from a message
export function getMessageText(message: UIMessage): string {
  return message.parts
    .filter((p): p is TextUIPart => p.type === "text")
    .map((p) => p.text)
    .join("\n");
}

// Helper to get file attachments from a message
export function getMessageFiles(message: UIMessage): FileUIPart[] {
  return message.parts.filter((p): p is FileUIPart => p.type === "file");
}

// Tool UI Part type (for ai-elements/tool.tsx component compatibility)
export interface ToolUIPart {
  type: `tool-invocation-${string}`;
  state:
    | "input-streaming"
    | "input-available"
    | "approval-requested"
    | "approval-responded"
    | "output-available"
    | "output-error"
    | "output-denied";
  input: unknown;
  output?: unknown;
  errorText?: string;
}

// Generated image type (for ai-elements/image.tsx component compatibility)
export interface GeneratedImage {
  base64: string;
  uint8Array?: Uint8Array;
  mediaType: string;
}
