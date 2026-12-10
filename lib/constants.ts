export type DeptId = "counselling" | "anti_ragging" | "attendance" | "academics" | "hostel";
export type TagId = "ragging" | "attendance" | "academics" | "hostel" | "wellbeing" | "money";

export type Access = "story" | "action";

export interface CircleMember {
  id: DeptId;
  name: string; // full name shown in lists
  short: string; // short label for the circle diagram
  access: Access; // "story" = may read the story if allowed, "action" = only ever gets action cards
  needsIdentity: boolean; // touches official records, so the student must reveal identity first
  sees: string; // plain-language description of what this member sees
  templates: string[]; // quick action templates for the Circle Lead
}

export const CIRCLE: CircleMember[] = [
  {
    id: "counselling",
    name: "Counselling centre",
    short: "Counselling",
    access: "story",
    needsIdentity: false,
    sees: "Can read your story, so you don't have to repeat it in your first session.",
    templates: ["Book a first counselling session", "Priority session this week"],
  },
  {
    id: "anti_ragging",
    name: "Anti-ragging committee",
    short: "Anti-ragging",
    access: "story",
    needsIdentity: false,
    sees: "Can read your story to start a confidential inquiry. They never share who reported.",
    templates: ["Start a confidential inquiry", "Increase checks in the hostel block"],
  },
  {
    id: "attendance",
    name: "Attendance office",
    short: "Attendance",
    access: "action",
    needsIdentity: true,
    sees: "Never sees your story. Only gets a task like “hold the attendance penalty”.",
    templates: ["Hold attendance penalty while a support case is active", "Mark recent absences as medical/support leave"],
  },
  {
    id: "academics",
    name: "Your tutor",
    short: "Tutor",
    access: "action",
    needsIdentity: true,
    sees: "Never sees your story. Only gets a task like “give a deadline extension”.",
    templates: ["Give a 1-week extension on pending assignments", "Allow a re-test for the missed internal"],
  },
  {
    id: "hostel",
    name: "Hostel warden",
    short: "Hostel",
    access: "action",
    needsIdentity: true,
    sees: "Never sees your story. Only gets a task like “arrange a room change”.",
    templates: ["Arrange a room change", "Assign a quieter floor"],
  },
];

export const circleById = (id: string) => CIRCLE.find((m) => m.id === id);

export const TAGS: Record<TagId, { label: string; words: string[]; suggests: DeptId }> = {
  ragging: {
    label: "Ragging",
    words: ["ragging", "ragged", "senior", "seniors", "bully", "bullied", "bullying", "harass", "threaten", "humiliat", "beat me", "forced me"],
    suggests: "anti_ragging",
  },
  attendance: {
    label: "Attendance",
    words: ["attendance", "attend", "atten", "absent", "skip", "skipping", "skipped", "missed class", "missing class", "classes", "shortage", "too short", "detained", "debarred", "bunk"],
    suggests: "attendance",
  },
  academics: {
    label: "Academics",
    words: ["marks", "exam", "grade", "assignment", "fail", "backlog", "study", "focus", "internal", "deadline", "cgpa", "sgpa"],
    suggests: "academics",
  },
  hostel: {
    label: "Hostel",
    words: ["hostel", "room", "roommate", "warden", "mess", "block"],
    suggests: "hostel",
  },
  wellbeing: {
    label: "Wellbeing",
    words: ["stress", "anxious", "anxiety", "sleep", "lonely", "alone", "sad", "panic", "overwhelm", "scared", "afraid", "crying", "depress", "tired", "fever", "sick", "ill ", "illness", "hospital", "health", "suffering"],
    suggests: "counselling",
  },
  money: {
    label: "Money",
    words: ["fees", "fee", "money", "scholarship", "loan", "afford"],
    suggests: "counselling",
  },
};

// Phrases that mean a student may be in danger right now. Kept simple on purpose.
export const DANGER_WORDS = [
  "kill myself",
  "end my life",
  "suicide",
  "want to die",
  "hurt myself",
  "harm myself",
  "self harm",
  "self-harm",
  "not safe",
  "unsafe",
  "beat me",
  "attack",
  "threatened to",
];

export const HELPLINES = [
  { name: "Emergency", number: "112", note: "Police, ambulance, fire" },
  { name: "Tele-MANAS", number: "14416", note: "Free 24×7 mental health support" },
  { name: "National Anti-Ragging Helpline", number: "1800-180-5522", note: "24×7, toll free" },
];

// Shared demo code that lets staff create Circle Lead / department accounts.
// The same value is checked server-side in firestore.rules.
export const STAFF_CODE_HINT = "Ask the hackathon team for the staff access code";
