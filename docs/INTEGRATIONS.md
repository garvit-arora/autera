# Integrations

- **Netlify AI Gateway:** OpenAI-compatible provider using injected key/base URL.
- **OpenRouter:** OpenAI-compatible model routing using a server-only key, provider/model identifier and optional application attribution headers.
- **Tinker / Thinking Machines:** OpenAI-compatible inference for supported base models and trained checkpoints; Tinker's separate post-training APIs are outside the objective-compilation request path.
- **Netlify Database:** `@netlify/database` branch-aware Postgres connection; required for production durable state.
- **Netlify Blobs:** artifact adapter for large logs, patches and reports.
- **GitHub App:** preferred repository access, webhooks, draft PRs and workflow dispatch. OAuth supports user sign-in.
- **GitHub Actions:** initial isolated execution provider.
- **Entire:** import boundary for documented/exported sessions only.

AI selection is controlled by `AUTERA_AI_PROVIDER`; all structured responses are parsed and validated against Autera's runtime schema before persistence. Every integration exposes configured/degraded/unconfigured health; no UI invents connectivity.
