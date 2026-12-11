"use client";

import { useEffect, useState } from "react";
import { BookOpen, Check } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { logAccess, markActionDone, readStory, useDeptActions } from "@/lib/data";
import { circleById } from "@/lib/constants";
import { Badge, Empty, Spinner, Stat } from "@/components/ui";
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
  const times = done
    .map((a) => (toDate(a.doneAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0))
    .filter((x) => x > 0);
  const avg = times.length ? times.reduce((s, x) => s + x, 0) / times.length / 3600e3 : null;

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
    <div className="mx-auto max-w-5xl">
      <RoleIntro
        id={`dept-${profile?.department}`}
        role="Department"
        title={member?.access === "story" ? "You act on tasks, and may read a story the student chose to share with you." : "You act on tasks. You never see why: that stays private."}
        steps={
          member?.access === "story"
            ? ["A Circle Lead sends your team an action card.", "If the student allowed it, open their story so they needn't repeat it. They see that you did.", "Do the task and press Mark done. The student's tracker updates instantly."]
            : ["A Circle Lead sends your team an action card.", "It shows the student's name, roll number and the task. Nothing else.", "Do the task and press Mark done. The student's tracker updates instantly."]
        }
      />

      <header>
        <p className="eyebrow">{profile?.name}</p>
        <h1 className="mt-2 text-[44px] sm:text-[52px]">{member?.name ?? "Department"}</h1>
        <p className="mt-2 max-w-[60ch] text-[15px] text-ink-soft">
          {member?.access === "story"
            ? "You'll see a student's story only when they have placed you in their circle."
            : "You receive tasks only. Students' stories stay private, by design."}
        </p>
      </header>

      <dl className="mt-8 grid grid-cols-3 gap-px bg-line">
        <Stat label="To do" value={open.length} />
        <Stat label="Completed" value={done.length} />
        <Stat label="Average time to done" value={avg === null ? "–" : avg < 1 ? `${Math.round(avg * 60)} min` : `${avg.toFixed(1)} h`} />
      </dl>

      <div className="mt-10 flex gap-2" role="tablist">
        {(["open", "done"] as const).map((v) => (
          <button
            key={v}
            role="tab"
            aria-selected={view === v}
            onClick={() => setView(v)}
            className={cx(
              "rounded-xl border px-4 py-2 text-[14px] font-medium tracking-airy",
              view === v ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink-soft hover:border-ink"
            )}
          >
            {v === "open" ? "To do" : "Done"} <span className={view === v ? "text-lime" : "text-ink-faint"}>{v === "open" ? open.length : done.length}</span>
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
          <ul className="space-y-px bg-line">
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
    <li className="bg-paper p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold tracking-airy text-ink-soft">{a.studentLabel}</p>
          <h2 className="mt-1.5 text-[22px] font-light leading-snug">{a.title}</h2>
          {a.note && <p className="mt-2 max-w-[62ch] text-[14.5px] text-ink-soft">{a.note}</p>}
          <p className="mt-3 text-[13px] text-ink-faint">
            From {a.createdBy}, sent {formatDate(a.createdAt)}. Review by {a.reviewDate}.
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
        <div className="mt-5 border-t border-line pt-4">
          {story === null ? (
            <button onClick={openStory} className="link inline-flex items-center gap-2 text-[14px]">
              <BookOpen className="h-4 w-4" aria-hidden /> Read the story shared with your team
            </button>
          ) : (
            <div className="bg-white p-5">
              <p className="text-[12.5px] font-semibold tracking-airy text-ink-soft">Shared with your team by the student. This view was logged for them.</p>
              <p className="mt-2 whitespace-pre-wrap text-[17px] font-light leading-relaxed">{story}</p>
            </div>
          )}
          {storyError && <p className="mt-2 text-[13.5px] text-ink-faint">{storyError}</p>}
        </div>
      )}
    </li>
  );
}
