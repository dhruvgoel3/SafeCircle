import { AlertTriangle, Clock, Flag, Hand } from "lucide-react";

export const REASON_ICON: Record<string, any> = {
  "High risk": AlertTriangle,
  "Student asked for a person": Hand,
  "Flagged by a department": Flag,
  "Task overdue": Clock,
  "Plan not confirmed": Clock,
};
