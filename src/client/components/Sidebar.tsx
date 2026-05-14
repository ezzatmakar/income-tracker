import type { User } from "../../shared/types";

export type NavKey = "dashboard" | "projects" | "forecast";

const NAV: { key: NavKey; label: string; icon: React.ReactNode }[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path d="M3 12l9-9 9 9M5 10v10h4v-6h6v6h4V10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    key: "projects",
    label: "Projects",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    key: "forecast",
    label: "Forecast",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path d="M3 17l6-6 4 4 8-9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M14 6h7v7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

export function Sidebar({
  active,
  onChange,
  user,
  onLogout,
}: {
  active: NavKey;
  onChange: (key: NavKey) => void;
  user: User;
  onLogout: () => void;
}) {
  const initials = (user.display_name || user.email)
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-slate-900 text-slate-200 lg:flex">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
        <div className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-500 text-white">
          <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
            <path d="M4 19V5m6 14V9m6 10V13m4 6H4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div className="leading-tight">
          <div className="text-sm font-semibold text-white">Incentive</div>
          <div className="text-xs text-slate-400">Tracker</div>
        </div>
      </div>

      <div className="px-3 pt-4 pb-2 text-[10px] uppercase tracking-widest text-slate-500">
        Workspace
      </div>
      <nav className="flex-1 space-y-1 px-2">
        {NAV.map((item) => {
          const isActive = item.key === active;
          return (
            <button
              key={item.key}
              onClick={() => onChange(item.key)}
              className={
                "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition " +
                (isActive
                  ? "bg-white/10 text-white"
                  : "text-slate-300 hover:bg-white/5 hover:text-white")
              }
            >
              <span className={isActive ? "text-indigo-300" : "text-slate-400"}>
                {item.icon}
              </span>
              {item.label}
              {isActive && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-indigo-400" />
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-slate-700 text-xs font-semibold text-white">
            {initials || "U"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-white">
              {user.display_name || user.email.split("@")[0]}
            </div>
            <div className="truncate text-xs text-slate-400">{user.email}</div>
          </div>
          <button
            onClick={onLogout}
            title="Sign out"
            className="rounded-md p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
              <path d="M15 12H3m0 0l4-4m-4 4l4 4M9 4h8a2 2 0 012 2v12a2 2 0 01-2 2H9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );
}
