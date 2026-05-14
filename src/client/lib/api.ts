import type {
  Project,
  YearSummary,
  ForecastRow,
  FixedCost,
  MonthlyEntry,
  User,
  ProjectTypeDef,
  FreelanceEntry,
} from "../../shared/types";

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: "same-origin",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    let msg = `${res.status}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) msg = body.error;
    } catch { /* ignore */ }
    const err = new Error(msg) as Error & { status: number };
    err.status = res.status;
    throw err;
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  // Auth
  me: () => req<{ user: User | null }>("/api/auth/me"),
  signup: (email: string, password: string, display_name?: string) =>
    req<{ user: User }>("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, password, display_name }),
    }),
  login: (email: string, password: string) =>
    req<{ user: User }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: () => req<{ ok: true }>("/api/auth/logout", { method: "POST" }),

  // Projects
  listProjects: () => req<Project[]>("/api/projects"),
  createProject: (p: Partial<Project>) =>
    req<Project>("/api/projects", { method: "POST", body: JSON.stringify(p) }),
  updateProject: (id: string, p: Partial<Project>) =>
    req<Project>(`/api/projects/${id}`, { method: "PATCH", body: JSON.stringify(p) }),
  deleteProject: (id: string) =>
    req<{ ok: true }>(`/api/projects/${id}`, { method: "DELETE" }),

  // Summary / forecast / fixed costs / entries
  summary: (year: number) => req<YearSummary>(`/api/summary?year=${year}`),
  forecast: (year: number, includePending = false) =>
    req<{ year: number; rows: ForecastRow[]; grand_total: number }>(
      `/api/forecast?year=${year}${includePending ? "&include_pending=1" : ""}`,
    ),
  fixedCosts: (year: number) => req<FixedCost[]>(`/api/fixed-costs?year=${year}`),
  upsertFixedCost: (fc: FixedCost) =>
    req<{ ok: true }>("/api/fixed-costs", { method: "PUT", body: JSON.stringify(fc) }),
  entries: (year: number) => req<MonthlyEntry[]>(`/api/entries?year=${year}`),
  upsertEntry: (e: MonthlyEntry) =>
    req<{ ok: true }>("/api/entries", { method: "PUT", body: JSON.stringify(e) }),

  // Project types
  listProjectTypes: () => req<ProjectTypeDef[]>("/api/project-types"),
  createProjectType: (t: Partial<ProjectTypeDef>) =>
    req<ProjectTypeDef>("/api/project-types", {
      method: "POST",
      body: JSON.stringify(t),
    }),
  updateProjectType: (id: string, t: Partial<ProjectTypeDef>) =>
    req<ProjectTypeDef>(`/api/project-types/${id}`, {
      method: "PATCH",
      body: JSON.stringify(t),
    }),
  deleteProjectType: (id: string) =>
    req<{ ok: true }>(`/api/project-types/${id}`, { method: "DELETE" }),

  // Freelance entries
  listFreelance: (year: number) =>
    req<FreelanceEntry[]>(`/api/freelance?year=${year}`),
  createFreelance: (f: Partial<FreelanceEntry>) =>
    req<FreelanceEntry>("/api/freelance", { method: "POST", body: JSON.stringify(f) }),
  updateFreelance: (id: string, f: Partial<FreelanceEntry>) =>
    req<FreelanceEntry>(`/api/freelance/${id}`, {
      method: "PATCH",
      body: JSON.stringify(f),
    }),
  deleteFreelance: (id: string) =>
    req<{ ok: true }>(`/api/freelance/${id}`, { method: "DELETE" }),

  // Export
  downloadCsv: async (year: number) => {
    const res = await fetch(`/api/export?year=${year}`, { credentials: "same-origin" });
    if (!res.ok) throw new Error(`${res.status}`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `incentive-${year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  },
};
