import type { ReactNode } from "react";

export const metadata = {
  title: "use-chat-persistence example",
  description: "Vercel AI SDK useChat with client-side persistence.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0 }}>{children}</body>
    </html>
  );
}
