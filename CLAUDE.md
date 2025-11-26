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

This is a Next.js 16 chat application connecting to a LangGraph Cloud deployment via `@langchain/langgraph-sdk`. The frontend uses Vercel AI SDK v6 for streaming UI.

### Key Libraries

- **AI SDK v6** (`ai`, `@ai-sdk/react`) - Streaming chat UI with `useChat` hook and `createUIMessageStream()`
- **AI SDK AI Elements** - Pre-built AI chat components in `src/components/ai-elements/`
- **@langchain/langgraph-sdk** - Client for LangGraph Cloud/Platform deployments (LangChain v1 compatible)

### Core Data Flow

1. User submits message → `useLangGraphChat` hook → `/api/chat` POST
2. API route creates/uses LangGraph thread → streams responses via `createUIMessageStream()`
3. `stream-adapter.ts` transforms LangGraph messages (v1.1 content_blocks format) to AI SDK UIMessage format
4. Thread ID persisted in URL query param (`?thread=`)

### Key Directories

- `src/app/api/chat/` - Main chat endpoint with LangGraph streaming
- `src/app/api/threads/` - Thread CRUD operations (list, create, delete, get state, search)
- `src/components/ai-elements/` - AI-specific UI (message, prompt-input, code-block, tool, chain-of-thought)
- `src/components/chat/` - Chat orchestration (chat-container.tsx is the main coordinator)
- `src/hooks/useLangGraphChat.ts` - Custom hook wrapping AI SDK with thread session management
- `src/lib/langgraph-client.ts` - LangGraph Client initialization
- `src/lib/stream-adapter.ts` - Message format transformation
- `src/lib/langgraph-stream.ts` - Shared stream processing utility
- `src/lib/message-utils.ts` - Shared message helper functions

### Environment Variables

- `LANGGRAPH_API_URL` - LangGraph Cloud/Platform deployment URL (default: http://localhost:2024)
- `LANGGRAPH_API_KEY` - API key for LangGraph deployment authentication

### UI Stack

- AI SDK AI Elements for AI related UI
- shadcn/ui (New York style) with Radix primitives
- TailwindCSS v4 with OKLCH colors
- next-themes for dark mode
- Shiki for code highlighting
- Path alias: `@/*` → `./src/*`

### Architectural Notes

- **AI Elements:** Components in `src/components/ai-elements/` are local copies (like shadcn/ui), not npm imports. Update via `npx ai-elements@latest add <component>`
- **Branching:** AI SDK does not support branching natively. Custom implementation uses LangGraph checkpoints to enable message regeneration and edit history
- **Stream Processing:** Custom stream adapter (`src/lib/stream-adapter.ts`) transforms LangGraph message format to AI SDK UIMessage format. Shared processing logic in `src/lib/langgraph-stream.ts`
- **Attachments:** File attachments are converted to data URLs client-side before sending to LangGraph
