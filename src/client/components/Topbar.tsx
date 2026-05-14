import { YearSelector } from "./YearSelector";
import type { NavKey } from "./Sidebar";

const TITLES: Record<NavKey, { title: string; subtitle: string }> = {
  dashboard: { title: "Dashboard", subtitle: "Monthly incentive grid, totals, and trends" },
  projects:  { title: "Projects",  subtitle: "Manage your retainers and incentive percentages" },
  forecast:  { title: "Forecast",  subtitle: "Projected annual income across active projects" },
  freelance: { title: "Freelance", subtitle: "One-off gigs and ad-hoc income" },
  settings:  { title: "Settings",  subtitle: "Project types and account preferences" },
};

export function Topbar({
  active,
  year,
  onYearChange,
  onExport,
  onNewProject,
  onOpenMobileNav,
  primaryAction,
}: {
  active: NavKey;
  year: number;
  onYearChange: (year: number) => void;
  onExport: () => void;
  onNewProject: () => void;
  onOpenMobileNav: () => void;
  primaryAction?: { label: string; onClick: () => void };
}) {
  const t = TITLES[active];
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="flex items-center justify-between px-4 py-3 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenMobileNav}
            className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Open menu"
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
              <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
          <div className="leading-tight">
            <h1 className="text-lg font-semibold tracking-tight text-slate-900">{t.title}</h1>
            <p className="hidden text-xs text-slate-500 sm:block">{t.subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <YearSelector year={year} onChange={onYearChange} />
          <button
            onClick={onExport}
            className="hidden rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 sm:inline-flex"
          >
            Export CSV
          </button>
          <button
            onClick={primaryAction?.onClick ?? onNewProject}
            className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
          >
            {primaryAction?.label ?? "+ New Project"}
          </button>
        </div>
      </div>
    </header>
  );
}
