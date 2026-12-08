-- A self-reported handle is profile metadata, independent of OAuth identity.
ALTER TABLE users ADD COLUMN github_username text;
