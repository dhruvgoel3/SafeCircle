"use client";

import { CIRCLE, DeptId } from "@/lib/constants";
import type { Consent } from "@/lib/types";
import { cx } from "@/lib/helpers";

interface Props {
  consent: Consent;
  onToggle?: (id: DeptId) => void;
  centerLabel?: string;
  leadLabel?: string;
  size?: number;
  animate?: boolean;
  dark?: boolean;
}

/**
 * The SafeCircle signature: the student at the centre, SafeCircle AI always on the inner ring,
 * departments on the outer ring. Inside the circle = filled ink + solid spoke. Outside = hollow + dashed.
 * A lime dot marks teams that may read the story; the rest only ever receive tasks.
 */
export default function CircleViz({ consent, onToggle, centerLabel = "You", leadLabel = "SafeCircle AI", size = 360, animate = false, dark = false }: Props) {
  const c = 200;
  const outer = 142;
  const inner = 64;
  const n = CIRCLE.length;
  const INK = dark ? "#FFFFFF" : "#11110D";
  const MUTE = dark ? "rgba(255,255,255,0.35)" : "rgba(17,17,13,0.28)";
  const nodes = CIRCLE.map((m, i) => {
    const a = (-90 + (360 / n) * i) * (Math.PI / 180);
    return { m, x: c + outer * Math.cos(a), y: c + outer * Math.sin(a), on: !!consent[m.id] };
  });

  return (
    <svg
      viewBox="0 0 400 400"
      width={size}
      height={size}
      role="img"
      aria-label={`Circle: ${nodes.filter((x) => x.on).map((x) => x.m.name).join(", ") || "only SafeCircle AI"}`}
      className="max-w-full"
    >
      <circle cx={c} cy={c} r={outer} fill="none" stroke={MUTE} strokeWidth="1" strokeDasharray="2 6" />
      <circle cx={c} cy={c} r={inner} fill="none" stroke={MUTE} strokeWidth="1" />

      {nodes.map(({ m, x, y, on }) => (
        <line
          key={`l-${m.id}`}
          x1={c}
          y1={c}
          x2={x}
          y2={y}
          stroke={on ? INK : MUTE}
          strokeWidth={on ? 1.5 : 1}
          strokeDasharray={on ? undefined : "3 5"}
          style={{ transition: "stroke 250ms" }}
        />
      ))}

      {/* SafeCircle AI, always present: it plans and coordinates */}
      <circle cx={c} cy={c - inner} r="16" fill="#D1F470" stroke="#11110D" strokeWidth="1" />
      <text x={c} y={c - inner + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="#11110D">
        AI
      </text>
      <text x={c + 24} y={c - inner + 4} fontSize="11" fill={INK} fontWeight="600">
        {leadLabel}
      </text>

      {/* the student */}
      <circle cx={c} cy={c} r="32" fill={dark ? "#D1F470" : "#11110D"} className={animate ? "animate-ring-in" : undefined} style={{ transformOrigin: "200px 200px" }} />
      <text x={c} y={c + 4.5} textAnchor="middle" fontSize="13" fontWeight="700" fill={dark ? "#11110D" : "#FFFFFF"}>
        {centerLabel}
      </text>

      {nodes.map(({ m, x, y, on }, i) => {
        const below = y > c + 10;
        const labelY = below ? y + 40 : y - 32;
        return (
          <g
            key={m.id}
            onClick={onToggle ? () => onToggle(m.id) : undefined}
            onKeyDown={onToggle ? (e) => (e.key === "Enter" || e.key === " ") && onToggle(m.id) : undefined}
            tabIndex={onToggle ? 0 : -1}
            role={onToggle ? "switch" : undefined}
            aria-checked={onToggle ? on : undefined}
            aria-label={onToggle ? `${m.name}: ${on ? "in your circle" : "outside your circle"}` : undefined}
            className={cx(onToggle && "cursor-pointer outline-none")}
            style={animate ? { animation: `ring-in 500ms cubic-bezier(.2,.8,.2,1) ${250 + i * 140}ms both`, transformOrigin: `${x}px ${y}px` } : undefined}
          >
            <circle
              cx={x}
              cy={y}
              r="22"
              fill={on ? INK : dark ? "transparent" : "#FFFFFF"}
              stroke={on ? INK : MUTE}
              strokeWidth="1.25"
              style={{ transition: "fill 250ms, stroke 250ms" }}
            />
            {m.access === "story" && <circle cx={x + 15} cy={y - 15} r="5.5" fill={on ? "#D1F470" : dark ? "transparent" : "#FFFFFF"} stroke={on ? "#11110D" : MUTE} strokeWidth="1" />}
            <text x={x} y={y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill={on ? (dark ? "#11110D" : "#FFFFFF") : MUTE}>
              {m.short.slice(0, 2).toUpperCase()}
            </text>
            <text x={x} y={labelY} textAnchor="middle" fontSize="12" fontWeight="600" fill={on ? INK : MUTE}>
              {m.short}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
