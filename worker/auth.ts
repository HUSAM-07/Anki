import { themeScript } from "../lib/theme.mjs";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const themeHash = createHash("sha256").update(themeScript).digest("base64");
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
  return new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${setup ? "Set your password" : "Sign in"} · Anki</title><link rel="icon" href="/favicon.svg">
<script>${themeScript}</script>
<link rel="preload" href="/type/source-serif-4.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/paper.css"></head>
<body class="auth"><main>
<header class="auth-heading"><div class="brand"><span aria-hidden="true" class="book-mark"></span>Anki</div>
<label class="appearance" title="Appearance"><select aria-label="Appearance" data-appearance-picker>
<option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
</select></label></header>
<h1>${setup ? 'Set your <span class="underlined">password</span>' : 'Welcome <span class="underlined">back.</span>'}</h1>
<p>${setup ? "Use your sign-in key the first time. Keep it as a backup if you forget your password." : "Sign in to pick up where you left off."}</p>
<form method="post" action="${setup ? "/password" : "/login"}">
<label for="key">${setup ? "Current password or sign-in key" : "Password or sign-in key"}</label>
<input type="password" name="key" id="key" required autocomplete="current-password" maxlength="256" autofocus>
${setup ? `<label for="password">New password</label>
<input type="password" name="password" id="password" required autocomplete="new-password" minlength="15" maxlength="256" aria-describedby="length">
<p class="hint" id="length">Use 15–128 characters. Try a few unrelated words separated by spaces.</p>
<label for="confirm">Confirm new password</label>
<input type="password" name="confirm" id="confirm" required autocomplete="new-password" minlength="15" maxlength="256">
<p class="hint">Saving signs you in here and signs out other browsers.</p>` : ""}
${message ? '<p role="alert">'+message+'</p>' : ''}<button class="primary">${setup ? "Save password and sign in" : "Sign in"}</button></form>
<a href="${setup ? "/" : "/password"}">${setup ? "Back to Anki" : "Set or reset password"}</a>
</main></body></html>`, {
    status, headers: { ...noStore, "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": `default-src 'none'; script-src 'sha256-${themeHash}'; style-src 'self'; font-src 'self'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`,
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
