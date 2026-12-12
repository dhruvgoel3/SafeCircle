/**
 * SafeCircle planning model, shared by the AI route (server) and the app (client).
 *
 * The AI chooses WHICH departments and WHICH tasks from a fixed catalog, and explains why.
 * Dependencies and identity gates are deterministic rules in code, so they are predictable,
 * explainable to judges, and can't be broken by a model mistake.
 */
import type { DeptId, TagId } from "./constants";

export type Risk = "low" | "medium" | "high";

export type TaskKind =
  | "first_session"
  | "priority_session"
  | "confidential_inquiry"
  | "increase_checks"
  | "hold_penalty"
  | "condone_absences"
  | "extension"
  | "retest"
  | "room_change"
  | "quieter_room"
  | "fee_instalments"
  | "scholarship_help"
  | "medical_checkup"
  | "revaluation"
  | "resume_review"
  | "placement_support";

export interface CatalogTask {
  kind: TaskKind;
  dept: DeptId;
  title: string;
  /** Hours the department has before the task counts as overdue and escalates to a human. */
  slaHours: number;
}

export const CATALOG: CatalogTask[] = [
  { kind: "first_session", dept: "counselling", title: "Book a first counselling session", slaHours: 72 },
  { kind: "medical_checkup", dept: "counselling", title: "Medical check-up at the health center", slaHours: 24 },
  { kind: "priority_session", dept: "counselling", title: "Priority counselling session within 48 hours", slaHours: 24 },
  { kind: "confidential_inquiry", dept: "anti_ragging", title: "Start a confidential inquiry", slaHours: 48 },
  { kind: "increase_checks", dept: "anti_ragging", title: "Increase checks at the reported place and time", slaHours: 24 },
  { kind: "hold_penalty", dept: "attendance", title: "Hold attendance penalty while support is active", slaHours: 24 },
  { kind: "condone_absences", dept: "attendance", title: "Condone absences on the counsellor's note", slaHours: 72 },
  { kind: "extension", dept: "academics", title: "Give a 1-week extension on pending work", slaHours: 48 },
  { kind: "retest", dept: "academics", title: "Allow a re-test for missed internals", slaHours: 72 },
  { kind: "room_change", dept: "hostel", title: "Arrange a room change", slaHours: 24 },
  { kind: "quieter_room", dept: "hostel", title: "Move to a quieter floor", slaHours: 72 },
  { kind: "fee_instalments", dept: "accounts", title: "Set up a fee instalment plan", slaHours: 72 },
  { kind: "scholarship_help", dept: "accounts", title: "Help with a scholarship or financial aid application", slaHours: 72 },
  { kind: "revaluation", dept: "academics", title: "Process a revaluation request", slaHours: 72 },
  { kind: "resume_review", dept: "placement", title: "Review the student's resume", slaHours: 72 },
  { kind: "placement_support", dept: "placement", title: "Help with internships and job drives", slaHours: 72 },
];

export const catalogByKind = (k: string) => CATALOG.find((c) => c.kind === k);

/** Departments that touch official records only act once the student shares a roll number. */
export const IDENTITY_GATED: DeptId[] = ["attendance", "academics", "hostel", "accounts", "placement"];

/**
 * Dependency rules. Everything else runs in parallel.
 * Each rule: `kind` waits for any of `waitsFor` if that task is in the same plan.
 */
export const DEPENDENCY_RULES: { kind: TaskKind; waitsFor: TaskKind[]; why: string }[] = [
  {
    kind: "confidential_inquiry",
    waitsFor: ["room_change"],
    why: "The student is moved away from the people involved before anyone is questioned.",
  },
  {
    kind: "condone_absences",
    waitsFor: ["first_session", "priority_session"],
    why: "Absences are officially excused on the counsellor's note, after the first session.",
  },
];

export interface PlanTask {
  kind: TaskKind;
  note: string; // practical context for the department; never the story itself
}

export interface PlanDept {
  dept: DeptId;
  reason: string; // shown to the student: why this team is involved
  tasks: PlanTask[];
}

export interface Plan {
  summary: string; // for the student: how their story will be handled
  risk: Risk;
  riskReason: string;
  tags: TagId[];
  departments: PlanDept[];
  engine: "gemini" | "rules";
}

/* ---------------- Rule-based analyser (used when no AI key is set, or as a safety net) ---------------- */

