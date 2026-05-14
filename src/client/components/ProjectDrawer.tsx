import { useEffect, useState } from "react";
import { api } from "../lib/api";
import {
  STATUSES,
  type Project,
  type ProjectTypeDef,
  type Status,
} from "../../shared/types";

type FormState = {
  name: string;
  project_type: string;
  incentive_percentage: number;
  retainer_amount: number;
  currency: string;
  start_date: string;
  end_date: string | null;
  status: Status;
  notes: string | null;
};

function emptyForm(defaultType: ProjectTypeDef | null): FormState {
  return {
    name: "",
    project_type: defaultType?.name ?? "",
    incentive_percentage: defaultType?.default_percentage ?? 0.15,
    retainer_amount: 0,
    currency: "GBP",
    start_date: new Date().toISOString().slice(0, 10),
    end_date: null,
    status: "Active",
    notes: null,
  };
}

export function ProjectDrawer({
  open,
  project,
  onClose,
  onSave,
  onDelete,
}: {
  open: boolean;
  project: Project | null;
  onClose: () => void;
  onSave: (p: Partial<Project>) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}) {
  const [types, setTypes] = useState<ProjectTypeDef[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm(null));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    api.listProjectTypes().then(setTypes);
  }, [open]);

  useEffect(() => {
    if (project) {
      setForm({
        name: project.name,
        project_type: project.project_type,
        incentive_percentage: project.incentive_percentage,
        retainer_amount: project.retainer_amount,
        currency: project.currency,
        start_date: project.start_date,
        end_date: project.end_date,
        status: project.status,
        notes: project.notes,
      });
    } else {
      setForm(emptyForm(types[0] ?? null));
    }
  }, [project, open, types]);

  if (!open) return null;

  const update = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((s) => ({ ...s, [k]: v }));

  const handleTypeChange = (typeName: string) => {
    const def = types.find((t) => t.name === typeName);
    setForm((s) => ({
      ...s,
      project_type: typeName,
      incentive_percentage: def?.default_percentage ?? s.incentive_percentage,
    }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex">
      <div className="flex-1 bg-slate-900/30" onClick={onClose} />
      <form
        onSubmit={submit}
        className="w-full max-w-md overflow-y-auto bg-white p-6 shadow-xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {project ? "Edit project" : "New project"}
          </h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-900">
            ✕
          </button>
        </div>

        <div className="space-y-3 text-sm">
          <Field label="Name">
            <input
              required
              className="input"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
            />
          </Field>
          <Field label="Type">
            <select
              className="input"
              value={form.project_type}
              onChange={(e) => handleTypeChange(e.target.value)}
            >
              {types.length === 0 && <option value="">No types yet — add one in Settings</option>}
              {types.map((t) => (
                <option key={t.id} value={t.name}>
                  {t.name} ({Math.round(t.default_percentage * 100)}%)
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Percentage">
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                className="input"
                value={form.incentive_percentage}
                onChange={(e) => update("incentive_percentage", Number(e.target.value))}
              />
            </Field>
            <Field label="Retainer (GBP)">
              <input
                type="number"
                step="1"
                min="0"
                className="input"
                value={form.retainer_amount}
                onChange={(e) => update("retainer_amount", Number(e.target.value))}
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start date">
              <input
                type="date"
                required
                className="input"
                value={form.start_date}
                onChange={(e) => update("start_date", e.target.value)}
              />
            </Field>
            <Field label="End date">
              <input
                type="date"
                className="input"
                value={form.end_date ?? ""}
                onChange={(e) => update("end_date", e.target.value || null)}
              />
            </Field>
          </div>
          <Field label="Status">
            <select
              className="input"
              value={form.status}
              onChange={(e) => update("status", e.target.value as Status)}
            >
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Notes">
            <textarea
              className="input min-h-[64px]"
              value={form.notes ?? ""}
              onChange={(e) => update("notes", e.target.value || null)}
            />
          </Field>
        </div>

        <div className="mt-6 flex items-center justify-between">
          {project && onDelete ? (
            <button
              type="button"
              onClick={() => {
                if (confirm("Delete this project? This cannot be undone.")) {
                  onDelete(project.id).then(onClose);
                }
              }}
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
              disabled={saving || !form.project_type}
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      {children}
    </label>
  );
}
