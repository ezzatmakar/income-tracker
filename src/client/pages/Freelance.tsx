import { Fragment, useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import { fmtGBP, MONTH_LABELS } from "../lib/format";
import type { FreelanceEntry } from "../../shared/types";
import { FreelanceModal } from "../components/FreelanceModal";

export function Freelance({ year, refreshKey }: { year: number; refreshKey: number }) {
  const [entries, setEntries] = useState<FreelanceEntry[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FreelanceEntry | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    api.listFreelance(year)
      .then((rows) => { setEntries(rows); setErr(null); })
      .catch((e) => setErr((e as Error).message));
  }, [year, reloadTick, refreshKey]);

  const grouped = useMemo(() => {
    const map = new Map<number, FreelanceEntry[]>();
    for (const e of entries) {
      const arr = map.get(e.month) ?? [];
      arr.push(e);
      map.set(e.month, arr);
    }
    return map;
  }, [entries]);

  const total = entries.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-800">Freelance income — {year}</h2>
          <p className="mt-1 text-sm text-slate-500">
            One-off gigs and side work. Each entry flows into the monthly grand total on the dashboard.
          </p>
        </div>
        <button
          onClick={() => { setEditing(null); setModalOpen(true); }}
          className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
        >
          + Add freelance
        </button>
      </div>

      {err && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {err}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-2 text-left font-medium w-24">Month</th>
              <th className="px-3 py-2 text-left font-medium">Description</th>
              <th className="px-3 py-2 text-left font-medium w-32">Date</th>
              <th className="px-3 py-2 text-center font-medium w-20">Paid</th>
              <th className="px-3 py-2 text-right font-medium w-32">Amount</th>
              <th className="px-3 py-2 text-right font-medium w-20"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {entries.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-slate-400">
                  No freelance entries yet. Click <span className="font-medium">+ Add freelance</span> to log a gig.
                </td>
              </tr>
            )}
            {[...grouped.entries()].sort(([a],[b]) => a - b).map(([month, rows]) => (
              <Fragment key={month}>
                {rows.map((e, idx) => (
                  <tr key={e.id} className="hover:bg-slate-50/60">
                    <td className="px-3 py-2 font-medium text-slate-700">
                      {idx === 0 ? MONTH_LABELS[month - 1] : ""}
                    </td>
                    <td className="px-3 py-2 text-slate-800">{e.description}</td>
                    <td className="px-3 py-2 text-slate-500">{e.occurred_on ?? "—"}</td>
                    <td className="px-3 py-2 text-center">
                      {e.is_paid ? (
                        <span className="inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">Paid</span>
                      ) : (
                        <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">Unpaid</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums font-medium">{fmtGBP(e.amount)}</td>
                    <td className="px-3 py-2 text-right">
                      <button
                        onClick={() => { setEditing(e); setModalOpen(true); }}
                        className="text-xs font-medium text-slate-600 hover:text-slate-900"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
          <tfoot className="bg-slate-50">
            <tr className="border-t border-slate-200">
              <td colSpan={4} className="px-3 py-2 text-right font-semibold">Total</td>
              <td className="px-3 py-2 text-right font-bold tabular-nums">{fmtGBP(total)}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>

      <FreelanceModal
        open={modalOpen}
        year={year}
        entry={editing}
        onClose={() => setModalOpen(false)}
        onSaved={() => setReloadTick((t) => t + 1)}
      />
    </div>
  );
}
