import clsx from "clsx";
import { DANGER_WORDS, TAGS, TagId } from "./constants";

export const cx = clsx;

const ADJ = ["Quiet", "Steady", "Bright", "Gentle", "Brave", "Calm", "Kind", "Clear", "Warm", "Bold", "Still", "Swift"];
const NOUN = ["Falcon", "River", "Cedar", "Lantern", "Harbor", "Comet", "Willow", "Pebble", "Kestrel", "Meadow", "Ember", "Orchid"];

export function makeAlias() {
  const a = ADJ[Math.floor(Math.random() * ADJ.length)];
  const n = NOUN[Math.floor(Math.random() * NOUN.length)];
  return `${a} ${n}`;
}

const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function makeCode() {
  let s = "";
  for (let i = 0; i < 4; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return `SC-${s}`;
}

export function detectTags(text: string): TagId[] {
  const t = text.toLowerCase();
  return (Object.keys(TAGS) as TagId[]).filter((id) => TAGS[id].words.some((w) => t.includes(w)));
}

export function detectDanger(text: string) {
  const t = text.toLowerCase();
  return DANGER_WORDS.some((w) => t.includes(w));
}

export function toDate(v: any): Date | null {
  if (!v) return null;
  if (v instanceof Date) return v;
  if (typeof v.toDate === "function") return v.toDate();
  if (typeof v.seconds === "number") return new Date(v.seconds * 1000);
  return null;
}

export function timeAgo(v: any) {
  const d = toDate(v);
  if (!d) return "just now";
  const s = Math.max(0, (Date.now() - d.getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ago`;
  const dd = Math.floor(h / 24);
  return `${dd} day${dd > 1 ? "s" : ""} ago`;
}

export function formatDate(v: any, withTime = false) {
  const d = toDate(v);
  if (!d) return "";
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
}

export const HOURS_48 = 48 * 3600 * 1000;

export function needsAttention(c: { updatedAt?: any; status?: string }) {
  const d = toDate(c.updatedAt);
  if (!d || c.status === "resolved") return false;
  return Date.now() - d.getTime() > HOURS_48;
}

export function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
