import { prisma } from "@/lib/prisma";
import { appStoreHandler } from "@/lib/distribution-context";
import { googlePlayProductWhere } from "@/lib/google-play-distribution";
import { loadPaymentConfig,loadAsaasFeatureConfig } from "@/lib/payments/config";
import { adultReleaseEnabled } from "@/lib/adult-policy";
import { CURRENT_SECURITY_REVISION } from "../../../../../shared/current-release-contract.cjs";
import restrictedMedia from "@/data/adult-media-manifest.json";
import quarantinedPhotos from "@/data/catalog-photo-quarantine.json";

export const dynamic="force-dynamic";
export const runtime="nodejs";
export const GET=appStoreHandler(async()=>{
  const checks:Record<string,boolean>={currentProject:process.env.SUPABASE_URL==="https://sxohqngzypmxtmuulfoa.supabase.co",adultClosed:!adultReleaseEnabled(),schema:false,directDatabaseClosed:false,catalogue:false,authentication:Boolean(process.env.SUPABASE_AUTH_TRANSITION_ENABLED==="true"&&process.env.SUPABASE_ANON_KEY&&process.env.SUPABASE_SERVICE_ROLE_KEY),checkoutConfiguration:false};
  try{
    checks.sharedMediaGuard=restrictedMedia.sharedContentReview?.generalAssociationsIncorrect===26&&quarantinedPhotos.length>=28;
    // Legacy contract field refers to the unrestricted APP_STORE catalogue.
    // Web publication must not disable an otherwise protected native release.
    // The separate reviewed-native handler still requires fresh Didit evidence.
    checks.adultClosed=(await prisma.product.count({where:googlePlayProductWhere({
      contentClassification:{in:['ADULT_PRODUCT','SEXUALLY_EXPLICIT']}
    })}))===0;
    checks.webReleaseConsistent=(process.env.ADULT_CATALOG_ENABLED==='true')===(process.env.ADULT_MEDIA_PRIVATE_READY==='true');
    await prisma.ageVerification.count();await prisma.adultMedia.count();
    const security=await prisma.$queryRaw<Array<{tables:bigint;unsafe:bigint}>>`SELECT count(*) AS tables,count(*) FILTER(WHERE NOT c.relrowsecurity OR has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE') OR has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE')) AS unsafe FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname IN ('age_verifications','age_verification_attempts','adult_web_sessions','adult_media')`;
    checks.schema=Number(security[0]?.tables)===4&&Number(security[0]?.unsafe)===0;
    // Current architecture serves catalogue rows through the backend only.
    // Stop release if a direct PostgREST table policy could bypass channel/age checks.
    const catalogueSecurity=await prisma.$queryRaw<Array<{tables:bigint;unsafe:bigint}>>`SELECT count(*) AS tables,count(*) FILTER(WHERE NOT c.relrowsecurity OR EXISTS(SELECT 1 FROM pg_policies p WHERE p.schemaname='public' AND p.tablename=c.relname)) AS unsafe FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname IN ('products','categories','product_images','product_variations')`;
    checks.directDatabaseClosed=Number(catalogueSecurity[0]?.tables)===4&&Number(catalogueSecurity[0]?.unsafe)===0;
    checks.catalogue=(await prisma.product.count({where:googlePlayProductWhere({images:{some:{}}})}))>0;
  }catch{/* An absent migration never yields a ready backend. */}
  try{loadPaymentConfig();loadAsaasFeatureConfig();checks.checkoutConfiguration=true;}catch{/* No charge or provider session is created. */}
  const ready=Object.values(checks).every(Boolean);
  return Response.json({contract:"ka-current-testflight-v1",securityRevision:CURRENT_SECURITY_REVISION,distribution:"APP_STORE",adultEnabled:false,ready,checks},{status:ready?200:503});
});
