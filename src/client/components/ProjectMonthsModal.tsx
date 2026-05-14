import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { fmtGBP, MONTH_LABELS } from "../lib/format";
import type { Project, MonthlyEntry } from "../../shared/types";

type Row = {
  month: number;
  retainer_override: number | null;
  is_billed: boolean;
};

export function ProjectMonthsModal({
  open,
  project,
  year,
  locked,
  onClose,
  onSaved,
}: {
  open: boolean;
  project: Project | null;
  year: number;
  locked: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !project) return;
    api.entries(year).then((entries) => {
      const mine = entries.filter((e) => e.project_id === project.id);
      const byMonth = new Map(mine.map((e) => [e.month, e]));
      const all: Row[] = Array.from({ length: 12 }, (_, i) => {
        const m = i + 1;
        const e = byMonth.get(m);
        return {
          month: m,
          retainer_override: e?.retainer_override ?? null,
          is_billed: !!e?.is_billed,
        };
      });
      setRows(all);
    });
  }, [open, project, year]);

  if (!open || !project) return null;

  const update = (m: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.month === m ? { ...r, ...patch } : r)));

  const save = async () => {
    setSaving(true);
    try {
      for (const r of rows) {
        const entry: MonthlyEntry = {
          project_id: project.id,
          year,
          month: r.month,
          retainer_override: r.retainer_override,
          is_billed: r.is_billed,
        };
        await api.upsertEntry(entry);
      }
      onSaved();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/30 p-4">
      <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{project.name} — {year}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-900">✕</button>
        </div>
        <div className="mb-4 text-xs text-slate-500">
          Base retainer {fmtGBP(project.retainer_amount)} @ {Math.round(project.incentive_percentage * 100)}%.
          Override the retainer for individual months below.
        </div>

        {locked && (
          <div className="mb-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {year} is locked. Values are read-only.
          </div>
        )}

        <div className="max-h-[60vh] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Month</th>
                <th className="px-3 py-2 text-right font-medium">Retainer override</th>
                <th className="px-3 py-2 text-right font-medium">Incentive</th>
                <th className="px-3 py-2 text-center font-medium">Billed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => {
                const retainer = r.retainer_override ?? project.retainer_amount;
                const incentive = retainer * project.incentive_percentage;
                return (
                  <tr key={r.month}>
                    <td className="px-3 py-2 font-medium">{MONTH_LABELS[r.month - 1]}</td>
                    <td className="px-3 py-2 text-right">
                      <input
                        type="number"
                        placeholder={String(project.retainer_amount)}
                        disabled={locked}
                        className="w-32 rounded border border-slate-200 px-2 py-1 text-right tabular-nums"
                        value={r.retainer_override ?? ""}
                        onChange={(e) =>
                          update(r.month, {
                            retainer_override: e.target.value === "" ? null : Number(e.target.value),
                          })
                        }
                      />
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-slate-600">
                      {fmtGBP(incentive)}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <input
                        type="checkbox"
                        disabled={locked}
                        checked={r.is_billed}
                        onChange={(e) => update(r.month, { is_billed: e.target.checked })}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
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
