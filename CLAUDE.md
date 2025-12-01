# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Monorepo Structure

This is a pnpm + Turborepo monorepo containing:

```
platform/
├── apps/platform/         # Next.js 16 chat frontend (@platform/web)
├── agents/                # LangGraph agents (@platform/agents)
│   ├── src/               # Agent graph code (supervisor, finance, operations, etc.)
│   ├── ui/                # Agent UI components (generative UI)
│   └── langgraph.json     # LangGraph configuration
└── packages/ui/           # Shared UI primitives (@platform/ui)
    └── src/
        ├── lib/utils.ts   # cn() utility
        └── components/    # Button, Input, etc.
```

## Commands

```bash
# Development
pnpm dev           # Start web app only
pnpm dev:web       # Start web app only (explicit)
pnpm dev:agents    # Start LangGraph agent server only (port 2024)
pnpm dev:all       # Start both web and agent servers in parallel

# Build
pnpm build         # Build all packages

# Lint
pnpm lint          # Lint all packages
```

## Architecture

### Shared UI Package (packages/ui)

The `@platform/ui` package contains shared UI primitives used by both the web app and agent UI. All Radix UI dependencies are centralized here.

**Components:** Button, Input, Textarea, Badge, Card, Avatar, Separator, Skeleton, Kbd, Switch, ScrollArea, Tooltip, Dialog, AlertDialog, Sheet, DropdownMenu, Select, HoverCard, Collapsible, Command, Carousel, ButtonGroup, InputGroup

**Utilities:** `cn()` - Tailwind class merging (clsx + tailwind-merge)

Import from `@platform/ui`:
```typescript
import { cn, Button, Input, Dialog, DialogContent } from "@platform/ui";
```

### Web App (apps/platform)

Next.js 16 chat application connecting to a LangGraph Cloud deployment. The frontend uses `@langchain/langgraph-sdk/react` with the `useStream()` hook for native LangGraph streaming.

#### Key Libraries

- **@langchain/langgraph-sdk** - Client and React hooks (`useStream()`) for LangGraph Cloud/Platform deployments
- **@langchain/core** - Core LangChain types and utilities
- **@platform/ui** - Shared UI primitives (cn, Button, Input, Dialog, etc.)
- **AI Elements** - Pre-built AI chat components in `apps/platform/src/components/chat/` (local copies, like shadcn/ui)

#### Core Data Flow

1. User submits message → `useLangGraphChat` hook (wraps `useStream()`)
2. Message sent to `/api/langgraph/[...path]` proxy → forwards to LangGraph backend
3. LangGraph streams responses natively via `useStream()`
4. `message-adapter.ts` transforms LangGraph messages to UI-friendly format
5. Thread ID persisted in URL query param (`?thread=`)

#### Key Directories

- `apps/platform/src/app/api/langgraph/[...path]/` - Thin proxy route forwarding requests to LangGraph (handles API key server-side)
- `apps/platform/src/app/api/threads/` - Thread CRUD operations (list, create, delete, get state, search)
- `apps/platform/src/components/chat/` - All chat components including AI Elements (message, prompt-input, code-block, tool, chain-of-thought, conversation, loader, etc.) and chat orchestration (chat-container.tsx is the main coordinator)
- `apps/platform/src/components/ui/` - App-specific UI components only (sidebar.tsx)
- `apps/platform/src/hooks/use-langgraph-chat.ts` - Custom hook wrapping `useStream()` with message transformation
- `apps/platform/src/lib/langgraph-client.ts` - Server-side LangGraph Client initialization
- `apps/platform/src/lib/message-adapter.ts` - LangGraph Message → UI format transformation and type definitions

### Agents (agents/)

LangGraph agents with TypeScript/Node.js. Contains specialized agents for finance, operations, projects, policies, and more.

#### Key Directories

- `agents/src/` - LangGraph graph definitions (supervisor routes to specialized agents)
- `agents/ui/` - Generative UI components rendered based on agent tool outputs
- `agents/lib/` - Re-exports from @platform/ui for compatibility
- `agents/langgraph.json` - LangGraph configuration defining graphs and UI entry points

#### Agent Structure

Each agent uses `StateGraph` with:
- Custom `Annotation` for state management
- `MessagesAnnotation` for LangChain message history
- Tool nodes that execute LLM calls with tools

### Environment Variables

- `LANGGRAPH_API_URL` - LangGraph Cloud/Platform deployment URL (default: http://localhost:2024)
- `LANGGRAPH_API_KEY` - API key for LangGraph deployment authentication
- `OPENAI_API_KEY` - OpenAI API key (for agents)
- `ANTHROPIC_API_KEY` - Anthropic API key (for agents)
- `LANGSMITH_TRACING` - Enable LangSmith tracing
- `LANGSMITH_API_KEY` - LangSmith API key

### UI Stack

- **@platform/ui** - Shared UI primitives (Button, Input, cn utility)
- AI Elements for AI-related UI components
- shadcn/ui (New York style) with Radix primitives
- TailwindCSS v4 with OKLCH colors
- next-themes for dark mode
- Shiki for code highlighting

### Path Aliases

- `apps/platform`: `@/*` → `./src/*`
- `agents`: `@/*` → `./*`, `@agents/*` → `./src/*`, `@agents-ui/*` → `./ui/*`
- Both packages can import from `@platform/ui`

### Architectural Notes

- **Shared UI:** The `@platform/ui` package provides shared primitives (Button, Input, Dialog, Sheet, etc.). Both `apps/platform` and `agents` depend on it via `workspace:*`. All Radix UI dependencies live in this package.
- **AI Elements:** Components in `apps/platform/src/components/chat/` are local copies (like shadcn/ui), not npm imports. Update via `pnpm dlx ai-elements@latest add <component>` then move to components/chat/. Note: ai-elements use types from `apps/platform/src/lib/message-adapter.ts` instead of the `ai` package.
- **Native LangGraph Streaming:** Uses `useStream()` from `@langchain/langgraph-sdk/react` for direct LangGraph integration without translation layers.
- **Branching:** `useStream()` provides native support for branching via `getMessagesMetadata()`, `setBranch()`, and checkpoint-based submission. Requires `fetchStateHistory: true` in useStream options for `branchOptions` metadata to be populated.
- **Interrupts:** Built-in support for human-in-the-loop via `stream.interrupt` and `command: { resume }`.
- **Optimistic Updates:** Built into `submit()` options via `optimisticValues`.
- **Thread Management:** Thread ID managed via `onThreadId` callback from `useStream()`.
- **API Proxy:** The `/api/langgraph/[...path]` route is a thin proxy that adds the API key server-side while allowing `useStream()` to communicate with LangGraph.
- **Attachments:** File attachments are converted to data URLs client-side before sending to LangGraph as `image_url` content blocks.

### Vercel Deployment

The monorepo is configured for Vercel deployment via `vercel.json`:
- Root directory: Project root
- Build command: `pnpm turbo build --filter=@platform/web`
- Output directory: `apps/platform/.next`

Set these environment variables in Vercel:
- `LANGGRAPH_API_URL`
- `LANGGRAPH_API_KEY`

### Testing

- **Playwright MCP:** Use the Playwright MCP tools to validate UI changes by navigating to `http://localhost:3000`, interacting with the chat, and checking console messages for errors. This is useful for testing streaming, branching, and other interactive features.
