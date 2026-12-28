import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

const cookieName = "__Host-anki";
const lifetime = 30 * 86400;
const noStore = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const digest = (text: string) => createHash("sha256").update(text).digest("hex");

export function validKey(key: string, expectedHash: string) {
  if (!/^[\w-]{43}$/.test(key) || !/^[a-f0-9]{64}$/.test(expectedHash)) return false;
  return timingSafeEqual(Buffer.from(digest(key)), Buffer.from(expectedHash));
}

function redirect(token: string) {
  return new Response(null, { status: 303, headers: {
    ...noStore, Location: "/",
    "Set-Cookie": `${cookieName}=${token}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${token ? lifetime : 0}`,
  }});
}

function loginPage(status = 200, message = "") {
  return new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sign in · Anki</title><link rel="icon" href="/favicon.svg">
<style>
*{box-sizing:border-box}body{margin:0;background:#f7f8f6;color:#233e2d;display:grid;place-items:center;min-height:100svh;font:16px/1.5 system-ui,sans-serif}
main{width:min(410px,92vw);background:white;border:1px solid #e3e7e1;border-radius:20px;padding:clamp(24px,6vw,40px)}
header{display:flex;align-items:center;gap:10px;line-height:1.1;font-size:24px;font-weight:750;letter-spacing:-1px}
svg{width:44px;border-radius:12px;padding:10px;background:#233e2d;fill:#d1f291}small{display:block;color:#607165;font-size:10px;letter-spacing:1.6px;margin-top:4px}
h1{font-size:26px;letter-spacing:-.8px;margin:36px 0 6px}p{color:#59695d;margin:0 0 24px;font-size:15px}
label{font-size:14px;font-weight:600}input,button{font:inherit;border-radius:9px;padding:12px;width:100%;border:1px solid #ccd6ca;margin:6px 0 12px}
button{background:#365a40;color:white;font-weight:600;cursor:pointer;border:0;margin-bottom:0}button:hover{background:#233e2d}
[role=alert]{color:#963d27;margin-bottom:8px}
</style></head>
<body><main><header><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 18 16 1l12 17H4zm4 5h16l-8 8-8-8z"/></svg>
<div>anki.<small>FIRST PRINCIPLES</small></div></header>
<h1>Welcome back</h1><p>Enter your private key to open your library and sync reviews across devices.</p>
<form method="post" action="/login"><label for="key">Sign-in key</label>
<input type="password" name="key" id="key" required autocomplete="current-password" maxlength="100" autofocus>
${message ? '<p role="alert">'+message+'</p>' : ''}<button>Sign in</button></form></main></body></html>`, {
    status, headers: { ...noStore, "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    },
  });
}

function deny(status: number, error: string) {
  return Response.json({ error }, { status, headers: noStore });
}

// All production requests to vinext pass here, including rewrites and RSC requests.
// Only a validated owner session or the dedicated MCP token can reach private routes.
export async function authenticate(request: Request, env: Cloudflare.Env): Promise<Response | Request> {
  const url = new URL(request.url);
  const origin = request.headers.get("Origin");
  const write = !["GET", "HEAD"].includes(request.method);
  const bearer = url.pathname === "/mcp" && request.headers.has("Authorization");
  if (url.protocol !== "https:" && !["127.0.0.1", "localhost"].includes(url.hostname)) {
    url.protocol = "https:";
    return Response.redirect(url.toString(), 308);
  }
  if ((origin && origin !== url.origin) || (write && !bearer && origin !== url.origin)) {
    return deny(403, "Use the same origin.");
  }
  if (url.pathname === "/login" && request.method === "POST") {
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (!(await env.LOGIN_LIMIT.limit({ key: ip })).success) {
      return loginPage(429, "Too many attempts. Try again in a minute.");
    }
    const size = Number(request.headers.get("Content-Length"));
    if (!(size > 0 && size <= 512) || !request.headers.get("Content-Type")?.startsWith("application/x-www-form-urlencoded")) {
      return loginPage(400, "Use the sign-in form to continue.");
    }
    const key = new URLSearchParams(await request.text()).get("key")?.trim() || "";
    if (!validKey(key, env.LOGIN_HASH)) return loginPage(401, "Check your sign-in key and try again.");
    const token = randomBytes(32).toString("base64url");
    const now = Date.now();
    await env.DB.batch([
      env.DB.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(now),
      env.DB.prepare("INSERT INTO sessions(token_hash,expires_at) VALUES (?,?)").bind(digest(token), now + lifetime * 1000),
    ]);
    return redirect(token);
  }
  const token = request.headers.get("Cookie")?.match(/(?:^|;\s*)__Host-anki=([\w-]{43})(?:;|$)/)?.[1];
  if (url.pathname === "/logout" && request.method === "POST") {
    if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(digest(token)).run();
    return redirect("");
  }
  if (bearer) {
    const key = request.headers.get("Authorization")?.match(/^Bearer ([\w-]+)$/i)?.[1] || "";
    if (!validKey(key, env.MCP_HASH)) return deny(401, "MCP token required.");
  } else if (!token || !await env.DB.prepare("SELECT 1 FROM sessions WHERE token_hash=? AND expires_at>?")
    .bind(digest(token), Date.now()).first()) {
    if (!write && ["/", "/login"].includes(url.pathname)) return loginPage();
    return deny(401, "Please sign in again.");
  }
  const clean = new Request(request);
  for (const header of [...clean.headers.keys()]) {
    if (header.startsWith("oai-authenticated-") || header === "cookie" || header === "authorization") {
      clean.headers.delete(header);
    }
  }
  clean.headers.set("oai-authenticated-user-id", "owner");
  return clean;
}