const WORDS: Record<TagId, string[]> = {
  ragging: ["ragging", "ragged", "senior", "seniors", "bully", "bullied", "bullying", "harass", "humiliat", "forced me", "record it", "recorded"],
  attendance: ["attendance", "attend", "absent", "skip", "skipping", "skipped", "missed class", "missing class", "classes", "shortage", "detained", "bunk"],
  academics: ["marks", "exam", "grade", "assignment", "fail", "backlog", "study", "focus", "internal", "deadline", "lab record", "lab"],
  hostel: ["hostel", "room", "roommate", "warden", "mess", "block"],
  wellbeing: ["stress", "anxious", "anxiety", "sleep", "lonely", "alone", "sad", "panic", "overwhelm", "scared", "afraid", "crying", "depress", "tired", "fever", "sick", "hospital"],
  money: ["fees", "fee", "money", "scholarship", "loan", "afford", "pay"],
  career: ["internship", "placement", "resume", "job", "interview", "career"],
};

export const HIGH_RISK_WORDS = [
  "kill myself",
  "end my life",
  "suicide",
  "want to die",
  "hurt myself",
  "harm myself",
  "self harm",
  "self-harm",
  "not safe",
  "don't feel safe",
  "do not feel safe",
  "unsafe",
  "beat me",
  "threatened to",
  "attack",
  "knife",
];

/** Short words must match whole words ("fee" must not match "feel"); longer ones match as stems. */
function has(text: string, w: string) {
  if (w.length > 4 || w.includes(" ")) return text.includes(w);
  return new RegExp(`\\b${w}\\b`).test(text);
}

