import { NextRequest } from "next/server";
import {
  createLangGraphClient,
  getOrCreateThread,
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
    const { threadId, checkpointId, message } = body as {
      threadId?: string;
      checkpointId?: string; // For branching (editing human messages)
      message: {
        text: string;
        files?: Array<{
          url: string;
          mediaType?: string;
          filename?: string;
        }>;
      };
    };

    const client = createLangGraphClient();

    // Get or create thread
    const thread = await getOrCreateThread(client, threadId);
    const currentThreadId = thread.thread_id;

    // Build the message content
    let content: string | Array<{ type: string; [key: string]: unknown }> =
      message.text;

    // If there are files, use multimodal format
    if (message.files && message.files.length > 0) {
      content = [
        { type: "text", text: message.text },
        ...message.files.map((file) => ({
          type: "image_url",
          image_url: { url: file.url },
        })),
      ];
    }

    // Create the input for LangGraph
    const input = {
      messages: [
        {
          role: "user",
          content,
        },
      ],
    };

    // Stream the response from LangGraph
    // If checkpointId is provided, branch from that checkpoint (for editing)
    const streamResponse = client.runs.stream(currentThreadId, ASSISTANT_ID, {
      input,
      streamMode: ["messages", "values"],
      ...(checkpointId && { checkpointId }), // Branch from checkpoint if editing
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
        "X-Thread-Id": currentThreadId,
      },
    });
  } catch (error) {
    console.error("Chat API error:", error);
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
