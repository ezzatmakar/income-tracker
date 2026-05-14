import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { fmtGBP, fmtPct } from "../lib/format";
import type { ForecastRow, Status } from "../../shared/types";

const STATUS_CHIP: Record<Status, string> = {
  Active: "bg-emerald-100 text-emerald-700",
  Pending: "bg-amber-100 text-amber-700",
  Paused: "bg-slate-200 text-slate-600",
  Churned: "bg-rose-100 text-rose-700",
};

export function ForecastView({ year }: { year: number }) {
  const [rows, setRows] = useState<ForecastRow[]>([]);
  const [grandTotal, setGrandTotal] = useState(0);
  const [includePending, setIncludePending] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    api.forecast(year, includePending)
      .then((r) => { setRows(r.rows); setGrandTotal(r.grand_total); setErr(null); })
      .catch((e) => setErr((e as Error).message));
  }, [year, includePending]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-800">Forecast — {year}</h2>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={includePending}
            onChange={(e) => setIncludePending(e.target.checked)}
          />
          Include Pending projects
        </label>
      </div>

      {err && <div className="text-sm text-rose-600">{err}</div>}

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-2 text-left font-medium">Project</th>
              <th className="px-3 py-2 text-left font-medium">Type</th>
              <th className="px-3 py-2 text-left font-medium">Status</th>
              <th className="px-3 py-2 text-right font-medium">Retainer</th>
              <th className="px-3 py-2 text-right font-medium">%</th>
              <th className="px-3 py-2 text-right font-medium">Active months</th>
              <th className="px-3 py-2 text-right font-medium">Income</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-slate-400">
                  No projects in forecast for this year.
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.project_id} className="hover:bg-slate-50/60">
                <td className="px-3 py-2 font-medium text-slate-800">{r.name}</td>
                <td className="px-3 py-2 text-slate-600">{r.project_type}</td>
                <td className="px-3 py-2">
                  <span className={"inline-block rounded-full px-2 py-0.5 text-xs font-medium " + STATUS_CHIP[r.status]}>
                    {r.status}
                  </span>
                </td>
                <td className="px-3 py-2 text-right tabular-nums">{fmtGBP(r.retainer)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{fmtPct(r.percentage)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{r.active_months}</td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums">{fmtGBP(r.income)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-slate-50">
            <tr className="border-t border-slate-200">
              <td colSpan={6} className="px-3 py-2 text-right font-semibold">Grand Total</td>
              <td className="px-3 py-2 text-right font-bold tabular-nums">{fmtGBP(grandTotal)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
