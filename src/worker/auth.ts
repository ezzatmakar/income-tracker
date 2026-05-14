import type { Context, Next } from "hono";
import type { Env } from "./index";

const SESSION_COOKIE = "session";
const SESSION_DAYS = 30;
const PBKDF2_ITER = 100_000;

const enc = new TextEncoder();

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: PBKDF2_ITER, hash: "SHA-256" },
    keyMaterial,
    256,
  );
  return `pbkdf2$${PBKDF2_ITER}$${toHex(salt)}$${toHex(new Uint8Array(bits))}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
  const iterations = Number(parts[1]);
  const salt = fromHex(parts[2]);
  const expected = fromHex(parts[3]);
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    keyMaterial,
    expected.byteLength * 8,
  );
  const actual = new Uint8Array(bits);
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
  return diff === 0;
}

export function randomToken(): string {
  return toHex(crypto.getRandomValues(new Uint8Array(32)));
}

export function sessionExpiry(days = SESSION_DAYS): string {
  return new Date(Date.now() + days * 86400_000).toISOString();
}

export function setSessionCookie(c: Context, token: string, days = SESSION_DAYS) {
  const isHttps = new URL(c.req.url).protocol === "https:";
  const parts = [
    `${SESSION_COOKIE}=${token}`,
    "HttpOnly",
    "Path=/",
    "SameSite=Lax",
    `Max-Age=${days * 86400}`,
  ];
  if (isHttps) parts.push("Secure");
  c.header("Set-Cookie", parts.join("; "));
}

export function clearSessionCookie(c: Context) {
  c.header("Set-Cookie", `${SESSION_COOKIE}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax`);
}

export function getSessionToken(c: Context): string | null {
  const cookie = c.req.header("Cookie") ?? "";
  for (const part of cookie.split(/;\s*/)) {
    const idx = part.indexOf("=");
    if (idx < 0) continue;
    if (part.slice(0, idx) === SESSION_COOKIE) return part.slice(idx + 1);
  }
  return null;
}

export type SessionUser = { id: string; email: string };

export async function lookupSession(
  db: D1Database,
  token: string,
): Promise<SessionUser | null> {
  const row = await db
    .prepare(
      `SELECT users.id AS id, users.email AS email, sessions.expires_at AS expires_at
         FROM sessions
         JOIN users ON users.id = sessions.user_id
        WHERE sessions.token = ?`,
    )
    .bind(token)
    .first<{ id: string; email: string; expires_at: string }>();
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await db.prepare(`DELETE FROM sessions WHERE token = ?`).bind(token).run();
    return null;
  }
  return { id: row.id, email: row.email };
}

export async function requireSession(
  c: Context<{ Bindings: Env; Variables: { user: SessionUser } }>,
  next: Next,
) {
  const token = getSessionToken(c);
  if (!token) return c.json({ error: "unauthenticated" }, 401);
  const user = await lookupSession(c.env.DB, token);
  if (!user) return c.json({ error: "unauthenticated" }, 401);
  c.set("user", user);
  await next();
}
