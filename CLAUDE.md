# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start development server
npm run build    # Production build
npm run start    # Start production server
npm run lint     # Run ESLint
```

## Architecture

This is a Next.js 16 chat application connecting to a LangGraph Cloud deployment. The frontend uses `@langchain/langgraph-sdk/react` with the `useStream()` hook for native LangGraph streaming.

### Key Libraries

- **@langchain/langgraph-sdk** - Client and React hooks (`useStream()`) for LangGraph Cloud/Platform deployments
- **@langchain/core** - Core LangChain types and utilities
- **AI Elements** - Pre-built AI chat components in `src/components/ai-elements/` (local copies, like shadcn/ui)

### Core Data Flow

1. User submits message → `useLangGraphChat` hook (wraps `useStream()`)
2. Message sent to `/api/langgraph/[...path]` proxy → forwards to LangGraph backend
3. LangGraph streams responses natively via `useStream()`
4. `message-adapter.ts` transforms LangGraph messages to UI-friendly format
5. Thread ID persisted in URL query param (`?thread=`)

### Key Directories

- `src/app/api/langgraph/[...path]/` - Thin proxy route forwarding requests to LangGraph (handles API key server-side)
- `src/app/api/threads/` - Thread CRUD operations (list, create, delete, get state, search)
- `src/components/ai-elements/` - AI-specific UI (message, prompt-input, code-block, tool, chain-of-thought)
- `src/components/chat/` - Chat orchestration (chat-container.tsx is the main coordinator)
- `src/hooks/use-langgraph-chat.ts` - Custom hook wrapping `useStream()` with message transformation
- `src/lib/langgraph-client.ts` - Server-side LangGraph Client initialization
- `src/lib/message-adapter.ts` - LangGraph Message → UI format transformation and type definitions

### Environment Variables

- `LANGGRAPH_API_URL` - LangGraph Cloud/Platform deployment URL (default: http://localhost:2024)
- `LANGGRAPH_API_KEY` - API key for LangGraph deployment authentication

### UI Stack

- AI Elements for AI-related UI components
- shadcn/ui (New York style) with Radix primitives
- TailwindCSS v4 with OKLCH colors
- next-themes for dark mode
- Shiki for code highlighting
- Path alias: `@/*` → `./src/*`

### Architectural Notes

- **AI Elements:** Components in `src/components/ai-elements/` are local copies (like shadcn/ui), not npm imports. Update via `npx ai-elements@latest add <component>`. Note: ai-elements use types from `src/lib/message-adapter.ts` instead of the `ai` package.
- **Native LangGraph Streaming:** Uses `useStream()` from `@langchain/langgraph-sdk/react` for direct LangGraph integration without translation layers.
- **Branching:** `useStream()` provides native support for branching via `getMessagesMetadata()`, `setBranch()`, and checkpoint-based submission. Requires `fetchStateHistory: true` in useStream options for `branchOptions` metadata to be populated.
- **Interrupts:** Built-in support for human-in-the-loop via `stream.interrupt` and `command: { resume }`.
- **Optimistic Updates:** Built into `submit()` options via `optimisticValues`.
- **Thread Management:** Thread ID managed via `onThreadId` callback from `useStream()`.
- **API Proxy:** The `/api/langgraph/[...path]` route is a thin proxy that adds the API key server-side while allowing `useStream()` to communicate with LangGraph.
- **Attachments:** File attachments are converted to data URLs client-side before sending to LangGraph as `image_url` content blocks.

### Testing

- **Playwright MCP:** Use the Playwright MCP tools to validate UI changes by navigating to `http://localhost:3000`, interacting with the chat, and checking console messages for errors. This is useful for testing streaming, branching, and other interactive features.
