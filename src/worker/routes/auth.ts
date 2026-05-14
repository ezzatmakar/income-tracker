import { Hono } from "hono";
import type { Env } from "../index";
import { DEFAULT_TYPE_SEED } from "../../shared/types";
import {
  hashPassword,
  verifyPassword,
  randomToken,
  sessionExpiry,
  setSessionCookie,
  clearSessionCookie,
  getSessionToken,
  lookupSession,
  type SessionUser,
} from "../auth";

export const authRoutes = new Hono<{
  Bindings: Env;
  Variables: { user: SessionUser };
}>();

function validEmail(s: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s);
}

authRoutes.post("/signup", async (c) => {
  const { email, password, display_name } = await c.req.json<{
    email?: string;
    password?: string;
    display_name?: string;
  }>();

  if (!email || !validEmail(email)) return c.json({ error: "invalid email" }, 400);
  if (!password || password.length < 8)
    return c.json({ error: "password must be at least 8 characters" }, 400);

  const existing = await c.env.DB.prepare(`SELECT id FROM users WHERE email = ?`)
    .bind(email.toLowerCase())
    .first();
  if (existing) return c.json({ error: "email already in use" }, 409);

  const id = crypto.randomUUID();
  const hash = await hashPassword(password);
  await c.env.DB.prepare(
    `INSERT INTO users (id, email, password_hash, display_name) VALUES (?, ?, ?, ?)`,
  )
    .bind(id, email.toLowerCase(), hash, display_name ?? null)
    .run();

  // Seed default project types for the new user.
  const seedStmt = c.env.DB.prepare(
    `INSERT INTO project_types (id, user_id, name, default_percentage, sort_order)
     VALUES (?, ?, ?, ?, ?)`,
  );
  await c.env.DB.batch(
    DEFAULT_TYPE_SEED.map((t, i) =>
      seedStmt.bind(crypto.randomUUID(), id, t.name, t.default_percentage, i + 1),
    ),
  );

  const token = randomToken();
  await c.env.DB.prepare(
    `INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)`,
  )
    .bind(token, id, sessionExpiry())
    .run();
  setSessionCookie(c, token);

  return c.json({ user: { id, email: email.toLowerCase(), display_name: display_name ?? null } }, 201);
});

authRoutes.post("/login", async (c) => {
  const { email, password } = await c.req.json<{ email?: string; password?: string }>();
  if (!email || !password) return c.json({ error: "email and password required" }, 400);

  const user = await c.env.DB.prepare(
    `SELECT id, email, password_hash, display_name FROM users WHERE email = ?`,
  )
    .bind(email.toLowerCase())
    .first<{ id: string; email: string; password_hash: string; display_name: string | null }>();
  if (!user) return c.json({ error: "invalid credentials" }, 401);

  const ok = await verifyPassword(password, user.password_hash);
  if (!ok) return c.json({ error: "invalid credentials" }, 401);

  const token = randomToken();
  await c.env.DB.prepare(
    `INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)`,
  )
    .bind(token, user.id, sessionExpiry())
    .run();
  setSessionCookie(c, token);

  return c.json({ user: { id: user.id, email: user.email, display_name: user.display_name } });
});

authRoutes.post("/logout", async (c) => {
  const token = getSessionToken(c);
  if (token) {
    await c.env.DB.prepare(`DELETE FROM sessions WHERE token = ?`).bind(token).run();
  }
  clearSessionCookie(c);
  return c.json({ ok: true });
});

authRoutes.get("/me", async (c) => {
  const token = getSessionToken(c);
  if (!token) return c.json({ user: null });
  const sessionUser = await lookupSession(c.env.DB, token);
  if (!sessionUser) return c.json({ user: null });
  const profile = await c.env.DB.prepare(
    `SELECT id, email, display_name FROM users WHERE id = ?`,
  )
    .bind(sessionUser.id)
    .first<{ id: string; email: string; display_name: string | null }>();
  return c.json({ user: profile });
});
