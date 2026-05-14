import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { fmtGBP, MONTH_LABELS } from "../lib/format";
import type { FixedCost } from "../../shared/types";

export function FixedCostsModal({
  open,
  year,
  locked,
  onClose,
  onSaved,
}: {
  open: boolean;
  year: number;
  locked: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [rows, setRows] = useState<FixedCost[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    api.fixedCosts(year).then((data) => {
      const byMonth = new Map(data.map((d) => [d.month, d]));
      const all: FixedCost[] = Array.from({ length: 12 }, (_, i) => {
        const existing = byMonth.get(i + 1);
        return existing ?? {
          year,
          month: i + 1,
          basic_salary: 40000,
          sales_bounce: 0,
        };
      });
      setRows(all);
    });
  }, [open, year]);

  if (!open) return null;

  const update = (m: number, field: "basic_salary" | "sales_bounce", v: number) => {
    setRows((rs) => rs.map((r) => (r.month === m ? { ...r, [field]: v } : r)));
  };

  const fillAll = (field: "basic_salary" | "sales_bounce", v: number) => {
    setRows((rs) => rs.map((r) => ({ ...r, [field]: v })));
  };

  const save = async () => {
    setSaving(true);
    try {
      for (const r of rows) await api.upsertFixedCost(r);
      onSaved();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const totalSalary = rows.reduce((s, r) => s + r.basic_salary, 0);
  const totalBounce = rows.reduce((s, r) => s + r.sales_bounce, 0);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/30 p-4">
      <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Fixed costs — {year}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-900">✕</button>
        </div>

        {locked && (
          <div className="mb-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {year} is locked. Values are read-only.
          </div>
        )}

        <div className="mb-3 flex gap-3 text-xs">
          <button
            type="button"
            disabled={locked}
            onClick={() => fillAll("basic_salary", rows[0]?.basic_salary ?? 40000)}
            className="rounded border border-slate-200 px-2 py-1 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Apply Jan salary to all
          </button>
          <button
            type="button"
            disabled={locked}
            onClick={() => fillAll("sales_bounce", rows[0]?.sales_bounce ?? 0)}
            className="rounded border border-slate-200 px-2 py-1 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Apply Jan bounce to all
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Month</th>
                <th className="px-3 py-2 text-right font-medium">Basic Salary</th>
                <th className="px-3 py-2 text-right font-medium">Sales Bounce</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.month}>
                  <td className="px-3 py-2 font-medium">{MONTH_LABELS[r.month - 1]}</td>
                  <td className="px-3 py-2 text-right">
                    <input
                      type="number"
                      disabled={locked}
                      className="w-32 rounded border border-slate-200 px-2 py-1 text-right tabular-nums"
                      value={r.basic_salary}
                      onChange={(e) => update(r.month, "basic_salary", Number(e.target.value))}
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <input
                      type="number"
                      disabled={locked}
                      className="w-32 rounded border border-slate-200 px-2 py-1 text-right tabular-nums"
                      value={r.sales_bounce}
                      onChange={(e) => update(r.month, "sales_bounce", Number(e.target.value))}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50">
              <tr>
                <td className="px-3 py-2 font-semibold">Total</td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums">{fmtGBP(totalSalary)}</td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums">{fmtGBP(totalBounce)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100">
            Cancel
          </button>
          <button
            onClick={save}
            disabled={saving || locked}
            className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save all"}
          </button>
        </div>
      </div>
    </div>
  );
}
