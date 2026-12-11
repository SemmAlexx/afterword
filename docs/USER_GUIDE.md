# Afterword 1.1 — user guide

A local support workspace with customer and agent views, private team notes, versioned updates and authenticated live notifications.

## Install and start

Requirements: Node.js 26.7+ and npm 11+, PostgreSQL 19 tools, .NET SDK 10.0.405. Use the source ZIP from the release, or clone the repository. Open a terminal in that project directory.

```sh
node scripts/product.mjs check --pg-bin /path/to/PostgreSQL/bin
node scripts/product.mjs install --pg-bin /path/to/PostgreSQL/bin
node scripts/product.mjs start --pg-bin /path/to/PostgreSQL/bin
```

Open **http://127.0.0.1:8821**. The installer restores the committed dependency locks and builds the original frontend/backend; it does not replace the backend with a browser simulation. First installation needs internet access. No paid provider account or runtime API key is required for the included synthetic examples. The launcher does not install or modify system-wide PostgreSQL/.NET services. Existing occupied ports are refused by the owned stack.

Use an existing PostgreSQL 19 bin directory in place of the placeholder. It can also be supplied with PRODUCT_PG_BIN; standard Homebrew/Postgres.app/Linux PostgreSQL 19 locations are detected when present. The original detailed setup route remains in the root README. Supported/verified operating-system conditions are described in [ACCEPTANCE.md](ACCEPTANCE.md).

## Access

Generated synthetic sign-in details are in .artifacts/demo-access.txt. Never publish that file or reuse these local identities for external systems.

## Complete the workflow

1. Sign in as a synthetic customer and create a request.
2. Open a separate browser profile as an agent. Reply, assign and update the case.
3. Add a private note; confirm it is absent from the customer's view.
4. Inspect versioned history, realtime refresh hints and role-filtered evidence.

## Stop, keep and recover work

Use Ctrl-C in the terminal that owns the app. Keep the private .env and the project's .artifacts directory together. Stop the app and its owned database before copying local database files. For production-style backups use PostgreSQL tooling against this dedicated database.

Retain private state outside Git and public releases. Do not delete or replace it to fix a startup error. Read the visible error, confirm required versions and free ports, then retry. The launcher never automatically resets a working database. After a crash, follow the existing recovery semantics in the root README and architecture record.

## Release boundary

Local synthetic workspaces with application-enforced authorization. No external inbox/email, attachments, public registration or production cloud deployment. Live hints are best effort, not a durable message stream.

This is an original self-initiated product developed with AI assistance. Public examples are synthetic. No customer deployment, paid contract, customer usage or commercial outcome is claimed.

## Evidence and handover

[23 C#/PostgreSQL checks and 21 browser/HTTP scenarios](ACCEPTANCE.md) are described with their actual conditions and limits. The public release walkthrough presents current 1.1 captures and a separately labelled historical 1.0 recording. It is separate from the locally installed application.

Read [release scope](RELEASE_SCOPE.md), [architecture](ARCHITECTURE.md), the root README and SECURITY.md before adapting the product to other environments. Application code and original synthetic examples use MIT; third-party packages keep their upstream licenses and notices.

## Version 1.1 design verification

Support Inbox preserves the documented local workflow. The native build and real browser flows passed; [clean CI](https://github.com/SemmAlexx/afterword/actions/runs/48798398147) passed 23 backend/domain checks and 21 browser/HTTP scenarios. [Paired visual QA](../design-qa.md). The earlier verification record remains available as historical 1.0 evidence.

## Current 1.2 release

**Afterword 1.2.0** uses a distinct working interface: Support inbox: case queue, role-filtered conversation and operational case details. Current captures come from the actual local application. [Paired design QA](../design-qa.md) and [implementation CI](https://github.com/SemmAlexx/afterword/actions/runs/48832361445) record the observations; the original verification below remains historical evidence. The retained 1.0 video shows the earlier name/interface.

23 domain/contract checks and 21 browser scenarios passed on the implementation commit. Local synthetic workspaces with application-enforced authorization. No external inbox/email, attachments, public registration or production cloud deployment. Live hints are best effort, not a durable message stream.
