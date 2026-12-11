# Handover guide

1. Install the pinned SDK and Node prerequisites, run setup/build, and start a dedicated loopback database. Keep generated credentials private.
2. Sign in as Morgan (Northstar agent) and Avery (Northstar customer) in separate browser profiles/private windows, using `.artifacts/demo-access.txt`. Create a synthetic request in the customer view and observe it arrive in the agent queue with the live connection established.
3. Add an internal note as an agent. Inspect customer detail and evidence: the note and its event must be absent. Send a public reply; refresh the customer's open case and inspect the response.
4. Assign the case to a Northstar agent and change its status. Waiting/resolving requires a public response. Customer follow-up reopens the case, retaining its original first-response result.
5. To demonstrate concurrency, leave a draft in one agent browser and update the same case in another. The stale save must be refused and its draft retained. Refresh before deciding whether to submit again.
6. Switch to another customer or Seabrook workspace to inspect isolation. All identities are synthetic. No production data is needed to verify this behavior.
7. Review the generated OpenAPI route/request contract, security boundaries and role-filtered evidence. Define a client's actual identity, permissions, retention, email, backup, migration, hosting and response-policy requirements before adapting the reference.

The native launcher stops only its own PostgreSQL cluster when terminated. Database-only mode leaves the app port free for tests. Compose users stop the app separately and can stop the database container while retaining its named volume. Browser schemas are retained for inspection; no automatic data-retention policy is implemented.

For real work, agree a small acceptance scope and reproduce it with approved test data. This repository demonstrates implementation and verification; it does not imply a paid customer migration, support operation or production service.
