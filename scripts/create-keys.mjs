// Run once per installation. Only SHA-256 digests are uploaded to the Worker.
import { createHash, randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
const directory = new URL("../work/", import.meta.url);
mkdirSync(directory, { recursive: true, mode: 0o700 });
function save(name, data) {
  writeFileSync(new URL(name, directory), data + "\n", { mode: 0o600, flag: "wx" });
}
function issue(name) {
  const key = randomBytes(32).toString("base64url");
  save(name, key);
  return createHash("sha256").update(key).digest("hex");
}
save("secrets.json", JSON.stringify({
  LOGIN_HASH: issue("anki-key.txt"),
  MCP_HASH: issue("anki-mcp.txt"),
}));
