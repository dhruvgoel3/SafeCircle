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
}

/**
 * The signature SafeCircle visual: the student sits at the centre, the Circle Lead on the
 * inner ring (always present), departments on the outer ring. Members inside the circle are
 * filled and joined by a solid line; members outside are hollow with a dashed line.
 * Story-access members carry a small dot so you can tell "reads story" from "gets actions only".
 */
export default function CircleViz({ consent, onToggle, centerLabel = "You", leadLabel = "Circle Lead", size = 360, animate = false }: Props) {
  const c = 200;
  const outer = 142;
  const inner = 64;
  const n = CIRCLE.length;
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
      aria-label={`Your circle: ${nodes.filter((x) => x.on).map((x) => x.m.name).join(", ") || "only your Circle Lead"}`}
      className="max-w-full"
    >
      {/* rings */}
      <circle cx={c} cy={c} r={outer} fill="none" stroke="#C3CCC6" strokeWidth="1" strokeDasharray="2 6" />
      <circle cx={c} cy={c} r={inner} fill="#EEF5F1" stroke="#DDEBE5" strokeWidth="1" />

      {/* spokes */}
      {nodes.map(({ m, x, y, on }) => (
        <line
          key={`l-${m.id}`}
          x1={c}
          y1={c}
          x2={x}
          y2={y}
          stroke={on ? "#2C6A5C" : "#C3CCC6"}
          strokeWidth={on ? 1.5 : 1}
          strokeDasharray={on ? undefined : "3 5"}
          style={{ transition: "stroke 250ms" }}
        />
      ))}

      {/* lead on inner ring */}
      <g>
        <circle cx={c} cy={c - inner} r="16" fill="#3F4F8C" />
        <text x={c} y={c - inner + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">
          CL
        </text>
        <text x={c + 24} y={c - inner + 4} fontSize="11" fill="#4B5866" fontWeight="600">
          {leadLabel}
        </text>
      </g>

      {/* centre: the student */}
      <circle cx={c} cy={c} r="30" fill="#15202A" className={animate ? "animate-ring-in" : undefined} style={{ transformOrigin: "200px 200px" }} />
      <text x={c} y={c + 4.5} textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">
        {centerLabel}
      </text>

      {/* departments */}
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
              fill={on ? "#2C6A5C" : "#FFFFFF"}
              stroke={on ? "#2C6A5C" : "#C3CCC6"}
              strokeWidth="1.5"
              style={{ transition: "fill 250ms, stroke 250ms" }}
            />
            {m.access === "story" && <circle cx={x + 15} cy={y - 15} r="5" fill={on ? "#A8690F" : "#DCE2DD"} stroke="#fff" strokeWidth="1.5" />}
            <text x={x} y={y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill={on ? "#fff" : "#7C8893"}>
              {m.short.slice(0, 2).toUpperCase()}
            </text>
            <text x={x} y={labelY} textAnchor="middle" fontSize="12" fontWeight="600" fill={on ? "#15202A" : "#7C8893"}>
              {m.short}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
