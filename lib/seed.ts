"use client";

/**
 * Presentation data: a realistic week at a university, written through the normal app
 * accounts so every write passes firestore.rules exactly like real usage would.
 * Students tell their story once, SafeCircle AI turns it into tasks, departments act, and the
 * human wellbeing lead steps in only where a person is needed. Timestamps are spread over the past days.
 */
import { addDoc, collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch } from "firebase/firestore";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth, db } from "./firebase";
import { DEMO_PASSWORD, enterAs } from "./demo";
import type { Consent } from "./types";
import { catalogByKind, type Risk, type TaskKind } from "./plan";
import { circleById } from "./constants";
import type { DeptId, TagId } from "./constants";

const H = 3600 * 1000;
const ago = (hours: number) => Timestamp.fromDate(new Date(Date.now() - hours * H));
const dayKey = (hoursAgo: number) => {
  const d = new Date(Date.now() - hoursAgo * H);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const C = (on: DeptId[]): Consent => ({
  counselling: on.includes("counselling"),
  anti_ragging: on.includes("anti_ragging"),
  accounts: on.includes("accounts"),
  placement: on.includes("placement"),
  attendance: on.includes("attendance"),
  academics: on.includes("academics"),
  hostel: on.includes("hostel"),
});

interface Msg {
  from: "student" | "lead";
  h: number; // hours ago
  text: string;
}
interface Act {
  key: string;
  dept: DeptId;
  kind: TaskKind;
  reason: string;
  note?: string;
  h: number;
  doneH?: number; // hours ago it was completed
  dueInH: number; // hours from now (negative = overdue)
  waitsFor?: string[]; // keys of tasks in the same case
  flag?: string; // department flags it for a human
  // Department workflow, so every dashboard looks lived-in
  acceptH?: number;
  outcome?: string;
  updates?: { h: number; text: string }[];
  ask?: { h: number; text: string };
  answer?: { h: number; text: string };
  suggest?: { kind: TaskKind; reason: string; h: number };
}
interface SeedCase {
  key: string;
  alias: string;
  code: string;
  createdH: number;
  story: string;
  title: string;
  tags: TagId[];
  urgent?: boolean;
  risk: Risk;
  riskReason: string;
  summary: string;
  wantsHuman?: boolean;
  consent: Consent;
  identity?: { name: string; roll: string; program: string; h: number };
  leadTakesH?: number;
  resolvedH?: number;
  messages: Msg[];
  actions: Act[];
  moods: number[]; // oldest -> newest, one per day
}

export const SEED: SeedCase[] = [
  {
    key: "s1",
    alias: "Quiet Falcon",
    code: "SC-QF7K",
    createdH: 96,
    title: "I haven't slept properly in two weeks and I've missed my lab records",
    story:
      "I haven't slept properly in two weeks and I've missed my lab records. Every night I keep thinking I'll fail the end-sems and disappoint my parents. I've stopped going to the evening labs because I'm too tired, and now I'm scared my tutor thinks I don't care. I just need some time to catch up and someone to talk to.",
    tags: ["wellbeing", "academics"],
    risk: "low",
    riskReason: "No immediate danger described.",
    summary: "We turned your story into 2 tasks across 2 teams. Both started straight away, in parallel.",
    consent: C(["counselling", "academics"]),
    identity: { name: "Ananya Sharma", roll: "2310", program: "B.Tech CSE, 2nd year", h: 95.9 },
    messages: [],
    actions: [
      { key: "a", dept: "academics", kind: "extension", reason: "You've fallen behind on lab records. Your tutor can give you breathing room.", note: "Confirm the new date with the student.", h: 95.8, doneH: 70, dueInH: -40, acceptH: 90, outcome: "Your new deadline for all pending lab records is 18 Dec. No marks will be deducted.", updates: [{ h: 85, text: "Spoke to the lab in-charge. You can submit all records together." }] },
      { key: "b", dept: "counselling", kind: "first_session", reason: "Two weeks without sleep and constant worry is a lot to carry alone.", note: "Prefers evenings after 5 pm.", h: 95.8, dueInH: 20, flag: "Two booking emails unanswered. Could someone check in with the student?", acceptH: 90, ask: { h: 60, text: "Could you pick a slot for your first session: Tuesday 5:30 pm or Thursday 6 pm?" } },
    ],
    moods: [1, 2, 2, 3, 3, 4],
  },
  {
    key: "s2",
    alias: "Kind Lantern",
    code: "SC-KL2M",
    createdH: 22,
    title: "Seniors in the mess keep making me do things in front of everyone",
    story:
      "Seniors in the mess keep making me do things in front of everyone, like singing and doing push-ups, and they laugh and record it. It happens almost every dinner. I've started skipping dinner and I don't feel okay going back to my hostel block. I don't want anyone to know I reported this because they'll find out it was me.",
    tags: ["ragging", "hostel", "wellbeing"],
    risk: "medium",
    riskReason: "Ongoing ragging in the hostel mess.",
    summary: "We turned your story into 3 tasks across 3 teams. The inquiry waits until you've been moved, so nobody is questioned while you're still nearby.",
    consent: C(["anti_ragging", "counselling", "hostel"]),
    identity: { name: "Arjun Patel", roll: "2405", program: "B.Tech ME, 1st year", h: 21.95 },
    messages: [],
    actions: [
      { key: "c", dept: "counselling", kind: "first_session", reason: "Being humiliated every evening wears you down. A counsellor can help.", h: 21.9, dueInH: 50, acceptH: 20, updates: [{ h: 19.5, text: "I've read what you shared, so you won't need to repeat it." }], ask: { h: 19, text: "Is Tuesday 5:30 pm okay for your first session?" }, answer: { h: 16, text: "Yes, Tuesday works. Thank you." }, suggest: { kind: "extension", h: 15, reason: "You've been losing evening study time because of what's happening. A short extension from your tutor would take the pressure off while things settle." } },
      { key: "r", dept: "hostel", kind: "room_change", reason: "You don't feel safe in your block. The warden can move you.", note: "Discreetly; student prefers a different block.", h: 21.9, dueInH: 2, acceptH: 21, updates: [{ h: 6, text: "Two rooms are free in Block D. Moving you discreetly tomorrow morning." }] },
      { key: "i", dept: "anti_ragging", kind: "confidential_inquiry", reason: "The committee can stop this and never reveals who reported.", note: "Mess, dinner time. Reporter stays anonymous.", h: 21.9, dueInH: 26, waitsFor: ["r"] },
    ],
    moods: [1, 1, 2, 2],
  },
  {
    key: "s3",
    alias: "Still Meadow",
    code: "SC-SM9P",
    createdH: 5,
    title: "I'm a first-year and I feel completely alone here",
    story:
      "I'm a first-year and I feel completely alone here. I don't know anyone in my branch, I eat alone, and I call home every night but I don't tell my parents how bad it is. Some days I don't leave my room except for classes.",
    tags: ["wellbeing"],
    risk: "low",
    riskReason: "No immediate danger described.",
    summary: "We turned your story into 1 task for the counselling centre. Only they can read what you wrote.",
    consent: C(["counselling"]),
    messages: [],
    actions: [{ key: "c", dept: "counselling", kind: "first_session", reason: "Feeling this alone in first year is common, and it gets better with support.", h: 4.9, dueInH: 67 }],
    moods: [2, 2],
  },
  {
    key: "s4",
    alias: "Swift Kestrel",
    code: "SC-SK4T",
    createdH: 50,
    urgent: true,
    risk: "high",
    riskReason: "Threat of violence; the student doesn't feel safe in their room.",
    summary: "This sounds urgent, so a human wellbeing lead was alerted right away, alongside 3 tasks that started immediately.",
    title: "My roommate threatened to beat me and I don't feel safe in my room",
    story:
      "My roommate threatened to beat me last night after an argument and I don't feel safe in my room. I slept in the common room. I don't want to make it a big police matter, I just need to move rooms and feel safe.",
    tags: ["hostel", "wellbeing"],
    consent: C(["hostel", "counselling", "anti_ragging"]),
    identity: { name: "Rohan Verma", roll: "2207", program: "BBA, 3rd year", h: 49.9 },
    leadTakesH: 49.7,
    messages: [
      { from: "lead", h: 49.7, text: "I'm Ms. Anjali Sharma, the wellbeing lead. SafeCircle flagged your case as urgent and I'm with you now. Are you somewhere safe at the moment?" },
      { from: "student", h: 49.6, text: "Yes, I'm in the library." },
      { from: "lead", h: 49.5, text: "Good. The warden already has the room change as a priority task. I'll stay on this until you're moved." },
      { from: "lead", h: 46, text: "You've been moved to B-214 from tonight. The warden will collect your old keys, not you." },
      { from: "student", h: 30, text: "Slept properly for the first time in days. Thank you." },
    ],
    actions: [
      { key: "r", dept: "hostel", kind: "room_change", reason: "You don't feel safe in your room. Moving you comes first.", note: "Same night. Student must not return keys in person.", h: 49.8, doneH: 46, dueInH: -38, acceptH: 49.7, outcome: "You've been moved to room B-214 from tonight. The warden will collect your old keys, not you." },
      { key: "p", dept: "counselling", kind: "priority_session", reason: "A threat like this is frightening. You'll be seen as a priority.", h: 49.8, doneH: 26, dueInH: -26, acceptH: 48, outcome: "Session done on 10 Dec. Your next session is booked for 17 Dec, 4 pm." },
      { key: "x", dept: "anti_ragging", kind: "increase_checks", reason: "Extra checks in your old block so this doesn't happen to anyone else.", h: 49.8, dueInH: 6, acceptH: 40, updates: [{ h: 30, text: "Night rounds in Block C doubled from tonight." }] },
    ],
    moods: [1, 2, 3, 4],
  },
  {
    key: "s5",
    alias: "Warm Harbor",
    code: "SC-WH6R",
    createdH: 150,
    title: "I've been working nights to pay fees and my attendance has dropped",
    story:
      "My father lost his job last month, so I've been working nights at a call centre to pay my fees. I'm too exhausted for morning classes and my attendance has dropped to 64%. I can't stop working right now.",
    tags: ["money", "attendance", "academics"],
    risk: "low",
    riskReason: "No immediate danger described.",
    summary: "We turned your story into 4 tasks across 2 teams. Absences are condoned after your first counselling session.",
    consent: C(["counselling", "attendance"]),
    identity: { name: "Meera Nair", roll: "2122", program: "B.Com, 3rd year", h: 149.9 },
    resolvedH: 30,
    messages: [],
    actions: [
      { key: "h", dept: "attendance", kind: "hold_penalty", reason: "Your attendance dropped because of work you can't stop right now.", h: 149.8, doneH: 140, dueInH: -126, acceptH: 148, outcome: "Your attendance penalty is on hold until your support case is closed." },
      { key: "c", dept: "counselling", kind: "first_session", reason: "A month like this is exhausting. Talking helps.", h: 149.8, doneH: 100, dueInH: -78, acceptH: 148, outcome: "First session done. Fortnightly sessions are set up until the end of term." },
      { key: "f", dept: "counselling", kind: "fee_instalments", reason: "You mentioned fees. Accounts can split them.", h: 149.8, doneH: 120, dueInH: -78, acceptH: 147, outcome: "Accounts agreed to split your fees into 3 instalments. The first is due on 5 Jan." },
      { key: "d", dept: "attendance", kind: "condone_absences", reason: "Your absences can be officially excused on the counsellor's note.", h: 149.8, doneH: 60, dueInH: -78, waitsFor: ["c"], acceptH: 70, outcome: "Your absences from 2 to 30 Nov are condoned on the counsellor's note. Your attendance is now 78%." },
    ],
    moods: [2, 2, 3, 3, 4, 4, 4],
  },
  {
    key: "s6",
    alias: "Bright Cedar",
    code: "SC-BC3V",
    createdH: 70,
    title: "I failed two internals and I'm thinking of dropping out",
    story:
      "I failed two internals this semester and now I have a backlog. Everyone in my family thinks I'm doing well. I'm thinking of dropping out before they find out. I don't know who to talk to.",
    tags: ["academics", "wellbeing"],
    risk: "medium",
    riskReason: "Thinking of dropping out; isolated.",
    summary: "We turned your story into 2 tasks. Your tutor's task waits until you choose to share your roll number.",
    wantsHuman: true,
    consent: C(["academics", "counselling"]),
    leadTakesH: 8,
    messages: [
      { from: "student", h: 9, text: "Can I talk to an actual person about this? I'm not sure about sharing my roll number yet." },
      { from: "lead", h: 8, text: "Of course. I'm Ms. Anjali Sharma, the wellbeing lead. A backlog is very recoverable, and you don't have to decide anything today. Your tutor's task will simply wait until you're ready." },
    ],
    actions: [
      { key: "c", dept: "counselling", kind: "first_session", reason: "Carrying this alone is heavy. A counsellor can help you plan the next step.", h: 69.9, dueInH: -2 },
      { key: "t", dept: "academics", kind: "retest", reason: "Your tutor can often allow a re-test for missed internals.", h: 69.9, dueInH: 2 },
    ],
    moods: [1, 2, 2, 2],
  },
  {
    key: "s7",
    alias: "Steady Pine",
    code: "SC-SP8D",
    createdH: 30,
    title: "My scholarship was cut and I'm scared I'll miss placements",
    story:
      "My scholarship was cut this semester after a paperwork mistake and my family can't pay the full fee. I'm in final year and placements start next month, but I'm so stressed I haven't even updated my resume. I can't sleep and I don't know who to ask.",
    tags: ["money", "career", "wellbeing"],
    risk: "low",
    riskReason: "No immediate danger described.",
    summary: "We turned your story into 3 tasks across 3 teams. All of them started straight away, in parallel.",
    consent: C(["accounts", "placement", "counselling"]),
    identity: { name: "Kavya Reddy", roll: "2119", program: "B.Tech ECE, 4th year", h: 29.9 },
    messages: [],
    actions: [
      { key: "a", dept: "accounts", kind: "scholarship_help", reason: "A paperwork mistake shouldn't cost you your scholarship. Accounts can fix it.", note: "Scholarship cut this semester; check the paperwork.", h: 29.8, dueInH: 40, acceptH: 26, ask: { h: 20, text: "Could you upload or bring your last scholarship letter? We think the income certificate was the problem." } },
      { key: "p", dept: "placement", kind: "resume_review", reason: "Placements start next month. The cell can get your resume ready in one session.", note: "Final year, ECE.", h: 29.8, dueInH: 42 },
      { key: "c", dept: "counselling", kind: "first_session", reason: "Months of money stress is exhausting. Talking helps.", h: 29.8, doneH: 8, dueInH: -2, acceptH: 25, outcome: "First session done on 12 Dec. Next one is on 19 Dec at 5 pm." },
    ],
    moods: [2, 2, 3],
  },
];

async function asSeedStudent(i: string) {
  const email = `seed2-${i}@safecircle.demo`;
  if (auth.currentUser) await signOut(auth);
  try {
    await signInWithEmailAndPassword(auth, email, DEMO_PASSWORD);
  } catch {
    await createUserWithEmailAndPassword(auth, email, DEMO_PASSWORD);
  }
  return auth.currentUser!.uid;
}

export async function seedDemoData(log: (s: string) => void) {
  const created: { s: SeedCase; caseId: string; studentUid: string }[] = [];

  // 1. Students write their own cases.
  for (const s of SEED) {
    log(`Student ${s.alias}: writing their story`);
    const uid = await asSeedStudent(s.key);
    await setDoc(doc(db, "users", uid), { role: "student", alias: s.alias, createdAt: ago(s.createdH + 2) }, { merge: true }).catch(() =>
      updateDoc(doc(db, "users", uid), { alias: s.alias })
    );
    const existing = await getDocs(query(collection(db, "cases"), where("studentUid", "==", uid)));
    if (!existing.empty) {
      log(`  already there, skipping`);
      created.push({ s, caseId: existing.docs[0].id, studentUid: uid });
      continue;
    }
    const ref = doc(collection(db, "cases"));
    const plan = {
      summary: s.summary,
      risk: s.risk,
      riskReason: s.riskReason,
      tags: s.tags,
      engine: "gemini",
      departments: Array.from(new Set(s.actions.map((a) => a.dept))).map((dept) => ({
        dept,
        reason: s.actions.find((a) => a.dept === dept)!.reason,
        tasks: s.actions.filter((a) => a.dept === dept).map((a) => ({ kind: a.kind, note: a.note ?? "" })),
      })),
    };
    const batch = writeBatch(db);
    batch.set(ref, {
      studentUid: uid,
      alias: s.alias,
      code: s.code,
      title: s.title,
      tags: s.tags,
      urgent: s.risk === "high",
      risk: s.risk,
      riskReason: s.riskReason,
      summary: s.summary,
      plan,
      planStatus: "confirmed",
      wantsHuman: !!s.wantsHuman,
      status: "active",
      consent: s.consent,
      revealed: false,
      identity: null,
      leadUid: null,
      leadName: null,
      createdAt: ago(s.createdH),
      confirmedAt: ago(s.createdH - 0.05),
      updatedAt: ago(s.createdH),
    });
    batch.update(doc(db, "users", uid), { lastCaseAt: serverTimestamp() });
    await batch.commit();
    await setDoc(doc(db, "cases", ref.id, "private", "story"), { text: s.story, additions: [], createdAt: ago(s.createdH) });
    if (s.identity) {
      await updateDoc(doc(db, "cases", ref.id), {
        revealed: true,
        identity: { name: s.identity.name, roll: s.identity.roll, program: s.identity.program },
        updatedAt: ago(s.identity.h),
      });
    }
    for (const m of s.messages.filter((m) => m.from === "student")) {
      await addDoc(collection(db, "cases", ref.id, "messages"), { from: "student", senderName: s.alias, text: m.text, at: ago(m.h) });
    }
    for (let d = 0; d < s.moods.length; d++) {
      const hAgo = (s.moods.length - 1 - d) * 24 + 2;
      await setDoc(doc(db, "users", uid, "checkins", dayKey(hAgo)), { mood: s.moods[d], note: "", at: ago(hAgo) });
    }
    created.push({ s, caseId: ref.id, studentUid: uid });
  }

  // 2. SafeCircle AI's tasks are written (the plan above), and the human lead steps into the
  //    cases that needed a person: high risk, or the student asked.
  log("SafeCircle AI: sending tasks to departments");
  await enterAs("lead");
  const leadUid = auth.currentUser!.uid;
  const leadName = "Ms. Anjali Sharma";
  const actionIds: { id: string; a: Act; c: (typeof created)[number] }[] = [];
  for (const c of created) {
    const { s, caseId } = c;
    // Idempotent: tasks are matched by kind, so a run that stopped half-way can be finished.
    const already = await getDocs(query(collection(db, "actions"), where("caseId", "==", caseId)));
    const existing = new Map(already.docs.map((d) => [d.data().kind as string, d.id]));
    if (s.actions.every((a) => existing.has(a.kind))) {
      s.actions.forEach((a) => actionIds.push({ id: existing.get(a.kind)!, a, c }));
      continue;
    }
    const firstRun = already.empty;
    const lastH = Math.min(...[...s.messages.map((m) => m.h), ...s.actions.map((a) => a.doneH ?? a.h), s.resolvedH ?? 9999]);
    await updateDoc(doc(db, "cases", caseId), {
      consent: s.consent,
      ...(s.leadTakesH !== undefined ? { leadUid, leadName, firstContactAt: ago(s.leadTakesH) } : {}),
      status: s.resolvedH !== undefined ? "resolved" : "active",
      updatedAt: ago(lastH),
    });
    for (const m of firstRun ? s.messages.filter((m) => m.from === "lead") : []) {
      await addDoc(collection(db, "cases", caseId, "messages"), { from: "lead", senderName: leadName, text: m.text, at: ago(m.h) });
    }
    if (firstRun && s.leadTakesH !== undefined) {
      await addDoc(collection(db, "accessLog"), {
        caseId,
        studentUid: c.studentUid,
        actorUid: leadUid,
        actorName: leadName,
        actorRole: "Wellbeing lead",
        what: "opened your case and read your story",
        at: ago(s.leadTakesH + 0.05),
      });
    }
    const label = s.identity ? `${s.identity.name} · Roll ${s.identity.roll}` : `Case ${s.code} (identity sealed)`;
    const refs = new Map(s.actions.map((a) => [a.key, existing.has(a.kind) ? doc(db, "actions", existing.get(a.kind)!) : doc(collection(db, "actions"))]));
    for (const a of s.actions) {
      if (existing.has(a.kind)) {
        actionIds.push({ id: existing.get(a.kind)!, a, c });
        continue;
      }
      const deps = a.waitsFor ?? [];
      const openDeps = a.waitsFor ?? [];
      const gatedNow = ["attendance", "academics", "hostel"].includes(a.dept) && !s.identity;
      const cat = catalogByKind(a.kind)!;
      await setDoc(refs.get(a.key)!, {
        caseId,
        studentUid: c.studentUid,
        department: a.dept,
        kind: a.kind,
        title: cat.title,
        note: a.note ?? "",
        reason: a.reason,
        reviewDate: new Date(Date.now() + a.dueInH * H).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        dueAt: Timestamp.fromDate(new Date(Date.now() + a.dueInH * H)),
        status: gatedNow || openDeps.length ? "blocked" : "open",
        blockedReason: gatedNow ? "identity" : openDeps.length ? "dependency" : null,
        dependsOn: deps.map((k) => refs.get(k)!.id),
        waitingFor: deps.map((k) => {
          const d = s.actions.find((x) => x.key === k)!;
          return `${circleById(d.dept)?.name}: ${catalogByKind(d.kind)!.title}`;
        }),
        unblocks: s.actions.filter((x) => x.waitsFor?.includes(a.key)).map((x) => refs.get(x.key)!.id),
        studentLabel: label,
        createdBy: "SafeCircle AI",
        flagged: false,
        createdAt: ago(a.h),
      });
      actionIds.push({ id: refs.get(a.key)!.id, a, c });
    }
  }

  // 3. Departments act. Tasks without dependencies go first, so a task that waited on them
  //    can be unblocked through the normal rule (every dependency done) before it is completed.
  const passes = [actionIds.filter((x) => !x.a.waitsFor?.length), actionIds.filter((x) => x.a.waitsFor?.length)];
  for (const pass of passes) {
    const byDept = new Map<DeptId, typeof actionIds>();
    pass.forEach((x) => byDept.set(x.a.dept, [...(byDept.get(x.a.dept) ?? []), x]));
    for (const [dept, list] of byDept) {
      log(`Department ${dept}: acting on ${list.length} task(s)`);
      await enterAs(dept);
      const me = auth.currentUser!;
      const name = me.displayName ?? dept;
      const entry = (c: { caseId: string; studentUid: string }, what: string, at: Timestamp) =>
        addDoc(collection(db, "accessLog"), { caseId: c.caseId, studentUid: c.studentUid, actorUid: me.uid, actorName: name, actorRole: dept, what, at });
      for (const { id, a, c } of list) {
        const snap = await getDoc(doc(db, "actions", id));
        const cur = snap.data();
        if (!cur || cur.status === "done" || cur.flagged) continue; // already acted on in an earlier run
        const title = catalogByKind(a.kind)!.title;
        if (cur.status === "blocked" && cur.blockedReason === "dependency" && a.waitsFor?.length) {
          const waitingDone = a.waitsFor.every((k) => c.s.actions.find((x) => x.key === k)?.doneH !== undefined);
          if (waitingDone) await updateDoc(doc(db, "actions", id), { status: "open", blockedReason: null });
          else continue;
        }
        if (cur.status === "blocked" && cur.blockedReason === "identity") continue;
        await entry(c, `received the task “${title}”`, ago(a.h - 0.3));
        if (dept === "counselling" || dept === "anti_ragging") await entry(c, "read your story", ago(a.h - 0.5));
        if (a.flag) await updateDoc(doc(db, "actions", id), { flagged: true, flagReason: a.flag, flaggedBy: name, flaggedAt: ago(3) });
        if (a.doneH !== undefined) {
          await updateDoc(doc(db, "actions", id), { status: "done", doneAt: ago(a.doneH), doneBy: name });
          await entry(c, `completed “${title}”`, ago(a.doneH));
        }
      }
    }
  }
  // 4. The department workflow: accepting, updates, questions, outcomes and a suggestion.
  //    Idempotent: a task whose thread already has messages is skipped.
  const withExtras = actionIds.filter((x) => x.a.acceptH !== undefined || x.a.outcome);
  const answers: typeof actionIds = [];
  const byDept2 = new Map<DeptId, typeof actionIds>();
  withExtras.forEach((x) => byDept2.set(x.a.dept, [...(byDept2.get(x.a.dept) ?? []), x]));
  for (const [dept, list] of byDept2) {
    log(`Department ${dept}: updates and replies`);
    await enterAs(dept);
    const name = auth.currentUser!.displayName ?? dept;
    for (const { id, a, c } of list) {
      const cur = (await getDoc(doc(db, "actions", id))).data();
      if (!cur) continue;
      const patch: Record<string, any> = {};
      if (a.acceptH !== undefined && !cur.acceptedAt) Object.assign(patch, { acceptedAt: ago(a.acceptH), acceptedBy: name });
      if (a.outcome && cur.status === "done" && !cur.outcome) patch.outcome = a.outcome;
      const thread = await getDocs(collection(db, "actions", id, "thread"));
      if (thread.empty) {
        for (const u of a.updates ?? []) await addDoc(collection(db, "actions", id, "thread"), { from: "dept", kind: "update", name, text: u.text, at: ago(u.h) });
        if (a.ask) {
          await addDoc(collection(db, "actions", id, "thread"), { from: "dept", kind: "question", name, text: a.ask.text, at: ago(a.ask.h) });
          patch.waitingOnStudent = true;
          if (a.answer) answers.push({ id, a, c });
        }
        const last = [...(a.updates ?? []), ...(a.ask ? [a.ask] : [])].sort((p, q) => p.h - q.h)[0];
        if (last) Object.assign(patch, { lastUpdate: last.text, lastUpdateAt: ago(last.h) });
        if (a.suggest) {
          const cat = catalogByKind(a.suggest.kind)!;
          await addDoc(collection(db, "actions"), {
            caseId: c.caseId,
            studentUid: c.studentUid,
            department: cat.dept,
            kind: a.suggest.kind,
            title: cat.title,
            note: "",
            reason: a.suggest.reason,
            reviewDate: "",
            status: "suggested",
            blockedReason: null,
            dependsOn: [],
            waitingFor: [],
            unblocks: [],
            studentLabel: c.s.identity ? `${c.s.identity.name} · Roll ${c.s.identity.roll}` : `Case ${c.s.code} (identity sealed)`,
            createdBy: circleById(dept)?.name ?? dept,
            suggestedBy: `${name}, ${circleById(dept)?.name}`,
            suggestedFrom: id,
            flagged: false,
            createdAt: ago(a.suggest.h),
          });
        }
      }
      if (Object.keys(patch).length) await updateDoc(doc(db, "actions", id), patch);
    }
  }
  for (const { id, a, c } of answers) {
    await asSeedStudent(c.s.key);
    await addDoc(collection(db, "actions", id, "thread"), { from: "student", kind: "answer", name: c.s.alias, text: a.answer!.text, at: ago(a.answer!.h) });
    await updateDoc(doc(db, "actions", id), { waitingOnStudent: false, lastUpdate: a.answer!.text, lastUpdateAt: ago(a.answer!.h) });
  }

  await signOut(auth);
  log("Done. A realistic week of cases is ready.");
}
