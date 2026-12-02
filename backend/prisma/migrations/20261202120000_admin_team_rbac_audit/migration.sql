-- RBAC administrativo, revogacao de sessoes e auditoria append-only.
ALTER TYPE "AdminRole" ADD VALUE IF NOT EXISTS 'MANAGER';
ALTER TYPE "AdminRole" ADD VALUE IF NOT EXISTS 'EMPLOYEE';

ALTER TABLE "admins"
  ADD COLUMN IF NOT EXISTS "permissions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "sessionVersion" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS "lastLoginAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "invitedAt" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "admin_audit_logs" (
  "id" TEXT NOT NULL,
  "actorId" TEXT,
  "actorEmail" TEXT,
  "action" TEXT NOT NULL,
  "resource" TEXT NOT NULL,
  "resourceId" TEXT,
  "metadata" JSONB,
  "ipHash" TEXT,
  "userAgent" VARCHAR(300),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "admin_audit_logs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "admin_audit_logs_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "admin_audit_logs_actorId_createdAt_idx" ON "admin_audit_logs"("actorId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "admin_audit_logs_resource_resourceId_createdAt_idx" ON "admin_audit_logs"("resource", "resourceId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "admin_audit_logs_createdAt_idx" ON "admin_audit_logs"("createdAt" DESC);

-- A aplicacao usa Prisma/service role no servidor. Impede acesso direto via PostgREST.
ALTER TABLE "admin_audit_logs" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "admin_audit_logs" FROM anon, authenticated;
