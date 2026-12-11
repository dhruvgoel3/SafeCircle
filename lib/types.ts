import type { DeptId, TagId } from "./constants";

export type Role = "student" | "lead" | "dept";

export interface Profile {
  uid: string;
  role: Role;
  alias?: string; // students: the name staff see until reveal
  name?: string; // staff display name
  department?: DeptId; // dept users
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
  status: "open" | "done";
  studentLabel: string;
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
