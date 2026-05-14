import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { MONTH_LABELS } from "../lib/format";
import type { FreelanceEntry } from "../../shared/types";

type FormState = {
  year: number;
  month: number;
  description: string;
  amount: number;
  is_paid: boolean;
  occurred_on: string | null;
};

const empty = (year: number, month: number): FormState => ({
  year,
  month,
  description: "",
  amount: 0,
  is_paid: false,
  occurred_on: null,
});

export function FreelanceModal({
  open,
  year,
  entry,
  onClose,
  onSaved,
}: {
  open: boolean;
  year: number;
  entry: FreelanceEntry | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<FormState>(empty(year, new Date().getUTCMonth() + 1));
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (entry) {
      setForm({
        year: entry.year,
        month: entry.month,
        description: entry.description,
        amount: entry.amount,
        is_paid: entry.is_paid,
        occurred_on: entry.occurred_on,
      });
    } else {
      setForm(empty(year, new Date().getUTCMonth() + 1));
    }
    setErr(null);
  }, [open, entry, year]);

  if (!open) return null;

  const update = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((s) => ({ ...s, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setSaving(true);
    try {
      if (entry) await api.updateFreelance(entry.id, form);
      else await api.createFreelance(form);
      onSaved();
      onClose();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!entry) return;
    if (!confirm("Delete this freelance entry?")) return;
    setErr(null);
    try {
      await api.deleteFreelance(entry.id);
      onSaved();
      onClose();
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/30 p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {entry ? "Edit freelance entry" : "New freelance entry"}
          </h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-900">✕</button>
        </div>

        <div className="space-y-3 text-sm">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">Description</span>
            <input
              required
              className="input"
              placeholder="e.g. Logo redesign for Acme Co"
              value={form.description}
              onChange={(e) => update("description", e.target.value)}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">Month</span>
              <select
                className="input"
                value={form.month}
                onChange={(e) => update("month", Number(e.target.value))}
              >
                {MONTH_LABELS.map((m, i) => (
                  <option key={m} value={i + 1}>{m}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">Amount (GBP)</span>
              <input
                required
                type="number"
                step="1"
                min="0"
                className="input"
                value={form.amount}
                onChange={(e) => update("amount", Number(e.target.value))}
              />
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">Date (optional)</span>
            <input
              type="date"
              className="input"
              value={form.occurred_on ?? ""}
              onChange={(e) => update("occurred_on", e.target.value || null)}
            />
          </label>
          <label className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              checked={form.is_paid}
              onChange={(e) => update("is_paid", e.target.checked)}
            />
            <span className="text-sm text-slate-700">Marked as paid</span>
          </label>

          {err && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {err}
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-between">
          {entry ? (
            <button
              type="button"
              onClick={remove}
              className="text-sm font-medium text-rose-600 hover:text-rose-700"
            >
              Delete
            </button>
          ) : <span />}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
