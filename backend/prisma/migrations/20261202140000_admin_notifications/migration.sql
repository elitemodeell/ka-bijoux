CREATE SCHEMA IF NOT EXISTS ka_admin_private;
REVOKE ALL ON SCHEMA ka_admin_private FROM PUBLIC;
GRANT USAGE ON SCHEMA ka_admin_private TO anon, authenticated;
ALTER TABLE public.admins ALTER COLUMN role SET DEFAULT 'EMPLOYEE'::"AdminRole";
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.admins FROM anon,authenticated;
CREATE TABLE "admin_email_recipients" (
  "id" TEXT PRIMARY KEY, "name" TEXT NOT NULL, "email" TEXT NOT NULL UNIQUE,
  "active" BOOLEAN NOT NULL DEFAULT true, "types" TEXT[] NOT NULL DEFAULT ARRAY['PAYMENT_CONFIRMED']::TEXT[],
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "admin_notification_settings" ("type" TEXT PRIMARY KEY, "enabled" BOOLEAN NOT NULL DEFAULT true);
CREATE TABLE "admin_notification_events" (
  "id" TEXT PRIMARY KEY, "key" TEXT NOT NULL UNIQUE, "type" TEXT NOT NULL, "orderId" TEXT,
  "resourceId" TEXT, "payload" JSONB NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "admin_notification_events_createdAt_idx" ON "admin_notification_events"("createdAt" DESC);
-- Recovery watermark: never backfill notifications for historic sales.
INSERT INTO "admin_notification_events"(id,key,type,payload) VALUES(gen_random_uuid()::text,'capture-start','CAPTURE_START','{}'::jsonb);
CREATE TABLE "admin_notifications" (
  "id" TEXT PRIMARY KEY, "adminId" TEXT NOT NULL REFERENCES "admins"("id") ON DELETE CASCADE,
  "eventId" TEXT NOT NULL REFERENCES "admin_notification_events"("id") ON DELETE CASCADE,
  "type" TEXT NOT NULL, "orderId" TEXT, "readAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("adminId", "eventId")
);
CREATE INDEX "admin_notifications_eventId_idx" ON "admin_notifications"("eventId");
CREATE INDEX "admin_notifications_adminId_readAt_createdAt_idx" ON "admin_notifications"("adminId", "readAt", "createdAt" DESC);
CREATE TABLE "admin_notification_preferences" (
  "adminId" TEXT PRIMARY KEY REFERENCES "admins"("id") ON DELETE CASCADE,
  "soundEnabled" BOOLEAN NOT NULL DEFAULT false, "pushEnabled" BOOLEAN NOT NULL DEFAULT false,
  "types" TEXT[] NOT NULL DEFAULT ARRAY['ORDER_CREATED','PAYMENT_CONFIRMED','AWAITING_PICKING']::TEXT[],
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "admin_push_subscriptions" (
  "id" TEXT PRIMARY KEY, "adminId" TEXT NOT NULL REFERENCES "admins"("id") ON DELETE CASCADE,
  "sessionVersion" INTEGER NOT NULL, "endpoint" TEXT NOT NULL UNIQUE, "p256dh" TEXT NOT NULL, "auth" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "admin_push_subscriptions_adminId_active_idx" ON "admin_push_subscriptions"("adminId", "active");
CREATE TABLE "admin_notification_deliveries" (
  "id" TEXT PRIMARY KEY, "eventId" TEXT NOT NULL REFERENCES "admin_notification_events"("id") ON DELETE CASCADE,
  "channel" TEXT NOT NULL, "targetId" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'PENDING',
  "attempts" INTEGER NOT NULL DEFAULT 0, "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lockedAt" TIMESTAMP(3), "lockId" TEXT, "providerId" TEXT, "lastError" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "sentAt" TIMESTAMP(3),
  UNIQUE("eventId", "channel", "targetId")
);
CREATE INDEX "admin_notification_deliveries_eventId_idx" ON "admin_notification_deliveries"("eventId");
CREATE INDEX "admin_notification_deliveries_status_nextAttemptAt_idx" ON "admin_notification_deliveries"("status", "nextAttemptAt");
CREATE TABLE "admin_realtime_tickets" (
  "topic" TEXT PRIMARY KEY, "adminId" TEXT NOT NULL REFERENCES "admins"("id") ON DELETE CASCADE,
  "sessionVersion" INTEGER NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "admin_realtime_tickets_adminId_expiresAt_idx" ON "admin_realtime_tickets"("adminId", "expiresAt");

-- No customer/PostgREST access. Only the authenticated server performs CRUD.
DO $$ DECLARE t TEXT; BEGIN
  FOREACH t IN ARRAY ARRAY['admin_email_recipients','admin_notification_settings','admin_notification_events','admin_notifications','admin_notification_preferences','admin_push_subscriptions','admin_notification_deliveries','admin_realtime_tickets'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION ka_admin_private.ka_admin_can(a public.admins, permission TEXT)
RETURNS BOOLEAN LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT a.active AND (a.role::text IN ('SUPER_ADMIN','ADMIN') OR permission = ANY(a.permissions));
$$;
REVOKE ALL ON FUNCTION ka_admin_private.ka_admin_can(public.admins,TEXT) FROM PUBLIC, anon, authenticated;

-- Short-lived random capability, issued only AFTER the server validates the staff session.
-- Its private channel carries invalidation hints only, never customer/order/payment data.
CREATE OR REPLACE FUNCTION ka_admin_private.ka_admin_realtime_allowed(topic TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS(SELECT 1 FROM public.admin_realtime_tickets t JOIN public.admins a ON a.id=t."adminId"
    WHERE t.topic=$1 AND t."expiresAt">now() AND t."sessionVersion"=a."sessionVersion"
      AND ka_admin_private.ka_admin_can(a,'notifications.view'));
$$;
REVOKE ALL ON FUNCTION ka_admin_private.ka_admin_realtime_allowed(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION ka_admin_private.ka_admin_realtime_allowed(TEXT) TO anon,authenticated;
CREATE POLICY "ka_admin_private_notification_hints" ON realtime.messages FOR SELECT TO anon,authenticated
  USING (extension='broadcast' AND ka_admin_private.ka_admin_realtime_allowed(realtime.topic()));

CREATE OR REPLACE FUNCTION ka_admin_private.ka_admin_notification_broadcast()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE t RECORD;
BEGIN
  FOR t IN SELECT r.topic FROM public.admin_realtime_tickets r JOIN public.admins a ON a.id=r."adminId"
    WHERE r."adminId"=NEW."adminId" AND r."expiresAt">now() AND r."sessionVersion"=a."sessionVersion"
      AND ka_admin_private.ka_admin_can(a,'notifications.view') LOOP
    PERFORM realtime.send(jsonb_build_object('id',NEW.id),'notifications_changed',t.topic,true);
  END LOOP;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'KA administrative realtime hint failed: %',SQLSTATE;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION ka_admin_private.ka_admin_notification_broadcast() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER ka_admin_notification_hint AFTER INSERT OR UPDATE OF "readAt" ON public.admin_notifications
  FOR EACH ROW EXECUTE FUNCTION ka_admin_private.ka_admin_notification_broadcast();

CREATE OR REPLACE FUNCTION ka_admin_private.ka_admin_emit(event_key TEXT,event_type TEXT,order_id TEXT,resource_id TEXT,summary JSONB)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE event_id TEXT; permission TEXT;
BEGIN
  IF EXISTS(SELECT 1 FROM public.admin_notification_settings WHERE type=event_type AND NOT enabled) THEN RETURN; END IF;
  INSERT INTO public.admin_notification_events(id,key,type,"orderId","resourceId",payload)
    VALUES(gen_random_uuid()::text,event_key,event_type,order_id,resource_id,summary)
    ON CONFLICT(key) DO NOTHING RETURNING id INTO event_id;
  IF event_id IS NULL THEN RETURN; END IF;
  permission:=CASE event_type WHEN 'LOW_STOCK' THEN 'inventory.view' WHEN 'BLING_FAILED' THEN 'integrations.manage' ELSE 'orders.view' END;
  INSERT INTO public.admin_notifications(id,"adminId","eventId",type,"orderId")
    SELECT gen_random_uuid()::text,a.id,event_id,event_type,order_id FROM public.admins a
    LEFT JOIN public.admin_notification_preferences p ON p."adminId"=a.id
    WHERE ka_admin_private.ka_admin_can(a,'notifications.view') AND ka_admin_private.ka_admin_can(a,permission)
      AND event_type=ANY(COALESCE(p.types,ARRAY['ORDER_CREATED','PAYMENT_CONFIRMED','AWAITING_PICKING']::TEXT[]));
  INSERT INTO public.admin_notification_deliveries(id,"eventId",channel,"targetId")
    SELECT gen_random_uuid()::text,event_id,'EMAIL',r.id FROM public.admin_email_recipients r
    WHERE r.active AND event_type=ANY(r.types);
  INSERT INTO public.admin_notification_deliveries(id,"eventId",channel,"targetId")
    SELECT gen_random_uuid()::text,event_id,'PUSH',s.id FROM public.admin_push_subscriptions s
    JOIN public.admins a ON a.id=s."adminId" JOIN public.admin_notification_preferences p ON p."adminId"=a.id
    WHERE s.active AND p."pushEnabled" AND s."sessionVersion"=a."sessionVersion"
      AND ka_admin_private.ka_admin_can(a,'notifications.view') AND ka_admin_private.ka_admin_can(a,permission) AND event_type=ANY(p.types);
END $$;
REVOKE ALL ON FUNCTION ka_admin_private.ka_admin_emit(TEXT,TEXT,TEXT,TEXT,JSONB) FROM PUBLIC, anon, authenticated;

-- Deferred order insert sees all nested items/payment at transaction commit.
CREATE OR REPLACE FUNCTION ka_admin_private.ka_admin_order_event()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE summary JSONB; payment_status TEXT; event_type TEXT;
BEGIN
  SELECT p.status::text INTO payment_status FROM public.payments p WHERE p."orderId"=NEW.id;
  SELECT jsonb_build_object('orderNumber',NEW."orderNumber",'total',NEW.total::text,'quantity',COALESCE(sum(i.quantity),0),
    'paymentStatus',COALESCE(payment_status,'AGUARDANDO'),'occurredAt',now()) INTO summary FROM public.order_items i WHERE i."orderId"=NEW.id;
  IF TG_OP='INSERT' THEN
    PERFORM ka_admin_private.ka_admin_emit('order-created:'||NEW.id,'ORDER_CREATED',NEW.id,NEW.id,summary);
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    event_type:=CASE NEW.status::text WHEN 'CANCELADO' THEN 'ORDER_CANCELLED' WHEN 'PAGAMENTO_APROVADO' THEN 'AWAITING_PICKING' ELSE NULL END;
    IF event_type IS NOT NULL THEN PERFORM ka_admin_private.ka_admin_emit(event_type||':'||NEW.id,event_type,NEW.id,NEW.id,summary); END IF;
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'KA administrative order event failed: %',SQLSTATE; RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION ka_admin_private.ka_admin_order_event() FROM PUBLIC, anon, authenticated;
CREATE CONSTRAINT TRIGGER ka_admin_order_created AFTER INSERT ON public.orders DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION ka_admin_private.ka_admin_order_event();
CREATE TRIGGER ka_admin_order_status AFTER UPDATE OF status ON public.orders FOR EACH ROW EXECUTE FUNCTION ka_admin_private.ka_admin_order_event();

-- Operational counters must refresh even when a notification type is disabled or muted.
CREATE OR REPLACE FUNCTION ka_admin_private.ka_admin_order_hint()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE t RECORD;
BEGIN
  FOR t IN SELECT r.topic FROM public.admin_realtime_tickets r JOIN public.admins a ON a.id=r."adminId"
    WHERE r."expiresAt">now() AND r."sessionVersion"=a."sessionVersion"
      AND ka_admin_private.ka_admin_can(a,'notifications.view') AND ka_admin_private.ka_admin_can(a,'orders.view') LOOP
    PERFORM realtime.send(jsonb_build_object('refresh',true),'notifications_changed',t.topic,true);
  END LOOP;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RAISE WARNING 'KA order counter hint failed: %',SQLSTATE; RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION ka_admin_private.ka_admin_order_hint() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER ka_admin_order_counter_hint AFTER INSERT OR UPDATE OF status ON public.orders
  FOR EACH ROW EXECUTE FUNCTION ka_admin_private.ka_admin_order_hint();

CREATE OR REPLACE FUNCTION ka_admin_private.ka_admin_payment_event()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE summary JSONB; event_type TEXT;
BEGIN
  IF TG_OP='UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
  event_type:=CASE NEW.status::text WHEN 'PAGO' THEN 'PAYMENT_CONFIRMED' WHEN 'RECUSADO' THEN 'PAYMENT_REFUSED' WHEN 'FALHA' THEN 'PAYMENT_FAILED' ELSE NULL END;
  -- Only financially reconciled Asaas payments are confirmed sales, never CHECKOUT_PAID.
  IF event_type='PAYMENT_CONFIRMED' AND (NEW.provider::text IS DISTINCT FROM 'ASAAS' OR NEW."externalPaymentId" IS NULL OR NEW."paidAt" IS NULL OR NEW."stockCommittedAt" IS NULL) THEN RETURN NEW; END IF;
  IF event_type IS NULL THEN RETURN NEW; END IF;
  SELECT jsonb_build_object('orderNumber',o."orderNumber",'total',o.total::text,'quantity',COALESCE((SELECT sum(i.quantity) FROM public.order_items i WHERE i."orderId"=o.id),0),
    'paymentStatus',NEW.status::text,'occurredAt',COALESCE(NEW."paidAt",now())) INTO summary FROM public.orders o WHERE o.id=NEW."orderId";
  PERFORM ka_admin_private.ka_admin_emit(event_type||':'||NEW."orderId",event_type,NEW."orderId",NEW.id,summary);
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'KA administrative payment event failed: %',SQLSTATE; RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION ka_admin_private.ka_admin_payment_event() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER ka_admin_payment_status AFTER INSERT OR UPDATE OF status ON public.payments FOR EACH ROW EXECUTE FUNCTION ka_admin_private.ka_admin_payment_event();

CREATE OR REPLACE FUNCTION ka_admin_private.ka_admin_stock_event()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NEW.active AND NEW.stock<=NEW."minStock" AND OLD.stock>NEW."minStock" THEN
    PERFORM ka_admin_private.ka_admin_emit('low-stock:'||NEW.id||':'||NEW."updatedAt"::text,'LOW_STOCK',NULL,NEW.id,
      jsonb_build_object('label','Estoque baixo: '||NEW.name,'occurredAt',now()));
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RAISE WARNING 'KA stock notification failed: %',SQLSTATE; RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION ka_admin_private.ka_admin_stock_event() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER ka_admin_stock_threshold AFTER UPDATE OF stock ON public.products FOR EACH ROW EXECUTE FUNCTION ka_admin_private.ka_admin_stock_event();

CREATE OR REPLACE FUNCTION ka_admin_private.ka_admin_payment_failure_event()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NEW."processingStatus"::text='FAILED' THEN
    PERFORM ka_admin_private.ka_admin_emit('payment-failure:'||NEW.id,'PAYMENT_FAILED',NEW."orderId",NEW.id,
      jsonb_build_object('label','Falha no processamento de pagamento. Consulte o histórico de integrações.','occurredAt',now()));
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RAISE WARNING 'KA payment failure notification failed: %',SQLSTATE; RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION ka_admin_private.ka_admin_payment_failure_event() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER ka_admin_payment_failure AFTER INSERT OR UPDATE OF "processingStatus" ON public.payment_webhook_events
  FOR EACH ROW EXECUTE FUNCTION ka_admin_private.ka_admin_payment_failure_event();

CREATE INDEX IF NOT EXISTS "payments_status_paidAt_idx" ON public.payments(status,"paidAt");
-- A bounded replay repairs missed captures without touching sales or gateway state.
CREATE OR REPLACE FUNCTION ka_admin_private.ka_admin_recover_notification_events()
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE start_at TIMESTAMP; r RECORD; summary JSONB; captured INTEGER:=0;
BEGIN
  SELECT "createdAt" INTO start_at FROM public.admin_notification_events WHERE key='capture-start';
  IF start_at IS NULL THEN RETURN 0; END IF;
  FOR r IN SELECT o.id,o."orderNumber",o.total,o."createdAt",'ORDER_CREATED'::text AS type,'order-created:'||o.id AS key,
      COALESCE(p.status::text,'AGUARDANDO') AS payment_status FROM public.orders o LEFT JOIN public.payments p ON p."orderId"=o.id
    WHERE o."createdAt">=start_at AND NOT EXISTS(SELECT 1 FROM public.admin_notification_events e WHERE e.key='order-created:'||o.id)
    ORDER BY o."createdAt" LIMIT 50 LOOP
    summary:=jsonb_build_object('orderNumber',r."orderNumber",'total',r.total::text,'quantity',(SELECT COALESCE(sum(quantity),0) FROM public.order_items WHERE "orderId"=r.id),'paymentStatus',r.payment_status,'occurredAt',r."createdAt");
    PERFORM ka_admin_private.ka_admin_emit(r.key,r.type,r.id,r.id,summary); captured:=captured+1;
  END LOOP;
  FOR r IN SELECT o.id,o."orderNumber",o.total,p."paidAt" FROM public.payments p JOIN public.orders o ON o.id=p."orderId"
    WHERE p.status='PAGO' AND p."paidAt">=start_at AND p.provider='ASAAS' AND p."externalPaymentId" IS NOT NULL AND p."stockCommittedAt" IS NOT NULL
      AND NOT EXISTS(SELECT 1 FROM public.admin_notification_events e WHERE e.key='PAYMENT_CONFIRMED:'||o.id)
    ORDER BY p."paidAt" LIMIT 50 LOOP
    summary:=jsonb_build_object('orderNumber',r."orderNumber",'total',r.total::text,'quantity',(SELECT COALESCE(sum(quantity),0) FROM public.order_items WHERE "orderId"=r.id),'paymentStatus','PAGO','occurredAt',r."paidAt");
    PERFORM ka_admin_private.ka_admin_emit('PAYMENT_CONFIRMED:'||r.id,'PAYMENT_CONFIRMED',r.id,r.id,summary); captured:=captured+1;
  END LOOP;
  RETURN captured;
END $$;
REVOKE ALL ON FUNCTION ka_admin_private.ka_admin_recover_notification_events() FROM PUBLIC, anon, authenticated;
