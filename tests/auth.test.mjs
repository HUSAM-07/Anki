import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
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
  for (const path of ["/api/learning", "/mcp", "/api/learning.rsc"]) {
    const res = await authenticate(req(path, { "oai-authenticated-user-id": "owner" }), {});
    assert.equal(res.status, 401);
    assert.match(res.headers.get("cache-control"), /no-store/);
  }
});

test("Reject missing or foreign origins for browser writes", async () => {
  for (const path of ["/api/learning", "/login", "/logout", "/mcp"]) {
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

test("Login obeys rate limit before reading credentials", async () => {
  const env = { LOGIN_LIMIT: { limit: async () => ({ success: false }) } };
  assert.equal((await authenticate(req("/login", { origin }, "POST"), env)).status, 429);
});
