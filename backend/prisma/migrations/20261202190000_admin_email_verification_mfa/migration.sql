ALTER TABLE public.admins
 ADD COLUMN "emailVerifiedAt" TIMESTAMP(3),
 ADD COLUMN "emailVerificationRequired" BOOLEAN NOT NULL DEFAULT true,
 ADD COLUMN "inviteTokenHash" TEXT,
 ADD COLUMN "inviteExpiresAt" TIMESTAMP(3),
 ADD COLUMN "inviteSessionVersion" INTEGER,
 ADD COLUMN "invitePurpose" TEXT,
 ADD COLUMN "inviteSentAt" TIMESTAMP(3),
 ADD COLUMN "mfaSecretEncrypted" TEXT,
 ADD COLUMN "mfaEnabledAt" TIMESTAMP(3),
 ADD COLUMN "mfaLastCounter" INTEGER NOT NULL DEFAULT -1,
 ADD COLUMN "mfaRecoveryCodeHashes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
 ADD COLUMN "mfaPendingSecretEncrypted" TEXT,
 ADD COLUMN "mfaPendingExpiresAt" TIMESTAMP(3),
 ADD COLUMN "mfaPendingSessionVersion" INTEGER;
CREATE UNIQUE INDEX "admins_inviteTokenHash_key" ON public.admins("inviteTokenHash");
-- Explicit, auditable transition exception; NEVER invent a verification date or change this password.
UPDATE public.admins SET "emailVerificationRequired"=false
 WHERE lower(email)='admin@kabijoux.com.br' AND role::text IN ('SUPER_ADMIN','ADMIN') AND active;
ALTER TABLE public.admin_email_recipients
 ADD COLUMN "emailVerifiedAt" TIMESTAMP(3),
 ADD COLUMN "confirmationTokenHash" TEXT,
 ADD COLUMN "confirmationExpiresAt" TIMESTAMP(3),
 ADD COLUMN "confirmationSentAt" TIMESTAMP(3);
CREATE UNIQUE INDEX "admin_email_recipients_confirmationTokenHash_key" ON public.admin_email_recipients("confirmationTokenHash");
CREATE TABLE public.admin_mfa_challenges (
 id TEXT PRIMARY KEY, "adminId" TEXT NOT NULL REFERENCES public.admins(id) ON DELETE CASCADE,
 "sessionVersion" INTEGER NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX "admin_mfa_challenges_adminId_idx" ON public.admin_mfa_challenges("adminId");
CREATE INDEX "admin_mfa_challenges_expiresAt_idx" ON public.admin_mfa_challenges("expiresAt");
ALTER TABLE public.admin_mfa_challenges ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.admin_mfa_challenges FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION ka_admin_private.ka_admin_can(a public.admins, permission TEXT)
RETURNS BOOLEAN LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT a.active AND NOT a."mustChangePassword"
 AND (a."emailVerifiedAt" IS NOT NULL OR NOT a."emailVerificationRequired")
 AND (a.role::text IN ('SUPER_ADMIN','ADMIN') OR permission=ANY(a.permissions))
$$;
REVOKE ALL ON FUNCTION ka_admin_private.ka_admin_can(public.admins,TEXT) FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION ka_admin_private.ka_admin_emit(event_key TEXT,event_type TEXT,order_id TEXT,resource_id TEXT,summary JSONB)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE event_id TEXT; permission TEXT;
BEGIN
 INSERT INTO public.admin_notification_events(id,key,type,"orderId","resourceId",payload)
 VALUES(gen_random_uuid()::text,event_key,event_type,order_id,resource_id,summary)
 ON CONFLICT(key) DO NOTHING RETURNING id INTO event_id;
 IF event_id IS NULL THEN RETURN; END IF;
 IF EXISTS(SELECT 1 FROM public.admin_notification_settings WHERE type=event_type AND NOT enabled) THEN RETURN; END IF;
 permission:=CASE event_type WHEN 'LOW_STOCK' THEN 'inventory.view' WHEN 'BLING_FAILED' THEN 'integrations.manage' ELSE 'orders.view' END;
 INSERT INTO public.admin_notifications(id,"adminId","eventId",type,"orderId")
 SELECT gen_random_uuid()::text,a.id,event_id,event_type,order_id FROM public.admins a
 LEFT JOIN public.admin_notification_preferences p ON p."adminId"=a.id
 WHERE ka_admin_private.ka_admin_can(a,'notifications.view') AND ka_admin_private.ka_admin_can(a,permission)
 AND event_type=ANY(COALESCE(p.types,ARRAY['ORDER_CREATED','PAYMENT_CONFIRMED','AWAITING_PICKING']::TEXT[]));
 INSERT INTO public.admin_notification_deliveries(id,"eventId",channel,"targetId")
 SELECT gen_random_uuid()::text,event_id,'EMAIL',r.id FROM public.admin_email_recipients r
 WHERE r.active AND r."emailVerifiedAt" IS NOT NULL AND event_type=ANY(r.types);
 INSERT INTO public.admin_notification_deliveries(id,"eventId",channel,"targetId")
 SELECT gen_random_uuid()::text,event_id,'PUSH',s.id FROM public.admin_push_subscriptions s
 JOIN public.admins a ON a.id=s."adminId" JOIN public.admin_notification_preferences p ON p."adminId"=a.id
 WHERE s.active AND p."pushEnabled" AND s."sessionVersion"=a."sessionVersion"
 AND ka_admin_private.ka_admin_can(a,'notifications.view') AND ka_admin_private.ka_admin_can(a,permission) AND event_type=ANY(p.types);
END $$;
REVOKE ALL ON FUNCTION ka_admin_private.ka_admin_emit(TEXT,TEXT,TEXT,TEXT,JSONB) FROM PUBLIC, anon, authenticated;
