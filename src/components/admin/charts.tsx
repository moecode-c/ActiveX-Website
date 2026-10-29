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

const AX_BLUE = "#203FD7";
const AX_YELLOW = "#FED501";
const GRID = "var(--border)";
const MUTED = "var(--text-muted)";

const axis = {
  stroke: MUTED,
  fontSize: 11,
  tickLine: false,
  axisLine: false,
};

const tooltipStyle = {
  contentStyle: {
    background: "var(--bg-elevated)",
    border: "1px solid var(--border)",
    borderRadius: 12,
    fontSize: 12,
    boxShadow: "var(--shadow-ax)",
  },
  labelStyle: { color: "var(--text)", fontWeight: 600 },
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
          <linearGradient id="ax-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={AX_BLUE} stopOpacity={0.35} />
            <stop offset="100%" stopColor={AX_BLUE} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey="week" {...axis} />
        <YAxis {...axis} unit="%" domain={[0, 100]} />
        <Tooltip {...tooltipStyle} formatter={(v: number) => [`${v}%`, "Attendance"]} />
        <Area
          type="monotone"
          dataKey="rate"
          stroke={AX_BLUE}
          strokeWidth={2.5}
          fill="url(#ax-area)"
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
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey="week" {...axis} />
        <YAxis {...axis} />
        <Tooltip {...tooltipStyle} />
        <Line
          type="monotone"
          dataKey="xp"
          stroke={AX_YELLOW}
          strokeWidth={3}
          dot={false}
          activeDot={{ r: 5, fill: AX_YELLOW }}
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
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey="name" {...axis} interval={0} angle={-18} textAnchor="end" height={54} />
        <YAxis {...axis} />
        <Tooltip {...tooltipStyle} cursor={{ fill: "var(--bg-subtle)" }} />
        <Bar dataKey="value" radius={[8, 8, 0, 0]}>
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
        <PolarGrid stroke={GRID} />
        <PolarAngleAxis dataKey="sport" tick={{ fill: MUTED, fontSize: 11 }} />
        <Radar
          dataKey="sessions"
          stroke={AX_BLUE}
          fill={AX_BLUE}
          fillOpacity={0.28}
          strokeWidth={2}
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
    { name: "Attended", value: attended, color: "#4C9F70" },
    { name: "Missed", value: missed, color: "#E6E8EF" },
  ];
  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          innerRadius="62%"
          outerRadius="88%"
          paddingAngle={2}
          startAngle={90}
          endAngle={-270}
        >
          {data.map((d) => (
            <Cell key={d.name} fill={d.color} stroke="none" />
          ))}
        </Pie>
        <Tooltip {...tooltipStyle} />
        <Legend
          verticalAlign="bottom"
          iconType="circle"
          wrapperStyle={{ fontSize: 12, color: MUTED }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

/** GitHub-style weekly activity grid in the brand palette. */
export function ActivityHeatmap({
  weeks,
}: {
  weeks: { date: string; sessions: number }[];
}) {
  const max = Math.max(1, ...weeks.map((w) => w.sessions));
  const shade = (n: number) => {
    if (n === 0) return "var(--bg-subtle)";
    const t = n / max;
    if (t < 0.34) return "#DDE3FB";
    if (t < 0.67) return "#4C66E3";
    return "#203FD7";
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
          className="size-5 rounded-[4px] border border-[var(--border)] transition-transform hover:scale-125"
          style={{ background: shade(w.sessions) }}
        />
      ))}
    </div>
  );
}
