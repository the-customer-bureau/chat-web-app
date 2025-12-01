import { NextRequest, NextResponse } from "next/server";
import {
  createLangGraphClient,
  getCheckpointHistory,
} from "@/lib/langgraph-client";

export const runtime = "nodejs";

// GET - Get checkpoint history for a thread
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> }
) {
  try {
    const { threadId } = await params;
    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get("limit") || "100", 10);

    const client = createLangGraphClient();
    const history = await getCheckpointHistory(client, threadId, limit);

    return NextResponse.json({ history });
  } catch (error) {
    console.error("Get checkpoint history error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
