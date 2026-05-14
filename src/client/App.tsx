import { useCallback, useEffect, useState } from "react";
import { api } from "./lib/api";
import { YearSelector } from "./components/YearSelector";
import { KpiCards } from "./components/KpiCards";
import { MonthlyGrid } from "./components/MonthlyGrid";
import { ProjectsTable } from "./components/ProjectsTable";
import { ProjectDrawer } from "./components/ProjectDrawer";
import { ForecastView } from "./components/ForecastView";
import { FixedCostsModal } from "./components/FixedCostsModal";
import { ProjectMonthsModal } from "./components/ProjectMonthsModal";
import {
  MonthlyTotalsChart,
  StackedByTypeChart,
  YearOverYearChart,
} from "./components/Charts";
import type { Project, YearSummary } from "../shared/types";

type Tab = "dashboard" | "projects" | "forecast";

export default function App() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const [year, setYear] = useState(new Date().getUTCFullYear());
  const [summary, setSummary] = useState<YearSummary | null>(null);
  const [prevSummary, setPrevSummary] = useState<YearSummary | null>(null);
  const [yoy, setYoy] = useState<YearSummary[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);

  const [editing, setEditing] = useState<Project | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [costsOpen, setCostsOpen] = useState(false);
  const [monthsProject, setMonthsProject] = useState<Project | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const current = new Date().getUTCFullYear();
      const years = [current - 2, current - 1, current];
      const [proj, s, prev, ...yoyResults] = await Promise.all([
        api.listProjects(),
        api.summary(year),
        api.summary(year - 1).catch(() => null),
        ...years.map((y) => api.summary(y).catch(() => null)),
      ]);
      setProjects(proj);
      setSummary(s);
      setPrevSummary(prev);
      setYoy(yoyResults.filter((x): x is YearSummary => !!x));
      setErr(null);
    } catch (e) {
      setErr((e as Error).message);
    }
  }, [year]);

  useEffect(() => { refresh(); }, [refresh]);

  const onSave = async (p: Partial<Project>) => {
    if (editing) await api.updateProject(editing.id, p);
    else await api.createProject(p);
    await refresh();
  };

  const onDelete = async (id: string) => {
    await api.deleteProject(id);
    await refresh();
  };

  const onExport = async () => {
    try { await api.downloadCsv(year); }
    catch (e) { setErr((e as Error).message); }
  };

  const openMonths = (projectId: string) => {
    const p = projects.find((x) => x.id === projectId);
    if (p) setMonthsProject(p);
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-6">
            <h1 className="text-lg font-semibold tracking-tight">Incentive Tracker</h1>
            <nav className="flex gap-1 text-sm">
              <TabButton active={tab === "dashboard"} onClick={() => setTab("dashboard")}>Dashboard</TabButton>
              <TabButton active={tab === "projects"} onClick={() => setTab("projects")}>Projects</TabButton>
              <TabButton active={tab === "forecast"} onClick={() => setTab("forecast")}>Forecast</TabButton>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <YearSelector year={year} onChange={setYear} />
            <button
              onClick={onExport}
              className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Export CSV
            </button>
            <button
              onClick={() => { setEditing(null); setDrawerOpen(true); }}
              className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
            >
              + New Project
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 space-y-6">
        {err && (
          <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {err}
          </div>
        )}

        {tab === "dashboard" && summary && (
          <>
            <KpiCards summary={summary} prevSummary={prevSummary ?? undefined} />
            {summary.locked && (
              <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                {summary.year} is locked (historical). Read-only.
              </div>
            )}
            <MonthlyGrid
              summary={summary}
              onProjectClick={openMonths}
              onEditCostsClick={() => setCostsOpen(true)}
            />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <MonthlyTotalsChart summary={summary} />
              <StackedByTypeChart summary={summary} />
            </div>
            {yoy.length >= 2 && <YearOverYearChart summaries={yoy} />}
          </>
        )}

        {tab === "projects" && (
          <ProjectsTable
            projects={projects}
            onEdit={(p) => { setEditing(p); setDrawerOpen(true); }}
          />
        )}

        {tab === "forecast" && <ForecastView year={year} />}
      </main>

      <ProjectDrawer
        open={drawerOpen}
        project={editing}
        onClose={() => setDrawerOpen(false)}
        onSave={onSave}
        onDelete={onDelete}
      />

      <FixedCostsModal
        open={costsOpen}
        year={year}
        locked={summary?.locked ?? false}
        onClose={() => setCostsOpen(false)}
        onSaved={refresh}
      />

      <ProjectMonthsModal
        open={monthsProject !== null}
        project={monthsProject}
        year={year}
        locked={summary?.locked ?? false}
        onClose={() => setMonthsProject(null)}
        onSaved={refresh}
      />

      <style>{`.input { width: 100%; border: 1px solid rgb(226 232 240); border-radius: 0.375rem; padding: 0.375rem 0.5rem; font-size: 0.875rem; background: white; }
        .input:focus { outline: none; border-color: rgb(15 23 42); box-shadow: 0 0 0 2px rgb(15 23 42 / 0.1); }
      `}</style>
    </div>
  );
}

function TabButton({
  active, onClick, children,
}: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={
        "rounded-md px-3 py-1.5 font-medium transition " +
        (active ? "bg-slate-100 text-slate-900" : "text-slate-500 hover:text-slate-900")
      }
    >
      {children}
    </button>
  );
}
