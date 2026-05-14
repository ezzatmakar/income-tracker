import { useCallback, useEffect, useState } from "react";
import { api } from "./lib/api";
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
import { Sidebar, type NavKey } from "./components/Sidebar";
import { Topbar } from "./components/Topbar";
import { Login } from "./pages/Login";
import { Settings } from "./pages/Settings";
import { Freelance } from "./pages/Freelance";
import type { Project, User, YearSummary } from "../shared/types";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [bootstrapping, setBootstrapping] = useState(true);

  useEffect(() => {
    api.me()
      .then((r) => setUser(r.user))
      .finally(() => setBootstrapping(false));
  }, []);

  if (bootstrapping) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 text-sm text-slate-500">
        Loading…
      </div>
    );
  }

  if (!user) return <Login onAuthed={setUser} />;

  return <Dashboard user={user} onLogout={async () => { await api.logout(); setUser(null); }} />;
}

function Dashboard({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [nav, setNav] = useState<NavKey>("dashboard");
  const [year, setYear] = useState(new Date().getUTCFullYear());
  const [summary, setSummary] = useState<YearSummary | null>(null);
  const [prevSummary, setPrevSummary] = useState<YearSummary | null>(null);
  const [yoy, setYoy] = useState<YearSummary[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [refreshTick, setRefreshTick] = useState(0);

  const [editing, setEditing] = useState<Project | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [costsOpen, setCostsOpen] = useState(false);
  const [monthsProject, setMonthsProject] = useState<Project | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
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

  useEffect(() => { refresh(); }, [refresh, refreshTick]);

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

  const primaryAction = (() => {
    if (nav === "settings") return undefined; // top-bar button hidden
    if (nav === "freelance") {
      return { label: "+ Add freelance", onClick: () => setRefreshTick((t) => t + 1) };
    }
    return undefined;
  })();
  // (Freelance's add button is on the page itself; primaryAction above only
  // shows a hint; top-bar default "+ New Project" stays for dashboard/projects/forecast.)

  return (
    <div className="min-h-screen bg-slate-100">
      <Sidebar active={nav} onChange={setNav} user={user} onLogout={onLogout} />

      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setMobileNavOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64 bg-slate-900 text-white">
            <Sidebar
              active={nav}
              onChange={(k) => { setNav(k); setMobileNavOpen(false); }}
              user={user}
              onLogout={onLogout}
            />
          </div>
        </div>
      )}

      <div className="lg:ml-64">
        <Topbar
          active={nav}
          year={year}
          onYearChange={setYear}
          onExport={onExport}
          onNewProject={() => { setEditing(null); setDrawerOpen(true); }}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          primaryAction={primaryAction}
        />

        <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 lg:px-8">
          {err && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {err}
            </div>
          )}

          {nav === "dashboard" && summary && (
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
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <MonthlyTotalsChart summary={summary} />
                <StackedByTypeChart summary={summary} />
              </div>
              {yoy.length >= 2 && <YearOverYearChart summaries={yoy} />}
            </>
          )}

          {nav === "projects" && (
            <ProjectsTable
              projects={projects}
              onEdit={(p) => { setEditing(p); setDrawerOpen(true); }}
            />
          )}

          {nav === "forecast" && <ForecastView year={year} />}

          {nav === "freelance" && (
            <Freelance
              year={year}
              refreshKey={refreshTick}
            />
          )}

          {nav === "settings" && <Settings />}
        </main>
      </div>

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
