import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from "recharts";
import { fmtGBP, MONTH_LABELS } from "../lib/format";
import type { YearSummary } from "../../shared/types";

const TYPE_COLORS: Record<string, string> = {
  "eCommerce WP": "#10b981",
  "eCommerce Titan": "#06b6d4",
  "Corporate WP": "#6366f1",
  "Corporate Strapi": "#a855f7",
  "Custom App": "#f59e0b",
};

export function MonthlyTotalsChart({ summary }: { summary: YearSummary }) {
  const data = summary.months.map((m, i) => ({
    month: MONTH_LABELS[i],
    grand: Math.round(m.grand_total),
  }));
  return (
    <ChartCard title={`Monthly Grand Total — ${summary.year}`}>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="month" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `£${(v / 1000).toFixed(0)}k`} />
          <Tooltip formatter={(v: number) => fmtGBP(v)} />
          <Bar dataKey="grand" fill="#0f172a" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function StackedByTypeChart({ summary }: { summary: YearSummary }) {
  const types = Array.from(new Set(summary.per_project.map((p) => p.project_type)));
  const data = MONTH_LABELS.map((label, i) => {
    const row: Record<string, number | string> = { month: label };
    for (const t of types) row[t] = 0;
    for (const p of summary.per_project) {
      row[p.project_type] = (row[p.project_type] as number) + p.months[i];
    }
    return row;
  });

  return (
    <ChartCard title="Incentive by Project Type">
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="month" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `£${(v / 1000).toFixed(0)}k`} />
          <Tooltip formatter={(v: number) => fmtGBP(v)} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {types.map((t) => (
            <Bar key={t} dataKey={t} stackId="a" fill={TYPE_COLORS[t] ?? "#64748b"} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function YearOverYearChart({
  summaries,
}: {
  summaries: YearSummary[];
}) {
  const data = summaries.map((s) => ({
    year: String(s.year),
    incentive: Math.round(s.totals.incentive),
    salary: Math.round(s.totals.basic_salary),
    bounce: Math.round(s.totals.sales_bounce),
    grand: Math.round(s.totals.grand_total),
  }));

  return (
    <ChartCard title="Year-over-Year Grand Total">
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="year" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `£${(v / 1000).toFixed(0)}k`} />
          <Tooltip formatter={(v: number) => fmtGBP(v)} />
          <Bar dataKey="grand" radius={[4, 4, 0, 0]}>
            {data.map((_, i) => (
              <Cell key={i} fill={i === data.length - 1 ? "#0f172a" : "#94a3b8"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 text-sm font-medium text-slate-700">{title}</div>
      {children}
    </div>
  );
}
