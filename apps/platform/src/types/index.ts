// Types for the AI Chat application

// LangGraph message types (v1.1 content_blocks format)
export interface LangGraphTextBlock {
  type: "text";
  text: string;
}

export interface LangGraphToolCallBlock {
  type: "tool_use";
  id: string;
  name: string;
  input: Record<string, unknown>;
}

export interface LangGraphToolResultBlock {
  type: "tool_result";
  tool_use_id: string;
  content: string | Record<string, unknown>;
  is_error?: boolean;
}

export interface LangGraphImageUrlBlock {
  type: "image_url";
  image_url: {
    url: string;
  };
}

export type LangGraphContentBlock =
  | LangGraphTextBlock
  | LangGraphToolCallBlock
  | LangGraphToolResultBlock
  | LangGraphImageUrlBlock;

export interface LangGraphMessage {
  type: "human" | "ai" | "tool";
  content: string | LangGraphContentBlock[];
  id?: string;
  name?: string;
  tool_calls?: Array<{
    id: string;
    name: string;
    args: Record<string, unknown>;
  }>;
  tool_call_id?: string;
}

// Thread types
export interface Thread {
  thread_id: string;
  created_at: string;
  updated_at: string;
  metadata: Record<string, unknown>;
  values?: {
    messages?: LangGraphMessage[];
  };
}

export interface ThreadListItem {
  thread_id: string;
  created_at: string;
  updated_at: string;
  metadata: Record<string, unknown>;
  preview?: string;
}

// Chat request/response types
export interface ChatRequest {
  threadId?: string;
  message: {
    text: string;
    files?: Array<{
      url: string;
      mediaType?: string;
      filename?: string;
    }>;
  };
}

export interface StreamEvent {
  event: string;
  data: unknown;
}

// User context (placeholder for auth)
export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
}

// Mock user for development
export const mockUser: User = {
  id: "user-1",
  name: "Demo User",
  email: "demo@example.com",
  avatar: undefined,
};
