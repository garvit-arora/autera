# Research and architectural references

This is an implementation routing record, not a claim that every referenced system has been reproduced.

| Reference | Applied idea | MVP limitation |
| --- | --- | --- |
| Entire CLI/external agents | Append-oriented observable sessions, checkpoints, commit association, JSONL import | Import only documented/exported data; no assumed API |
| OpenAI Symphony | Issue-driven worker lifecycle, isolated workspaces, reconciliation | PostgreSQL jobs and GitHub Actions rather than a permanent daemon |
| SWE-agent / OpenHands | Explicit action/observation tool contract and disposable execution | Initial tool surface is deliberately narrow |
| Paperclip / AgentVerse / AutoGen | Persistent employee configurations, capability matching, structured handoffs | No generalized AI-company simulation |
| OpenFeature / flagd / Flagsmith | Provider interface, stable hashing, targeting and audit versions | Server-side evaluation first |
| Argo Rollouts | Guardrails, canary/promotion/abort vocabulary | No Kubernetes dependency |
| GEPA / Reflexion | Evidence-derived, bounded instruction candidates | No foundation-model training; human promotion for MVP |
| SWE-bench | Pinned repository/task and execution-based acceptance | Small controlled demo set, labeled exploratory |
| Promptfoo / Stryker | Regression comparison and mutation-strength evidence | Enabled only when repository supports it |
| GraphRAG / Cognee | Provenance-aware chunks and typed relationships | PostgreSQL full-text fallback when embeddings unavailable |
| Temporal / pg-boss / Graphile Worker | Leases, replay-safe steps, retries and `SKIP LOCKED` | Purpose-built minimal queue to keep deployment small |
| OpenTelemetry | Correlated trace/session/task identifiers | Exporter optional; structured events remain authoritative |
| ReAct | Store actions and observations | Never store or request private chain-of-thought |

Paper-specific trajectory-aware selection and structural scoring described in the product specification are future research targets until the cited future-dated papers can be independently verified and reproduced. The MVP implements observable fingerprints, stratified/coverage-aware selection and deterministic evidence rules only.
