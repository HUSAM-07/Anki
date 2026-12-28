# Anki — First Principles

A personal, first-principles learning system with active recall, spaced repetition, practice exercises and conceptual diagrams. This repository contains the application source from the original hosted build, its seed curriculum, database migrations, scheduler tests and build tooling.

## Local development

Requires Node.js 22.13+. See README.md for preview and installation details.

```sh
npm run install:ci
npm run dev
# Build the Worker and run scheduler tests:
npm run build
node --test tests/scheduler.test.mjs
```

Apply the tracked migration to local D1 before testing server-side persistence (see README.md). The portable preview has a mock sign-in flow. The live service uses private platform-managed authentication.

## Hosting and portability

- Original hosting is a private ChatGPT Sites deployment on Cloudflare Workers with its own D1 binding named `DB`.
- The GitHub repository is a source snapshot, not a Cloudflare CI/CD integration. Publishing changes here does not update the original live deployment.
- A standalone Cloudflare deployment needs a Worker configuration with the real D1 database ID, the SQL migration applied remotely, and a trusted authentication layer. **Do not deploy the current identity-header implementation directly to an untrusted public Worker.** It assumes trusted hosting dispatch injects the identity header and rejects spoofed headers. Replace this with verified authentication (for example, validated Cloudflare Access JWTs) before exposing the API.
- Set `NEXT_PUBLIC_NOTION_MISSION_URL` at build time if you want a link to your own Notion mission. The personal mission URL and hosting project identifier are excluded from this public source snapshot.
- The application includes an MCP endpoint for authenticated concept creation, lookup and prioritization. It relies on the hosted authentication boundary; an independently deployed app must secure this integration.
- There is no bundled database export, credential, or actual learner review history. The default seed curriculum is included.

## Before production in a new account

- Provision Worker and D1, apply migrations, configure secure auth and verify per-user isolation.
- Configure GitHub-to-Cloudflare deployment and secret management.
- Bind the custom domain and verify DNS/TLS.
- Test the complete production review/write/sync path, MCP writes and recovery/backup.
- If in-app autonomous AI generation is desired, choose a provider, implement a server-side integration and rate limits; currently the workflow is assistant-driven MCP or manual JSON import.
