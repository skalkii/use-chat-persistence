# Next.js App Router example

Demonstrates `usePersistentChat` wrapped around Vercel AI SDK's `useChat` in a Next.js 15 App Router project.

## Run

```bash
# 1. From repo root, build and pack the parent package:
cd ../..
npm install
npm run build
npm pack
mv USER_SCOPE-use-chat-persistence-*.tgz examples/nextjs-app-router/

# 2. Install in this example:
cd examples/nextjs-app-router
npm install
npm install ./USER_SCOPE-use-chat-persistence-*.tgz

# 3. Set your OpenAI key:
export OPENAI_API_KEY=sk-...

# 4. Run:
npm run dev
```

Open <http://localhost:3000>, send a message, then reload — the chat is still there.

## What to look at

- `app/page.tsx` — single `usePersistentChat(chat, { id })` call.
- `app/api/chat/route.ts` — server route, uses `streamText` + `toUIMessageStreamResponse`.

See the [main README](../../README.md) for full API docs.
