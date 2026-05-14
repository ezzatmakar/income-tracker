export type User = {
  id: string;
  email: string;
  display_name: string | null;
};

export const PROJECT_TYPES = [
  "eCommerce WP",
  "eCommerce Titan",
  "Corporate WP",
  "Corporate Strapi",
  "Custom App",
] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];

export const STATUSES = ["Active", "Pending", "Paused", "Churned"] as const;
export type Status = (typeof STATUSES)[number];

export const DEFAULT_PERCENTAGE_BY_TYPE: Record<ProjectType, number> = {
  "eCommerce WP": 0.2,
  "eCommerce Titan": 0.2,
  "Corporate WP": 0.1,
  "Corporate Strapi": 0.15,
  "Custom App": 0.15,
};

export type Project = {
  id: string;
  name: string;
  project_type: ProjectType;
  incentive_percentage: number;
  retainer_amount: number;
  currency: string;
  start_date: string;
  end_date: string | null;
  status: Status;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type MonthlyEntry = {
  project_id: string;
  year: number;
  month: number;
  retainer_override: number | null;
  is_billed: boolean;
};

export type FixedCost = {
  year: number;
  month: number;
  basic_salary: number;
  sales_bounce: number;
};

export type YearSummary = {
  year: number;
  locked: boolean;
  months: Array<{
    month: number;
    total_incentive: number;
    basic_salary: number;
    sales_bounce: number;
    grand_total: number;
  }>;
  totals: {
    incentive: number;
    basic_salary: number;
    sales_bounce: number;
    grand_total: number;
  };
  per_project: Array<{
    project_id: string;
    name: string;
    project_type: ProjectType;
    status: Status;
    months: number[]; // 12 values, index 0 = Jan
    total: number;
  }>;
};

export type ForecastRow = {
  project_id: string;
  name: string;
  project_type: ProjectType;
  status: Status;
  retainer: number;
  percentage: number;
  active_months: number;
  income: number;
};
