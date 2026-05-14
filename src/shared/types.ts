export type User = {
  id: string;
  email: string;
  display_name: string | null;
};

// Project type is now user-defined free text; keep a string alias so the rest
// of the codebase stays expressive without a fixed enum.
export type ProjectType = string;

export type ProjectTypeDef = {
  id: string;
  name: string;
  default_percentage: number;
  sort_order: number;
};

// Defaults seeded for every new user. Also used by the 0002 migration.
export const DEFAULT_TYPE_SEED: { name: string; default_percentage: number }[] = [
  { name: "eCommerce WP", default_percentage: 0.2 },
  { name: "eCommerce Titan", default_percentage: 0.2 },
  { name: "Corporate WP", default_percentage: 0.1 },
  { name: "Corporate Strapi", default_percentage: 0.15 },
  { name: "Custom App", default_percentage: 0.15 },
];

export const STATUSES = ["Active", "Pending", "Paused", "Churned"] as const;
export type Status = (typeof STATUSES)[number];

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

export type FreelanceEntry = {
  id: string;
  year: number;
  month: number;
  description: string;
  amount: number;
  is_paid: boolean;
  occurred_on: string | null;
  created_at: string;
};

export type YearSummary = {
  year: number;
  locked: boolean;
  months: Array<{
    month: number;
    total_incentive: number;
    freelance: number;
    basic_salary: number;
    sales_bounce: number;
    grand_total: number;
  }>;
  totals: {
    incentive: number;
    freelance: number;
    basic_salary: number;
    sales_bounce: number;
    grand_total: number;
  };
  per_project: Array<{
    project_id: string;
    name: string;
    project_type: ProjectType;
    status: Status;
    months: number[];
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
