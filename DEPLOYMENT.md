# Anki on Cloudflare

[Open Anki](https://anki.ihusam.tech) · [Source](https://github.com/HUSAM-07/Anki)

The standalone Worker `anki-first-principles` serves one private library. Its D1 database is independent of the original ChatGPT Sites deployment. Seed cards live in source. Your added cards, schedules, priorities and reviews live in D1. Changes in either installation stay there.

## Sign in and study

To [set a password](https://anki.ihusam.tech/password), paste your sign-in key into the first field, then enter and confirm a passphrase of 15–128 characters. Spaces are allowed. Saving opens your library and signs out other browsers. Later you can change the password using either your current password or the original sign-in key. Keep the key in your password manager for recovery.

The password and sign-in key both open the same private library. D1 stores a salted scrypt verifier. Each sign-in issues a separate Secure, HttpOnly, host-only session cookie valid for 30 days. Sign out from the sidebar to revoke that session. Reopen or reload the library on another device to see saved reviews.

**New concept** accepts manual cards and JSON imports. With **Generate**, Cloudflare Workers AI receives the topic you type and returns an editable draft. Check its reasoning and solution before selecting **Add concept**. Generation is limited to five requests per minute per Cloudflare location and uses the account's [Workers AI allowance](https://developers.cloudflare.com/workers-ai/platform/pricing/).

Compatible MCP clients can use `https://anki.ihusam.tech/mcp` with the separate MCP token in an Authorization Bearer header. This token can read the library, add concepts and change priorities. It cannot start a browser session. The original Sites connector still targets the original library.

## Deployments

Cloudflare Workers Builds watches pushes to `main`. The build runs `npm test && npm run build` from the repository root. The deploy command is `npm run deploy`. Preview builds, preview URLs and the public workers.dev address are disabled. The custom domain supplies [DNS and HTTPS](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).

Edit the Cloudflare Vite plugin configuration in `vite.config.ts`. The build generates `dist/server/wrangler.json`. Run `npm run types:worker` after changing bindings. Runtime secrets stay on the Worker between deployments. Never put login credentials into the build environment or repository.

For schema changes, generate and inspect the Drizzle migration. Test it locally, check the remote database target and take a backup before applying a backwards-compatible migration. Apply it before pushing code that requires the new schema. The build does not run SQL migrations.

```sh
npm run install:ci
npm test
npm run build
npm run db:migrate -- --local --persist-to .wrangler/state
npm run deploy -- --dry-run
# Production only, after checking the target
npm run db:migrate -- --remote
```

## First installation or recovery

For a fork, change the Worker name, database name and ID, rate-limit namespaces and custom domain in the Vite configuration before deploying. Use a dedicated D1 database. Complete the migrations above, then provision fresh credentials once.

```sh
node scripts/create-keys.mjs
npm run deploy -- --secrets-file work/secrets.json
```

The script writes the sign-in key to `work/anki-key.txt`, the MCP token to `work/anki-mcp.txt` and only their SHA-256 digests to `work/secrets.json`. All three files are ignored by Git. Keep the random keys private. The script refuses to overwrite existing files. To rotate both, secure the old files outside the checkout, provision again and set a fresh password using the new key to revoke all prior sessions. Rotating the keys alone leaves the existing password valid.

**Progress → Export backup** downloads the visible library with up to 10,000 reviews. JSON card import creates new cards with fresh schedules. Use [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) or a private D1 export for a full recovery, and revoke restored sessions. A Worker rollback changes code independently of the database.
