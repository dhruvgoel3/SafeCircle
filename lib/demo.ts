"use client";

import { signOut } from "firebase/auth";
import { auth } from "./firebase";
import { joinStaff, signIn, signUpStudent } from "./data";
import type { DeptId } from "./constants";

/**
 * Demo accounts for the hackathon presentation. They are ordinary accounts in Firebase,
 * created automatically the first time someone enters as that role. Each one gets exactly the
 * permissions its role allows in firestore.rules: nothing special is granted to demo users.
 */
// Demo mode is for presentations only. Turn it off (NEXT_PUBLIC_DEMO_MODE=false) for any real use:
// anything prefixed NEXT_PUBLIC_ is visible in the browser bundle.
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
export const DEMO_PASSWORD = process.env.NEXT_PUBLIC_DEMO_PASSWORD ?? "";
export const STAFF_CODE = process.env.NEXT_PUBLIC_DEMO_STAFF_CODE ?? "";

export type DemoKey = "student" | "lead" | DeptId;

export interface DemoAccount {
  key: DemoKey;
  role: "student" | "lead" | "dept";
  department?: DeptId;
  email: string;
  person: string; // who you become
  title: string; // role title
  summary: string; // one line: what this role is for
  sees: string[];
  does: string[];
  never: string;
  home: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    key: "student",
    role: "student",
    email: "student@safecircle.demo",
    person: "Dhruv (shown to staff as a random alias)",
    title: "Student",
    summary: "The person who needs help. Tells their story once and controls who sees it.",
    sees: ["Their own story and cases", "A live tracker of every task", "Every time staff open their case"],
    does: ["Writes the story", "Chooses their circle", "Chats with the Circle Lead", "Reveals identity when ready"],
    never: "Never has to repeat the story to another office.",
    home: "/student",
  },
  {
    key: "lead",
    role: "lead",
    email: "lead@safecircle.demo",
    person: "Ms. Anjali Sharma",
    title: "Circle Lead",
    summary: "One wellbeing advisor who owns the case and coordinates every department.",
    sees: ["All incoming cases, urgent ones first", "The story, as the student allowed", "Cases untouched for 48 hours"],
    does: ["Takes a case", "Chats with the student", "Sends action cards to departments", "Resolves the case"],
    never: "Can't send a task to a team the student left out of their circle.",
    home: "/lead",
  },
  {
    key: "attendance",
    role: "dept",
    department: "attendance",
    email: "attendance@safecircle.demo",
    person: "Mr. Suresh Kumar",
    title: "Attendance office",
    summary: "A task-only department. Gets a clear instruction, never the reason behind it.",
    sees: ["Only action cards sent to attendance", "The student's name and roll number on the card"],
    does: ["Holds penalties, marks absences", "Presses Done"],
    never: "Never sees the student's story.",
    home: "/dept",
  },
  {
    key: "academics",
    role: "dept",
    department: "academics",
    email: "tutor@safecircle.demo",
    person: "Dr. Kavita Rao",
    title: "Tutor",
    summary: "A task-only department for academic adjustments.",
    sees: ["Only action cards sent to tutors"],
    does: ["Gives extensions or re-tests", "Presses Done"],
    never: "Never sees the student's story.",
    home: "/dept",
  },
  {
    key: "hostel",
    role: "dept",
    department: "hostel",
    email: "hostel@safecircle.demo",
    person: "Mr. Harish Singh",
    title: "Hostel warden",
    summary: "A task-only department for room and hostel changes.",
    sees: ["Only action cards sent to the hostel"],
    does: ["Arranges room changes", "Presses Done"],
    never: "Never sees the student's story.",
    home: "/dept",
  },
  {
    key: "counselling",
    role: "dept",
    department: "counselling",
    email: "counselling@safecircle.demo",
    person: "Dr. Meera Iyer",
    title: "Counselling centre",
    summary: "A story-reader department. Can read the story, but only if the student allowed it.",
    sees: ["Action cards sent to counselling", "The story, only when the student put counselling in their circle"],
    does: ["Books sessions", "Reads the shared story so the student needn't repeat it"],
    never: "Every story view is logged and shown to the student.",
    home: "/dept",
  },
  {
    key: "anti_ragging",
    role: "dept",
    department: "anti_ragging",
    email: "antiragging@safecircle.demo",
    person: "Prof. Arjun Mehta",
    title: "Anti-ragging committee",
    summary: "A story-reader department that runs confidential inquiries.",
    sees: ["Action cards sent to the committee", "The story, only when the student allowed it"],
    does: ["Starts confidential inquiries", "Presses Done"],
    never: "Every story view is logged and shown to the student.",
    home: "/dept",
  },
];

export const demoByKey = (k: string) => DEMO_ACCOUNTS.find((a) => a.key === k);

/** Signs out whoever is signed in and signs in as the demo account, creating it on first use. */
export async function enterAs(key: DemoKey): Promise<string> {
  const a = demoByKey(key);
  if (!a) throw new Error("Unknown demo role");
  if (!DEMO_MODE || !DEMO_PASSWORD) throw new Error("Demo mode is turned off.");
  if (auth.currentUser) await signOut(auth);
  try {
    await signIn(a.email, DEMO_PASSWORD);
  } catch (e: any) {
    const code: string = e?.code ?? "";
    const missing = code.includes("invalid-credential") || code.includes("user-not-found");
    if (!missing) throw e;
    // First time this demo role is used: create it.
    if (a.role === "student") await signUpStudent(a.email, DEMO_PASSWORD);
    else
      await joinStaff({
        name: a.person,
        email: a.email,
        password: DEMO_PASSWORD,
        role: a.role,
        department: a.department,
        code: STAFF_CODE,
      });
  }
  return a.home;
}

/** Which demo role (if any) the signed-in user is. */
export function demoKeyFor(email?: string | null): DemoKey | null {
  if (!email) return null;
  return DEMO_ACCOUNTS.find((a) => a.email === email)?.key ?? null;
}
