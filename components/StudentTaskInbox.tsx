"use client";

import { useState } from "react";
import { HelpCircle, Users } from "lucide-react";
import Thread from "@/components/Thread";
import { approveSuggestion, declineSuggestion, postToThread } from "@/lib/data";
import { circleById } from "@/lib/constants";
import type { ActionDoc, CaseDoc } from "@/lib/types";

/** Reply box under a task's conversation. An answer clears "waiting on you" for that team. */
export function ReplyBox({ a, alias, compact = false }: { a: ActionDoc; alias: string; compact?: boolean }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mt-3 flex gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!text.trim()) return;
        setBusy(true);
        await postToThread(a, "student", a.waitingOnStudent ? "answer" : "note", alias, text.trim());
        setText("");
        setBusy(false);
      }}
    >
      <label className="sr-only" htmlFor={`r-${a.id}`}>
        Reply to {circleById(a.department)?.name}
      </label>
      <input
        id={`r-${a.id}`}
        className="field bg-white"
        placeholder={a.waitingOnStudent ? "Type your answer…" : compact ? "Write to this team…" : "Reply…"}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button className="btn-primary shrink-0" disabled={busy || !text.trim()}>
        {busy ? "Sending…" : "Send"}
      </button>
    </form>
  );
}

/** Things only the student can unblock: a team's question, or a team another team suggested. */
export default function StudentTaskInbox({ c, actions }: { c: CaseDoc; actions: ActionDoc[] }) {
  const questions = actions.filter((a) => a.waitingOnStudent && (a.status === "open" || a.status === "blocked"));
  const suggestions = actions.filter((a) => a.status === "suggested");
  const [busy, setBusy] = useState<string | null>(null);
  if (!questions.length && !suggestions.length) return null;

  return (
    <section className="mt-8 animate-fade-in" aria-labelledby="needs-you">
      <h2 id="needs-you" className="text-[20px] font-medium">
        Your teams need you
      </h2>
      <ul className="mt-4 space-y-3">
        {questions.map((a) => (
          <li key={a.id} className="border border-ink bg-lime/40 p-5">
            <p className="flex items-center gap-2 text-[13px] font-semibold">
              <HelpCircle className="h-4 w-4" aria-hidden /> {circleById(a.department)?.name} asked about &ldquo;{a.title}&rdquo;
            </p>
            <Thread actionId={a.id} viewer="student" />
            <ReplyBox a={a} alias={c.alias} />
          </li>
        ))}
        {suggestions.map((s) => {
          const team = circleById(s.department)!;
          return (
            <li key={s.id} className="border border-ink bg-white p-5">
              <p className="flex items-center gap-2 text-[13px] font-semibold">
                <Users className="h-4 w-4" aria-hidden /> {s.suggestedBy} suggests adding a team
              </p>
              <p className="mt-2 text-[17px] font-medium">
                {team.name}: {s.title}
              </p>
              <p className="mt-1 text-[14.5px] text-ink-soft">{s.reason}</p>
              <p className="mt-2 text-[12.5px] text-ink-faint">
                {team.access === "story" ? "This team would be able to read your story." : "This team would only get the task, never your story."}
                {team.needsIdentity && !c.revealed ? " It starts once you share your roll number." : ""}
              </p>
              <div className="mt-4 flex gap-2">
                <button
                  className="btn-primary"
                  disabled={!!busy}
                  onClick={async () => {
                    setBusy(s.id);
                    await approveSuggestion(c, s, actions);
                    setBusy(null);
                  }}
                >
                  {busy === s.id ? "Adding…" : "Add to my plan"}
                </button>
                <button
                  className="btn-ghost"
                  disabled={!!busy}
                  onClick={async () => {
                    setBusy(s.id);
                    await declineSuggestion(s);
                    setBusy(null);
                  }}
                >
                  No thanks
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
