# GitHub Copilot Instructions — TechCenter Frontend

## Project Overview

Next.js 16 + TypeScript frontend for a research center management system (news, publications, researchers). Business logic lives in a Spring Boot backend — this app is purely UI + API calls. Full API docs in `backend_docs.md`.

**Stack:** React 19, Next.js 16 (App Router, Turbopack), TypeScript, shadcn/ui, Tailwind CSS v4, next-themes.

## Dev Commands

```sh
npm run dev        # Start dev server (Turbopack)
npm run build      # next build
npm run typecheck  # tsc --noEmit
npm run lint       # eslint
npm run format     # prettier --write
npx shadcn add <component>  # Add shadcn components
```

Backend runs at `http://localhost:8080`. Override with `NEXT_PUBLIC_API_BASE_URL`.

## Architecture

```
app/              # Next.js App Router pages — thin shells, one component import each
components/       # Feature components (actualites, publications, researchers) + ui/
lib/
  api.ts          # All API calls — apiRequest(), authApi, publicApi, moderatorApi, adminApi
  types.ts        # Shared domain types: Actualite, Publication, Researcher, Domain
  utils.ts        # cn() helper
```

**Auth flow:** `AuthProvider` (`components/auth-provider.tsx`) reads JWT from `localStorage` key `techcenter-access-token` on mount → calls `authApi.me(token)` → hydrates `user`. `useAuth()` hook exposes `user`, `token`, `isAdmin`, `isModerator`, `login`, `logout`, `refreshUser`.

**Role model:** `ADMIN > MODERATOR > USER`. `isAdmin`/`isModerator` booleans derived from JWT via `decodeJwtRole()` (handles Spring Security `ROLE_` prefix).

## API Layer (`lib/api.ts`)

All requests go through `apiRequest<T>()` — sends JSON, attaches `Authorization: Bearer <token>` when provided, throws `ApiError(status, data)` on non-2xx.

```ts
// API objects mirror backend route prefixes:
publicApi.*      // GET /user/... and /admin/... (publicly readable without auth)
moderatorApi.*   // POST/PUT/DELETE /moderator/...
adminApi.*       // DELETE /admin/...
authApi.*        // /signup, /login, /user/me, /user/me/profile, /user/me/password
```

**No per-item GET endpoints** — `getPublicationById`, `getResearcherById`, `getActualiteById` fetch the full list then `.find()` client-side.

**Photo uploads** use raw `fetch` (not `apiRequest`) so `Content-Type` is not forced for `multipart/form-data`:
```ts
moderatorApi.uploadActualitePhoto(id, token, file)  // uses fetch + FormData directly
```

## Error Handling Pattern

```ts
} catch (err: unknown) {
  const msg = err instanceof Error ? err.message : "Une erreur est survenue."
  setError(msg)
}
```

`ApiError.message` comes from `data.message` or a generic status string. Structured error code in `error.data?.error`.

## Component Conventions

- Pages in `app/` are thin — render a single feature component from `components/`
- All interactive components must declare `"use client"` at the top
- Use `useAuth()` from `@/components/auth-provider` to access `token` and role booleans
- Controlled forms: local `useState` per field + `isSubmitting` boolean guard + `error: string | null` state
- Create/edit dialogs reuse one component with optional `existing?: T` prop (see `ActualiteFormDialog`)
- Import alias `@/` = project root (not `src/`)
- Domain types live in `lib/types.ts` — never redeclare inline

## Styling

- shadcn default theme only — no custom colors or CSS variables
- Tailwind v4 via `@tailwindcss/postcss`
- Dark mode via `next-themes` + `<ThemeProvider>` (toggle in `<Navbar>`)
- Root layout in `app/layout.tsx` already provides `<Navbar />` + `<main className="container mx-auto px-4 py-8">` — pages don't need to repeat this shell
