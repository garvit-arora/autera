# Environment

Never prefix server secrets with `NEXT_PUBLIC_`.

| Variable | Purpose | Required |
| --- | --- | --- |
| `APP_URL` | Canonical application/callback URL | Yes |
| `AUTH_SECRET` | Signs authentication sessions; generate 32+ random bytes | Yes |
| `CREDENTIAL_ENCRYPTION_KEY` | 32-byte base64 key for integration credentials | Yes |
| `DATABASE_URL` | Local PostgreSQL URL; Netlify production can use `@netlify/database` injection | Local only |
| `WORKER_CALLBACK_SECRET` | HMAC verification for isolated worker callbacks | Production execution |
| `INTERNAL_DISPATCH_SECRET` | Authenticates internal job dispatch | Production jobs |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | GitHub OAuth login; obtain from GitHub OAuth app | GitHub login |
| `GITHUB_APP_ID` / `GITHUB_APP_PRIVATE_KEY` | GitHub App server authentication | Repository integration |
| `GITHUB_WEBHOOK_SECRET` | GitHub webhook signature validation | Webhooks |
| `AUTERA_AI_PROVIDER` | `netlify`, `openrouter`, `tinker`, or `openai-compatible`; defaults by available credentials | AI |
| `AUTERA_PLANNING_MODEL` | Provider model or Tinker checkpoint identifier; takes precedence over provider-specific model variables | AI |
| `OPENAI_API_KEY` / `OPENAI_BASE_URL` | Automatically injected by Netlify AI Gateway unless user-supplied | Netlify AI |
| `NETLIFY_AI_GATEWAY_KEY` / `NETLIFY_AI_GATEWAY_URL` | Always-injected explicit Gateway credentials | Netlify AI |
| `OPENROUTER_API_KEY` | Server-only OpenRouter credential | OpenRouter |
| `OPENROUTER_MODEL` | OpenRouter `provider/model` identifier when `AUTERA_PLANNING_MODEL` is unset | OpenRouter |
| `OPENROUTER_BASE_URL` | Optional override; defaults to `https://openrouter.ai/api/v1` | No |
| `OPENROUTER_HTTP_REFERER` / `OPENROUTER_APP_NAME` | Optional OpenRouter attribution headers | No |
| `TINKER_API_KEY` | Server-only Tinker inference credential | Tinker |
| `TINKER_MODEL` | Tinker base-model or checkpoint identifier when `AUTERA_PLANNING_MODEL` is unset | Tinker |
| `TINKER_BASE_URL` | Optional override; defaults to Tinker's OpenAI-compatible inference URL | No |
| `AUTERA_AI_API_KEY` / `AUTERA_AI_BASE_URL` | Credentials for another OpenAI-compatible endpoint | Custom provider |
| `NETLIFY_SITE_ID` / `NETLIFY_AUTH_TOKEN` | Local/admin Blob access; injected in Netlify compute | Local Blob use |

GitHub App minimal permissions depend on enabled operations: repository metadata/contents read, actions read/write for dispatch, checks read/write, issues/PR read and pull requests write for draft PRs. Do not request administration or secrets access.

## AI provider examples

Netlify AI Gateway can be used from Netlify Dev once the linked project has had a production deploy and belongs to an eligible plan. For a project that has never deployed, configure a direct provider in the local server environment instead. Put keys in the ignored root `.env` when using Netlify Dev, then restart the server. See the [Netlify AI Gateway overview](https://docs.netlify.com/build/ai-gateway/overview/).

OpenRouter:

```dotenv
AUTERA_AI_PROVIDER=openrouter
OPENROUTER_API_KEY=your-server-only-key
OPENROUTER_MODEL=your-provider/your-model
OPENROUTER_HTTP_REFERER=http://localhost:8888
OPENROUTER_APP_NAME=Autera
```

Tinker / Thinking Machines:

```dotenv
AUTERA_AI_PROVIDER=tinker
TINKER_API_KEY=your-server-only-key
AUTERA_PLANNING_MODEL=thinkingmachines/Inkling-2-Small
```

Inkling 2 Small is a starting model for local planning. Set `AUTERA_PLANNING_MODEL` explicitly if switching providers, since it overrides `TINKER_MODEL`. Tinker’s Chat Completions endpoint does not enforce JSON mode, so Autera includes its expected schema in the prompt and validates the reply before creating tasks. Check the [Tinker model catalog](https://tinker-docs.thinkingmachines.ai/tinker/models/models_and_pricing/) and [inference API documentation](https://tinker-docs.thinkingmachines.ai/inference/openai/chat-completions/) for what your account can access.

Model identifiers are intentionally not hard-coded because availability and checkpoint names change. The selected model must support JSON output reliably; Autera validates every response against its runtime schema before persisting tasks.
