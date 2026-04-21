"use client";

import React, { useCallback, useEffect, useState } from "react";
import { MessageCircle, Send } from "lucide-react";

type Msg = {
  id: string;
  content: string;
  sender: string;
  createdAt: string;
};

type Props = {
  scanId: string;
};

export default function MessagingSidebar({ scanId }: Props) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch(`/api/messaging?scanId=${encodeURIComponent(scanId)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load messages");
      setMessages(data.messages || []);
      setThreadId(data.threadId ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }, [scanId]);

  useEffect(() => {
    load();
  }, [load]);

  const send = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/messaging", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scanId,
          threadId: threadId ?? undefined,
          content: text,
          sender: "patient",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Send failed");
      if (data.threadId) setThreadId(data.threadId);
      setDraft("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Send failed");
    } finally {
      setSending(false);
    }
  };

  return (
    <aside className="flex flex-col w-full max-w-sm border-l border-zinc-800 bg-zinc-950/95 min-h-[320px] md:min-h-0 md:h-full">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-zinc-800">
        <MessageCircle className="text-blue-400 shrink-0" size={18} />
        <div>
          <p className="text-sm font-semibold text-white">Message your clinic</p>
          <p className="text-[11px] text-zinc-500">Quick replies after your scan</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2 min-h-[200px]">
        {loading && <p className="text-xs text-zinc-500 px-1">Loading…</p>}
        {!loading && messages.length === 0 && (
          <p className="text-xs text-zinc-500 px-1">
            No messages yet. Say hello or ask a follow-up question.
          </p>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={`rounded-lg px-3 py-2 text-sm max-w-[95%] ${
              m.sender === "patient"
                ? "ml-auto bg-blue-600/25 text-blue-100 border border-blue-500/30"
                : "mr-auto bg-zinc-800 text-zinc-200 border border-zinc-700"
            }`}
          >
            <p className="text-[10px] uppercase tracking-wide text-zinc-500 mb-0.5">
              {m.sender === "patient" ? "You" : "Clinic"}
            </p>
            {m.content}
          </div>
        ))}
      </div>

      {error && <p className="text-xs text-red-400 px-3 pb-1">{error}</p>}

      <div className="p-3 border-t border-zinc-800 flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), send())}
          placeholder="Type a quick message…"
          className="flex-1 rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-blue-500"
          disabled={sending}
        />
        <button
          type="button"
          onClick={send}
          disabled={sending || !draft.trim()}
          className="rounded-lg bg-blue-600 px-3 py-2 text-white disabled:opacity-40 hover:bg-blue-500 transition-colors"
          aria-label="Send message"
        >
          <Send size={18} />
        </button>
      </div>
    </aside>
  );
}
