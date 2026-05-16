# use-chat-persistence

[![npm version](https://img.shields.io/npm/v/@skalkii/use-chat-persistence.svg)](https://www.npmjs.com/package/@skalkii/use-chat-persistence)
[![bundle size](https://img.shields.io/bundlephobia/minzip/@skalkii/use-chat-persistence)](https://bundlephobia.com/package/@skalkii/use-chat-persistence)
[![CI](https://github.com/skalkii/use-chat-persistence/actions/workflows/ci.yml/badge.svg)](https://github.com/skalkii/use-chat-persistence/actions/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

> **`useChat` persistence** for the **Vercel AI SDK** — drop-in `localStorage` / `IndexedDB` client-side storage that's **SSR-safe** in **Next.js**, **cross-tab** synced, written in strict **TypeScript**.

Vercel's `@ai-sdk/react` `useChat` is intentionally stateless. The official answer is "build a backend." For prototypes, demos, side projects, and internal tools that's overkill. This is the missing one-liner.

## Quick example

```tsx
"use client"
import { useChat } from "@ai-sdk/react"
import { usePersistentChat } from "@skalkii/use-chat-persistence"

export default function Chat() {
  const chat = useChat({ id: "support" })
  usePersistentChat(chat, { id: "support" })
  // chat.messages now persists across reloads, syncs across tabs.
  return <ChatUI {...chat} />
}
```

## Why this exists

`useChat` from `@ai-sdk/react` does not persist messages — a reload starts a fresh chat. The community ask is open (vercel/ai#4845, "Persisting messages as it stands feels full of pitfalls"). Vercel's recipe is server-side persistence. Sometimes you don't have or don't want a backend.

The naive workaround (`useEffect` + `localStorage`) breaks on Next.js hydration, ignores AI SDK v5's `UIMessage.parts` shape, doesn't trim, doesn't sync across tabs, and silently fails on quota errors. This package handles all of that in **~2.5 KB gzip** for the main entry; the optional IndexedDB adapter adds **~0.4 KB gzip** behind a subpath import.

## Install

```bash
npm install @skalkii/use-chat-persistence
```

Requires `react >= 18` and `@ai-sdk/react >= 2`.

## API Reference

### `usePersistentChat(chat, options)`

| Option | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | **required** | Unique key for this chat. Different ids persist independently. |
| `storage` | `"localStorage"` \| `"sessionStorage"` \| `"indexedDB"` \| `"memory"` \| `StorageAdapter` | `"localStorage"` | Backend. See storage table below. |
| `maxMessages` | `number` | `200` | Trim oldest when exceeded. Preserves leading system message. `0` = unlimited (not advised on localStorage). |
| `debounceMs` | `number` | `300` | Coalesce writes by N ms after stream completes. |
| `syncAcrossTabs` | `boolean` | `true` | Use `BroadcastChannel` (with `storage`-event fallback). |
| `keyPrefix` | `string` | `"ucp:"` | Namespace key. Useful for multi-tenant apps. |
| `onLoadError` | `(err, raw) => M[] \| undefined` | — | Called on corrupt JSON. Return recovered messages or `undefined`. |
| `onWriteError` | `(err) => void` | — | Called when a write fails after retry. |
| `onLoad` | `(messages) => void` | — | Fires after successful hydration. |
| `disabled` | `boolean` | `false` | Hard-disable without removing the hook. |

### Returns

```ts
{
  isLoading: boolean       // initial-load in flight
  isHydrated: boolean      // messages were loaded from storage
  clear:  () => Promise<void>   // wipe this chat
  flush:  () => Promise<void>   // force write now (bypass debounce)
  error:  Error | null
}
```

## Storage adapters

| Adapter | Sync? | Capacity | Best for |
|---|---|---|---|
| `localStorage` (default) | sync | ~5 MB / origin | Most use cases. Survives reload + browser restart. |
| `sessionStorage` | sync | ~5 MB / tab | One-tab demos. Cleared on tab close. |
| `indexedDB` (subpath import) | async | hundreds of MB | Long chats / binary parts. Resists quota errors. |
| `memory` | sync | RAM | Tests + SSR fallback (selected automatically on server). |
| custom `StorageAdapter` | either | — | Cookies, server actions, encrypted storage, etc. |

## IndexedDB usage

The IndexedDB path is in a subpath export so the default bundle stays tiny:

```tsx
import { usePersistentChat } from "@skalkii/use-chat-persistence"
import { indexedDBAdapter } from "@skalkii/use-chat-persistence/adapters/indexed-db"

usePersistentChat(chat, {
  id: "support",
  storage: indexedDBAdapter({ dbName: "my-app", storeName: "chats" }),
})
```

Install `idb-keyval` as a peer if your bundler doesn't auto-resolve optional deps.

## Cross-tab sync

Two tabs open on the same chat stay in sync via `BroadcastChannel`. On older Safari, it falls back to the `storage` event. Disable with `syncAcrossTabs: false`.

## SSR / Next.js

Reads happen inside `useSyncExternalStore` so the server snapshot is empty and the client snapshot reads from storage — no hydration mismatch. Use it in a `"use client"` component (the entire `useChat` flow is client-only anyway).

## Multi-chat (sidebar) example

```tsx
import { listChats, deleteChat } from "@skalkii/use-chat-persistence"

const ids = await listChats()           // ["support", "billing", ...]
await deleteChat("support")
```

## Custom adapter

Any object implementing `StorageAdapter` works:

```ts
import type { StorageAdapter } from "@skalkii/use-chat-persistence"

const cookieAdapter: StorageAdapter = {
  get(k)         { return document.cookie.match(`(?:^|; )${k}=([^;]*)`)?.[1] ?? null },
  set(k, v)      { document.cookie = `${k}=${encodeURIComponent(v)}; path=/` },
  remove(k)      { document.cookie = `${k}=; path=/; max-age=0` },
}

usePersistentChat(chat, { id: "x", storage: cookieAdapter })
```

## Limitations

- **No server persistence.** Browser-only. If you need it on the server, use the official Vercel recipe.
- **localStorage caps at ~5 MB** per origin. Use `indexedDB` for long chats.
- **Not encrypted.** Don't store secrets in messages.

## Compatibility

- React **18** and **19**
- AI SDK **v5+** (UIMessage `parts` shape)
- Node **18+** for the package; runtime is browser-only

## Comparison

| | DIY `useEffect` + `localStorage` | Server-side persistence | **use-chat-persistence** |
|---|---|---|---|
| Backend needed | no | yes (DB + route) | no |
| SSR-safe | usually no | yes | yes |
| Cross-tab sync | no | depends | yes |
| Quota-aware | no | n/a | yes |
| Trim policy | no | manual | built-in |
| Lines of glue | 20-50 | 100+ | 1 |

## Contributing

Issues and PRs welcome. Run `npm run validate` before opening a PR.

## License

MIT
