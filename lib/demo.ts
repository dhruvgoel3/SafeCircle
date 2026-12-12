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
    does: ["Writes the story once", "Checks the AI plan, removes any team", "Adds what they missed", "Shares identity when ready"],
    never: "Never has to repeat the story to another office.",
    home: "/student",
  },
  {
    key: "lead",
    role: "lead",
    email: "lead@safecircle.demo",
    person: "Ms. Anjali Sharma",
    title: "Wellbeing lead",
    summary: "The human in the loop. SafeCircle AI coordinates the routine work; she steps in where a person is needed.",
    sees: ["Cases needing a human: high risk, flags, overdue, requests", "Every AI plan and task", "The story, as the student allowed"],
    does: ["Steps in and talks to the student", "Overrides the AI: add, cancel or start tasks", "Handles department flags", "Resolves cases"],
    never: "Is never the bottleneck: routine cases move without her.",
    home: "/lead",
  },
  {
    key: "attendance",
    role: "dept",
    department: "attendance",
    email: "attendance@safecircle.demo",
    person: "Mr. Suresh Kumar",
    title: "Academic Affairs and Dean's Office",
    summary: "A task-only department. Gets a clear instruction, never the reason behind it.",
    sees: ["Only tasks sent to attendance", "The student's name and roll number on the task"],
    does: ["Holds penalties, condones absences", "Presses Done, which unblocks anything waiting", "Flags a task for a human"],
    never: "Never sees the student's story.",
    home: "/dept",
  },
  {
    key: "academics",
    role: "dept",
    department: "academics",
    email: "tutor@safecircle.demo",
    person: "Dr. Kavita Rao",
    title: "Examination and Records Cell",
    summary: "A task-only department for academic adjustments.",
    sees: ["Only tasks sent to tutors"],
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
    title: "Student Welfare and Hostel Affairs",
    summary: "A task-only department for room and hostel changes.",
    sees: ["Only tasks sent to the hostel"],
    does: ["Arranges room changes", "Presses Done, which starts the anti-ragging inquiry"],
    never: "Never sees the student's story.",
    home: "/dept",
  },
  {
    key: "counselling",
    role: "dept",
    department: "counselling",
    email: "counselling@safecircle.demo",
    person: "Dr. Meera Iyer",
    title: "Medical and Health Center",
    summary: "A story-reader department. Can read the story, but only if the student allowed it.",
    sees: ["Tasks sent to counselling", "The story, only when counselling is on the student's plan"],
    does: ["Accepts and books sessions", "Asks the student for a slot", "Suggests help from another team"],
    never: "Every story view is logged and shown to the student.",
    home: "/dept",
  },
  {
    key: "anti_ragging",
    role: "dept",
    department: "anti_ragging",
    email: "antiragging@safecircle.demo",
    person: "Prof. Arjun Mehta",
    title: "Anti-Ragging Committee",
    summary: "A story-reader department that runs confidential inquiries.",
    sees: ["Tasks sent to the committee", "The story, only when the student allowed it"],
    does: ["Starts confidential inquiries", "Waits for the room change first, automatically"],
    never: "Every story view is logged and shown to the student.",
    home: "/dept",
  },
  {
    key: "accounts",
    role: "dept",
    department: "accounts",
    email: "accounts@safecircle.demo",
    person: "Ms. Priya Nair",
    title: "Accounts and Scholarship Office",
    summary: "A task-only department for fees and scholarships.",
    sees: ["Only tasks sent to accounts"],
    does: ["Sets up instalments, helps with scholarships"],
    never: "Never sees the student's story.",
    home: "/dept",
  },
  {
    key: "placement",
    role: "dept",
    department: "placement",
    email: "placement@safecircle.demo",
    person: "Mr. Rahul Verma",
    title: "Training and Placement Cell",
    summary: "A task-only department for resumes, internships and job drives.",
    sees: ["Only tasks sent to placement"],
    does: ["Reviews resumes, registers students for drives"],
    never: "Never sees the student's story.",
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
