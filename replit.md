# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push-force` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Project: Discord Web Interface

Dark dashboard for a Discord server with music bot control, role-based access, and ticket system.

### Frontend (`artifacts/web`)
React + Vite + wouter + TanStack Query + shadcn/ui + recharts + lucide. Dark theme with RGB ambient effects.

**Pages:**
- `/login` — Discord OAuth login page
- `/dashboard` — Statistics overview (role-aware content)
- `/player` — Music bot control (owner/dev only)
- `/commands` — Bot slash commands (owner/dev only)
- `/my-roles` — Discord role viewer (owner/dev only)
- `/tickets` — Ticket system with full CRUD
- `/logs` — Activity logs (mod+ only)
- `/settings` — User settings

**Role-based navigation:** Owner/Dev see all pages; Mod sees Dashboard+Protokolle+Tickets+Einstellungen; Member sees Dashboard+Tickets+Einstellungen.

### Backend (`artifacts/api-server`)
Express 5 + Discord.js v14 + @discordjs/voice + yt-dlp (system binary).

**Key files:**
- `src/lib/discordBot.ts` — Bot singleton, guild state, `fetchGuildMemberRoles()` with 5-min TTL cache
- `src/lib/auth.ts` — Discord OAuth, cookie sessions
- `src/lib/roles.ts` — Role tier computation (`owner > dev > mod > member`)
- `src/routes/auth.ts` — `/auth/me` returns `role` + `discordRoles`
- `src/routes/tickets.ts` — Full ticket CRUD with role-based permissions

**Discord App:** Client ID `1499097709943066715`. Secrets: `DISCORD_BOT_TOKEN`, `DISCORD_CLIENT_SECRET`, `SESSION_SECRET`.

**OAuth:** `?fresh_login=1` marker suppresses auto-logout on fresh logins. App auto-logouts users on page reload for security.

### DB Tables
`users`, `sessions`, `logs`, `playback_events`, `tickets`, `ticket_messages`

Ticket status: `open → claimed → closed`. Members see own tickets only; mod+ see all; owner/dev can delete.

### API Contract
`lib/api-spec/openapi.yaml`. Regenerate: `pnpm --filter @workspace/api-spec run codegen`.

**Note on Orval naming:** Request body schema names must differ from `{operationId}Body` pattern to avoid duplicate export conflicts between Zod validators and TypeScript types.
