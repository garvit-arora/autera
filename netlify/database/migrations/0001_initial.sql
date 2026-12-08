CREATE TYPE organization_role AS ENUM ('owner', 'administrator', 'developer', 'reviewer', 'viewer');
CREATE TYPE task_status AS ENUM ('discovered', 'proposed', 'awaiting_approval', 'queued', 'assigned', 'running', 'blocked', 'verifying', 'review_required', 'completed', 'failed', 'cancelled');
CREATE TYPE job_status AS ENUM ('pending', 'leased', 'completed', 'failed', 'dead_letter', 'cancelled');
CREATE TYPE approval_status AS ENUM ('pending', 'approved', 'rejected', 'cancelled', 'expired');

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  name text NOT NULL,
  password_hash text,
  github_user_id bigint UNIQUE,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  objectives jsonb NOT NULL DEFAULT '[]',
  technology_stack jsonb NOT NULL DEFAULT '[]',
  policies jsonb NOT NULL DEFAULT '{}',
  daily_budget_micros bigint NOT NULL CHECK (daily_budget_micros >= 0),
  monthly_budget_micros bigint NOT NULL CHECK (monthly_budget_micros >= 0),
  max_concurrent_workers integer NOT NULL DEFAULT 2 CHECK (max_concurrent_workers BETWEEN 1 AND 100),
  paused_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE organization_memberships (
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role organization_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, user_id)
);

CREATE TABLE repositories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  provider text NOT NULL DEFAULT 'github' CHECK (provider IN ('github')),
  external_id bigint,
  owner text NOT NULL,
  name text NOT NULL,
  default_branch text NOT NULL,
  installation_id bigint,
  status text NOT NULL DEFAULT 'unconfigured',
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, provider, owner, name)
);

CREATE TABLE factory_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES factory_versions(id),
  semantic_version text NOT NULL,
  configuration jsonb NOT NULL,
  content_hash text NOT NULL,
  author_type text NOT NULL CHECK (author_type IN ('user', 'system', 'experiment')),
  author_id uuid,
  change_description text NOT NULL,
  status text NOT NULL CHECK (status IN ('draft', 'candidate', 'active', 'rejected', 'retired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, content_hash),
  UNIQUE (organization_id, semantic_version)
);

CREATE UNIQUE INDEX one_active_factory_per_org ON factory_versions (organization_id) WHERE status = 'active';

CREATE TABLE employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  role text NOT NULL,
  department text NOT NULL,
  description text NOT NULL,
  model_assignment text NOT NULL,
  instructions text NOT NULL,
  capabilities jsonb NOT NULL DEFAULT '{}',
  permissions jsonb NOT NULL DEFAULT '[]',
  configuration_version integer NOT NULL DEFAULT 1,
  status text NOT NULL CHECK (status IN ('proposed', 'evaluating', 'active', 'busy', 'idle', 'suspended', 'retired', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE objectives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  repository_id uuid REFERENCES repositories(id),
  title text NOT NULL,
  statement text NOT NULL CHECK (length(statement) >= 10),
  acceptance_criteria jsonb NOT NULL DEFAULT '[]',
  status text NOT NULL DEFAULT 'proposed',
  created_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  objective_id uuid NOT NULL REFERENCES objectives(id) ON DELETE CASCADE,
  repository_id uuid REFERENCES repositories(id),
  parent_task_id uuid REFERENCES tasks(id),
  factory_version_id uuid NOT NULL REFERENCES factory_versions(id),
  assigned_employee_id uuid REFERENCES employees(id),
  title text NOT NULL,
  description text NOT NULL,
  acceptance_criteria jsonb NOT NULL,
  required_capabilities jsonb NOT NULL DEFAULT '[]',
  verification_requirements jsonb NOT NULL DEFAULT '[]',
  base_commit text,
  status task_status NOT NULL,
  priority integer NOT NULL DEFAULT 50 CHECK (priority BETWEEN 0 AND 100),
  estimated_cost_micros bigint NOT NULL DEFAULT 0,
  maximum_cost_micros bigint NOT NULL DEFAULT 0,
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE task_dependencies (
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  task_id uuid NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  depends_on_task_id uuid NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  mandatory boolean NOT NULL DEFAULT true,
  PRIMARY KEY (task_id, depends_on_task_id),
  CHECK (task_id <> depends_on_task_id)
);

CREATE TABLE task_transitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  task_id uuid NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  from_status task_status,
  to_status task_status NOT NULL,
  reason text NOT NULL,
  actor_type text NOT NULL,
  actor_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  task_id uuid REFERENCES tasks(id) ON DELETE CASCADE,
  job_type text NOT NULL,
  payload jsonb NOT NULL,
  status job_status NOT NULL DEFAULT 'pending',
  attempt_count integer NOT NULL DEFAULT 0,
  maximum_attempts integer NOT NULL DEFAULT 3 CHECK (maximum_attempts BETWEEN 1 AND 20),
  scheduled_at timestamptz NOT NULL DEFAULT now(),
  lease_owner text,
  lease_expires_at timestamptz,
  heartbeat_at timestamptz,
  idempotency_key text NOT NULL,
  checkpoint jsonb,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, idempotency_key)
);
CREATE INDEX jobs_acquire_idx ON jobs (scheduled_at, created_at) WHERE status = 'pending';

CREATE TABLE agent_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  task_id uuid NOT NULL REFERENCES tasks(id),
  employee_id uuid NOT NULL REFERENCES employees(id),
  factory_version_id uuid NOT NULL REFERENCES factory_versions(id),
  trace_id uuid NOT NULL,
  provider text NOT NULL,
  external_run_id text,
  status text NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  UNIQUE (organization_id, provider, external_run_id)
);

