"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Conversation = { id: string; title: string | null; updated_at: string };

type Message = {
  role: "user" | "assistant";
  content: string;
  sources?: Array<{ title: string; status?: string }>;
};

export function AssistantClient({
  initialConversations,
  projectId,
}: {
  initialConversations: Conversation[];
  projectId: string;
}) {
  const [conversations, setConversations] = useState(initialConversations);
  const [conversationId, setConversationId] = useState<string | null>(
    initialConversations[0]?.id ?? null,
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    setLoading(true);
    setError(null);
    setInput("");
    const nextMessages: Message[] = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          conversationId,
          message: text,
          history: nextMessages.slice(-12),
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Request failed (${res.status})`);
      }
      const data = await res.json();
      setConversationId(data.conversationId);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.answer,
          sources: data.sources ?? [],
        },
      ]);
      if (data.conversationId && !conversations.some((c) => c.id === data.conversationId)) {
        setConversations((prev) => [
          {
            id: data.conversationId,
            title: text.slice(0, 60),
            updated_at: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Assistant failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
      <aside className="panel p-3">
        <Button
          type="button"
          variant="secondary"
          className="mb-3 w-full"
          onClick={() => {
            setConversationId(null);
            setMessages([]);
          }}
        >
          New conversation
        </Button>
        <ul className="space-y-1">
          {conversations.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className={cn(
                  "w-full rounded-md px-2 py-2 text-left text-sm",
                  conversationId === c.id
                    ? "bg-accent text-[#00fff6]"
                    : "text-muted-foreground hover:bg-accent/50",
                )}
                onClick={() => {
                  setConversationId(c.id);
                  setMessages([]);
                }}
              >
                {c.title || "Untitled"}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <div className="panel flex min-h-[60vh] flex-col p-4">
        <div className="flex-1 space-y-4 overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Ask about KitchenIQ architecture, research directions, contradictions, experiment
              plans or document summaries. Answers cite stored records when available.
            </p>
          ) : (
            messages.map((m, idx) => (
              <div
                key={`${m.role}-${idx}`}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm",
                  m.role === "user"
                    ? "ml-8 bg-[#00fff6]/10 text-white"
                    : "mr-8 bg-matte/50 text-white/95",
                )}
              >
                <p className="mb-1 text-[10px] uppercase tracking-wide text-[#00fff6]/80">
                  {m.role === "user" ? "You" : "Assistant"}
                </p>
                <div className="whitespace-pre-wrap">{m.content}</div>
                {m.sources && m.sources.length > 0 ? (
                  <div className="mt-3 border-t border-border/40 pt-2">
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                      Supporting project records
                    </p>
                    <ul className="mt-1 space-y-1 text-xs text-muted-foreground">
                      {m.sources.map((s, i) => (
                        <li key={`${s.title}-${i}`}>
                          {s.title}
                          {s.status ? ` [${s.status}]` : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>
        {error ? (
          <p className="mt-2 text-sm text-rose-300" role="alert">
            {error}
          </p>
        ) : null}
        <div className="mt-4 flex flex-col gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={3}
            placeholder="Ask a KitchenIQ research question…"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
          />
          <Button type="button" onClick={() => void send()} disabled={loading}>
            {loading ? "Thinking…" : "Send"}
          </Button>
        </div>
      </div>
    </div>
  );
}
