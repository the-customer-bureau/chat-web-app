import type { UIMessageStreamWriter } from "ai";

/**
 * Process LangGraph stream chunks and write to AI SDK UIMessageStreamWriter.
 * This shared utility extracts common stream processing logic from chat and regenerate routes.
 */
export async function processLangGraphStream(
  streamResponse: AsyncIterable<{
    event: string;
    data: unknown;
  }>,
  writer: UIMessageStreamWriter,
  messageId: string
): Promise<void> {
  let accumulatedText = "";
  let textStarted = false;

  // Send 'start' message to initialize the assistant message
  writer.write({
    type: "start",
    messageId,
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
    console.error("Stream processing error:", error);
    writer.write({
      type: "error",
      errorText: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
