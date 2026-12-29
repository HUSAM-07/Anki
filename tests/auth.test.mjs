import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { authenticate, validKey } from "../worker/auth.ts";

const origin = "https://example.test";
const key = randomBytes(32).toString("base64url");
const hash = createHash("sha256").update(key).digest("hex");
const req = (path, headers = {}, method = "GET") => new Request(origin + path, { method, headers });

test("Only the configured high-entropy credential is accepted", () => {
  assert.equal(validKey(key, hash), true);
  for (const wrong of ["", "x", key.slice(1), hash, "x".repeat(43)]) assert.equal(validKey(wrong, hash), false);
  assert.equal(validKey(key, undefined), false);
});

test("No anonymous data, including spoofed hosting headers", async () => {
  for (const path of ["/api/learning", "/api/learning?view=progress", "/mcp", "/api/learning.rsc"]) {
    const res = await authenticate(req(path, { "oai-authenticated-user-id": "owner" }), {});
    assert.equal(res.status, 401);
    assert.match(res.headers.get("cache-control"), /no-store/);
  }
});

test("Reject missing or foreign origins for browser writes", async () => {
  for (const path of ["/api/learning", "/login", "/password", "/logout", "/mcp"]) {
    for (const headers of [{}, { origin: "https://other.example.test" }]) {
      assert.equal((await authenticate(req(path, headers, "POST"), {})).status, 403);
    }
  }
});

test("MCP bearer only works for MCP and cannot forward supplied identity or credentials", async () => {
  const headers = { authorization: "Bearer " + key, "oai-authenticated-user-id": "forged", "oai-authenticated-user-email": "fake" };
  const env = { MCP_HASH: hash };
  const mcp = await authenticate(req("/mcp", headers, "POST"), env);
  assert.equal(mcp.headers.get("oai-authenticated-user-id"), "owner");
  assert.equal(mcp.headers.has("oai-authenticated-user-email"), false);
  assert.equal(mcp.headers.has("authorization"), false);
  assert.equal((await authenticate(req("/api/learning", headers), env)).status, 401);
  assert.equal((await authenticate(req("/mcp", headers), {})).status, 401);
});

test("Login and password changes obey the same rate limit", async () => {
  const env = { LOGIN_LIMIT: { limit: async () => ({ success: false }) } };
  for (const path of ["/login", "/password"]) {
    assert.equal((await authenticate(req(path, { origin }, "POST"), env)).status, 429);
  }
});

test("Password setup, sign-in, rotation, session revocation and key recovery", async t => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  for (const migration of ["0001_private_sessions", "0002_owner_password"]) {
    db.exec(readFileSync(new URL(`../drizzle/${migration}.sql`, import.meta.url), "utf8"));
  }
  const env = {
    LOGIN_HASH: hash,
    LOGIN_LIMIT: { limit: async () => ({ success: true }) },
    DB: {
      prepare(sql) {
        const stmt = db.prepare(sql);
        const command = (...args) => ({
          bind: command,
          first: column => stmt.get(...args)?.[column] ?? null,
          run: () => ({ meta: stmt.run(...args) }),
        });
        return command();
      },
      batch: commands => commands.map(c => c.run()),
    },
  };
  const send = (path, data) => {
    const body = new URLSearchParams(data);
    return authenticate(new Request(origin + path, {
      method: "POST", headers: { origin, "Content-Length": String(body.toString().length) }, body,
    }), env);
  };
  const setup = (key, password, confirm = password) => send("/password", { key, password, confirm });
  const login = key => send("/login", { key });
  const first = "a disposable test passphrase";
  const second = "a different test passphrase";
  const getStored = () => db.prepare("SELECT verifier FROM passwords").get()?.verifier;
  assert.equal((await setup("wrong", first)).status, 401);
  assert.equal((await setup(key, first, second)).status, 400);
  assert.equal((await setup(key, "too short")).status, 400);
  assert.equal((await setup(key, key)).status, 400);
  assert.equal(getStored(), undefined);
  assert.equal((await setup(key, first)).status, 303);
  const stored = getStored();
  assert.match(stored, /^scrypt-v1:[a-f0-9]{32}:[a-f0-9]{64}$/);
  const session = await login(first);
  assert.equal(session.status, 303);
  const cookie = session.headers.get("set-cookie").split(";")[0];
  assert.equal((await setup("wrong", second)).status, 401);
  assert.equal(getStored(), stored);
  assert.equal((await setup(first, second)).status, 303);
  assert.equal((await authenticate(req("/api/learning", { cookie }), env)).status, 401);
  assert.equal((await login(first)).status, 401);
  assert.equal((await login(second)).status, 303);
  assert.equal((await login(key)).status, 303);
  assert.equal((await setup(key, first)).status, 303);
  assert.notEqual(getStored(), stored);
  assert.equal((await login(first)).status, 303);
});
