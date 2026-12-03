-- Disabled until the matching server release is live. No historical backfill.
CREATE TABLE public.customer_order_push_config (id TEXT PRIMARY KEY, enabled BOOLEAN NOT NULL DEFAULT false);
INSERT INTO public.customer_order_push_config (id, enabled) VALUES ('orders', false);
ALTER TABLE public.notifications ADD COLUMN "orderEventKey" TEXT;
CREATE UNIQUE INDEX "notifications_orderEventKey_key" ON public.notifications ("orderEventKey");
CREATE TABLE public.customer_order_push_deliveries (
  id TEXT PRIMARY KEY,
  "notificationId" TEXT NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
  token TEXT NOT NULL, "customerId" TEXT NOT NULL, "orderId" TEXT NOT NULL, "orderStatus" TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'PENDING', "ticketId" TEXT, "lastError" TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lockedAt" TIMESTAMP(3), "lockId" TEXT, "receiptCheckedAt" TIMESTAMP(3),
  UNIQUE ("notificationId", token)
);
CREATE INDEX "customer_order_push_deliveries_state_nextAttemptAt_idx" ON public.customer_order_push_deliveries (state, "nextAttemptAt");
CREATE INDEX "customer_order_push_deliveries_orderId_idx" ON public.customer_order_push_deliveries ("orderId");
ALTER TABLE public.customer_order_push_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_order_push_deliveries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.customer_order_push_config, public.customer_order_push_deliveries FROM PUBLIC, anon, authenticated;
CREATE SCHEMA IF NOT EXISTS ka_customer_private;
REVOKE ALL ON SCHEMA ka_customer_private FROM PUBLIC, anon, authenticated;

CREATE FUNCTION ka_customer_private.order_notification() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  event_status TEXT; event_key TEXT; notification_id TEXT;
  title TEXT; body TEXT; notification_type public."NotificationType";
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.customer_order_push_config WHERE id = 'orders' AND enabled) THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = NEW.status THEN RETURN NEW; END IF;
  event_status := CASE WHEN TG_OP = 'INSERT' THEN 'RECEIVED' ELSE NEW.status::text END;
  event_key := NEW.id || ':' || event_status;
  notification_type := 'SISTEMA';
  CASE event_status
    WHEN 'RECEIVED' THEN title := 'Recebemos seu pedido! 💗'; body := 'Acompanhe cada etapa da sua compra por aqui.'; notification_type := 'PEDIDO_CONFIRMADO';
    WHEN 'PAGAMENTO_APROVADO' THEN
      IF NOT EXISTS (SELECT 1 FROM public.payments WHERE "orderId" = NEW.id AND status = 'PAGO') THEN RETURN NEW; END IF;
      title := 'Sua compra foi confirmada!'; body := 'Pagamento aprovado. Em breve iniciaremos a preparação.'; notification_type := 'PAGAMENTO_APROVADO';
    WHEN 'EM_SEPARACAO' THEN title := 'Estamos preparando seu pedido com carinho.'; body := 'A separação dos seus produtos começou.'; notification_type := 'EM_SEPARACAO';
    WHEN 'EMBALADO' THEN title := 'Seu pedido está prontinho!'; body := CASE WHEN NEW."shippingType" = 'RETIRADA' THEN 'Seu pedido foi embalado. Aguarde a confirmação para retirar.' ELSE 'Seu pedido está prontinho para envio!' END;
    WHEN 'DESPACHADO' THEN title := 'Boa notícia! Seu pedido está a caminho.'; body := 'Seu pedido foi entregue ao responsável pelo transporte.';
    WHEN 'ENVIADO_CORREIOS' THEN title := 'Boa notícia! Seu pedido está a caminho.'; body := 'Seu pedido foi despachado pelos Correios. Veja o rastreamento no aplicativo.';
    WHEN 'SAIU_PARA_ENTREGA' THEN title := 'Prepare-se! Sua entrega está chegando.'; body := 'Seu pedido saiu para entrega.'; notification_type := 'SAIU_ENTREGA';
    WHEN 'PRONTO_PARA_RETIRADA' THEN title := 'Seu pedido está pronto para retirada!'; body := 'Esperamos você na loja KA Bijoux.'; notification_type := 'PRONTO_RETIRADA';
    WHEN 'ENTREGUE' THEN
      title := CASE WHEN NEW."shippingType" = 'RETIRADA' THEN 'Retirada concluída!' ELSE 'Seu pedido chegou!' END;
      body := 'Obrigado por comprar na KA Bijoux. 💗'; notification_type := 'ENTREGUE';
    WHEN 'CANCELADO' THEN title := 'Pedido cancelado'; body := 'Confira os detalhes no aplicativo.';
    ELSE RETURN NEW;
  END CASE;
  notification_id := pg_catalog.gen_random_uuid()::text;
  INSERT INTO public.notifications (id, type, title, body, data, "customerId", "orderEventKey", "distributionChannels", "playStoreStatus", "contentClassification", "policyReviewStatus")
    VALUES (notification_id, notification_type, title, body,
      pg_catalog.jsonb_build_object('orderId', NEW.id, 'orderNumber', NEW."orderNumber"), NEW."customerId", event_key,
      ARRAY['WEB_FULL','GOOGLE_PLAY']::public."DistributionChannel"[], 'PLAY_ALLOWED', 'GENERAL', 'APPROVED')
    ON CONFLICT ("orderEventKey") DO NOTHING RETURNING id INTO notification_id;
  IF notification_id IS NULL THEN RETURN NEW; END IF;
  INSERT INTO public.customer_order_push_deliveries (id, "notificationId", token, "customerId", "orderId", "orderStatus")
    SELECT pg_catalog.gen_random_uuid()::text, notification_id, d.token, NEW."customerId", NEW.id, event_status
      FROM public.customer_push_devices d WHERE d."customerId" = NEW."customerId"
    ON CONFLICT ("notificationId", token) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION ka_customer_private.order_notification() FROM PUBLIC, anon, authenticated;
CREATE CONSTRAINT TRIGGER ka_customer_order_notification AFTER INSERT OR UPDATE ON public.orders
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION ka_customer_private.order_notification();
