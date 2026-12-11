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
import { makeAlias, makeCode } from "./helpers";
import type { ActionDoc, CaseDoc, CheckinDoc, Consent, Identity, LogDoc, MessageDoc, Profile } from "./types";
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

export async function signUpStudent(email: string, password: string) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await ensureStudentProfile(cred.user.uid);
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

export async function createCase(input: {
  uid: string;
  alias: string;
  story: string;
  tags: TagId[];
  urgent: boolean;
  consent: Consent;
}) {
  const code = makeCode();
  const firstLine = input.story.trim().split(/[.\n!?]/)[0].slice(0, 90);
  const ref = await addDoc(collection(db, "cases"), {
    studentUid: input.uid,
    alias: input.alias,
    code,
    title: firstLine || "New case",
    tags: input.tags,
    urgent: input.urgent,
    status: "new",
    consent: input.consent,
    revealed: false,
    identity: null,
    leadUid: null,
    leadName: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await setDoc(doc(db, "cases", ref.id, "private", "story"), {
    text: input.story,
    createdAt: serverTimestamp(),
  });
  return { id: ref.id, code };
}

export async function updateConsent(caseId: string, consent: Consent) {
  await updateDoc(doc(db, "cases", caseId), { consent, updatedAt: serverTimestamp() });
}

export async function revealIdentity(caseId: string, identity: Identity) {
  await updateDoc(doc(db, "cases", caseId), { revealed: true, identity, updatedAt: serverTimestamp() });
}

export async function takeCase(caseId: string, lead: Profile) {
  await updateDoc(doc(db, "cases", caseId), {
    leadUid: lead.uid,
    leadName: lead.name ?? "Circle Lead",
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

export async function readStory(caseId: string) {
  const snap = await getDoc(doc(db, "cases", caseId, "private", "story"));
  return snap.exists() ? (snap.data().text as string) : "";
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
      actorRole: input.actor.role === "lead" ? "Circle Lead" : input.actor.department ?? "Department",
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
