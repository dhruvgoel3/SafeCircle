"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { SendHorizontal } from "lucide-react";
import { sendMessage, useMessages } from "@/lib/data";
import { cx, formatDate } from "@/lib/helpers";

interface Props {
  caseId: string;
  me: "student" | "lead";
  myName: string;
  emptyHint: string;
  disabled?: boolean;
  disabledHint?: string;
}

export default function Chat({ caseId, me, myName, emptyHint, disabled, disabledHint }: Props) {
  const { items } = useMessages(caseId);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [items.length]);

  async function onSend(e: FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setBusy(true);
    try {
      await sendMessage(caseId, me, myName, t);
      setText("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full min-h-[320px] flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto px-1 py-2" aria-live="polite">
        {items.length === 0 && <p className="px-2 py-8 text-center text-[14px] text-ink-faint">{emptyHint}</p>}
        {items.map((m) => {
          const mine = m.from === me;
          return (
            <div key={m.id} className={cx("flex", mine ? "justify-end" : "justify-start")}>
              <div className={cx("max-w-[80%]")}>
                <div
                  className={cx(
                    "rounded-lg px-3.5 py-2 text-[14px] leading-relaxed",
                    mine ? "rounded-br-sm bg-haven text-white" : "rounded-bl-sm border border-line bg-mist text-ink"
                  )}
                >
                  {m.text}
                </div>
                <p className={cx("mt-1 text-[11.5px] text-ink-faint", mine && "text-right")}>
                  {mine ? "You" : m.senderName} · {formatDate(m.at, true)}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      {disabled ? (
        <p className="border-t border-line px-2 pt-3 text-[13px] text-ink-faint">{disabledHint}</p>
      ) : (
        <form onSubmit={onSend} className="flex items-end gap-2 border-t border-line pt-3">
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
                onSend(e as any);
              }
            }}
            placeholder="Write a message"
            className="field max-h-32 min-h-[44px] resize-none"
          />
          <button type="submit" className="btn-primary h-[44px] px-3.5" disabled={busy || !text.trim()} aria-label="Send message">
            <SendHorizontal className="h-4 w-4" aria-hidden />
          </button>
        </form>
      )}
    </div>
  );
}
