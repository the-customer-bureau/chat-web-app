import type { LangGraphMessage, LangGraphContentBlock } from "@/types";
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

// Parse SSE stream from LangGraph into events
export async function* parseSSEStream(
  reader: ReadableStreamDefaultReader<Uint8Array>
): AsyncGenerator<{ event: string; data: unknown }> {
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    let currentEvent = "message";
    let currentData = "";

    for (const line of lines) {
      if (line.startsWith("event:")) {
        currentEvent = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        currentData = line.slice(5).trim();
        if (currentData) {
          try {
            yield {
              event: currentEvent,
              data: JSON.parse(currentData),
            };
          } catch {
            // Non-JSON data, yield as string
            yield {
              event: currentEvent,
              data: currentData,
            };
          }
        }
      }
    }
  }
}

// Create a streaming response in AI SDK format
export function createUIStreamResponse(
  langGraphStream: AsyncIterable<{ event: string; data: unknown }>
): ReadableStream {
  const encoder = new TextEncoder();

  return new ReadableStream({
    async start(controller) {
      let currentMessageParts: UIMessage["parts"] = [];
      let accumulatedText = "";

      try {
        for await (const { event, data } of langGraphStream) {
          // Handle different LangGraph stream events
          if (event === "messages/partial" || event === "messages/complete") {
            const messageData = data as {
              messages?: LangGraphMessage[];
              content?: string;
            };

            if (messageData.messages) {
              // Get the last AI message
              const aiMessages = messageData.messages.filter(
                (m) => m.type === "ai"
              );
              if (aiMessages.length > 0) {
                const lastAiMessage = aiMessages[aiMessages.length - 1];

                // Extract text content
                let textContent = "";
                if (typeof lastAiMessage.content === "string") {
                  textContent = lastAiMessage.content;
                } else if (Array.isArray(lastAiMessage.content)) {
                  const textBlocks = lastAiMessage.content.filter(
                    (b): b is { type: "text"; text: string } =>
                      b.type === "text"
                  );
                  textContent = textBlocks.map((b) => b.text).join("");
                }

                // Stream new text
                if (textContent.length > accumulatedText.length) {
                  const newText = textContent.slice(accumulatedText.length);
                  accumulatedText = textContent;

                  // Send as AI SDK stream format
                  const chunk = {
                    type: "text-delta",
                    textDelta: newText,
                  };
                  controller.enqueue(
                    encoder.encode(`0:${JSON.stringify(chunk)}\n`)
                  );
                }

                // Handle tool calls
                if (
                  lastAiMessage.tool_calls &&
                  lastAiMessage.tool_calls.length > 0
                ) {
                  for (const toolCall of lastAiMessage.tool_calls) {
                    const toolChunk = {
                      type: "tool-call",
                      toolCallId: toolCall.id,
                      toolName: toolCall.name,
                      args: toolCall.args,
                    };
                    controller.enqueue(
                      encoder.encode(`9:${JSON.stringify(toolChunk)}\n`)
                    );
                  }
                }
              }
            }
          } else if (event === "values") {
            // Final values event
            const valuesData = data as { messages?: LangGraphMessage[] };
            if (valuesData.messages) {
              // Process final state if needed
            }
          } else if (event === "error") {
            const errorChunk = {
              type: "error",
              error: String(data),
            };
            controller.enqueue(
              encoder.encode(`3:${JSON.stringify(errorChunk)}\n`)
            );
          }
        }

        // Send finish message
        const finishChunk = {
          type: "finish",
          finishReason: "stop",
        };
        controller.enqueue(encoder.encode(`d:${JSON.stringify(finishChunk)}\n`));
      } catch (error) {
        const errorChunk = {
          type: "error",
          error: error instanceof Error ? error.message : "Unknown error",
        };
        controller.enqueue(encoder.encode(`3:${JSON.stringify(errorChunk)}\n`));
      } finally {
        controller.close();
      }
    },
  });
}
