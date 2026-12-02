-- Additive change to the existing administrative authentication, not customer Auth.
ALTER TABLE public.admins
  ADD COLUMN "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "passwordChangedAt" TIMESTAMP(3),
  ADD COLUMN "passwordResetTokenHash" TEXT,
  ADD COLUMN "passwordResetExpiresAt" TIMESTAMP(3),
  ADD COLUMN "passwordResetSessionVersion" INTEGER;
CREATE UNIQUE INDEX "admins_passwordResetTokenHash_key" ON public.admins("passwordResetTokenHash");
-- Previously issued employee passwords were temporary but had no enforcement flag.
UPDATE public.admins SET "mustChangePassword"=true, "sessionVersion"="sessionVersion"+1
  WHERE role IN ('EMPLOYEE','MANAGER') AND "invitedAt" IS NOT NULL;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admins FROM anon, authenticated;
CREATE OR REPLACE FUNCTION ka_admin_private.ka_admin_can(a public.admins, permission TEXT)
RETURNS BOOLEAN LANGUAGE sql IMMUTABLE SET search_path=public AS $$
  SELECT a.active AND NOT a."mustChangePassword" AND (a.role::text IN ('SUPER_ADMIN','ADMIN') OR permission=ANY(a.permissions));
$$;
REVOKE ALL ON FUNCTION ka_admin_private.ka_admin_can(public.admins,TEXT) FROM PUBLIC, anon, authenticated;
