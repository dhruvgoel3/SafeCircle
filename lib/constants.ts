export type DeptId = "counselling" | "anti_ragging" | "attendance" | "academics" | "hostel" | "accounts" | "placement";
export type TagId = "ragging" | "attendance" | "academics" | "hostel" | "wellbeing" | "money" | "career";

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
    name: "Medical and Health Center",
    short: "Medical",
    access: "story",
    needsIdentity: false,
    sees: "Can read your story, so you don't have to repeat it in your first session.",
    templates: ["Book a first counselling session", "Priority session this week"],
  },
  {
    id: "anti_ragging",
    name: "Anti-Ragging Committee",
    short: "Anti-ragging",
    access: "story",
    needsIdentity: false,
    sees: "Can read your story to start a confidential inquiry. They never share who reported.",
    templates: ["Start a confidential inquiry", "Increase checks in the hostel block"],
  },
  {
    id: "attendance",
    name: "Academic Affairs and Dean's Office",
    short: "Academic",
    access: "action",
    needsIdentity: true,
    sees: "Never sees your story. Only gets a task like “hold the attendance penalty”.",
    templates: ["Hold attendance penalty while a support case is active", "Mark recent absences as medical/support leave"],
  },
  {
    id: "academics",
    name: "Examination and Records Cell",
    short: "Exams",
    access: "action",
    needsIdentity: true,
    sees: "Never sees your story. Only gets a task like “give a deadline extension”.",
    templates: ["Give a 1-week extension on pending assignments", "Allow a re-test for the missed internal"],
  },
  {
    id: "hostel",
    name: "Student Welfare and Hostel Affairs",
    short: "Hostel",
    access: "action",
    needsIdentity: true,
    sees: "Never sees your story. Only gets a task like “arrange a room change”.",
    templates: ["Arrange a room change", "Assign a quieter floor"],
  },
  {
    id: "accounts",
    name: "Accounts and Scholarship Office",
    short: "Accounts",
    access: "action",
    needsIdentity: true,
    sees: "Never sees your story. Only gets a task like “set up a fee instalment plan”.",
    templates: ["Set up a fee instalment plan", "Help with a scholarship application"],
  },
  {
    id: "placement",
    name: "Training and Placement Cell",
    short: "Placement",
    access: "action",
    needsIdentity: true,
    sees: "Never sees your story. Only gets a task like “review the student's resume”.",
    templates: ["Review the student's resume", "Help with internships and job drives"],
  },
];

export const circleById = (id: string) => CIRCLE.find((m) => m.id === id);

export const TAGS: Record<TagId, { label: string; words: string[]; suggests: DeptId }> = {
  career: { label: "Career", words: ["internship", "placement", "resume", "job", "interview"], suggests: "placement" },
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

export const MOODS = [
  { value: 1, label: "Struggling", face: "😞" },
  { value: 2, label: "Low", face: "🙁" },
  { value: 3, label: "Okay", face: "😐" },
  { value: 4, label: "Good", face: "🙂" },
  { value: 5, label: "Great", face: "😄" },
] as const;

export interface Resource {
  id: string;
  title: string;
  minutes: number;
  for: TagId[];
  steps: string[];
}

/** Short, practical self-help for the time between asking and being seen. */
export const RESOURCES: Resource[] = [
  {
    id: "breathing",
    title: "Box breathing for a racing mind",
    minutes: 2,
    for: ["wellbeing", "ragging", "academics"],
    steps: [
      "Breathe in through your nose for 4 counts.",
      "Hold for 4 counts.",
      "Breathe out slowly for 4 counts.",
      "Hold for 4 counts. Repeat four times.",
    ],
  },
  {
    id: "ragging-rights",
    title: "Your rights if you are being ragged",
    minutes: 3,
    for: ["ragging", "hostel"],
    steps: [
      "Ragging is a punishable offence under UGC regulations, in any form: physical, verbal or online.",
      "Every college must have an anti-ragging committee and squad. You can report confidentially.",
      "The National Anti-Ragging Helpline is free and open 24×7: 1800-180-5522.",
      "Write down dates, places and names while you remember them. It helps any inquiry.",
    ],
  },
  {
    id: "exam-plan",
    title: "A 15-minute plan when exams feel too big",
    minutes: 5,
    for: ["academics", "wellbeing"],
    steps: [
      "Write every topic on paper. Seeing it all usually makes it smaller.",
      "Circle the three that count for the most marks.",
      "Study one of them for 25 minutes, then take a 5-minute break away from your phone.",
      "Tell your tutor early if you're behind. Extensions are easier before the deadline.",
    ],
  },
  {
    id: "sleep",
    title: "Resetting your sleep this week",
    minutes: 3,
    for: ["wellbeing", "hostel"],
    steps: [
      "Wake up at the same time every day, even after a bad night.",
      "No screens in bed for the last 30 minutes. Keep the phone across the room.",
      "If you can't sleep after 20 minutes, get up, read something dull, and try again.",
    ],
  },
  {
    id: "attendance",
    title: "Behind on attendance? What to do first",
    minutes: 2,
    for: ["attendance", "academics"],
    steps: [
      "Check your exact percentage on the student portal so you know the real gap.",
      "Keep any medical slips or proof of what's been happening.",
      "Add it to your case and SafeCircle AI asks for a support hold. The attendance office only sees the task, never your story.",
    ],
  },
  {
    id: "money",
    title: "When fees or money are the worry",
    minutes: 3,
    for: ["money"],
    steps: [
      "Most universities can split fees into instalments if you ask before the due date.",
      "Check the National Scholarship Portal and your state's scholarship site for open schemes.",
      "Mention fees in your case and you'll be connected with accounts without sharing your story.",
    ],
  },
];
