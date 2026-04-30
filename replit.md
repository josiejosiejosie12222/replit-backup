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
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Project: RallyBot Music

Personal Discord music bot with a dark dashboard for control.

- **Frontend** (`artifacts/web`): React + Vite + wouter + TanStack Query + shadcn/ui + recharts + lucide. Dark navy theme with purple accent. Pages: `/login`, `/dashboard`, `/player`, `/commands`, `/logs`, `/settings`.
- **Backend** (`artifacts/api-server`): Express 5 + Discord.js v14 + @discordjs/voice + @distube/ytdl-core. Singleton bot manager (`src/lib/discordBot.ts`) holds per-guild state (queue, player, connection). Discord OAuth via `src/lib/auth.ts` (cookie session, table `sessions`).
- **Discord App**: Client ID `1499097709943066715` (hardcoded). Secrets used: `DISCORD_BOT_TOKEN`, `DISCORD_CLIENT_SECRET`, `SESSION_SECRET`.
- **OAuth redirect URI** (must be added in the Discord Developer Portal under OAuth2 → Redirects): `<your-domain>/api/auth/discord/callback` for both the dev domain and the published domain.
- **Slash commands** registered globally on startup: `/join /leave /play /pause /resume /skip /stop /queue`.
- **DB tables**: `users`, `sessions`, `logs`, `playback_events`. Push schema with `pnpm --filter @workspace/db run push`.
- **API contract**: `lib/api-spec/openapi.yaml`. Regenerate hooks/Zod with `pnpm --filter @workspace/api-spec run codegen`.
- **Bot dependencies**: discord.js, @discordjs/voice, @distube/ytdl-core, @distube/ytsr, libsodium-wrappers, ffmpeg-static, prism-media. All externalized in `artifacts/api-server/build.mjs`.
