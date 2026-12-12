"use client";

import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  Query,
} from "firebase/firestore";
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  linkWithCredential,
  signInAnonymously,
  signInWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import { auth, db } from "./firebase";
import { writeBatch, arrayUnion, Timestamp } from "firebase/firestore";
import { CATALOG, catalogByKind, DEPENDENCY_RULES, IDENTITY_GATED, Plan, TaskKind } from "./plan";
import { circleById } from "./constants";
import { makeAlias, makeCode } from "./helpers";
import type { ActionDoc, CaseDoc, CheckinDoc, Consent, Identity, LogDoc, MessageDoc, Profile, ThreadItem } from "./types";
import type { DeptId, TagId } from "./constants";

/* ---------- Accounts ---------- */

async function ensureStudentProfile(uid: string) {
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, { role: "student", alias: makeAlias(), createdAt: serverTimestamp() });
  }
}

export async function startAnonymous() {
  const cred = await signInAnonymously(auth);
  await ensureStudentProfile(cred.user.uid);
}

export async function signUpStudent(email: string, password: string, who?: { name: string; roll: string; program: string }) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await ensureStudentProfile(cred.user.uid);
  if (who) await updateDoc(doc(db, "users", cred.user.uid), { name: who.name, roll: who.roll, program: who.program, verified: true });
}

export async function saveStudentDetails(uid: string, who: { name: string; roll: string; program: string }) {
  await updateDoc(doc(db, "users", uid), { name: who.name, roll: who.roll, program: who.program });
}

export async function signIn(email: string, password: string) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  const snap = await getDoc(doc(db, "users", cred.user.uid));
  return snap.exists() ? (snap.data().role as string) : "student";
}

/** Anonymous students can attach an email later so they never lose access. Same account, same cases. */
export async function secureWithEmail(email: string, password: string) {
  if (!auth.currentUser) throw new Error("Not signed in");
  await linkWithCredential(auth.currentUser, EmailAuthProvider.credential(email, password));
}

export async function joinStaff(input: {
  name: string;
  email: string;
  password: string;
  role: "lead" | "dept";
  department?: DeptId;
  code: string;
}) {
  const cred = await createUserWithEmailAndPassword(auth, input.email, input.password);
  await updateProfile(cred.user, { displayName: input.name });
  try {
    await setDoc(doc(db, "users", cred.user.uid), {
      role: input.role,
      name: input.name,
      department: input.role === "dept" ? input.department : null,
      staffCode: input.code, // compared by firestore.rules with the hidden config/staff document
      createdAt: serverTimestamp(),
    });
  } catch (e) {
    // Wrong staff code: remove the half-created login so the email can be reused.
    await cred.user.delete().catch(() => {});
    throw new Error("That staff access code is not valid.");
  }
}

/* ---------- Cases ---------- */

export async function updateConsent(caseId: string, consent: Consent) {
  await updateDoc(doc(db, "cases", caseId), { consent, updatedAt: serverTimestamp() });
}

export async function revealIdentity(caseId: string, identity: Identity) {
  await updateDoc(doc(db, "cases", caseId), { revealed: true, identity, updatedAt: serverTimestamp() });
}

