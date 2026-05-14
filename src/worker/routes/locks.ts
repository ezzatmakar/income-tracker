import { Hono } from "hono";
import type { AppEnv } from "../index";

export const locksRoutes = new Hono<AppEnv>();

locksRoutes.get("/", async (c) => {
  const user = c.get("user");
  const { results } = await c.env.DB.prepare(
    `SELECT year, locked_at FROM year_locks WHERE user_id = ?`,
  )
    .bind(user.id)
    .all<{ year: number; locked_at: string }>();
  return c.json(results);
});

export async function isYearLocked(
  db: D1Database,
  userId: string,
  year: number,
): Promise<boolean> {
  const row = await db
    .prepare(`SELECT 1 FROM year_locks WHERE user_id = ? AND year = ?`)
    .bind(userId, year)
    .first<{ 1: number }>();
  if (row) return true;
  // Auto-lock: any year before the current year is locked unless explicitly unlocked.
  const currentYear = new Date().getUTCFullYear();
  return year < currentYear;
}

export async function ensureYearUnlocked(
  db: D1Database,
  userId: string,
  year: number,
): Promise<string | null> {
  return (await isYearLocked(db, userId, year)) ? `year ${year} is locked` : null;
}
