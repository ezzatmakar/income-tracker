import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { fmtPct } from "../lib/format";
import type { ProjectTypeDef } from "../../shared/types";

export function Settings() {
  const [types, setTypes] = useState<ProjectTypeDef[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ name: string; percentage: string }>({
    name: "",
    percentage: "15",
  });
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [edit, setEdit] = useState<{ name: string; percentage: string }>({ name: "", percentage: "" });

  const refresh = () => api.listProjectTypes().then(setTypes);
  useEffect(() => { refresh(); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setSaving(true);
    try {
      await api.createProjectType({
        name: draft.name.trim(),
        default_percentage: Number(draft.percentage) / 100,
      });
      setDraft({ name: "", percentage: "15" });
      await refresh();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (t: ProjectTypeDef) => {
    setEditingId(t.id);
    setEdit({ name: t.name, percentage: String(Math.round(t.default_percentage * 100)) });
  };

  const saveEdit = async () => {
    if (!editingId) return;
    setErr(null);
    try {
      await api.updateProjectType(editingId, {
        name: edit.name.trim(),
        default_percentage: Number(edit.percentage) / 100,
      });
      setEditingId(null);
      await refresh();
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this type?")) return;
    setErr(null);
    try {
      await api.deleteProjectType(id);
      await refresh();
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-slate-800">Project types</h2>
        <p className="mt-1 text-sm text-slate-500">
          Define the categories you assign to projects. The default percentage is auto-filled when creating a new project, but each project can override it.
        </p>
      </div>

      {err && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {err}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-2 text-left font-medium">Name</th>
              <th className="px-3 py-2 text-right font-medium w-32">Default %</th>
              <th className="px-3 py-2 text-right font-medium w-40"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {types.length === 0 && (
              <tr><td colSpan={3} className="px-3 py-6 text-center text-slate-400">No types yet — add one below.</td></tr>
            )}
            {types.map((t) => (
              <tr key={t.id}>
                {editingId === t.id ? (
                  <>
                    <td className="px-3 py-2">
                      <input
                        className="input"
                        value={edit.name}
                        onChange={(e) => setEdit({ ...edit, name: e.target.value })}
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <input
                          type="number"
                          step="1"
                          min="0"
                          max="100"
                          className="input w-20 text-right"
                          value={edit.percentage}
                          onChange={(e) => setEdit({ ...edit, percentage: e.target.value })}
                        />
                        <span className="text-slate-500">%</span>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button onClick={saveEdit} className="rounded-md bg-slate-900 px-3 py-1 text-xs font-medium text-white">Save</button>
                      <button onClick={() => setEditingId(null)} className="ml-2 text-xs text-slate-500 hover:text-slate-900">Cancel</button>
                    </td>
                  </>
                ) : (
                  <>
                    <td className="px-3 py-2 font-medium text-slate-800">{t.name}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{fmtPct(t.default_percentage)}</td>
                    <td className="px-3 py-2 text-right">
                      <button onClick={() => startEdit(t)} className="text-xs font-medium text-slate-600 hover:text-slate-900">Edit</button>
                      <button onClick={() => remove(t.id)} className="ml-3 text-xs font-medium text-rose-600 hover:text-rose-700">Delete</button>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form onSubmit={add} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 text-sm font-medium text-slate-700">Add a new type</div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1">
            <span className="mb-1 block text-xs font-medium text-slate-600">Name</span>
            <input
              required
              className="input"
              placeholder="e.g. Mobile App, Retainer +"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
          </label>
          <label className="w-32">
            <span className="mb-1 block text-xs font-medium text-slate-600">Default %</span>
            <input
              required
              type="number"
              step="1"
              min="0"
              max="100"
              className="input text-right"
              value={draft.percentage}
              onChange={(e) => setDraft({ ...draft, percentage: e.target.value })}
            />
          </label>
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            Add type
          </button>
        </div>
      </form>
    </div>
  );
}