CREATE TABLE execution_events (
  sequence_id bigserial PRIMARY KEY,
  id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  trace_id uuid NOT NULL,
  session_id uuid REFERENCES agent_sessions(id),
  task_id uuid REFERENCES tasks(id),
  employee_id uuid REFERENCES employees(id),
  factory_version_id uuid REFERENCES factory_versions(id),
  parent_event_id uuid,
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  environment jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX execution_events_org_cursor_idx ON execution_events (organization_id, sequence_id);
CREATE INDEX execution_events_trace_idx ON execution_events (organization_id, trace_id, sequence_id);

CREATE TABLE artifacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  session_id uuid REFERENCES agent_sessions(id),
  task_id uuid REFERENCES tasks(id),
  kind text NOT NULL,
  storage_key text NOT NULL,
  content_hash text NOT NULL,
  byte_size bigint NOT NULL CHECK (byte_size >= 0),
  media_type text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, storage_key)
);

CREATE TABLE verification_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  task_id uuid NOT NULL REFERENCES tasks(id),
  version integer NOT NULL,
  checks jsonb NOT NULL,
  required_approvals jsonb NOT NULL DEFAULT '[]',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (task_id, version)
);

CREATE TABLE verification_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES verification_plans(id),
  session_id uuid REFERENCES agent_sessions(id),
  check_key text NOT NULL,
  check_type text NOT NULL,
  procedure text NOT NULL,
  expected text NOT NULL,
  actual text NOT NULL,
  status text NOT NULL CHECK (status IN ('passed', 'failed', 'error', 'skipped')),
  exit_code integer,
  evidence_artifact_id uuid REFERENCES artifacts(id),
  duration_ms integer CHECK (duration_ms >= 0),
  base_commit text,
  candidate_commit text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE knowledge_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  repository_id uuid REFERENCES repositories(id),
  title text NOT NULL,
  source_type text NOT NULL,
  authority integer NOT NULL DEFAULT 50 CHECK (authority BETWEEN 0 AND 100),
  content_hash text NOT NULL,
  version integer NOT NULL,
  storage_key text,
  status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  superseded_at timestamptz,
  UNIQUE (organization_id, content_hash)
);

CREATE TABLE knowledge_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  source_id uuid NOT NULL REFERENCES knowledge_sources(id) ON DELETE CASCADE,
  ordinal integer NOT NULL,
  content text NOT NULL,
  source_location jsonb NOT NULL,
  search_vector tsvector GENERATED ALWAYS AS (to_tsvector('english', content)) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source_id, ordinal)
);
CREATE INDEX knowledge_chunks_search_idx ON knowledge_chunks USING gin(search_vector);

