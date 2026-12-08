# Autera

**The software factory that evolves itself.**

Autera is a TypeScript control plane for bounded autonomous software engineering. It compiles objectives into task DAGs, assigns versioned AI employees, dispatches isolated work, records an execution ledger, verifies artifacts, and compares immutable factory configurations with real evidence.

## Status

The control-plane foundation and objective-to-task slice are implemented and build cleanly; isolated repository execution, knowledge/verification processing and measured factory experiments remain incomplete. See [PROJECT_STATE.md](PROJECT_STATE.md) for exact test results and limitations.

## Local prerequisites

- Node.js 22 or newer
- PostgreSQL 15 or newer
- npm

For the Netlify-compatible local database, authenticate/link the Netlify CLI once, then run:

```bash
npm install
netlify dev
netlify database migrations apply
```

The application is served at `http://localhost:8888` while Netlify Dev is running. Alternatively, provide `DATABASE_URL` and use `npm run dev` with your own PostgreSQL instance.

Netlify production setup and credential details are in `docs/DEPLOYMENT.md` and `docs/ENVIRONMENT.md`.

## Safety model

The Next.js application is a control plane. It never runs untrusted repository code. GitHub Actions is the initial isolated execution provider, and risky external effects remain approval-bound.

## Documentation

Architecture, API, schema, security, benchmarks, integrations, deployment, research and decisions are under `docs/`.
