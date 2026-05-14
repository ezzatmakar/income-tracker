import type {
  Project,
  YearSummary,
  ForecastRow,
  FixedCost,
  MonthlyEntry,
} from "../../shared/types";

const DEV_EMAIL = import.meta.env.DEV ? "ezzat.malak@mitchdesigns.com" : null;

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(DEV_EMAIL ? { "X-Dev-Email": DEV_EMAIL } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  listProjects: () => req<Project[]>("/api/projects"),
  createProject: (p: Partial<Project>) =>
    req<Project>("/api/projects", { method: "POST", body: JSON.stringify(p) }),
  updateProject: (id: string, p: Partial<Project>) =>
    req<Project>(`/api/projects/${id}`, { method: "PATCH", body: JSON.stringify(p) }),
  deleteProject: (id: string) =>
    req<{ ok: true }>(`/api/projects/${id}`, { method: "DELETE" }),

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

  downloadCsv: async (year: number) => {
    const res = await fetch(`/api/export?year=${year}`, {
      headers: DEV_EMAIL ? { "X-Dev-Email": DEV_EMAIL } : {},
    });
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
