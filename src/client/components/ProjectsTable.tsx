import type { Project, Status } from "../../shared/types";
import { fmtGBP, fmtPct } from "../lib/format";

const STATUS_CHIP: Record<Status, string> = {
  Active: "bg-emerald-100 text-emerald-700",
  Pending: "bg-amber-100 text-amber-700",
  Paused: "bg-slate-200 text-slate-600",
  Churned: "bg-rose-100 text-rose-700",
};

export function ProjectsTable({
  projects,
  onEdit,
}: {
  projects: Project[];
  onEdit: (p: Project) => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            <th className="px-3 py-2 text-left font-medium">Name</th>
            <th className="px-3 py-2 text-left font-medium">Type</th>
            <th className="px-3 py-2 text-right font-medium">%</th>
            <th className="px-3 py-2 text-right font-medium">Retainer</th>
            <th className="px-3 py-2 text-left font-medium">Status</th>
            <th className="px-3 py-2 text-left font-medium">Start</th>
            <th className="px-3 py-2 text-left font-medium">End</th>
            <th></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {projects.length === 0 && (
            <tr>
              <td colSpan={8} className="px-3 py-8 text-center text-slate-400">
                No projects yet. Click <span className="font-medium">+ New Project</span> to add one.
              </td>
            </tr>
          )}
          {projects.map((p) => (
            <tr key={p.id} className="hover:bg-slate-50/60">
              <td className="px-3 py-2 font-medium text-slate-800">{p.name}</td>
              <td className="px-3 py-2 text-slate-600">{p.project_type}</td>
              <td className="px-3 py-2 text-right tabular-nums">{fmtPct(p.incentive_percentage)}</td>
              <td className="px-3 py-2 text-right tabular-nums">{fmtGBP(p.retainer_amount)}</td>
              <td className="px-3 py-2">
                <span className={"inline-block rounded-full px-2 py-0.5 text-xs font-medium " + STATUS_CHIP[p.status]}>
                  {p.status}
                </span>
              </td>
              <td className="px-3 py-2 text-slate-600">{p.start_date}</td>
              <td className="px-3 py-2 text-slate-600">{p.end_date ?? "—"}</td>
              <td className="px-3 py-2 text-right">
                <button
                  onClick={() => onEdit(p)}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Edit
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
