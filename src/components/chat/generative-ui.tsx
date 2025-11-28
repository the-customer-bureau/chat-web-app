"use client";

import {
  LoadExternalComponent,
  type UIMessage,
} from "@langchain/langgraph-sdk/react-ui";
import type { useStream } from "@langchain/langgraph-sdk/react";

// Type for the stream returned by useStream
type StreamType = ReturnType<typeof useStream>;

interface GenerativeUIProps {
  stream: StreamType;
  /** Optional map of client-side components to use as fallbacks */
  components?: Record<string, React.ComponentType<Record<string, unknown>>>;
  /** Filter UI messages by message ID */
  messageId?: string;
}

/**
 * Renders generative UI components sent by the LangGraph backend.
 *
 * The backend can send UI elements via `push_ui_message()` which are
 * then rendered on the client using LoadExternalComponent.
 *
 * @example
 * ```tsx
 * // In your chat messages component:
 * <GenerativeUI stream={stream} messageId={message.id} />
 * ```
 */
export function GenerativeUI({ stream, components, messageId }: GenerativeUIProps) {
  // Access UI messages from stream values
  const uiMessages = (stream.values as { ui?: UIMessage[] })?.ui;

  if (!uiMessages || uiMessages.length === 0) {
    return null;
  }

  // Filter by message ID if provided
  const filteredMessages = messageId
    ? uiMessages.filter((ui) => ui.metadata?.message_id === messageId)
    : uiMessages;

  if (filteredMessages.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2 w-full px-12">
      {filteredMessages.map((ui) => (
        <LoadExternalComponent
          key={ui.id}
          stream={stream}
          message={ui}
          components={components}
        />
      ))}
    </div>
  );
}
