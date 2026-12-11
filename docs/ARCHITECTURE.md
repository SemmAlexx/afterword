# Architecture

```mermaid
flowchart LR
  Customer[Angular customer portal] --> HTTP[ASP.NET Core API]
  Agent[Angular agent desk] --> HTTP
  HTTP --> Auth[Cookie session + CSRF + role/ownership checks]
  Auth --> EF[EF Core expected-version transaction]
  EF --> PG[(PostgreSQL 19)]
  PG --> Audience[Active authorized session audience]
  Audience --> Hub[Authenticated SignalR refresh hint]
  Hub --> Customer
  Hub --> Agent
```

One Angular application presents distinct customer and agent views. The C# API derives the actor from a protected cookie and checks the database session on each authenticated HTTP request. A customer is restricted by tenant and customer ID; an agent by tenant. Evidence follows exactly the same query scope.

Each PostgreSQL support case has a full version and a public version. Internal notes advance the full version only, leave public timestamps unchanged, and are filtered from customer message/event queries. Public replies advance both versions. EF Core compares the full version in the UPDATE predicate, so racing contexts cannot silently overwrite a case. A failed SaveChanges rolls back the message, event and case mutation together.

SignalR has no public group-selection method. A connected session joins its own server-selected group. After a commit, the notifier queries active sessions joined with people, scoped to the case's workspace and visibility. Internal changes select agents only. The hint contains no case data. Notification failure is logged without making the committed write appear unsuccessful; realtime delivery is best effort. Reconnect refreshes the queue; refreshing the open case is explicit and retains its composer draft.

First-response policy is a pure C# component using TimeProvider. A deadline is fixed by priority at creation. Only the first public agent reply records the response instant; internal notes and assignment changes do not. Resolving/waiting requires a public response first. A customer reply reopens a resolved/waiting case without resetting the historical first-response outcome. No business-hour or resolution clock is implemented.

Private configuration, password hashes, sessions and Data Protection keys are generated at runtime. Tables and synthetic seed data are initialized only in the configured private reference schema. The EF model cache key includes the schema, allowing isolated test contexts in one process. This initializer is not an application upgrade/migration system.
