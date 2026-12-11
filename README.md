# Afterword

**Current release: [Afterword 1.2.0](https://github.com/SemmAlexx/afterword/releases/tag/v1.2.0).** Support inbox: case queue, role-filtered conversation and operational case details. [Current product captures](https://semmalexx.github.io/afterword/) · [Design checks](design-qa.md) · [Name and compatibility](docs/NAME_CHANGE.md).

The full application runs locally. Public pages contain actual captures and a clearly labelled historical 1.0 recording. Local synthetic workspaces with application-enforced authorization. No external inbox/email, attachments, public registration or production cloud deployment. Live hints are best effort, not a durable message stream.


**Local product release 1.2** · [Watch the real product](https://semmalexx.github.io/afterword/) · [Download release](https://github.com/SemmAlexx/afterword/releases/tag/v1.2.0) · [User guide](docs/USER_GUIDE.md) · [Released scope](docs/RELEASE_SCOPE.md)

The public walkthrough contains current 1.1 application captures and a separately labelled historical 1.0 recording. Install the full application on your own machine with the prerequisite check, installer and launcher in the user guide.

**A calmer queue. A clearer next step.** An original C# / ASP.NET Core and Angular support workspace with actual PostgreSQL persistence and authenticated SignalR updates.

[![Verify Afterword](https://github.com/SemmAlexx/afterword/actions/workflows/verify.yml/badge.svg)](https://github.com/SemmAlexx/afterword/actions/workflows/verify.yml)

[Actual walkthrough](docs/demo.webm) · [Acceptance evidence](docs/ACCEPTANCE.md) · [Architecture](docs/ARCHITECTURE.md) · [Handover](docs/HANDOVER.md) · [Security boundaries](SECURITY.md)

![Actual Afterword agent workspace showing a synthetic conversation, a separate internal note, first-response target and ownership](docs/preview.png)

## Support inbox · 1.1

The application now uses a full-width case queue, conversation and ownership inspector. Customer requests, private agent context, public replies, response deadlines, status and assignment retain the original backend behavior. The customer's New request action sits in its queue header; detailed events open from Case history. [Paired design QA](design-qa.md).

## Implemented

- **Two synthetic workspaces, two roles:** agents see cases in their company; customers see only their own requests. The same server policy applies to details, messages, history and JSON evidence.
- **Actual local sign-in:** salted ASP.NET Core password hashes, protected HttpOnly cookies, database-backed two-hour sessions, CSRF validation and server-side logout revocation. Setup generates private local credentials; there is no shared public password.
- **Case lifecycle:** customer requests, public replies, agent-only internal notes, workspace-bound assignment, status transitions, search and status filters. Resolving or waiting for a customer requires a public agent response first. A customer reply reopens a resolved/waiting case.
- **First-response targets:** elapsed UTC time measured on the server, fixed at creation: urgent 1 hour, high 4 hours, normal 24 hours. Internal notes do not meet the target. A late response remains late; the original deadline is retained.
- **Actual SignalR WebSockets:** eligible active sessions receive a generic refresh hint. Internal notes notify agents only. Hints contain no case ID, subject or message text. Reconnecting refreshes the queue; the open case is refreshed explicitly so unsent drafts survive.
- **EF Core optimistic concurrency:** a PostgreSQL version token refuses stale or racing updates. A reply, its event and case state are saved together in one transaction. Customers receive a separate public version unaffected by internal notes.
- **Inspectable evidence:** role-filtered case history downloads and a generated OpenAPI route/request contract at `/api/openapi/v1.json` after sign-in. Cookie/CSRF behavior is explained here and in the security document; the generated contract is not a full client SDK.

This is portfolio reference work with synthetic people, companies and messages. It is a local application, not a claimed customer deployment. No external email inbox, email sending, attachment storage, public registration, password-reset service, business-hours calendar, resolution-time SLA, cloud hosting or production readiness is claimed.

## Stack

C# 14 · .NET 10 LTS / ASP.NET Core 10.0.16 · Angular 22.3.3 · TypeScript 6.0.3 · EF Core 10.0.16 · Npgsql EF provider 10.0.4 · PostgreSQL 19 · SignalR client 10.0.11 · xUnit · Playwright.

The SDK is pinned to **10.0.405** in `global.json`. npm and NuGet lockfiles are committed. No framework source, native runtime, database files, credentials, node_modules or compiled application is vendored.

## Run locally

Install the [official .NET SDK 10.0.405](https://dotnet.microsoft.com/en-us/download/dotnet/10.0), Node.js 26.7+, npm 11+, and PostgreSQL 19 or Docker Compose. Use a dedicated local database for this reference.

```sh
npm ci
npm run setup
npm run build
```

Setup writes random database and synthetic sign-in passwords to an ignored private `.env`, plus local identity details to `.artifacts/demo-access.txt`. Do not publish those files. Six installed identities cover two Northstar agents, two Northstar customers, a Seabrook agent and a Seabrook customer. All addresses use `example.invalid`.

Choose one database route:

**Compose database**

```sh
docker compose up -d --wait database
CASELANE_EXTERNAL_DB=1 npm start
```

**Installed native PostgreSQL binaries**

```sh
CASELANE_PG_BIN=/path/to/PostgreSQL/bin npm start
```

The native launcher creates and owns an independent cluster in `.artifacts/native`, binds PostgreSQL to `127.0.0.1:8823`, and stops only that cluster when the app exits. It refuses occupied app/database ports and never installs PostgreSQL or modifies another service. The Compose route is supplied as configuration; this Mac was verified with native PostgreSQL. GitHub Actions uses its own actual PostgreSQL service.

Open **http://127.0.0.1:8821**. Read `.artifacts/demo-access.txt` locally, then sign in as an agent. Open a separate browser profile/private window and sign in as a customer to reproduce the live conversation. Sign out to change identity.

An already-running dedicated loopback database can be selected with `CASELANE_EXTERNAL_DB=1`, `CASELANE_DB_PORT`, `CASELANE_DB_USER`, `CASELANE_DB_NAME` and `CASELANE_DB_PASSWORD`. The role needs schema-creation permission. The app creates tables in `cl_workspace` and atomically seeds synthetic users/cases on first initialization. This is reference initialization with EF Core, not a production migration or upgrade system. An installed SDK can be selected with `CASELANE_DOTNET_BIN=/path/to/dotnet`.

## Reproduce the checks

Keep the dedicated database running and stop any app on port 8821:

```sh
npm test
npm run build
npx playwright install chromium
CASELANE_EXTERNAL_DB=1 npm run test:e2e
npm audit --audit-level=low
node scripts/dotnet.mjs list tests/CaseLane.Tests.csproj package --vulnerable --include-transitive
```

For native database-only verification, run `CASELANE_PG_BIN=/path/to/PostgreSQL/bin node scripts/stack.mjs --database-only` in another terminal, then use the commands above. Alternatively, with no running database use `CASELANE_PG_BIN=/path/to/PostgreSQL/bin npm run test:e2e`; Playwright will own both the app and database for that suite.

Local acceptance: **23 C#/PostgreSQL tests and 21 Chromium/HTTP scenarios**. Tests use fresh `cl_test_…` and `cl_browser_…` schemas; C# checks drop only their own generated schemas, while browser schemas remain in the dedicated reference database for inspection. The browser suite regenerates actual screenshots, live-audience evidence and the video. See [the acceptance record](docs/ACCEPTANCE.md).

## Delivery boundaries

Queues show at most 100 matching cases; the reference limits a customer's case count to 200. These limits are not load or scale benchmarks. User/role administration, enterprise SSO/MFA, tenant database RLS, encrypted key storage, retention scheduling, durable realtime delivery and production database migrations are outside this release. Authorization is enforced by the application, not a claimed PostgreSQL RLS policy.

PostgreSQL is the source of truth. Live hints are best effort after commit and are not a durable event stream; reconnect/reload reads current authorized state. Internal message bodies and internal event history stay out of customer responses and exports. Agent assignment names are visible in customer case details. Evidence is not a signed or tamper-proof audit ledger.

[MIT application license](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md) · [Security and local credential handling](SECURITY.md).