export async function takeCase(caseId: string, lead: Profile) {
  await updateDoc(doc(db, "cases", caseId), {
    leadUid: lead.uid,
    leadName: lead.name ?? "Wellbeing lead",
    status: "active",
    firstContactAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

/* ---------- Daily check-ins ---------- */

export function todayKey(d = new Date()) {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export async function saveCheckin(uid: string, mood: number, note = "") {
  await setDoc(doc(db, "users", uid, "checkins", todayKey()), { mood, note, at: serverTimestamp() });
}

export const useCheckins = (uid?: string) =>
  useLive<CheckinDoc>(() => (uid ? query(collection(db, "users", uid, "checkins"), orderBy("at", "desc")) : null), [uid]);

export async function setCaseStatus(caseId: string, status: "active" | "resolved") {
  await updateDoc(doc(db, "cases", caseId), { status, updatedAt: serverTimestamp() });
}

/** The story, with anything the student added later appended in order. */
export async function readStory(caseId: string, withAdditions = true) {
  const snap = await getDoc(doc(db, "cases", caseId, "private", "story"));
  if (!snap.exists()) return "";
  const d = snap.data();
  if (!withAdditions || !d.additions?.length) return d.text as string;
  const adds = (d.additions as { text: string; at: any }[])
    .map((a) => `Added later (${a.at?.toDate ? a.at.toDate().toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "later"}): ${a.text}`)
    .join("\n\n");
  return `${d.text}\n\n${adds}`;
}

/* ---------- Conversation ---------- */

export async function sendMessage(caseId: string, from: "student" | "lead", senderName: string, text: string) {
  await addDoc(collection(db, "cases", caseId, "messages"), { from, senderName, text, at: serverTimestamp() });
  await updateDoc(doc(db, "cases", caseId), { updatedAt: serverTimestamp() });
}

/* ---------- Action cards ---------- */

export async function createAction(c: CaseDoc, input: { department: DeptId; title: string; note: string; reviewDate: string; by: string }) {
  const studentLabel = c.revealed && c.identity ? `${c.identity.name} · Roll ${c.identity.roll}` : `Case ${c.code} (identity sealed)`;
  await addDoc(collection(db, "actions"), {
    caseId: c.id,
    studentUid: c.studentUid,
    department: input.department,
    title: input.title,
    note: input.note,
    reviewDate: input.reviewDate,
    status: "open",
    studentLabel,
    createdBy: input.by,
    createdAt: serverTimestamp(),
  });
  await updateDoc(doc(db, "cases", c.id), { updatedAt: serverTimestamp(), status: "active" });
}

export async function markActionDone(actionId: string, by: string) {
  await updateDoc(doc(db, "actions", actionId), { status: "done", doneAt: serverTimestamp(), doneBy: by });
}

/* ---------- Access log ---------- */

export async function logAccess(input: { caseId: string; studentUid: string; actor: Profile; what: string }) {
  try {
    await addDoc(collection(db, "accessLog"), {
      caseId: input.caseId,
      studentUid: input.studentUid,
      actorUid: input.actor.uid,
      actorName: input.actor.name ?? "Staff",
      actorRole: input.actor.role === "lead" ? "Wellbeing lead" : input.actor.department ?? "Department",
      what: input.what,
      at: serverTimestamp(),
    });
  } catch {
    /* logging must never block the work */
  }
}

/* ---------- Live hooks ---------- */

function useLive<T>(makeQuery: () => Query | null, deps: any[]) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const q = makeQuery();
    if (!q) {
      setLoading(false);
      return;
    }
    setLoading(true);
    return onSnapshot(
      q,
      (snap) => {
        setItems(snap.docs.map((d) => ({ id: d.id, ...(d.data({ serverTimestamps: "estimate" }) as any) })));
        setLoading(false);
      },
      (e) => {
        setError(e.message);
        setLoading(false);
      }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { items, loading, error };
}

export function useLiveDoc<T>(path: string[] | null) {
  const [item, setItem] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const key = path?.join("/");
  useEffect(() => {
    if (!path) return;
    return onSnapshot(
      doc(db, path[0], ...path.slice(1)),
      (snap) => {
        setItem(snap.exists() ? ({ id: snap.id, ...(snap.data({ serverTimestamps: "estimate" }) as any) } as T) : null);
        setLoading(false);
      },
      () => setLoading(false)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return { item, loading };
}

export const useMyCases = (uid?: string) =>
  useLive<CaseDoc>(() => (uid ? query(collection(db, "cases"), where("studentUid", "==", uid)) : null), [uid]);

export const useAllCases = (enabled: boolean) =>
  useLive<CaseDoc>(() => (enabled ? query(collection(db, "cases"), orderBy("updatedAt", "desc")) : null), [enabled]);

export const useCaseActionsForStudent = (caseId?: string, uid?: string) =>
  useLive<ActionDoc>(
    () => (caseId && uid ? query(collection(db, "actions"), where("studentUid", "==", uid), where("caseId", "==", caseId)) : null),
    [caseId, uid]
  );

export const useCaseActionsForLead = (caseId?: string, enabled?: boolean) =>
  useLive<ActionDoc>(() => (caseId && enabled ? query(collection(db, "actions"), where("caseId", "==", caseId)) : null), [caseId, enabled]);

export const useMyActions = (uid?: string) =>
  useLive<ActionDoc>(() => (uid ? query(collection(db, "actions"), where("studentUid", "==", uid)) : null), [uid]);

export const useAllActions = (enabled: boolean) =>
  useLive<ActionDoc>(() => (enabled ? query(collection(db, "actions")) : null), [enabled]);

export const useDeptActions = (department?: string) =>
  useLive<ActionDoc>(() => (department ? query(collection(db, "actions"), where("department", "==", department)) : null), [department]);

export const useMessages = (caseId?: string) =>
  useLive<MessageDoc>(() => (caseId ? query(collection(db, "cases", caseId, "messages"), orderBy("at", "asc")) : null), [caseId]);

export const useLogsForStudent = (caseId?: string, uid?: string) =>
  useLive<LogDoc>(
    () => (caseId && uid ? query(collection(db, "accessLog"), where("studentUid", "==", uid), where("caseId", "==", caseId)) : null),
    [caseId, uid]
  );

export const useLogsForLead = (caseId?: string, enabled?: boolean) =>
  useLive<LogDoc>(() => (caseId && enabled ? query(collection(db, "accessLog"), where("caseId", "==", caseId)) : null), [caseId, enabled]);

/* ---------- Unread messages (per device) ---------- */

const SEEN_EVENT = "sc-seen";

export function markSeen(caseId: string) {
  try {
    localStorage.setItem(`seen-msgs-${caseId}`, String(Date.now()));
    window.dispatchEvent(new Event(SEEN_EVENT));
  } catch {}
}

function lastSeen(caseId: string) {
  try {
    return Number(localStorage.getItem(`seen-msgs-${caseId}`) ?? 0);
  } catch {
    return 0;
  }
}

export interface InboxEntry {
  caseId: string;
  last?: MessageDoc;
  unread: number;
  count: number;
}

/** Live last-message + unread count for each case, from the point of view of `me`. */
export function useInbox(caseIds: string[], me: "student" | "lead") {
  const [msgs, setMsgs] = useState<Record<string, MessageDoc[]>>({});
  const [tick, setTick] = useState(0);
  const key = caseIds.join(",");

  useEffect(() => {
    const unsubs = caseIds.map((id) =>
      onSnapshot(query(collection(db, "cases", id, "messages"), orderBy("at", "asc")), (snap) =>
        setMsgs((m) => ({ ...m, [id]: snap.docs.map((d) => ({ id: d.id, ...(d.data({ serverTimestamps: "estimate" }) as any) })) }))
      )
    );
    return () => unsubs.forEach((u) => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    const on = () => setTick((t) => t + 1);
    window.addEventListener(SEEN_EVENT, on);
    return () => window.removeEventListener(SEEN_EVENT, on);
  }, []);

  const entries: InboxEntry[] = caseIds.map((id) => {
    const list = msgs[id] ?? [];
    const seen = lastSeen(id);
    const unread = list.filter((m) => m.from !== me && (m.at?.toMillis?.() ?? 0) > seen).length;
    return { caseId: id, last: list[list.length - 1], unread, count: list.length };
  });
  void tick;
  return { entries, totalUnread: entries.reduce((s, e) => s + e.unread, 0) };
}

/* =====================================================================
   AI-coordinated cases
   ===================================================================== */


export class DailyLimitError extends Error {}

/** Creates the case and stamps the daily limit in one atomic write. The rules refuse a second new case within 24 hours. */
export async function createCaseV2(input: { uid: string; alias: string; story: string }) {
  const code = makeCode();
  const line = input.story.trim().split(/[.\n!?]/)[0];
  const firstLine = line.length > 90 ? `${line.slice(0, 88).replace(/\s+\S*$/, "")}…` : line;
  const ref = doc(collection(db, "cases"));
  const batch = writeBatch(db);
  batch.set(ref, {
    studentUid: input.uid,
    alias: input.alias,
    code,
    title: firstLine || "New case",
    tags: [],
    urgent: false,
    risk: "low",
    status: "new",
    planStatus: "analysing",
    consent: { counselling: false, anti_ragging: false, attendance: false, academics: false, hostel: false, accounts: false, placement: false },
    revealed: false,
    identity: null,
    leadUid: null,
    leadName: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, "users", input.uid), { lastCaseAt: serverTimestamp() });
  try {
    await batch.commit();
  } catch (e: any) {
    if (e?.code === "permission-denied") throw new DailyLimitError("daily-limit");
    throw e;
  }
  await setDoc(doc(db, "cases", ref.id, "private", "story"), { text: input.story, additions: [], createdAt: serverTimestamp() });
  return { id: ref.id, code };
}

/** Calls the server-side AI planner. Works without a Gemini key (rule-based fallback). */
export async function analyzeStory(story: string, extra?: { addition?: string; existingKinds?: string[] }): Promise<Plan> {
  const token = await auth.currentUser?.getIdToken();
  const r = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ story, ...extra }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j?.error ?? "The planner couldn't be reached. Try again.");
  return j.plan as Plan;
}

export async function savePlan(caseId: string, plan: Plan) {
  await updateDoc(doc(db, "cases", caseId), {
    plan,
    summary: plan.summary,
    risk: plan.risk,
    riskReason: plan.riskReason,
    tags: plan.tags,
    urgent: plan.risk === "high",
    planStatus: "review",
    updatedAt: serverTimestamp(),
  });
}

/** Turns confirmed plan items into action cards, applying identity gates and dependency rules. */
async function createTasks(c: { id: string; studentUid: string; code: string; revealed: boolean; identity: any; risk?: string }, plan: Plan, keep: Set<string>, existing: { id: string; kind?: string; status: string }[] = []) {
  const label = c.revealed && c.identity ? `${c.identity.name} · Roll ${c.identity.roll}` : `Case ${c.code} (identity sealed)`;
  const items = plan.departments
    .filter((d) => keep.has(d.dept))
    .flatMap((d) => d.tasks.map((t) => ({ dept: d.dept, reason: d.reason, kind: t.kind, note: t.note, ref: doc(collection(db, "actions")) })));
  const all = [...existing.filter((e) => e.status !== "cancelled").map((e) => ({ id: e.id, kind: e.kind, status: e.status })), ...items.map((i) => ({ id: i.ref.id, kind: i.kind, status: "new" }))];
  const unblocks: Record<string, string[]> = {};

  const docs = items.map((i) => {
    const rule = DEPENDENCY_RULES.find((r) => r.kind === i.kind);
    // Wait only on tasks that can actually start: never on one blocked by the student's identity,
    // or an anonymous student's inquiry would wait forever.
    const deps = rule
      ? all.filter(
          (x) =>
            rule.waitsFor.includes(x.kind as TaskKind) &&
            x.status !== "done" &&
            (c.revealed || !IDENTITY_GATED.includes(catalogByKind(x.kind ?? "")?.dept as any))
        )
      : [];
    deps.forEach((d) => (unblocks[d.id] = [...(unblocks[d.id] ?? []), i.ref.id]));
    const gated = IDENTITY_GATED.includes(i.dept) && !c.revealed;
    const cat = catalogByKind(i.kind)!;
    const sla = c.risk === "high" ? Math.min(cat.slaHours, 12) : cat.slaHours;
    return {
      ref: i.ref,
      data: {
        caseId: c.id,
        studentUid: c.studentUid,
        department: i.dept,
        kind: i.kind,
        title: cat.title,
        note: i.note,
        reason: i.reason,
        reviewDate: formatShort(new Date(Date.now() + sla * 3600e3)),
        dueAt: Timestamp.fromDate(new Date(Date.now() + sla * 3600e3)),
        status: gated || deps.length ? "blocked" : "open",
        blockedReason: gated ? "identity" : deps.length ? "dependency" : null,
        dependsOn: deps.map((d) => d.id),
        waitingFor: deps.map((d) => {
          const k = catalogByKind(d.kind ?? "");
          return k ? `${circleById(k.dept)?.name}: ${k.title}` : "Another task";
        }),
        unblocks: [] as string[],
        studentLabel: label,
        createdBy: "SafeCircle AI",
        flagged: false,
        priority: c.risk === "high" || (c as any).tags?.includes("ragging") ? "high" : "normal",
        createdAt: serverTimestamp(),
      },
    };
  });
  docs.forEach((d) => (d.data.unblocks = unblocks[d.ref.id] ?? []));
  for (const d of docs) await setDoc(d.ref, d.data);
  // Existing tasks that now unblock new ones need to know about it.
  for (const e of existing) if (unblocks[e.id]) await updateDoc(doc(db, "actions", e.id), { unblocks: arrayUnion(...unblocks[e.id]) }).catch(() => {});
  return docs.length;
}

function formatShort(d: Date) {
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

/** Student confirms the AI's plan, optionally removing teams. */
export async function confirmPlan(c: CaseDoc, plan: Plan, removed: string[]) {
  const keep = new Set(plan.departments.map((d) => d.dept).filter((d) => !removed.includes(d)));
  const consent: Consent = { counselling: false, anti_ragging: false, attendance: false, academics: false, hostel: false, accounts: false, placement: false };
  keep.forEach((d) => (consent[d as keyof Consent] = true));
  await updateDoc(doc(db, "cases", c.id), {
    consent,
    removedDepts: removed,
    planStatus: "confirmed",
    status: "active",
    confirmedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return createTasks({ ...c, risk: plan.risk }, plan, keep);
}

/** "Add what I missed": appends to the story, then adds only the new tasks the AI finds. */
export async function addToStory(c: CaseDoc, text: string, existing: ActionDoc[]) {
  await updateDoc(doc(db, "cases", c.id, "private", "story"), { additions: arrayUnion({ text, at: Timestamp.now() }) });
  const story = await readStory(c.id, false);
  const plan = await analyzeStory(story, { addition: text, existingKinds: existing.filter((a) => a.status !== "cancelled").map((a) => a.kind ?? "") });
  return plan;
}

export async function confirmAddition(c: CaseDoc, plan: Plan, existing: ActionDoc[]) {
  const keep = new Set(plan.departments.map((d) => d.dept));
  const consent = { ...c.consent };
  keep.forEach((d) => (consent[d as keyof Consent] = true));
  const tags = Array.from(new Set([...(c.tags ?? []), ...plan.tags]));
  const n = plan.departments.reduce((s, d) => s + d.tasks.length, 0);
  await updateDoc(doc(db, "cases", c.id), {
    consent,
    tags,
    risk: c.risk === "high" || plan.risk === "high" ? "high" : plan.risk === "medium" || c.risk === "medium" ? "medium" : "low",
    urgent: c.urgent || plan.risk === "high",
    updates: arrayUnion({ at: Timestamp.now(), text: n ? `You added more detail. ${n} new task${n > 1 ? "s" : ""} went to ${keep.size} team${keep.size > 1 ? "s" : ""}.` : "You added more detail. Your existing tasks already cover it, and the teams can see the update." }),
    updatedAt: serverTimestamp(),
  });
  return createTasks({ ...c, consent } as any, plan, keep, existing);
}

/** After a student shares their identity, identity-gated tasks open (or wait on their dependencies). */
export async function unlockIdentityTasks(c: CaseDoc, identity: Identity, actions: ActionDoc[]) {
  const label = `${identity.name} · Roll ${identity.roll}`;
  for (const a of actions) {
    if (a.status === "cancelled" || a.status === "done") continue;
    if (a.status === "blocked" && a.blockedReason === "identity") {
      const waiting = (a.dependsOn ?? []).some((id) => actions.find((x) => x.id === id)?.status !== "done");
      await updateDoc(doc(db, "actions", a.id), { status: waiting ? "blocked" : "open", blockedReason: waiting ? "dependency" : null, studentLabel: label });
    } else {
      await updateDoc(doc(db, "actions", a.id), { studentLabel: label }).catch(() => {});
    }
  }
}

/** Department completes a task with a note for the student; anything waiting only on it unblocks automatically. */
export async function completeTask(a: ActionDoc, by: string, outcome = "") {
  await updateDoc(doc(db, "actions", a.id), {
    status: "done",
    doneAt: serverTimestamp(),
    doneBy: by,
    flagged: false,
    waitingOnStudent: false,
    ...(outcome ? { outcome } : {}),
    ...(a.acceptedAt ? {} : { acceptedAt: serverTimestamp(), acceptedBy: by }),
  });
  await trackProgress(a, "done");
  for (const id of a.unblocks ?? []) {
    // The rules only allow this when every dependency of `id` is done; otherwise it stays blocked.
    // receivedAt: the handoff time, so FIFO queues treat it as just received.
    await updateDoc(doc(db, "actions", id), { status: "open", blockedReason: null, receivedAt: serverTimestamp() }).catch(() => {});
  }
}

export async function flagTask(a: ActionDoc, reason: string, by: string) {
  await updateDoc(doc(db, "actions", a.id), { flagged: true, flagReason: reason, flaggedBy: by, flaggedAt: serverTimestamp() });
}

export async function resolveFlag(actionId: string) {
  await updateDoc(doc(db, "actions", actionId), { flagged: false });
}

export async function cancelTask(actionId: string) {
  await updateDoc(doc(db, "actions", actionId), { status: "cancelled", flagged: false });
}

export async function requestHuman(caseId: string) {
  await updateDoc(doc(db, "cases", caseId), { wantsHuman: true, updatedAt: serverTimestamp() });
}

/** Lead adds a task by hand (override). */
export async function leadAddTask(c: CaseDoc, kind: TaskKind, note: string, leadName: string, existing: ActionDoc[]) {
  const cat = CATALOG.find((x) => x.kind === kind)!;
  const plan: Plan = {
    summary: "",
    risk: (c.risk as any) ?? "low",
    riskReason: "",
    tags: [],
    engine: "rules",
    departments: [{ dept: cat.dept, reason: `Added by ${leadName}`, tasks: [{ kind, note }] }],
  };
  const consent = { ...c.consent, [cat.dept]: true };
  await updateDoc(doc(db, "cases", c.id), { consent, updatedAt: serverTimestamp() });
  return createTasks({ ...c, consent } as any, plan, new Set([cat.dept]), existing);
}

export function isOverdue(a: ActionDoc) {
  const d = toDateSafe(a.dueAt);
  return a.status === "open" && !!d && d.getTime() < Date.now();
}

function toDateSafe(v: any): Date | null {
  if (!v) return null;
  if (typeof v.toDate === "function") return v.toDate();
  if (typeof v.seconds === "number") return new Date(v.seconds * 1000);
  return null;
}

/** Why (if at all) a case needs a human: high risk, a department flag, an overdue task, or the student asked. */
export function humanReasons(c: CaseDoc, actions: ActionDoc[]) {
  const mine = actions.filter((a) => a.caseId === c.id && a.status !== "cancelled");
  const r: string[] = [];
  if (c.status === "resolved") return r;
  if (c.risk === "high" || c.urgent) r.push("High risk");
  if (c.wantsHuman) r.push("Student asked for a person");
  if (mine.some((a) => a.flagged)) r.push("Flagged by a department");
  if (mine.some(isOverdue)) r.push("Task overdue");
  if (c.planStatus === "review" && Date.now() - (toDateSafe(c.updatedAt)?.getTime() ?? Date.now()) > 24 * 3600e3) r.push("Plan not confirmed");
  return r;
}

/* =====================================================================
   Department workflow: accept, updates, questions, suggestions
   ===================================================================== */

export const useThread = (actionId?: string) =>
  useLive<ThreadItem>(() => (actionId ? query(collection(db, "actions", actionId, "thread"), orderBy("at", "asc")) : null), [actionId]);

/** "I've got this": the student sees who picked up their task. */
export async function acceptTask(a: ActionDoc, by: string) {
  await updateDoc(doc(db, "actions", a.id), { acceptedAt: serverTimestamp(), acceptedBy: by });
  await trackProgress(a, "in_progress");
}

/**
 * One thread per task, shared by that department, the student and the wellbeing lead.
 * A question sets "waiting on student"; the student's answer clears it.
 */
export async function postToThread(a: ActionDoc, from: ThreadItem["from"], kind: ThreadItem["kind"], name: string, text: string) {
  await addDoc(collection(db, "actions", a.id, "thread"), { from, kind, name, text, at: serverTimestamp() });
  const patch: Record<string, any> = { lastUpdate: text.slice(0, 160), lastUpdateAt: serverTimestamp() };
  if (kind === "question") patch.waitingOnStudent = true;
  if (kind === "answer") patch.waitingOnStudent = false;
  if (from === "dept" && !a.acceptedAt) {
    patch.acceptedAt = serverTimestamp();
    patch.acceptedBy = name;
  }
  await updateDoc(doc(db, "actions", a.id), patch);
}

/**
 * A department suggests a task for another team. It reaches that team only after the student
 * approves it, because the student decides who is involved.
 */
export async function suggestTask(from: ActionDoc, kind: TaskKind, reason: string, byName: string, byTeam: string) {
  const cat = CATALOG.find((x) => x.kind === kind)!;
  await addDoc(collection(db, "actions"), {
    caseId: from.caseId,
    studentUid: from.studentUid,
    department: cat.dept,
    kind,
    title: cat.title,
    note: "",
    reason,
    reviewDate: "",
    status: "suggested",
    blockedReason: null,
    dependsOn: [],
    waitingFor: [],
    unblocks: [],
    studentLabel: from.studentLabel,
    createdBy: byTeam,
    suggestedBy: `${byName}, ${byTeam}`,
    suggestedFrom: from.id,
    flagged: false,
    createdAt: serverTimestamp(),
  });
}

/** Student approves a suggested task: the team joins the case and the task starts (or waits, by the usual rules). */
export async function approveSuggestion(c: CaseDoc, s: ActionDoc, all: ActionDoc[]) {
  if (!c.consent[s.department]) {
    await updateDoc(doc(db, "cases", c.id), { consent: { ...c.consent, [s.department]: true }, updatedAt: serverTimestamp() });
  }
  const cat = catalogByKind(s.kind ?? "")!;
  const rule = DEPENDENCY_RULES.find((r) => r.kind === s.kind);
  const deps = rule
    ? all.filter(
        (x) =>
          rule.waitsFor.includes(x.kind as TaskKind) &&
          (x.status === "open" || x.status === "blocked") &&
          (c.revealed || !IDENTITY_GATED.includes(x.department))
      )
    : [];
  const gated = IDENTITY_GATED.includes(s.department) && !c.revealed;
  const due = new Date(Date.now() + cat.slaHours * 3600e3);
  await updateDoc(doc(db, "actions", s.id), {
    status: gated || deps.length ? "blocked" : "open",
    blockedReason: gated ? "identity" : deps.length ? "dependency" : null,
    dependsOn: deps.map((d) => d.id),
    waitingFor: deps.map((d) => `${circleById(d.department)?.name}: ${d.title}`),
    reviewDate: due.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    dueAt: Timestamp.fromDate(due),
    createdAt: serverTimestamp(),
  });
  for (const d of deps) await updateDoc(doc(db, "actions", d.id), { unblocks: arrayUnion(s.id) }).catch(() => {});
}

export async function declineSuggestion(s: ActionDoc) {
  await updateDoc(doc(db, "actions", s.id), { status: "cancelled" });
}

/* =====================================================================
   Department dashboard: shared case progress, messages, community, reminders, auto-close
   ===================================================================== */

export interface ProgressItem { dept: string; title: string; status: string }
export interface CaseProgress {
  id: string;
  code: string;
  studentUid: string;
  priority: "high" | "normal";
  depts: string[];
  items: Record<string, ProgressItem>;
  closed: boolean;
  updatedAt: any;
}

const progressStatus = (a: ActionDoc) => (a.status === "open" && a.acceptedAt ? "in_progress" : a.status);

/** Full rebuild of a case's shared progress (lead and student can read every task of the case). */
export async function syncProgress(c: CaseDoc, actions: ActionDoc[]) {
  const mine = actions.filter((a) => a.caseId === c.id && a.status !== "suggested");
  if (!mine.length) return;
  const items: Record<string, ProgressItem> = {};
  mine.forEach((a) => (items[a.id] = { dept: a.department, title: a.title, status: progressStatus(a) }));
  const live = mine.filter((a) => a.status !== "cancelled");
  await setDoc(doc(db, "caseProgress", c.id), {
    code: c.code,
    studentUid: c.studentUid,
    priority: c.risk === "high" || c.urgent || c.tags?.includes("ragging") ? "high" : "normal",
    depts: Array.from(new Set(mine.map((a) => a.department))),
    items,
    closed: c.status === "resolved" || (live.length > 0 && live.every((a) => a.status === "done")),
    updatedAt: serverTimestamp(),
  });
}

/** A department updates only its own task's line. */
export async function trackProgress(a: ActionDoc, status: string) {
  await setDoc(doc(db, "caseProgress", a.caseId), { items: { [a.id]: { dept: a.department, title: a.title, status } }, updatedAt: serverTimestamp() }, { merge: true }).catch(() => {});
}

export const useDeptProgress = (dept?: string) =>
  useLive<CaseProgress>(() => (dept ? query(collection(db, "caseProgress"), where("depts", "array-contains", dept)) : null), [dept]);

export const useCaseProgress = (caseId?: string) => useLiveDoc<CaseProgress>(caseId ? ["caseProgress", caseId] : null);

/* Department inbox: automated notices from SafeCircle AI and notes from the wellbeing lead. */
export interface Notice { id: string; dept: string; from: string; subject: string; text: string; caseCode?: string; actionId?: string; at: any }
export const useNotices = (dept?: string) =>
  useLive<Notice>(() => (dept ? query(collection(db, "deptInbox"), where("dept", "==", dept)) : null), [dept]);

export async function sendNotice(n: Omit<Notice, "id" | "at">) {
  await addDoc(collection(db, "deptInbox"), { ...n, at: serverTimestamp() });
}

/* Community: one group chat for all departments. */
export interface CommunityMsg { id: string; dept: string; name: string; text: string; at: any }
export const useCommunity = () => useLive<CommunityMsg>(() => query(collection(db, "community"), orderBy("at", "asc")), []);
export async function postCommunity(dept: string, name: string, text: string) {
  await addDoc(collection(db, "community"), { dept, name, text, at: serverTimestamp() });
}

/**
 * SafeCircle AI reminders: a task past its deadline gets one automated message in its department's
 * inbox, and every department waiting on it is told too. Runs from any staff dashboard.
 */
export async function sweepReminders(progress: CaseProgress[], myTasks: ActionDoc[]) {
  for (const a of myTasks) {
    if (!isOverdue(a) || (a as any).remindedAt) continue;
    await updateDoc(doc(db, "actions", a.id), { remindedAt: serverTimestamp() } as any).catch(() => {});
    const p = progress.find((x) => x.id === a.caseId);
    await sendNotice({
      dept: a.department,
      from: "SafeCircle AI",
      subject: `Reminder: ${a.title} is overdue`,
      text: `This task on story ${p?.code ?? ""} passed its deadline (${a.reviewDate}). ${a.unblocks?.length ? "Another department is waiting on it. " : ""}Please complete it as soon as possible or flag it for a human.`,
      caseCode: p?.code,
      actionId: a.id,
    }).catch(() => {});
  }
}

/** When every task on a case is done, SafeCircle AI closes it and tells the student. */
export async function autoClose(cases: CaseDoc[], actions: ActionDoc[]) {
  for (const c of cases) {
    if (c.status === "resolved" || c.planStatus !== "confirmed") continue;
    const live = actions.filter((a) => a.caseId === c.id && a.status !== "cancelled" && a.status !== "suggested");
    if (!live.length || !live.every((a) => a.status === "done")) continue;
    await updateDoc(doc(db, "cases", c.id), {
      status: "resolved",
      updates: arrayUnion({ at: Timestamp.now(), text: "Every team finished its task, so SafeCircle AI closed your case. You can still write to us any time." }),
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  }
}