export function ruleBasedPlan(story: string): Plan {
  const t = story.toLowerCase().replace(/[’']/g, "'");
  const tags = (Object.keys(WORDS) as TagId[]).filter((k) => WORDS[k].some((w) => has(t, w)));
  const high = HIGH_RISK_WORDS.some((w) => has(t, w));
  const risk: Risk = high ? "high" : tags.includes("ragging") ? "medium" : "low";
  const deps: PlanDept[] = [];
  const add = (dept: DeptId, reason: string, tasks: PlanTask[]) => deps.push({ dept, reason, tasks });

  add(
    "counselling",
    high
      ? "What you described sounds serious and you shouldn't carry it alone. A counsellor will see you as a priority."
      : "Talking it through with a counsellor helps with the stress underneath everything else.",
    [{ kind: high ? "priority_session" : "first_session", note: "Student would like support soon." }]
  );
  if (tags.includes("ragging"))
    add("anti_ragging", "You described being targeted by seniors. The committee can stop it and never reveals who reported.", [
      { kind: "confidential_inquiry", note: "Reporter must remain anonymous." },
    ]);
  if (tags.includes("hostel") && (tags.includes("ragging") || high))
    add("hostel", "You don't feel safe where you live. The warden can move you quickly.", [{ kind: "room_change", note: "As soon as possible." }]);
  if (tags.includes("attendance"))
    add("attendance", "Your attendance dropped because of what's happening, so a penalty would be unfair right now.", [
      { kind: "hold_penalty", note: "Support case active." },
      ...(tags.includes("wellbeing") || tags.includes("ragging") ? [{ kind: "condone_absences" as TaskKind, note: "Pending counsellor's note." }] : []),
    ]);
  if (tags.includes("academics"))
    add("academics", "You've fallen behind on coursework. Your tutor can give you breathing room.", [{ kind: "extension", note: "Confirm the new date with the student." }]);
  if (tags.includes("money")) add("accounts", "Money worries make everything harder. Accounts can split fees or help with a scholarship.", [{ kind: "fee_instalments", note: "Student mentioned fees." }]);
  if (tags.includes("career")) add("placement", "The placement cell can help with your resume and internships.", [{ kind: "resume_review", note: "" }]);
  if (/(fever|sick|injur|hospital|bleed|faint)/.test(t)) add("counselling", "Your health comes first. The health center can see you quickly.", [{ kind: "medical_checkup", note: "" }]);

  const names = deps.map((d) => d.dept.replace("_", "-"));
  return {
    summary: high
      ? "Thank you for telling us. This sounds urgent, so a human wellbeing lead has been alerted right away, alongside the plan below. You are not on your own with this."
      : `We read your story once and turned it into ${deps.reduce((s, d) => s + d.tasks.length, 0)} tasks across ${names.length} team${names.length > 1 ? "s" : ""}. Teams that don't depend on each other start straight away.`,
    risk,
    riskReason: high ? "The story mentions immediate danger or harm." : risk === "medium" ? "Ongoing ragging or harassment." : "No immediate danger described.",
    tags: tags.length ? tags : ["wellbeing"],
    departments: deps,
    engine: "rules",
  };
}

/** Keep only valid catalog tasks and departments; merge duplicates. Applied to every AI answer. */
export function sanitizePlan(p: any, fallback: Plan): Plan {
  const validDepts: DeptId[] = ["counselling", "anti_ragging", "attendance", "academics", "hostel", "accounts", "placement"];
  const validTags: TagId[] = ["ragging", "attendance", "academics", "hostel", "wellbeing", "money", "career"];
  const departments: PlanDept[] = [];
  for (const d of Array.isArray(p?.departments) ? p.departments : []) {
    if (!validDepts.includes(d?.dept)) continue;
    const tasks: PlanTask[] = (Array.isArray(d.tasks) ? d.tasks : [])
      .filter((x: any) => catalogByKind(x?.kind)?.dept === d.dept)
      .map((x: any) => ({ kind: x.kind, note: String(x.note ?? "").slice(0, 200) }));
    if (!tasks.length) continue;
    const existing = departments.find((x) => x.dept === d.dept);
    if (existing) existing.tasks.push(...tasks.filter((t) => !existing.tasks.some((e) => e.kind === t.kind)));
    else departments.push({ dept: d.dept, reason: String(d.reason ?? "").slice(0, 300), tasks });
  }
  const risk: Risk = ["low", "medium", "high"].includes(p?.risk) ? p.risk : fallback.risk;
  return {
    summary: String(p?.summary ?? fallback.summary).slice(0, 600),
    // Safety net: if the rules see danger, the case is high risk whatever the model said.
    risk: fallback.risk === "high" ? "high" : risk,
    riskReason: String(p?.riskReason ?? fallback.riskReason).slice(0, 200),
    tags: (() => {
      const t = (Array.isArray(p?.tags) ? p.tags : []).filter((x: any) => validTags.includes(x)).slice(0, 6);
      return t.length ? t : fallback.tags;
    })(),
    departments: departments.length ? departments : fallback.departments,
    engine: "gemini",
  };
}

/* ---------------- What the student sees before confirming ---------------- */

export type Preview = { state: "now" } | { state: "waits"; on: string; why: string } | { state: "identity" };

/** How each task will start, given which teams the student keeps and whether their identity is shared. */
export function previewTask(plan: Plan, kind: TaskKind, dept: string, kept: Set<string>, identityShared: boolean): Preview {
  if (IDENTITY_GATED.includes(dept as DeptId) && !identityShared) return { state: "identity" };
  const rule = DEPENDENCY_RULES.find((r) => r.kind === kind);
  if (rule) {
    for (const d of plan.departments) {
      if (!kept.has(d.dept)) continue;
      // Never wait on a task that is itself waiting for the student's identity.
      if (IDENTITY_GATED.includes(d.dept) && !identityShared) continue;
      const t = d.tasks.find((x) => rule.waitsFor.includes(x.kind));
      if (t) return { state: "waits", on: catalogByKind(t.kind)!.title, why: rule.why };
    }
  }
  return { state: "now" };
}

/** Teams whose removal deserves a gentle warning, with the reason. */
export function removalWarning(plan: Plan, dept: string): string | null {
  if (dept === "counselling" && plan.risk !== "low") return "Your story suggests you could really use someone to talk to. Counselling is confidential.";
  if (dept === "anti_ragging" && plan.tags.includes("ragging")) return "Without the committee, nobody can stop the ragging. They never reveal who reported.";
  if (dept === "hostel" && plan.risk === "high") return "You said you don't feel safe where you live. Without the warden, you can't be moved quickly.";
  return null;
}

/** Starting text for the note a department leaves the student when it finishes a task. */
export const OUTCOME_TEMPLATES: Record<TaskKind, string> = {
  first_session: "Your first session is booked for [day], [time] at the counselling centre, room [room]. Just come as you are.",
  priority_session: "You're booked for a priority session on [day] at [time]. If anything changes before then, reply here.",
  confidential_inquiry: "The inquiry has started. Your name has not been shared with anyone, including the people involved.",
  increase_checks: "Extra checks are now in place at the place and time you described, starting tonight.",
  hold_penalty: "Your attendance penalty is on hold until your support case is closed. Nothing will show on your record.",
  condone_absences: "Your absences from [date] to [date] are condoned on the counsellor's note. Your attendance is now [x]%.",
  extension: "Your new deadline for pending work is [date]. No marks will be deducted.",
  retest: "Your re-test is on [date] at [time], [room]. Same syllabus as the original.",
  room_change: "You've been moved to room [room] from today. Your old keys will be collected by the warden, not you.",
  quieter_room: "You're moving to a quieter floor: room [room], from [date].",
  scholarship_help: "Your scholarship application is submitted. Expected decision by [date].",
  medical_checkup: "Your check-up is on [day] at [time] at the health center.",
  revaluation: "Your revaluation for [subject] is registered. Results by [date].",
  resume_review: "Your resume review is on [day] at [time]. Bring a printed copy.",
  placement_support: "You are registered for [drive/internship]. Next step: [step] on [date].",
  fee_instalments: "Accounts agreed to split your fees into [n] instalments. The first is due on [date].",
};
