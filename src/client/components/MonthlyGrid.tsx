import { fmtGBP, MONTH_LABELS } from "../lib/format";
import type { YearSummary, Status } from "../../shared/types";

const STATUS_DOT: Record<Status, string> = {
  Active: "bg-emerald-500",
  Pending: "bg-amber-500",
  Paused: "bg-slate-400",
  Churned: "bg-rose-500",
};

export function MonthlyGrid({
  summary,
  onProjectClick,
  onEditCostsClick,
}: {
  summary: YearSummary;
  onProjectClick?: (projectId: string) => void;
  onEditCostsClick?: () => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            <th className="sticky left-0 z-10 bg-slate-50 px-3 py-2 text-left font-medium">Project</th>
            {MONTH_LABELS.map((m) => (
              <th key={m} className="px-2 py-2 text-right font-medium">{m}</th>
            ))}
            <th className="px-3 py-2 text-right font-medium">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {summary.per_project.length === 0 && (
            <tr>
              <td colSpan={14} className="px-3 py-8 text-center text-slate-400">
                No active projects yet. Add one to populate the grid.
              </td>
            </tr>
          )}
          {summary.per_project.map((p) => (
            <tr
              key={p.project_id}
              onClick={() => onProjectClick?.(p.project_id)}
              className={"hover:bg-slate-50/60 " + (onProjectClick ? "cursor-pointer" : "")}
            >
              <td className="sticky left-0 z-10 bg-white px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className={"inline-block h-2 w-2 rounded-full " + STATUS_DOT[p.status]} />
                  <span className="font-medium text-slate-800">{p.name}</span>
                  <span className="text-xs text-slate-400">{p.project_type}</span>
                </div>
              </td>
              {p.months.map((v, i) => (
                <td key={i} className={"px-2 py-2 text-right tabular-nums " + (v === 0 ? "text-slate-300" : "")}>
                  {v ? fmtGBP(v) : "—"}
                </td>
              ))}
              <td className="px-3 py-2 text-right font-semibold tabular-nums">{fmtGBP(p.total)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="bg-slate-50 text-slate-700">
          <tr className="border-t border-slate-200">
            <td className="sticky left-0 z-10 bg-slate-50 px-3 py-2 font-medium">Total Incentive</td>
            {summary.months.map((m) => (
              <td key={m.month} className="px-2 py-2 text-right tabular-nums">{fmtGBP(m.total_incentive)}</td>
            ))}
            <td className="px-3 py-2 text-right font-semibold tabular-nums">{fmtGBP(summary.totals.incentive)}</td>
          </tr>
          <tr>
            <td className="sticky left-0 z-10 bg-slate-50 px-3 py-2 font-medium">Freelance</td>
            {summary.months.map((m) => (
              <td key={m.month} className={"px-2 py-2 text-right tabular-nums " + (m.freelance === 0 ? "text-slate-300" : "text-slate-500")}>
                {m.freelance ? fmtGBP(m.freelance) : "—"}
              </td>
            ))}
            <td className="px-3 py-2 text-right tabular-nums text-slate-500">{fmtGBP(summary.totals.freelance)}</td>
          </tr>
          <tr>
            <td
              className={"sticky left-0 z-10 bg-slate-50 px-3 py-2 font-medium " + (onEditCostsClick ? "cursor-pointer hover:text-slate-900" : "")}
              onClick={onEditCostsClick}
            >
              Basic Salary {onEditCostsClick && <span className="ml-1 text-xs text-slate-400">(edit)</span>}
            </td>
            {summary.months.map((m) => (
              <td key={m.month} className="px-2 py-2 text-right tabular-nums text-slate-500">{fmtGBP(m.basic_salary)}</td>
            ))}
            <td className="px-3 py-2 text-right tabular-nums text-slate-500">{fmtGBP(summary.totals.basic_salary)}</td>
          </tr>
          <tr>
            <td className="sticky left-0 z-10 bg-slate-50 px-3 py-2 font-medium">Sales Bounce</td>
            {summary.months.map((m) => (
              <td key={m.month} className="px-2 py-2 text-right tabular-nums text-slate-500">{fmtGBP(m.sales_bounce)}</td>
            ))}
            <td className="px-3 py-2 text-right tabular-nums text-slate-500">{fmtGBP(summary.totals.sales_bounce)}</td>
          </tr>
          <tr className="border-t border-slate-200">
            <td className="sticky left-0 z-10 bg-slate-50 px-3 py-2 font-semibold">Grand Total</td>
            {summary.months.map((m) => (
              <td key={m.month} className="px-2 py-2 text-right font-semibold tabular-nums">{fmtGBP(m.grand_total)}</td>
            ))}
            <td className="px-3 py-2 text-right font-bold tabular-nums">{fmtGBP(summary.totals.grand_total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
