CREATE OR REPLACE FUNCTION protect_factory_immutability() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.organization_id <> OLD.organization_id OR NEW.parent_id IS DISTINCT FROM OLD.parent_id OR NEW.semantic_version <> OLD.semantic_version OR NEW.configuration <> OLD.configuration OR NEW.content_hash <> OLD.content_hash OR NEW.created_at <> OLD.created_at THEN
    RAISE EXCEPTION 'factory configuration snapshots are immutable';
  END IF;
  IF OLD.status = 'rejected' AND NEW.status = 'active' THEN
    RAISE EXCEPTION 'a rejected factory candidate cannot be activated directly';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER factory_versions_immutable BEFORE UPDATE ON factory_versions FOR EACH ROW EXECUTE FUNCTION protect_factory_immutability();

CREATE OR REPLACE FUNCTION protect_running_task_factory() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status IN ('assigned','running','blocked','verifying','review_required','completed','failed') AND NEW.factory_version_id <> OLD.factory_version_id THEN
    RAISE EXCEPTION 'a started task retains its assigned factory version';
  END IF;
  IF NEW.status = 'completed' AND OLD.status IS DISTINCT FROM 'completed' THEN
    IF NOT EXISTS (SELECT 1 FROM verification_plans vp WHERE vp.task_id = NEW.id) THEN
      RAISE EXCEPTION 'completed tasks require a verification plan';
    END IF;
    IF EXISTS (
      SELECT 1 FROM verification_plans vp, jsonb_array_elements(vp.checks) check_item
      WHERE vp.task_id = NEW.id AND COALESCE((check_item->>'required')::boolean, true)
      AND NOT EXISTS (SELECT 1 FROM verification_results vr WHERE vr.plan_id=vp.id AND vr.check_key=check_item->>'key' AND vr.status='passed')
    ) THEN RAISE EXCEPTION 'mandatory verification checks have not all passed'; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER tasks_factory_and_completion_guard BEFORE UPDATE ON tasks FOR EACH ROW EXECUTE FUNCTION protect_running_task_factory();

CREATE TABLE worker_callbacks (
  callback_id text PRIMARY KEY,
  job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  payload_hash text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);
