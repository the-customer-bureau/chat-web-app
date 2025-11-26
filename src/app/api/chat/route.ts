import { NextRequest } from "next/server";
import {
  createLangGraphClient,
  getOrCreateThread,
  ASSISTANT_ID,
} from "@/lib/langgraph-client";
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
          let accumulatedText = "";
          let textStarted = false;

          // CRITICAL: Send 'start' message to initialize the assistant message
          writer.write({
            type: "start",
            messageId: messageId,
          });

          try {
            for await (const chunk of streamResponse) {
              if (chunk.event === "messages/partial") {
                const messages = chunk.data as Array<{
                  type: string;
                  content: string | Array<{ type: string; text?: string }>;
                  tool_calls?: Array<{
                    id: string;
                    name: string;
                    args: Record<string, unknown>;
                  }>;
                }>;

                // Find AI messages
                const aiMessages = messages.filter((m) => m.type === "ai");
                if (aiMessages.length > 0) {
                  const lastAiMessage = aiMessages[aiMessages.length - 1];

                  // Extract text content
                  let textContent = "";
                  if (typeof lastAiMessage.content === "string") {
                    textContent = lastAiMessage.content;
                  } else if (Array.isArray(lastAiMessage.content)) {
                    const textBlocks = lastAiMessage.content.filter(
                      (b) => b.type === "text" && b.text
                    );
                    textContent = textBlocks.map((b) => b.text || "").join("");
                  }

                  // Stream delta text
                  if (textContent.length > accumulatedText.length) {
                    // Send text-start on first text chunk
                    if (!textStarted) {
                      writer.write({
                        type: "text-start",
                        id: messageId,
                      });
                      textStarted = true;
                    }

                    const delta = textContent.slice(accumulatedText.length);
                    accumulatedText = textContent;

                    writer.write({
                      type: "text-delta",
                      id: messageId,
                      delta,
                    });
                  }

                  // Handle tool calls
                  if (
                    lastAiMessage.tool_calls &&
                    lastAiMessage.tool_calls.length > 0
                  ) {
                    for (const toolCall of lastAiMessage.tool_calls) {
                      writer.write({
                        type: "tool-input-available",
                        toolCallId: toolCall.id,
                        toolName: toolCall.name,
                        input: toolCall.args,
                      });
                    }
                  }
                }
              } else if (chunk.event === "error") {
                writer.write({
                  type: "error",
                  errorText: String(chunk.data),
                });
              }
            }

            // Send text-end if we started text
            if (textStarted) {
              writer.write({
                type: "text-end",
                id: messageId,
              });
            }

            // Signal completion
            writer.write({
              type: "finish",
              finishReason: "stop",
            });
          } catch (error) {
            console.error("Stream error:", error);
            writer.write({
              type: "error",
              errorText: error instanceof Error ? error.message : "Unknown error",
            });
          }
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
