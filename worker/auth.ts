import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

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

// The version fixes the scrypt parameters. Only the random salt and result vary.
function derive(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password.normalize("NFC"), salt, 32, { N: 16384, r: 8, p: 5 }, (error, output) => {
      if (error) reject(error);
      else resolve(output);
    });
  });
}

async function makeVerifier(password: string) {
  const salt = randomBytes(16);
  const result = await derive(password, salt);
  return `scrypt-v1:${salt.toString("hex")}:${result.toString("hex")}`;
}

async function matchesPassword(password: string, verifier: string) {
  const match = /^scrypt-v1:([0-9a-f]{32}):([0-9a-f]{64})$/.exec(verifier);
  if (!match) return false;
  const candidate = await derive(password, Buffer.from(match[1], "hex"));
  return timingSafeEqual(candidate, Buffer.from(match[2], "hex"));
}

function authPage(setup: boolean, status = 200, message = "") {
  const title = setup ? "Set your password" : "Welcome back";
  return new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${setup ? title : "Sign in"} · Anki</title><link rel="icon" href="/favicon.svg">
<style>
*{box-sizing:border-box}body{margin:0;background:#f7f8f6;color:#233e2d;display:grid;place-items:center;min-height:100svh;font:16px/1.5 system-ui,sans-serif}
main{width:min(410px,92vw);background:white;border:1px solid #e3e7e1;border-radius:20px;padding:clamp(24px,6vw,40px)}
header{display:flex;align-items:center;gap:10px;line-height:1.1;font-size:24px;font-weight:750;letter-spacing:-1px}
svg{width:44px;border-radius:12px;padding:10px;background:#233e2d;fill:#d1f291}small{display:block;color:#607165;font-size:10px;letter-spacing:1.6px;margin-top:4px}
h1{font-size:26px;letter-spacing:-.8px;margin:36px 0 6px}p{color:#59695d;margin:0 0 24px;font-size:15px}
label{font-size:14px;font-weight:600}input,button{font:inherit;border-radius:9px;padding:12px;width:100%;border:1px solid #ccd6ca;margin:6px 0 12px}
button{background:#365a40;color:white;font-weight:600;cursor:pointer;border:0;margin-bottom:0}button:hover{background:#233e2d}
[role=alert]{color:#963d27;margin-bottom:8px}
a{display:block;text-align:center;color:#365a40;margin-top:18px;font-size:14px;font-weight:600}
.hint{font-size:13px;line-height:1.4;margin:0 0 14px}
input:focus-visible,button:focus-visible,a:focus-visible{outline:3px solid #6e926e;outline-offset:2px}
</style></head>
<body><main><header><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 18 16 1l12 17H4zm4 5h16l-8 8-8-8z"/></svg>
<div>anki.<small>FIRST PRINCIPLES</small></div></header>
<h1>${title}</h1><p>${setup ? "Use your sign-in key the first time. Keep it as a backup if you forget your password." : "Open your library and sync reviews across devices."}</p>
<form method="post" action="${setup ? "/password" : "/login"}">
<label for="key">${setup ? "Current password or sign-in key" : "Password or sign-in key"}</label>
<input type="password" name="key" id="key" required autocomplete="current-password" maxlength="256" autofocus>
${setup ? `<label for="password">New password</label>
<input type="password" name="password" id="password" required autocomplete="new-password" minlength="15" maxlength="256" aria-describedby="length">
<p class="hint" id="length">Use 15–128 characters. Try a few unrelated words separated by spaces.</p>
<label for="confirm">Confirm new password</label>
<input type="password" name="confirm" id="confirm" required autocomplete="new-password" minlength="15" maxlength="256">
<p class="hint">Saving signs you in here and signs out other browsers.</p>` : ""}
${message ? '<p role="alert">'+message+'</p>' : ''}<button>${setup ? "Save password and sign in" : "Sign in"}</button></form>
<a href="${setup ? "/" : "/password"}">${setup ? "Back to Anki" : "Set or reset password"}</a>
</main></body></html>`, {
    status, headers: { ...noStore, "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    },
  });
}

async function submitCredentials(request: Request, env: Cloudflare.Env, setup: boolean) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!(await env.LOGIN_LIMIT.limit({ key: ip })).success) {
    return authPage(setup, 429, "Too many attempts. Try again in a minute.");
  }
  const size = Number(request.headers.get("Content-Length"));
  if (!(size > 0 && size <= 8192) || !request.headers.get("Content-Type")?.startsWith("application/x-www-form-urlencoded")) {
    return authPage(setup, 400, "Use the sign-in form to continue.");
  }
  const form = new URLSearchParams(await request.text());
  const credential = form.get("key") || "";
  const db = env.DB;
  let verifier: string | null = null;
  if (!validKey(credential.trim(), env.LOGIN_HASH)) {
    verifier = await db.prepare("SELECT verifier FROM passwords WHERE user_id='owner'").first<string>("verifier");
    if (!verifier || !credential || !await matchesPassword(credential, verifier)) {
      return authPage(setup, 401, "Check your password or sign-in key and try again.");
    }
  }

  // A successful key check authorizes recovery even when the password is lost.
  // A password check is valid only while that exact verifier is still current.
  const commands: D1PreparedStatement[] = [];
  const current = "EXISTS (SELECT 1 FROM passwords WHERE user_id='owner' AND verifier=?)";
  if (setup) {
    const password = (form.get("password") || "").normalize("NFC");
    if ([...password.trim()].length < 15 || [...password].length > 128) {
      return authPage(true, 400, "Choose a password of 15 to 128 characters.");
    }
    if (password !== form.get("confirm")?.normalize("NFC")) {
      return authPage(true, 400, "The new passwords didn’t match. Please try again.");
    }
    if (validKey(password.trim(), env.LOGIN_HASH)) {
      return authPage(true, 400, "Choose a password different from your sign-in key.");
    }
    const next = await makeVerifier(password);
    commands.push(verifier
      ? db.prepare("UPDATE passwords SET verifier=? WHERE user_id='owner' AND verifier=?").bind(next, verifier)
      : db.prepare("INSERT INTO passwords(user_id,verifier) VALUES ('owner',?) ON CONFLICT(user_id) DO UPDATE SET verifier=excluded.verifier").bind(next));
    verifier = next;
    commands.push(db.prepare("DELETE FROM sessions WHERE " + current).bind(next));
  } else {
    commands.push(db.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(Date.now()));
  }
  const token = randomBytes(32).toString("base64url");
  commands.push(db.prepare("INSERT INTO sessions(token_hash,expires_at) SELECT ?,? WHERE ? IS NULL OR " + current)
    .bind(digest(token), Date.now() + lifetime * 1000, verifier, verifier));
  const result = await db.batch(commands);
  if (!result.at(-1)?.meta.changes) return authPage(setup, 409, "Your password changed. Please try again.");
  return redirect(token);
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
  const setup = url.pathname === "/password";
  if (setup && !write) return authPage(true);
  if ((setup || url.pathname === "/login") && request.method === "POST") {
    return submitCredentials(request, env, setup);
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
    if (!write && ["/", "/login"].includes(url.pathname)) return authPage(false);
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
