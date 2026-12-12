"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, BookOpen } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useDeptData } from "@/lib/dept-context";
import { logAccess, readStory } from "@/lib/data";
import { circleById } from "@/lib/constants";
import { TaskCard } from "@/components/DeptTasks";
import { ProgressBar, progressOf } from "@/components/ViewProgress";
import { cx } from "@/lib/helpers";

/** Story overview: everything this department may know about one story. */
export default function StoryOverview() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { profile } = useAuth();
  const { tasks, progress } = useDeptData();
  const p = progress.find((x) => x.id === id);
  const mine = tasks.filter((a) => a.caseId === id);
  const canRead = circleById(profile?.department ?? "")?.access === "story";
  const [story, setStory] = useState<string | null>(null);
  const [err, setErr] = useState("");
  return (
    <div>
      <button onClick={() => router.back()} className="inline-flex items-center gap-1.5 text-[14px] font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back
      </button>
      <h1 className="mt-6 text-[40px] font-light">Story {p?.code ?? ""}</h1>
      <p className="mt-1 text-[14.5px] text-ink-soft">{mine[0]?.studentLabel.includes("sealed") ? "Anonymous student" : mine[0]?.studentLabel}</p>
      <div className="mt-5">
        <ProgressBar p={p} />
      </div>
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {canRead && (
            <section className="bg-paper p-6">
              {story === null ? (
                <button
                  className="link inline-flex items-center gap-2"
                  onClick={async () => {
                    try {
                      setStory(await readStory(id));
                      if (profile && mine[0]) logAccess({ caseId: id, studentUid: mine[0].studentUid, actor: profile, what: "read your story" });
                    } catch {
                      setErr("The student hasn't shared their story with your team.");
                    }
                  }}
                >
                  <BookOpen className="h-4 w-4" aria-hidden /> Read the story (the student will see you did)
                </button>
              ) : (
                <p className="whitespace-pre-wrap text-[17px] font-light leading-relaxed">{story}</p>
              )}
              {err && <p className="mt-2 text-[13.5px] text-ink-faint">{err}</p>}
            </section>
          )}
          <ul className="space-y-3">
            {mine.map((a) => (
              <TaskCard key={a.id} a={a} canReadStory={false} p={p} high={p?.priority === "high"} />
            ))}
          </ul>
        </div>
        <aside className="bg-paper p-6">
          <h2 className="text-[16px] font-semibold">All departments on this story</h2>
          <ul className="mt-3 divide-y divide-line">
            {progressOf(p).items.map((i, k) => (
              <li key={k} className="py-2.5 text-[13.5px]">
                <span className={cx("block text-[12px] font-semibold", i.dept === profile?.department ? "text-ink" : "text-ink-faint")}>{circleById(i.dept)?.name}</span>
                {i.title} · <span className="font-semibold">{i.status.replace("_", " ")}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
