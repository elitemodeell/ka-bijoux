-- Adult historical images stay stored. The customer serializer and byte route
-- enforce this same photograph approval; unreviewed history is never published.
CREATE OR REPLACE FUNCTION ka_catalog_private.require_original_photo_for_publication()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $$
DECLARE requires_review BOOLEAN; adult BOOLEAN;
BEGIN
 IF NOT NEW.active THEN RETURN NEW; END IF;
 IF TG_OP='INSERT' THEN requires_review:=true;
 ELSE requires_review:=NOT OLD.active OR NEW.sku IS DISTINCT FROM OLD.sku OR NEW."blingId" IS DISTINCT FROM OLD."blingId" OR (NEW."publicationStatus"='PUBLISHED' AND OLD."publicationStatus"<>'PUBLISHED');
 END IF;
 adult:=NEW."categoryId"='cat-sex-shop';
 IF requires_review AND NOT EXISTS(
  SELECT 1 FROM ka_catalog_private.photo_publication_approvals a
  WHERE a.product_id=NEW.id AND a.revoked_at IS NULL AND a.bling_id=NEW."blingId" AND a.sku IS NOT DISTINCT FROM NEW.sku
  AND EXISTS(SELECT 1 FROM public.product_images i WHERE i."productId"=NEW.id AND i.url=ANY(a.approved_image_urls)
    AND (NOT adult OR EXISTS(SELECT 1 FROM public.adult_media m WHERE '/api/adult/media/'||m.id=i.url AND m."productId"=NEW.id AND m.bucket='adult-products-private' AND m."sourceRetiredAt" IS NOT NULL)))
  AND (adult OR NOT EXISTS(SELECT 1 FROM public.product_images i WHERE i."productId"=NEW.id AND NOT(i.url=ANY(a.approved_image_urls))))
 ) THEN
  NEW.active:=false;NEW."publicationStatus":='HIDDEN';NEW."distributionChannels":=ARRAY['ADMIN']::public."DistributionChannel"[];NEW.featured:=false;NEW."homeSortOrder":=NULL;NEW."purchaseMode":='REVIEW';
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION ka_catalog_private.require_original_photo_for_publication() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION ka_catalog_private.require_original_photo_for_publication() TO service_role;
