-- Reuse the already authorized private KA application and official database.
-- No tokens are stored in plaintext or exposed through PostgREST/RLS clients.
CREATE TABLE IF NOT EXISTS ka_catalog_private.bling_oauth_credentials (
 credential_key TEXT PRIMARY KEY CHECK (credential_key='ka-bijoux-existing-bling'),
 client_fingerprint TEXT NOT NULL CHECK (client_fingerprint='2a042773b7cdbcc94f62ec6bd150f63655fad6e381890bb60ea5c10c16b8eb74'),
 ciphertext TEXT NOT NULL,
 iv TEXT NOT NULL,
 tag TEXT NOT NULL,
 revision INTEGER NOT NULL DEFAULT 0,
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE ka_catalog_private.bling_oauth_credentials ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ka_catalog_private.bling_oauth_credentials FROM PUBLIC, anon, authenticated;
