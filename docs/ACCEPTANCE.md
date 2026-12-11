# Version 1.1 · Support Inbox

On 11 December 2026, native production build and documented in-app browser/design checks passed. [Clean implementation CI](https://github.com/SemmAlexx/afterword/actions/runs/48798398147) passed 23 backend/domain checks and 21 browser/HTTP scenarios. See [design QA](../design-qa.md) and [release verification](RELEASE_VERIFICATION.json). The original 1.0 result below is preserved as historical evidence, with its original counts and conditions.

# Acceptance record — 11 December 2026

## Actual environment

Local macOS arm64, .NET SDK 10.0.405 / ASP.NET Core 10.0.16, Node.js 26.7.0, npm 11.19.0 and a separate native PostgreSQL 19.0 cluster. Angular 22.3.3 was built for production; Playwright 1.64.1 drove actual Chromium browsers. No external email, cloud, CRM or customer account was used.

## Results

- **23 xUnit checks passed:** 7 policy cases (including a three-case priority theory) and 16 persistence/access tests using actual PostgreSQL and new isolated schemas.
- **21 Chromium/HTTP scenarios passed:** complete two-browser interaction, role/workspace ownership, forged tenant input, public/private evidence, concurrent writers, stale-draft retention, CSRF/origin refusal, logout cookie replay refusal, unauthenticated hub/API refusal, validation, generated OpenAPI, real download, text escaping, search/status filters, four viewport sizes, and three-session realtime audience isolation.
- Angular/TypeScript production build and C# compilation passed without C# warnings. Full npm advisory audit reported zero known vulnerabilities at the check. NuGet's transitive vulnerability check reported no vulnerable packages in the configured current source. These are point-in-time advisory checks, not proof of absence of vulnerabilities.

## Live interaction and evidence

The recorded flow signs in separate synthetic customer and agent browser contexts. The customer opens a request; the agent's queue receives it over an actual SignalR WebSocket. The agent adds an internal note; the customer receives no corresponding refresh hint, and its exported evidence excludes the note and internal event. A public agent reply reaches the customer after authorized refresh and satisfies the new case's first-response target. The agent assigns and resolves the case.

`live-evidence.json` records observed WebSocket/hint counts and privacy assertions. `audience-evidence.json` records three independent authenticated connections: the eligible agent receives a hint, while another customer and another workspace receive none. After HTTP logout while the original socket remains open, further hints are excluded and HTTP reads return 401.

`agent-workspace.png`, `conversation.png`, `customer-portal.png` and `mobile.png` are actual captures. `demo.webm` is an actual browser recording, not an animated mockup. The suite regenerates the media in a fresh private browser schema. Generated credentials are masked in the sign-in control and are not recorded in public text evidence.

## Failure properties

Two independent EF contexts load the same expected version and race replies. Exactly one commits; the other is refused. Independent HTTP writers reproduce the same outcome. A deliberately introduced PostgreSQL constraint failure leaves the original case version, message count and event count intact. Stale browser submission retains the unsent text and requires an explicit refresh.

Customers cannot read another customer's case, even within the same company, or another company's evidence by guessing an ID. Agents cannot read another company's case. Cross-company and customer assignment targets are refused. Internal notes leave the customer's complete case snapshot unchanged. First public response is recorded once; a late reply keeps the original deadline and late outcome.

Layouts were exercised at 1440, 768, 390 and 320 pixels with the actual stylesheet applied; document width stays within each viewport. The complete flow also checks browser page/console errors. This is not a full accessibility certification or physical-device test.

## Boundaries

No scale benchmark, uptime, production security audit, external inbox, email-delivery, business-hours SLA, Azure/SQL Server integration or customer deployment is claimed. The Compose route was not executed on this Mac. GitHub Actions uses an independent actual PostgreSQL 19 service to repeat restore, builds, xUnit, browser scenarios and the npm audit; its badge links to the actual status.

## Current 1.2 release

**Afterword 1.2.0** uses a distinct working interface: Support inbox: case queue, role-filtered conversation and operational case details. Current captures come from the actual local application. [Paired design QA](../design-qa.md) and [implementation CI](https://github.com/SemmAlexx/afterword/actions/runs/48832361445) record the observations; the original verification below remains historical evidence. The retained 1.0 video shows the earlier name/interface.

23 domain/contract checks and 21 browser scenarios passed on the implementation commit. Local synthetic workspaces with application-enforced authorization. No external inbox/email, attachments, public registration or production cloud deployment. Live hints are best effort, not a durable message stream.
