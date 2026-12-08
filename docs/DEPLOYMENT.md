# Deployment

Target: Netlify Next.js runtime, Netlify Database, Netlify AI Gateway and Netlify Blobs.

Netlify Database requires a credit-based Netlify plan. A legacy free account may allow local Database development while returning `403 database feature not available for this account` during hosted provisioning.

1. Create/link a Netlify site and make one production deploy (AI Gateway activation requirement).
2. Provision Netlify Database and run `npm run db:migrate` in the controlled deploy/migration context.
3. Configure server-only variables from `docs/ENVIRONMENT.md`.
4. Configure the GitHub App callback/webhook URLs and install it only on permitted repositories.
5. Deploy with `npm run build`; verify `/api/v1/health` and migration status.

Scheduled functions only discover and dispatch bounded work and have a short execution limit. Background functions perform resumable control-plane steps. Repository work remains external. Deployment is not complete until an actual Netlify URL and database/gateway calls have been verified.
