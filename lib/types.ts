import type { DeptId, TagId } from "./constants";

export type Role = "student" | "lead" | "dept";

export interface Profile {
  uid: string;
  role: Role;
  alias?: string; // students: the name staff see until reveal
  name?: string; // staff display name
  department?: DeptId; // dept users
  roll?: string; // students who signed up with their university details
  program?: string;
  verified?: boolean;
  lastCaseAt?: any;
}

export type Consent = Record<DeptId, boolean>;

export interface Identity {
  name: string;
  roll: string;
  program: string;
}

export interface CaseDoc {
  id: string;
  studentUid: string;
  alias: string;
  code: string;
  title: string;
  tags: TagId[];
  urgent: boolean;
  status: "new" | "active" | "resolved";
  consent: Consent;
  revealed: boolean;
  identity: Identity | null;
  leadUid: string | null;
  leadName: string | null;
  firstContactAt?: any;
  // AI planning
  planStatus?: "analysing" | "review" | "confirmed";
  plan?: import("./plan").Plan;
  summary?: string;
  risk?: import("./plan").Risk;
  riskReason?: string;
  removedDepts?: string[];
  confirmedAt?: any;
  wantsHuman?: boolean;
  updates?: { at: any; text: string }[];
  createdAt: any;
  updatedAt: any;
}

export interface ActionDoc {
  id: string;
  caseId: string;
  studentUid: string;
  department: DeptId;
  title: string;
  note: string;
  reviewDate: string;
  status: "open" | "blocked" | "done" | "cancelled";
  studentLabel: string;
  kind?: string;
  reason?: string;
  dependsOn?: string[];
  unblocks?: string[];
  waitingFor?: string[];
  blockedReason?: "identity" | "dependency" | null;
  dueAt?: any;
  flagged?: boolean;
  flagReason?: string;
  flaggedBy?: string;
  flaggedAt?: any;
  createdBy: string;
  createdAt: any;
  doneAt?: any;
  doneBy?: string;
}

export interface MessageDoc {
  id: string;
  from: "student" | "lead";
  senderName: string;
  text: string;
  at: any;
}

export interface LogDoc {
  id: string;
  caseId: string;
  studentUid: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  what: string;
  at: any;
}

export interface CheckinDoc {
  id: string; // YYYY-MM-DD
  mood: 1 | 2 | 3 | 4 | 5;
  note?: string;
  at: any;
}
