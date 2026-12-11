"use client";

/**
 * Presentation data: a realistic week at a university, written through the normal app
 * accounts so every write passes firestore.rules exactly like real usage would.
 * Students create and share their own cases, the Circle Lead replies and sends tasks,
 * departments complete them. Timestamps are spread over the past days.
 */
import { addDoc, collection, doc, getDocs, query, setDoc, Timestamp, updateDoc, where } from "firebase/firestore";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth, db } from "./firebase";
import { DEMO_PASSWORD, enterAs } from "./demo";
import type { Consent } from "./types";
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
  dept: DeptId;
  title: string;
  note?: string;
  h: number;
  doneH?: number; // hours ago it was completed
  review: string;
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
    consent: C(["counselling", "academics"]),
    identity: { name: "Ananya Sharma", roll: "2310", program: "B.Tech CSE, 2nd year", h: 90 },
    leadTakesH: 93,
    messages: [
      { from: "lead", h: 93, text: "Hi, I'm Ms. Anjali Sharma, your Circle Lead. I've read everything you wrote, so you won't need to repeat it. How are you feeling today?" },
      { from: "student", h: 92, text: "Honestly a bit better just knowing someone read it. I'm still really behind on the lab records." },
      { from: "lead", h: 91, text: "That's very fixable. If you're comfortable sharing your name and roll number, I can ask your tutor for an extension. Your story stays private." },
      { from: "student", h: 90, text: "Done, I've shared it." },
      { from: "lead", h: 89, text: "Thank you. I've asked for a one-week extension and booked you a counselling session. You'll see both in your tracker." },
      { from: "student", h: 40, text: "The extension came through. Thank you so much." },
    ],
    actions: [
      { dept: "academics", title: "Give a 1-week extension on pending lab records", note: "Student is catching up; please confirm the new date with them.", h: 89, doneH: 70, review: "18 Dec" },
      { dept: "counselling", title: "Book a first counselling session", note: "Prefers evenings after 5 pm.", h: 89, review: "16 Dec" },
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
      "Seniors in the mess keep making me do things in front of everyone, like singing and doing push-ups, and they laugh and record it. It happens almost every dinner. I've started skipping dinner. I don't want anyone to know I reported this because they'll find out it was me.",
    tags: ["ragging", "hostel", "wellbeing"],
    consent: C(["anti_ragging", "counselling"]),
    leadTakesH: 20,
    messages: [
      { from: "lead", h: 20, text: "Thank you for telling us. You're not in trouble, and nobody knows who you are. I'm Ms. Anjali Sharma and I'm in charge of your case." },
      { from: "student", h: 19, text: "Will the seniors find out it was me?" },
      { from: "lead", h: 19, text: "No. The anti-ragging committee can read what you wrote, but they never share who reported. You can stay anonymous as long as you want." },
      { from: "student", h: 6, text: "Okay. Last night they didn't come to the mess. Is that because of this?" },
    ],
    actions: [
      { dept: "anti_ragging", title: "Start a confidential inquiry", note: "Hostel mess, dinner time, most evenings. Reporter must remain anonymous.", h: 19, review: "15 Dec" },
      { dept: "counselling", title: "Priority session this week", h: 19, review: "13 Dec" },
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
    consent: C(["counselling"]),
    messages: [],
    actions: [],
    moods: [2, 2],
  },
  {
    key: "s4",
    alias: "Swift Kestrel",
    code: "SC-SK4T",
    createdH: 50,
    urgent: true,
    title: "My roommate threatened to beat me and I don't feel safe in my room",
    story:
      "My roommate threatened to beat me last night after an argument and I don't feel safe in my room. I slept in the common room. I don't want to make it a big police matter, I just need to move rooms and feel safe.",
    tags: ["hostel", "wellbeing"],
    consent: C(["hostel", "counselling", "anti_ragging"]),
    identity: { name: "Rohan Verma", roll: "2207", program: "BBA, 3rd year", h: 49.5 },
    leadTakesH: 49.7,
    messages: [
      { from: "lead", h: 49.7, text: "I'm Ms. Anjali Sharma. Your case was flagged urgent and I'm on it now. Are you somewhere safe at the moment?" },
      { from: "student", h: 49.6, text: "Yes, I'm in the library." },
      { from: "lead", h: 49.5, text: "Good. I'm asking the hostel warden for an immediate room change. Please share your roll number so they can process it tonight." },
      { from: "lead", h: 46, text: "You've been moved to B-214 from tonight. Your old room keys are being collected by the warden, not you." },
      { from: "student", h: 30, text: "Slept properly for the first time in days. Thank you." },
    ],
    actions: [
      { dept: "hostel", title: "Arrange a room change", note: "Same night if possible. Student must not have to return keys in person.", h: 49.4, doneH: 46, review: "11 Dec" },
      { dept: "counselling", title: "Book a first counselling session", h: 49.3, review: "14 Dec" },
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
    consent: C(["counselling", "attendance"]),
    identity: { name: "Meera Nair", roll: "2122", program: "B.Com, 3rd year", h: 146 },
    leadTakesH: 148,
    resolvedH: 30,
    messages: [
      { from: "lead", h: 148, text: "Hi Meera, I'm Ms. Anjali Sharma. That sounds like an incredibly hard month. Let's take the attendance worry off your plate first." },
      { from: "lead", h: 145, text: "The attendance office has put a hold on your penalty while we sort this out. I've also asked accounts about splitting your fees into instalments." },
      { from: "student", h: 120, text: "Accounts agreed to three instalments. I can drop two night shifts now." },
      { from: "lead", h: 31, text: "That's great news. I'm marking this resolved, but you can message me here any time." },
    ],
    actions: [
      { dept: "attendance", title: "Hold attendance penalty while a support case is active", h: 145, doneH: 140, review: "20 Dec" },
      { dept: "counselling", title: "Book a first counselling session", h: 145, doneH: 100, review: "10 Dec" },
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
    consent: C(["academics", "counselling"]),
    leadTakesH: 66,
    messages: [
      { from: "lead", h: 66, text: "Hi, I'm Ms. Anjali Sharma. A backlog feels huge right now, but it's very common and very recoverable. You don't have to decide anything today." },
      { from: "student", h: 60, text: "Is there any way to retake the internals?" },
      { from: "lead", h: 59, text: "Often, yes. Your tutor can allow a re-test, but they'll need your roll number. When you're ready, you can share it from the Your identity tab. Meanwhile I've booked counselling." },
    ],
    actions: [{ dept: "counselling", title: "Book a first counselling session", h: 59, review: "14 Dec" }],
    moods: [1, 2, 2, 2],
  },
];

async function asSeedStudent(i: string) {
  const email = `seed-${i}@safecircle.demo`;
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
    const ref = await addDoc(collection(db, "cases"), {
      studentUid: uid,
      alias: s.alias,
      code: s.code,
      title: s.title,
      tags: s.tags,
      urgent: !!s.urgent,
      status: "new",
      consent: s.consent,
      revealed: false,
      identity: null,
      leadUid: null,
      leadName: null,
      createdAt: ago(s.createdH),
      updatedAt: ago(s.createdH),
    });
    await setDoc(doc(db, "cases", ref.id, "private", "story"), { text: s.story, createdAt: ago(s.createdH) });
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

  // 2. The Circle Lead picks up cases, replies and sends action cards.
  log("Circle Lead: replying and sending action cards");
  await enterAs("lead");
  const leadUid = auth.currentUser!.uid;
  const leadName = "Ms. Anjali Sharma";
  const actionIds: { id: string; a: Act; c: (typeof created)[number] }[] = [];
  for (const c of created) {
    const { s, caseId } = c;
    if (s.leadTakesH === undefined) continue;
    const already = await getDocs(query(collection(db, "actions"), where("caseId", "==", caseId)));
    if (!already.empty) continue;
    const lastH = Math.min(...[...s.messages.map((m) => m.h), ...s.actions.map((a) => a.doneH ?? a.h), s.resolvedH ?? 9999]);
    await updateDoc(doc(db, "cases", caseId), {
      leadUid,
      leadName,
      status: s.resolvedH !== undefined ? "resolved" : "active",
      firstContactAt: ago(s.leadTakesH),
      updatedAt: ago(lastH),
    });
    for (const m of s.messages.filter((m) => m.from === "lead")) {
      await addDoc(collection(db, "cases", caseId, "messages"), { from: "lead", senderName: leadName, text: m.text, at: ago(m.h) });
    }
    await addDoc(collection(db, "accessLog"), {
      caseId,
      studentUid: c.studentUid,
      actorUid: leadUid,
      actorName: leadName,
      actorRole: "Circle Lead",
      what: "opened your case and read your story",
      at: ago(s.leadTakesH + 0.05),
    });
    const label = s.identity ? `${s.identity.name} · Roll ${s.identity.roll}` : `Case ${s.code} (identity sealed)`;
    for (const a of s.actions) {
      const ref = await addDoc(collection(db, "actions"), {
        caseId,
        studentUid: c.studentUid,
        department: a.dept,
        title: a.title,
        note: a.note ?? "",
        reviewDate: a.review,
        status: "open",
        studentLabel: label,
        createdBy: leadName,
        createdAt: ago(a.h),
      });
      actionIds.push({ id: ref.id, a, c });
    }
  }

  // 3. Departments receive and complete their tasks.
  const byDept = new Map<DeptId, typeof actionIds>();
  actionIds.forEach((x) => byDept.set(x.a.dept, [...(byDept.get(x.a.dept) ?? []), x]));
  for (const [dept, list] of byDept) {
    log(`Department ${dept}: acting on ${list.length} task(s)`);
    await enterAs(dept);
    const me = auth.currentUser!;
    const name = me.displayName ?? dept;
    for (const { id, a, c } of list) {
      await addDoc(collection(db, "accessLog"), {
        caseId: c.caseId,
        studentUid: c.studentUid,
        actorUid: me.uid,
        actorName: name,
        actorRole: dept,
        what: `received the task “${a.title}”`,
        at: ago(a.h - 0.3),
      });
      if (dept === "counselling" || dept === "anti_ragging") {
        await addDoc(collection(db, "accessLog"), {
          caseId: c.caseId,
          studentUid: c.studentUid,
          actorUid: me.uid,
          actorName: name,
          actorRole: dept,
          what: "read your story",
          at: ago(a.h - 0.5),
        });
      }
      if (a.doneH !== undefined) {
        await updateDoc(doc(db, "actions", id), { status: "done", doneAt: ago(a.doneH), doneBy: name });
        await addDoc(collection(db, "accessLog"), {
          caseId: c.caseId,
          studentUid: c.studentUid,
          actorUid: me.uid,
          actorName: name,
          actorRole: dept,
          what: `completed “${a.title}”`,
          at: ago(a.doneH),
        });
      }
    }
  }
  await signOut(auth);
  log("Done. A realistic week of cases is ready.");
}
