ALTER TABLE builder_chat_turns DROP CONSTRAINT builder_chat_turns_prompt_check;
ALTER TABLE builder_chat_turns ADD CHECK (char_length(prompt) BETWEEN 2 AND 8000);
ALTER TABLE builder_chat_turns ADD COLUMN mode text NOT NULL DEFAULT 'plan' CHECK (mode IN ('chat', 'plan'));

CREATE TABLE workflow_revisions (
  objective_id uuid PRIMARY KEY REFERENCES objectives(id),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  factory_version_id uuid NOT NULL REFERENCES factory_versions(id),
  content_hash text NOT NULL,
  snapshot jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX workflow_revisions_organization_recent ON workflow_revisions (organization_id, created_at DESC);

CREATE FUNCTION reject_workflow_revision_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Workflow revisions are append-only';
END;
$$;
CREATE TRIGGER workflow_revisions_immutable BEFORE UPDATE OR DELETE ON workflow_revisions
  FOR EACH ROW EXECUTE FUNCTION reject_workflow_revision_mutation();
