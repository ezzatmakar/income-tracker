import type { Context, Next } from "hono";
import type { Env } from "./index";

/**
 * Cloudflare Access puts the authenticated user's email in the
 * Cf-Access-Authenticated-User-Email header on every request that passes
 * through an Access policy. The JWT in Cf-Access-Jwt-Assertion can be
 * verified for stronger guarantees; for v1 with a strict Access policy
 * gating the worker, the header check is sufficient.
 *
 * In local dev (no Access in front), we accept a header X-Dev-Email so the
 * SPA can call the API. Remove or restrict via wrangler.jsonc env before prod.
 */
export async function requireAccess(
  c: Context<{ Bindings: Env; Variables: { email: string } }>,
  next: Next,
) {
  const accessEmail = c.req.header("Cf-Access-Authenticated-User-Email");
  const devEmail = c.req.header("X-Dev-Email");
  const email = accessEmail ?? devEmail;

  if (!email) {
    return c.json({ error: "unauthenticated" }, 401);
  }
  if (email.toLowerCase() !== c.env.OWNER_EMAIL.toLowerCase()) {
    return c.json({ error: "forbidden" }, 403);
  }
  c.set("email", email);
  await next();
}
