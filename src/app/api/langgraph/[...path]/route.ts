import { NextRequest } from "next/server";

const LANGGRAPH_API_URL =
  process.env.LANGGRAPH_API_URL || "http://localhost:2024";
const LANGGRAPH_API_KEY = process.env.LANGGRAPH_API_KEY;

export const runtime = "nodejs";
export const maxDuration = 60;

// Headers that should not be forwarded (hop-by-hop or problematic)
const EXCLUDED_REQUEST_HEADERS = new Set([
  "host",
  "connection",
  "keep-alive",
  "transfer-encoding",
  "te",
  "trailer",
  "upgrade",
  "proxy-authorization",
  "proxy-authenticate",
]);

// Minimal proxy: pass through everything, only add API key
async function proxyRequest(
  request: NextRequest,
  params: { path: string[] }
): Promise<Response> {
  const path = params.path.join("/");
  const searchParams = request.nextUrl.searchParams.toString();
  const url = searchParams
    ? `${LANGGRAPH_API_URL}/${path}?${searchParams}`
    : `${LANGGRAPH_API_URL}/${path}`;

  // Clone all headers from the original request, excluding hop-by-hop headers
  const headers = new Headers();
  request.headers.forEach((value, key) => {
    if (!EXCLUDED_REQUEST_HEADERS.has(key.toLowerCase())) {
      headers.set(key, value);
    }
  });

  // Add API key (the only modification this proxy makes)
  if (LANGGRAPH_API_KEY) {
    headers.set("x-api-key", LANGGRAPH_API_KEY);
  }

  const response = await fetch(url, {
    method: request.method,
    headers,
    body: request.body,
    // @ts-expect-error - duplex is required for streaming request bodies
    duplex: "half",
  });

  // Pass through the response as-is, preserving all headers
  const responseHeaders = new Headers();
  response.headers.forEach((value, key) => {
    // Skip hop-by-hop headers in response too
    if (!EXCLUDED_REQUEST_HEADERS.has(key.toLowerCase())) {
      responseHeaders.set(key, value);
    }
  });

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const params = await context.params;
  return proxyRequest(request, params);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const params = await context.params;
  return proxyRequest(request, params);
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const params = await context.params;
  return proxyRequest(request, params);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const params = await context.params;
  return proxyRequest(request, params);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const params = await context.params;
  return proxyRequest(request, params);
}
