import type { UIMessage } from "ai";

/**
 * Find the ID of the user message that precedes an assistant message at the given index.
 */
export function findPrecedingUserMessageId(
  messages: UIMessage[],
  assistantIndex: number
): string | undefined {
  for (let i = assistantIndex - 1; i >= 0; i--) {
    if (messages[i].role === "user") {
      return messages[i].id;
    }
  }
  return undefined;
}

// Type for checkpoint history from LangGraph API
export interface CheckpointHistoryItem {
  checkpoint_id: string;
  values?: {
    messages?: Array<{
      type: string;
      content: string | object;
      id?: string;
    }>;
  };
}

/**
 * Fetch checkpoint history for a thread from the API.
 * Uses a consistent limit of 50 checkpoints.
 */
export async function fetchCheckpointHistory(
  threadId: string
): Promise<CheckpointHistoryItem[]> {
  const response = await fetch(`/api/threads/${threadId}/history?limit=50`);
  if (!response.ok) {
    throw new Error("Failed to fetch checkpoint history");
  }
  const { history } = await response.json();
  return history || [];
}
