# Architecture

```text
Browser -> Next.js control plane -> domain services -> PostgreSQL / Netlify Blobs
                  |                    |
                  |                    +-> append ledger + transactional outbox
                  +-> OpenAI-compatible provider (Netlify, OpenRouter, or Tinker)
                  +-> GitHub API (authorized control effects)
                  +-> GitHub Actions (isolated repository execution)
```

The control plane persists intent and authorization before dispatch. Workers return signed, idempotent callbacks. Durable jobs use leases and bounded retries; no request is assumed to live indefinitely. Each task, session, verification result and release references an immutable factory version.

Organization isolation is enforced in service repositories and database constraints. Large artifacts use a storage adapter; relational metadata and hashes stay in PostgreSQL. The provenance graph begins as typed nodes/edges in PostgreSQL.

See `docs/DECISIONS.md` for tradeoffs.
