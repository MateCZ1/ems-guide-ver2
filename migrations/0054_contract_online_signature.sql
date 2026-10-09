-- Signing a contract is verified by the signer's online ID (Discord account,
-- used only to prove who signs — it grants no access to the site). The
-- signer types their IC name; that's what the contract shows.
ALTER TABLE contracts ADD COLUMN signer_online_id TEXT;   -- who may sign (optional)
ALTER TABLE contracts ADD COLUMN signed_online_id TEXT;   -- account that actually signed
ALTER TABLE contracts ADD COLUMN signed_online_name TEXT; -- its username (internal only)