CREATE TABLE budget_accounts (
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  period_start date NOT NULL,
  period_type text NOT NULL CHECK (period_type IN ('daily', 'monthly')),
  limit_micros bigint NOT NULL,
  consumed_micros bigint NOT NULL DEFAULT 0,
  reserved_micros bigint NOT NULL DEFAULT 0,
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (organization_id, period_start, period_type),
  CHECK (consumed_micros >= 0 AND reserved_micros >= 0 AND consumed_micros + reserved_micros <= limit_micros)
);

CREATE TABLE budget_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  task_id uuid REFERENCES tasks(id),
  session_id uuid REFERENCES agent_sessions(id),
  kind text NOT NULL CHECK (kind IN ('reservation', 'consumption', 'release', 'adjustment')),
  amount_micros bigint NOT NULL,
  token_usage jsonb,
  provider_reported boolean NOT NULL DEFAULT false,
  idempotency_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, idempotency_key)
);

CREATE TABLE experiments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  hypothesis text NOT NULL,
  baseline_version_id uuid NOT NULL REFERENCES factory_versions(id),
  candidate_version_id uuid NOT NULL REFERENCES factory_versions(id),
  dataset jsonb NOT NULL,
  metrics jsonb NOT NULL DEFAULT '{}',
  guardrails jsonb NOT NULL,
  budget_micros bigint NOT NULL,
  status text NOT NULL,
  decision text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE experiment_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  experiment_id uuid NOT NULL REFERENCES experiments(id) ON DELETE CASCADE,
  task_fingerprint text NOT NULL,
  arm text NOT NULL CHECK (arm IN ('baseline', 'candidate')),
  task_id uuid REFERENCES tasks(id),
  verified_success boolean NOT NULL,
  cost_micros bigint,
  duration_ms integer,
  tool_calls integer,
  rework_count integer,
  policy_violations integer NOT NULL DEFAULT 0,
  raw_metrics jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE feature_flags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  key text NOT NULL,
  flag_type text NOT NULL CHECK (flag_type IN ('boolean', 'string', 'number', 'json')),
  version integer NOT NULL,
  configuration jsonb NOT NULL,
  active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, key, version)
);

CREATE TABLE approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  approval_type text NOT NULL,
  action text NOT NULL,
  payload_hash text NOT NULL,
  payload jsonb NOT NULL,
  requested_by_type text NOT NULL,
  requested_by_id uuid,
  status approval_status NOT NULL DEFAULT 'pending',
  risk text NOT NULL,
  evidence jsonb NOT NULL DEFAULT '[]',
  expires_at timestamptz NOT NULL,
  decided_by uuid REFERENCES users(id),
  decided_at timestamptz,
  decision_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_events (
  sequence_id bigserial PRIMARY KEY,
  id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id),
  actor_type text NOT NULL,
  actor_id text,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text,
  decision text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}',
  trace_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE outbox_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE,
  topic text NOT NULL,
  aggregate_type text NOT NULL,
  aggregate_id uuid NOT NULL,
  payload jsonb NOT NULL,
  idempotency_key text NOT NULL UNIQUE,
  available_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  attempts integer NOT NULL DEFAULT 0,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX outbox_pending_idx ON outbox_events (available_at, created_at) WHERE published_at IS NULL;

CREATE TABLE webhook_deliveries (
  provider text NOT NULL,
  delivery_id text NOT NULL,
  organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  payload_hash text NOT NULL,
  status text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  PRIMARY KEY (provider, delivery_id)
);

CREATE TABLE provenance_nodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  node_type text NOT NULL,
  external_id text NOT NULL,
  attributes jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, node_type, external_id)
);

CREATE TABLE provenance_edges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  from_node_id uuid NOT NULL REFERENCES provenance_nodes(id) ON DELETE CASCADE,
  to_node_id uuid NOT NULL REFERENCES provenance_nodes(id) ON DELETE CASCADE,
  edge_type text NOT NULL,
  attributes jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, from_node_id, to_node_id, edge_type)
);

CREATE INDEX memberships_user_idx ON organization_memberships (user_id, organization_id);
CREATE INDEX tasks_org_status_idx ON tasks (organization_id, status, priority DESC, created_at);
CREATE INDEX sessions_org_started_idx ON agent_sessions (organization_id, started_at DESC);
CREATE INDEX verification_task_idx ON verification_plans (organization_id, task_id);
CREATE INDEX experiment_org_status_idx ON experiments (organization_id, status, created_at DESC);
CREATE INDEX audit_org_cursor_idx ON audit_events (organization_id, sequence_id);
