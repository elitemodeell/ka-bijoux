-- Constant-size catalogue invalidation. Policy/price/stock changes invalidate
-- immediately, without hashing every row of fourteen tables on every read.
CREATE TABLE IF NOT EXISTS ka_catalog_private.catalog_revision (
 id text PRIMARY KEY CHECK (id='storefront'),
 version bigint NOT NULL DEFAULT 1
);
-- statement-breakpoint
ALTER TABLE ka_catalog_private.catalog_revision ENABLE ROW LEVEL SECURITY;
-- statement-breakpoint
REVOKE ALL ON ka_catalog_private.catalog_revision FROM PUBLIC,anon,authenticated;
-- statement-breakpoint
GRANT SELECT ON ka_catalog_private.catalog_revision TO service_role;
-- statement-breakpoint
INSERT INTO ka_catalog_private.catalog_revision(id) VALUES('storefront') ON CONFLICT DO NOTHING;
-- statement-breakpoint
CREATE OR REPLACE FUNCTION ka_catalog_private.bump_catalog_revision()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 UPDATE ka_catalog_private.catalog_revision SET version=version+1 WHERE id='storefront';
 RETURN NULL;
END $$;
-- statement-breakpoint
REVOKE ALL ON FUNCTION ka_catalog_private.bump_catalog_revision() FROM PUBLIC,anon,authenticated;
-- statement-breakpoint
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['products','categories','product_images','product_variations','adult_media','story_groups','story_items','reviews','store_settings','customers','addresses','orders','payments','order_items'] LOOP
  IF NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgname='ka_catalog_revision_changed' AND tgrelid=format('public.%I',t)::regclass) THEN
   EXECUTE format('CREATE TRIGGER ka_catalog_revision_changed AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON public.%I FOR EACH STATEMENT EXECUTE FUNCTION ka_catalog_private.bump_catalog_revision()',t);
  END IF;
 END LOOP;
END $$;
