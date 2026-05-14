import { Hono } from "hono";
import type { Env } from "../index";

export const locksRoutes = new Hono<{ Bindings: Env }>();

locksRoutes.get("/", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT year, locked_at FROM year_locks`,
  ).all<{ year: number; locked_at: string }>();
  return c.json(results);
});

export async function isYearLocked(db: D1Database, year: number): Promise<boolean> {
  const row = await db
    .prepare(`SELECT 1 FROM year_locks WHERE year = ?`)
    .bind(year)
    .first<{ 1: number }>();
  if (row) return true;
  // Auto-lock: any year before the current year is locked unless explicitly unlocked.
  const currentYear = new Date().getUTCFullYear();
  return year < currentYear;
}

export async function ensureYearUnlocked(
  db: D1Database,
  year: number,
): Promise<string | null> {
  return (await isYearLocked(db, year)) ? `year ${year} is locked` : null;
}
