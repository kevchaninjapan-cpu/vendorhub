"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { sendMessage, markRead } from "@/lib/messages/actions";
import type { Thread } from "@/lib/viewings/request-schema";
import { formatNzDate, formatNzTime } from "@/lib/viewings/time";

export default function MessageThread({
  thread,
  viewerId,
  otherLabel,
  defaultOpen = false,
}: {
  thread: Thread;
  viewerId: string;
  otherLabel: string;
  defaultOpen?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(defaultOpen || thread.unread > 0);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const marked = useRef(false);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (open && thread.unread > 0 && !marked.current) {
      marked.current = true;
      void markRead(thread.id).then(() => router.refresh());
    }
  }, [open, thread.unread, thread.id, router]);

  // Keep the newest message in view
  useEffect(() => {
    if (open && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [open, thread.messages.length]);

  async function handleSend(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    setBusy(true);
    setError(null);
    const res = await sendMessage(thread.id, text);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? "Couldn't send the message.");
      return;
    }
    setBody("");
    router.refresh();
  }

  const textCount = thread.messages.filter((m) => m.kind === "text").length;

  return (
    <div className="mt-5 overflow-hidden rounded-2xl bg-surface shadow-sm ring-1 ring-inset ring-slate-200/70">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-5 py-4 text-left font-bold text-slate-900 transition hover:bg-slate-50"
      >
        <span className="flex items-center gap-2">
          <span aria-hidden="true">💬</span>
          Messages{textCount > 0 ? ` (${textCount})` : ""}
        </span>
        {thread.unread > 0 ? (
          <span className="rounded-full bg-sunday-peach px-2.5 py-1 text-xs font-bold text-sunday-ink">
            {thread.unread} new
          </span>
        ) : (
          <span className="text-xs font-semibold text-slate-400">{open ? "Hide" : "Show"}</span>
        )}
      </button>

      {open ? (
        <div className="border-t border-slate-200/70 p-5">
          {thread.messages.length === 0 ? (
            <p className="text-sm text-slate-500">No messages yet. Say hello below.</p>
          ) : (
            <ul ref={listRef} className="max-h-[28rem] space-y-3 overflow-y-auto pr-1">
              {thread.messages.map((m) => {
                if (m.kind === "system") {
                  return (
                    <li key={m.id} className="flex justify-center">
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-center text-xs text-slate-500">
                        {m.body} · {formatNzTime(m.created_at)}, {formatNzDate(m.created_at)}
                      </span>
                    </li>
                  );
                }
                const mine = m.sender_id === viewerId;
                return (
                  <li key={m.id} className={"flex " + (mine ? "justify-end" : "justify-start")}>
                    <div className="max-w-[85%]">
                      <p className={"mb-1 text-xs font-semibold text-slate-500 " + (mine ? "text-right" : "")}>
                        {mine ? "You" : otherLabel} · {formatNzTime(m.created_at)}, {formatNzDate(m.created_at)}
                      </p>
                      <p
                        className={
                          "whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed " +
                          (mine
                            ? "rounded-br-md bg-sunday-purple text-white"
                            : "rounded-bl-md bg-slate-100 text-slate-800")
                        }
                      >
                        {m.body}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <form onSubmit={handleSend} className="mt-4 space-y-3">
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={2000}
              rows={3}
              aria-label="Write a message"
              placeholder="Write a message"
              className="w-full resize-y rounded-xl border border-slate-200 bg-surface px-4 py-3 text-sm shadow-sm transition placeholder:text-slate-400 hover:border-slate-300 focus:border-sunday-purple focus:outline-none focus:ring-4 focus:ring-sunday-purple/15"
            />
            {error ? <p className="text-sm font-semibold text-red-600">{error}</p> : null}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={busy || !body.trim()}
                className="inline-flex h-10 items-center rounded-full bg-sunday-purple px-6 text-sm font-bold text-white shadow-md transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? "Sending…" : "Send"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
