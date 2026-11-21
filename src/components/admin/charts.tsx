"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

/* ──────────────────────────────────────────────────────────────
   Charts in the poster language: no rounded corners, no soft
   fills, hard offset tooltips, condensed uppercase furniture.
   ────────────────────────────────────────────────────────────── */

const AX_BLUE = "#203FD7";
const AX_YELLOW = "#FED501";
const AX_YELLOW_600 = "#D4B000";
const AX_GREEN = "#3F9268";
const GRID = "var(--border-soft)";
const MUTED = "var(--text-muted)";

/** Barlow Condensed, tracked out — the same furniture as .ax-label. */
const axis = {
  stroke: MUTED,
  tickLine: false,
  axisLine: false,
  tick: {
    fill: MUTED,
    fontSize: 10,
    fontFamily: "var(--font-condensed)",
    letterSpacing: "0.1em",
    textTransform: "uppercase" as const,
  },
};

const tooltipStyle = {
  contentStyle: {
    background: "var(--bg-elevated)",
    border: "2px solid var(--border)",
    borderRadius: 0,
    fontSize: 12,
    boxShadow: "3px 3px 0 0 var(--edge)",
  },
  labelStyle: {
    color: "var(--text)",
    fontFamily: "var(--font-condensed)",
    fontWeight: 700,
    textTransform: "uppercase" as const,
    letterSpacing: "0.1em",
    fontSize: 11,
  },
  itemStyle: { color: "var(--text)" },
};

export function AttendanceTrendChart({
  data,
}: {
  data: { week: string; rate: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
        <defs>
          {/* Hatched rather than a gradient wash — the speed stripes, at the bolt's angle. */}
          <pattern id="ax-hatch" width="8" height="8" patternTransform="rotate(-68)" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="transparent" />
            <line x1="0" y1="0" x2="0" y2="8" stroke={AX_BLUE} strokeWidth="2.5" strokeOpacity="0.4" />
          </pattern>
        </defs>
        <CartesianGrid stroke={GRID} strokeWidth={1} vertical={false} />
        <XAxis dataKey="week" {...axis} />
        <YAxis {...axis} unit="%" domain={[0, 100]} />
        <Tooltip {...tooltipStyle} formatter={(v: number) => [`${v}%`, "Attendance"]} />
        <Area
          type="linear"
          dataKey="rate"
          stroke={AX_BLUE}
          strokeWidth={3}
          fill="url(#ax-hatch)"
          dot={{ r: 0 }}
          activeDot={{ r: 4, fill: AX_YELLOW, stroke: "var(--border)", strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function XpOverTimeChart({
  data,
}: {
  data: { week: string; xp: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid stroke={GRID} strokeWidth={1} vertical={false} />
        <XAxis dataKey="week" {...axis} />
        <YAxis {...axis} />
        <Tooltip {...tooltipStyle} />
        <Line
          type="linear"
          dataKey="xp"
          stroke={AX_YELLOW_600}
          strokeWidth={3}
          dot={false}
          activeDot={{ r: 4, fill: AX_YELLOW, stroke: "var(--border)", strokeWidth: 2 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function DepartmentBarChart({
  data,
}: {
  data: { name: string; value: number; color: string }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
        <CartesianGrid stroke={GRID} strokeWidth={1} vertical={false} />
        <XAxis dataKey="name" {...axis} interval={0} angle={-18} textAnchor="end" height={54} />
        <YAxis {...axis} />
        <Tooltip {...tooltipStyle} cursor={{ fill: "var(--bg-subtle)" }} />
        {/* Square bars with an ink keyline, like a printed bar chart. */}
        <Bar dataKey="value" stroke="var(--border)" strokeWidth={2}>
          {data.map((d) => (
            <Cell key={d.name} fill={d.color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function SportRadarChart({
  data,
}: {
  data: { sport: string; sessions: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke={GRID} gridType="polygon" />
        <PolarAngleAxis
          dataKey="sport"
          tick={{
            fill: MUTED,
            fontSize: 10,
            fontFamily: "var(--font-condensed)",
            letterSpacing: "0.1em",
          }}
        />
        <Radar
          dataKey="sessions"
          stroke={AX_BLUE}
          fill={AX_BLUE}
          fillOpacity={0.22}
          strokeWidth={2.5}
        />
        <Tooltip {...tooltipStyle} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

export function AttendanceDonut({
  attended,
  missed,
}: {
  attended: number;
  missed: number;
}) {
  const data = [
    { name: "Attended", value: attended, color: AX_GREEN },
    { name: "Missed", value: missed, color: "var(--bg-subtle)" },
  ];
  // Recharts marks each slice role="img" with no text. The numbers are said
  // once, in words, and the drawing is hidden from assistive tech.
  return (
    <div role="img" aria-label={`Attended ${attended}, missed ${missed}`}>
    <div aria-hidden>
    <ResponsiveContainer width="100%" height={200}>
      <PieChart tabIndex={-1}>
        <Pie
          data={data}
          dataKey="value"
          innerRadius="62%"
          outerRadius="88%"
          paddingAngle={0}
          startAngle={90}
          endAngle={-270}
          stroke="var(--border)"
          strokeWidth={2}
          rootTabIndex={-1}
        >
          {data.map((d) => (
            <Cell key={d.name} fill={d.color} />
          ))}
        </Pie>
        <Tooltip {...tooltipStyle} />
        <Legend
          verticalAlign="bottom"
          iconType="square"
          wrapperStyle={{
            fontSize: 10,
            color: MUTED,
            fontFamily: "var(--font-condensed)",
            textTransform: "uppercase",
            letterSpacing: "0.12em",
          }}
        />
      </PieChart>
    </ResponsiveContainer>
    </div>
    </div>
  );
}

/** Weekly activity grid in the brand palette — squared cells, ink keylines. */
export function ActivityHeatmap({
  weeks,
}: {
  weeks: { date: string; sessions: number }[];
}) {
  const max = Math.max(1, ...weeks.map((w) => w.sessions));
  const shade = (n: number) => {
    if (n === 0) return "var(--bg-subtle)";
    const t = n / max;
    if (t < 0.34) return "#DCE2FB";
    if (t < 0.67) return "#4C66E3";
    return AX_BLUE;
  };

  return (
    <div className="flex flex-wrap gap-1.5">
      {weeks.map((w) => (
        <div
          key={w.date}
          title={`${new Date(w.date).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
          })} · ${w.sessions} ${w.sessions === 1 ? "session" : "sessions"}`}
          className="size-5 border-2 border-[var(--border)] transition-transform hover:scale-125"
          style={{ background: shade(w.sessions) }}
        />
      ))}
    </div>
  );
}
