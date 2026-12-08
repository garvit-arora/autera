CREATE TABLE builder_chats (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX builder_chats_user_recent ON builder_chats (user_id, updated_at DESC, id);

CREATE TABLE builder_chat_turns (
  id bigserial PRIMARY KEY,
  chat_id uuid NOT NULL REFERENCES builder_chats(id) ON DELETE CASCADE,
  request_key text NOT NULL CHECK (char_length(request_key) BETWEEN 1 AND 200),
  prompt text NOT NULL CHECK (char_length(prompt) BETWEEN 20 AND 8000),
  reply text CHECK (char_length(reply) <= 8000),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','success','error')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (chat_id, request_key),
  CHECK ((status = 'pending') = (reply IS NULL))
);
CREATE INDEX builder_chat_turns_chat_order ON builder_chat_turns (chat_id, id DESC);
