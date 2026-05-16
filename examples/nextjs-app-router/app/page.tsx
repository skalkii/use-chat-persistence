"use client";

import { useChat } from "@ai-sdk/react";
import { useState } from "react";
import { usePersistentChat } from "@USER_SCOPE/use-chat-persistence";

export default function Page() {
  const [chatId, setChatId] = useState("default-chat");
  const chat = useChat({ id: chatId });
  const { isLoading, isHydrated, clear } = usePersistentChat(chat, { id: chatId });

  const [input, setInput] = useState("");

  return (
    <main style={{ maxWidth: 720, margin: "2rem auto", padding: "0 1rem" }}>
      <h1>use-chat-persistence — Next.js example</h1>
      <p style={{ color: "#666" }}>
        Chat id: <code>{chatId}</code> · {isLoading ? "loading…" : isHydrated ? "hydrated from storage" : "fresh"}
      </p>

      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button onClick={() => clear()}>Clear chat</button>
        <button onClick={() => setChatId(`chat-${Date.now()}`)}>New chat</button>
        <button onClick={() => setChatId("default-chat")}>Default chat</button>
      </div>

      <ol style={{ minHeight: 200, border: "1px solid #ddd", padding: 16, borderRadius: 8 }}>
        {chat.messages.map((m) => (
          <li key={m.id} style={{ marginBottom: 12 }}>
            <strong>{m.role}: </strong>
            {m.parts
              .map((p) => (p.type === "text" ? p.text : `[${p.type}]`))
              .join(" ")}
          </li>
        ))}
      </ol>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!input.trim()) return;
          void chat.sendMessage({ text: input });
          setInput("");
        }}
        style={{ display: "flex", gap: 8, marginTop: 16 }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message…"
          style={{ flex: 1, padding: 8 }}
        />
        <button type="submit" disabled={chat.status === "streaming"}>
          Send
        </button>
      </form>
    </main>
  );
}
