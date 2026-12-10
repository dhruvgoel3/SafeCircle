"use client";

import { useEffect, useState } from "react";
import { BookOpen, Check, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { logAccess, markActionDone, readStory, useDeptActions } from "@/lib/data";
import { circleById } from "@/lib/constants";
import { Badge, Empty, Spinner } from "@/components/ui";
import RoleIntro from "@/components/RoleIntro";
import { cx, formatDate, toDate } from "@/lib/helpers";
import type { ActionDoc } from "@/lib/types";

export default function DeptHome() {
  const { profile } = useAuth();
  const member = circleById(profile?.department ?? "");
  const { items, loading, error } = useDeptActions(profile?.department);
  const [view, setView] = useState<"open" | "done">("open");

  const open = items.filter((a) => a.status === "open").sort((a, b) => (toDate(a.createdAt)?.getTime() ?? 0) - (toDate(b.createdAt)?.getTime() ?? 0));
  const done = items.filter((a) => a.status === "done").sort((a, b) => (toDate(b.doneAt)?.getTime() ?? 0) - (toDate(a.doneAt)?.getTime() ?? 0));
  const list = view === "open" ? open : done;

  // Each newly seen task is logged once, so the student knows their task reached this team.
  useEffect(() => {
    if (!profile) return;
    open.forEach((a) => {
      const key = `seen-${a.id}-${profile.uid}`;
      if (typeof window !== "undefined" && !sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1");
        logAccess({ caseId: a.caseId, studentUid: a.studentUid, actor: profile, what: `received the task “${a.title}”` });
      }
    });
  }, [open.length, profile]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="mx-auto max-w-4xl">
      <RoleIntro
        id={`dept-${profile?.department}`}
        role="Department"
        title={member?.access === "story" ? "You act on tasks, and may read a story the student shared with you." : "You act on tasks. You never see why: that stays private."}
        steps={
          member?.access === "story"
            ? ["A Circle Lead sends your team an action card.", "If the student allowed it, open their story so they needn't repeat it. They see that you did.", "Do the task and press Mark done. The student's tracker updates instantly."]
            : ["A Circle Lead sends your team an action card.", "It shows the student's name, roll number and the task. Nothing else.", "Do the task and press Mark done. The student's tracker updates instantly."]
        }
      />
      <h1 className="text-[30px] font-semibold">{member?.name ?? "Department"}</h1>
      <p className="mt-1 flex items-center gap-2 text-ink-soft">
        <ShieldCheck className="h-4 w-4 text-haven" aria-hidden />
        {member?.access === "story"
          ? "You'll see a student's story only when they have placed you in their circle."
          : "You receive tasks only. Students' stories stay private, by design."}
      </p>

      <div className="mt-6 flex gap-1.5" role="tablist">
        {(["open", "done"] as const).map((v) => (
          <button
            key={v}
            role="tab"
            aria-selected={view === v}
            onClick={() => setView(v)}
            className={cx(
              "rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold",
              view === v ? "border-ink bg-ink text-white" : "border-line-strong bg-paper text-ink-soft"
            )}
          >
            {v === "open" ? "To do" : "Done"} <span className={view === v ? "text-white/60" : "text-ink-faint"}>{v === "open" ? open.length : done.length}</span>
          </button>
        ))}
      </div>

      <div className="mt-5">
        {loading ? (
          <Spinner />
        ) : error ? (
          <p className="text-alarm">{error}</p>
        ) : list.length === 0 ? (
          <Empty
            title={view === "open" ? "No tasks waiting" : "Nothing completed yet"}
            body={view === "open" ? "When a Circle Lead sends your team a task, it appears here." : "Tasks you mark as done will be listed here."}
          />
        ) : (
          <ul className="space-y-3">
            {list.map((a) => (
              <TaskCard key={a.id} a={a} canReadStory={member?.access === "story"} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function TaskCard({ a, canReadStory }: { a: ActionDoc; canReadStory: boolean }) {
  const { profile } = useAuth();
  const [busy, setBusy] = useState(false);
  const [story, setStory] = useState<string | null>(null);
  const [storyError, setStoryError] = useState("");

  async function done() {
    if (!profile) return;
    setBusy(true);
    await markActionDone(a.id, profile.name ?? "Department");
    await logAccess({ caseId: a.caseId, studentUid: a.studentUid, actor: profile, what: `completed “${a.title}”` });
    setBusy(false);
  }

  async function openStory() {
    if (!profile) return;
    setStoryError("");
    try {
      const s = await readStory(a.caseId);
      setStory(s);
      logAccess({ caseId: a.caseId, studentUid: a.studentUid, actor: profile, what: "read your story" });
    } catch {
      setStoryError("The student hasn't shared their story with your team.");
    }
  }

  return (
    <li className={cx("panel p-5", a.status === "done" && "bg-paper/70")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-ink-faint">{a.studentLabel}</p>
          <h2 className="mt-0.5 text-[18px] font-semibold leading-snug">{a.title}</h2>
          {a.note && <p className="mt-1.5 text-[14px] text-ink-soft">{a.note}</p>}
          <p className="mt-2 text-[13px] text-ink-faint">
            From {a.createdBy} · sent {formatDate(a.createdAt)} · review by {a.reviewDate}
          </p>
        </div>
        {a.status === "done" ? (
          <Badge tone="good">Done {formatDate(a.doneAt)}</Badge>
        ) : (
          <button className="btn-primary" onClick={done} disabled={busy}>
            <Check className="h-4 w-4" aria-hidden /> {busy ? "Saving…" : "Mark done"}
          </button>
        )}
      </div>

      {canReadStory && (
        <div className="mt-4 border-t border-line pt-3">
          {story === null ? (
            <button onClick={openStory} className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-amber hover:underline">
              <BookOpen className="h-4 w-4" aria-hidden /> Read the story shared with your team
            </button>
          ) : (
            <div className="rounded bg-amber-soft/60 p-4">
              <p className="text-[12.5px] font-semibold text-amber">Shared with your team by the student. This view was logged.</p>
              <p className="mt-1.5 whitespace-pre-wrap text-[14.5px] leading-relaxed">{story}</p>
            </div>
          )}
          {storyError && <p className="mt-2 text-[13px] text-ink-faint">{storyError}</p>}
        </div>
      )}
    </li>
  );
}
