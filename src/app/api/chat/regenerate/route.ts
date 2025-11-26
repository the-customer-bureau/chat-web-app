import { NextRequest } from "next/server";
import {
  createLangGraphClient,
  ASSISTANT_ID,
} from "@/lib/langgraph-client";
import { processLangGraphStream } from "@/lib/langgraph-stream";
import {
  createUIMessageStreamResponse,
  createUIMessageStream,
} from "ai";
import { nanoid } from "nanoid";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { threadId, checkpointId } = body as {
      threadId: string;
      checkpointId: string;
    };

    if (!threadId || !checkpointId) {
      return new Response(
        JSON.stringify({ error: "threadId and checkpointId are required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const client = createLangGraphClient();

    // Stream from the checkpoint - this creates a new branch
    // input: null means continue from the checkpoint state
    const streamResponse = client.runs.stream(threadId, ASSISTANT_ID, {
      input: null,
      checkpointId,
      streamMode: ["messages", "values"],
    });

    const messageId = nanoid();

    // Use AI SDK's createUIMessageStreamResponse for proper format
    return createUIMessageStreamResponse({
      stream: createUIMessageStream({
        execute: async ({ writer }) => {
          await processLangGraphStream(streamResponse, writer, messageId);
        },
      }),
      headers: {
        "X-Thread-Id": threadId,
      },
    });
  } catch (error) {
    console.error("Regenerate API error:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
