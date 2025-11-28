import { Client } from "@langchain/langgraph-sdk";

// Server-side only - do not use in client components
const LANGGRAPH_API_URL = process.env.LANGGRAPH_API_URL || "http://localhost:2024";
const LANGGRAPH_API_KEY = process.env.LANGGRAPH_API_KEY;

// Create the LangGraph client
export function createLangGraphClient() {
  const headers: Record<string, string> = {};

  if (LANGGRAPH_API_KEY) {
    headers["Authorization"] = `Bearer ${LANGGRAPH_API_KEY}`;
  }

  return new Client({
    apiUrl: LANGGRAPH_API_URL,
    defaultHeaders: headers,
  });
}

// Assistant ID for the agent (defaults to "agent" which is the standard LangGraph default)
export const ASSISTANT_ID = process.env.NEXT_PUBLIC_LANGGRAPH_ASSISTANT_ID || "agent";

// Helper to get or create a thread
export async function getOrCreateThread(client: Client, threadId?: string) {
  if (threadId) {
    try {
      const thread = await client.threads.get(threadId);
      return thread;
    } catch {
      // Thread not found, create a new one
    }
  }

  return await client.threads.create();
}

// Helper to list threads
export async function listThreads(client: Client, limit = 20, offset = 0) {
  return await client.threads.search({
    limit,
    offset,
  });
}

// Helper to delete a thread
export async function deleteThread(client: Client, threadId: string) {
  return await client.threads.delete(threadId);
}

// Helper to get thread state/history
export async function getThreadHistory(client: Client, threadId: string) {
  return await client.threads.getState(threadId);
}

// Helper to get checkpoint history for branching
export async function getCheckpointHistory(client: Client, threadId: string, limit = 100) {
  return await client.threads.getHistory(threadId, { limit });
}

// Helper to get thread state at a specific checkpoint
export async function getThreadStateAtCheckpoint(client: Client, threadId: string, checkpointId: string) {
  return await client.threads.getState(threadId, checkpointId);
}
