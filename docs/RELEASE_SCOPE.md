# CaseLane 1.0 — released scope

## Delivered product

A local support workspace with customer and agent views, private team notes, versioned updates and authenticated live notifications.

This release completes the documented local workflow below. Version 1.0 identifies this declared scope, not unlimited features or production certification.

- Sign in as a synthetic customer and create a request.
- Open a separate browser profile as an agent. Reply, assign and update the case.
- Add a private note; confirm it is absent from the customer's view.
- Inspect versioned history, realtime refresh hints and role-filtered evidence.

## Installation and delivery

- Original application and backend, committed dependency locks, readable source and MIT application license.
- Prerequisite check, explicit installation/production build and local launch through `node scripts/product.mjs`.
- [User guide](USER_GUIDE.md), persistence/recovery notes, security boundary and architecture.
- Public release walkthrough using actual screenshots and a real local recording. No hosted backend is implied by that page.
- Source release archive with generated credentials, private workspaces, models, SDKs, node_modules, database files and build caches excluded.

## Acceptance and limits

The verification record documents 23 C#/PostgreSQL checks and 21 browser/HTTP scenarios. Read [the actual record](ACCEPTANCE.md) for native/CI differences, bounded fixtures and retained limitations. Automated checks are not an independent audit or a guarantee for all possible inputs.

Local synthetic workspaces with application-enforced authorization. No external inbox/email, attachments, public registration or production cloud deployment. Live hints are best effort, not a durable message stream.

Original self-initiated portfolio work developed with AI assistance. All public example data is synthetic; customer contracts, revenue and external deployment are not fabricated.
