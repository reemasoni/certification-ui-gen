# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Development
npm run dev          # Start dev server with Turbopack
npm run build        # Production build
npm run start        # Start production server
npm run lint         # ESLint via Next.js

# Testing
npm run test         # Run Vitest tests

# Database
npm run setup        # First-time setup: install deps + Prisma generate + migrate
npm run db:reset     # Reset database (destructive)
npx prisma generate  # Regenerate Prisma client after schema changes
npx prisma migrate dev  # Apply schema changes as a new migration
```

All dev/build commands require `NODE_OPTIONS='--require ./node-compat.cjs'` — this is already handled by the npm scripts.

## Architecture

**UIGen** is an AI-powered React component generator. Users chat with Claude to generate, edit, and preview React components in real time. The app maintains a virtual (in-memory) file system — no component files are written to disk.

### Three-panel layout
`src/app/main-content.tsx` renders a resizable three-panel layout (via `react-resizable-panels`):
- **Left**: Chat interface (`src/components/chat/`)
- **Right top**: Preview (iframe) or Code view tabs
- **Right bottom** (Code view): FileTree + Monaco CodeEditor

### Virtual file system
`src/lib/file-system.ts` implements an in-memory `VirtualFileSystem` class. Files exist only in memory during a session; they're serialized to JSON and stored on the `Project.data` column in SQLite for persistence. The context provider (`src/lib/contexts/file-system-context.tsx`) exposes this to the UI.

### AI agent pipeline
- Chat requests hit `src/app/api/chat/route.ts`, which calls Claude via Vercel AI SDK (`@ai-sdk/anthropic`)
- Claude uses two tools defined in `src/lib/tools/`: `str_replace_editor` (edit files via string replacement) and `file_manager` (create/delete files)
- The system prompt lives in `src/lib/prompts/generation.tsx`
- `src/lib/provider.ts` selects the LLM provider; falls back to a mock provider when `ANTHROPIC_API_KEY` is not set

### Authentication
- JWT sessions via `jose`; passwords hashed with `bcrypt`
- `src/middleware.ts` protects API routes (`/api/projects`, `/api/filesystem`)
- Projects can be owned by authenticated users or created anonymously (nullable `userId`)

### Data persistence
- Prisma + SQLite (`prisma/schema.prisma`)
- Two models: `User` (email/password) and `Project` (name, messages JSON, data JSON, optional userId)
- Server actions in `src/actions/` handle project CRUD

### Code style
- Add comments only for genuinely complex logic — skip anything self-evident.

### Path alias
`@/*` maps to `src/*` — use this throughout the codebase.

### Testing
Tests live in `__tests__/` directories alongside the components they test. Run a single test file:
```bash
npx vitest src/components/chat/__tests__/ChatInterface.test.tsx
```
