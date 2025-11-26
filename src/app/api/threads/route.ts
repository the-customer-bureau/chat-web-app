import { NextRequest, NextResponse } from "next/server";
import {
  createLangGraphClient,
  listThreads,
  deleteThread,
  getThreadHistory,
} from "@/lib/langgraph-client";
import type { ThreadListItem, LangGraphMessage } from "@/types";

export const runtime = "nodejs";

// GET - List threads
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const offset = parseInt(searchParams.get("offset") || "0", 10);

    const client = createLangGraphClient();
    const threads = await listThreads(client, limit, offset);

    // Transform threads to include preview
    const threadList: ThreadListItem[] = await Promise.all(
      threads.map(async (thread) => {
        let preview = "";

        try {
          // Try to get the first message as preview
          const state = await getThreadHistory(client, thread.thread_id);
          const values = state?.values as { messages?: LangGraphMessage[] } | undefined;
          const messages = values?.messages;
          if (messages && messages.length > 0) {
            const firstUserMessage = messages.find((m) => m.type === "human");
            if (firstUserMessage) {
              const content = firstUserMessage.content;
              if (typeof content === "string") {
                preview = content.slice(0, 100);
              } else if (Array.isArray(content)) {
                const textBlock = content.find((b) => b.type === "text");
                if (textBlock && "text" in textBlock) {
                  preview = (textBlock.text as string).slice(0, 100);
                }
              }
            }
          }
        } catch {
          // Thread might not have state yet
        }

        return {
          thread_id: thread.thread_id,
          created_at: thread.created_at,
          updated_at: thread.updated_at,
          metadata: thread.metadata || {},
          preview,
        };
      })
    );

    return NextResponse.json({ threads: threadList });
  } catch (error) {
    console.error("List threads error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

// POST - Search threads or create new thread
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, query, threadId } = body as {
      action: "search" | "create" | "delete" | "get";
      query?: string;
      threadId?: string;
    };

    const client = createLangGraphClient();

    if (action === "create") {
      const thread = await client.threads.create();
      return NextResponse.json({ thread });
    }

    if (action === "delete" && threadId) {
      await deleteThread(client, threadId);
      return NextResponse.json({ success: true });
    }

    if (action === "get" && threadId) {
      const state = await getThreadHistory(client, threadId);
      return NextResponse.json({ state });
    }

    if (action === "search") {
      const threads = await listThreads(client, 50, 0);

      // Filter by query if provided (client-side filtering for simplicity)
      let filtered = threads;
      if (query) {
        const lowerQuery = query.toLowerCase();
        // We would need to fetch state for each thread to search content
        // For now, return all threads
      }

      const threadListWithNulls = await Promise.all(
        filtered.map(async (thread) => {
          let preview = "";

          try {
            const state = await getThreadHistory(client, thread.thread_id);
            const values = state?.values as { messages?: LangGraphMessage[] } | undefined;
            const messages = values?.messages;
            if (messages && messages.length > 0) {
              const firstUserMessage = messages.find((m) => m.type === "human");
              if (firstUserMessage) {
                const content = firstUserMessage.content;
                if (typeof content === "string") {
                  preview = content.slice(0, 100);
                } else if (Array.isArray(content)) {
                  const textBlock = content.find((b) => b.type === "text");
                  if (textBlock && "text" in textBlock) {
                    preview = (textBlock.text as string).slice(0, 100);
                  }
                }
              }
            }

            // Filter by query if provided
            if (query && !preview.toLowerCase().includes(query.toLowerCase())) {
              return null;
            }
          } catch {
            // Thread might not have state yet
          }

          return {
            thread_id: thread.thread_id,
            created_at: thread.created_at,
            updated_at: thread.updated_at,
            metadata: thread.metadata || {},
            preview,
          } as ThreadListItem;
        })
      );

      // Filter out nulls
      const filteredList = threadListWithNulls.filter(
        (t): t is ThreadListItem => t !== null
      );

      return NextResponse.json({ threads: filteredList });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Threads API error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
