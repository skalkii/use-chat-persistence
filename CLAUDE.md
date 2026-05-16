# CLAUDE.md — `use-chat-persistence`

Notes for future Claude Code runs working on this repo. The original full handoff
spec lives with the user; this file captures the **invariants** that must be
preserved across changes.

## Hard rules

1. **TypeScript-first.** All source in `.ts` / `.tsx`. We ship our own types — no
   `@types/*` dependency on this package.
2. **Peer-dep ranges, not pins.** `react: ">=18 <20"`, `@ai-sdk/react: ">=2 <4"`.
3. **SSR-safe.** Must not throw on server render. Reads go through
   `useSyncExternalStore` so the server snapshot is empty.
4. **Zero runtime deps for the core path.** `idb-keyval` is the only allowed
   dep, lazy-loaded from `./adapters/indexed-db` subpath only.
5. **Dual ESM + CJS** via `tsup`. `exports` map points `import → .d.ts/.mjs`,
   `require → .d.cts/.cjs`. Do not rename to `.d.mts` unless tsup emits it.
6. **Tree-shakeable.** `"sideEffects": false`. Named exports only.
7. **AI SDK v5 only.** UIMessage shape with `parts` array. No v4 fallbacks.
8. **No telemetry, no network, no global state.** Pure client-side.

## Architecture

- `src/use-chat-persistence.ts` — the hook. Subscribes to `chat.messages`,
  writes when `status === "ready"`, never during `"streaming"` /
  `"submitted"`. Debounced writes, BroadcastChannel sync, quota retry, trim
  with system-message preservation.
- `src/adapters/` — `StorageAdapter` implementations.
  `indexed-db.ts` is the only file that may import `idb-keyval`.
- `src/utils/` — `ssr` (server detection), `safe-json`, `debounce`, `trim`,
  `broadcast` (BroadcastChannel with `storage`-event fallback), `management`
  (`listChats`, `deleteChat`, `clearAllChats`).
- `src/version.ts` — `SCHEMA_VERSION`. Bump when the on-disk envelope shape
  changes; add a migration path in the hook's load branch.

## Persisted envelope

Always store this shape, never raw messages:

```ts
{ v: SCHEMA_VERSION, id: string, messages: UIMessage[], updatedAt: number }
```

Unknown / mismatched `v` → call `onLoadError`. Never crash.

## Validation sequence

Before publishing run, in order:

```
npm run typecheck
npm run lint
npm run test            # >= 85% coverage
npm run build
npx publint
npx @arethetypeswrong/cli --pack .   # currently broken locally (fflate bug); CI is the source of truth
npm pack --dry-run
```

## Bundle size budget

`scripts/check-size.mjs` enforces:

- `dist/index.mjs` ≤ **3 KB gzip** (currently ~2.5 KB)
- `dist/adapters/indexed-db.mjs` ≤ **1 KB gzip** (currently ~0.4 KB)

Run via `npm run size`. Wired into `npm run validate` and CI. If a change
pushes either over, either justify the budget bump in the PR or shrink the
diff — don't silently raise the limit.

## Known issues

- **attw 0.18.x crashes locally** on Node 22 + macOS with `Cannot read
  properties of undefined (reading 'filename')` inside `fflate.Gunzip`. This is
  upstream; CI on Linux is fine. If reproduced, do not work around by editing
  package code — wait for an attw release that fixes fflate streaming.

## Pre-publish placeholders

- `@USER_SCOPE` in `package.json`, README, example, changeset
- `USER_GITHUB` in `package.json` (homepage / bugs / repository)
- `[YOUR NAME]` in `LICENSE`
- `BADGE_URL_HERE` in README (3 TODOs)
- empty `author` field in `package.json`
