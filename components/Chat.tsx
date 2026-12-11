"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import { sendMessage, useMessages } from "@/lib/data";
import { cx, formatDate } from "@/lib/helpers";

interface Props {
  caseId: string;
  me: "student" | "lead";
  myName: string;
  emptyHint: string;
  disabled?: boolean;
  disabledHint?: string;
  quickReplies?: string[];
}

export default function Chat({ caseId, me, myName, emptyHint, disabled, disabledHint, quickReplies }: Props) {
  const { items } = useMessages(caseId);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [items.length]);

  async function send(t: string) {
    t = t.trim();
    if (!t) return;
    setBusy(true);
    try {
      await sendMessage(caseId, me, myName, t);
      setText("");
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    send(text);
  }

  return (
    <div className="flex h-full min-h-[360px] flex-col">
      <div ref={scroller} className="max-h-[460px] flex-1 space-y-4 overflow-y-auto py-2 pr-1" aria-live="polite">
        {items.length === 0 && <p className="px-2 py-10 text-center text-[14px] text-ink-faint">{emptyHint}</p>}
        {items.map((m) => {
          const mine = m.from === me;
          return (
            <div key={m.id} className={cx("flex", mine ? "justify-end" : "justify-start")}>
              <div className="max-w-[82%]">
                <div className={cx("rounded-xl px-4 py-2.5 text-[14.5px] leading-relaxed", mine ? "rounded-br-sm bg-ink text-white" : "rounded-bl-sm bg-white text-ink")}>
                  {m.text}
                </div>
                <p className={cx("mt-1 text-[11.5px] text-ink-faint", mine && "text-right")}>
                  {mine ? "You" : m.senderName}, {formatDate(m.at, true)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
      {disabled ? (
        <p className="border-t border-line pt-4 text-[13.5px] text-ink-faint">{disabledHint}</p>
      ) : (
        <div className="border-t border-line pt-4">
          {quickReplies && quickReplies.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-2">
              {quickReplies.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setText(q)}
                  className="max-w-full truncate rounded-xl border border-line-strong bg-white px-3 py-1.5 text-left text-[12.5px] text-ink-soft hover:border-ink hover:text-ink"
                  title={q}
                >
                  {q.length > 48 ? q.slice(0, 46) + "…" : q}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={onSubmit} className="flex items-end gap-2">
            <label htmlFor={`msg-${caseId}`} className="sr-only">
              Message
            </label>
            <textarea
              id={`msg-${caseId}`}
              rows={1}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(text);
                }
              }}
              placeholder="Write a message"
              className="field max-h-32 min-h-[48px] resize-none bg-white"
            />
            <button type="submit" className="btn-primary h-[48px] w-[48px] shrink-0 rounded-full p-0" disabled={busy || !text.trim()} aria-label="Send message">
              <ArrowUp className="h-5 w-5" aria-hidden />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
