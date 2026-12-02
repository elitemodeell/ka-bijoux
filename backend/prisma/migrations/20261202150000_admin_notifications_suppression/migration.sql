-- Record suppressed events for idempotency without delivering or replaying them later.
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
    WHERE r.active AND event_type=ANY(r.types);
  INSERT INTO public.admin_notification_deliveries(id,"eventId",channel,"targetId")
    SELECT gen_random_uuid()::text,event_id,'PUSH',s.id FROM public.admin_push_subscriptions s
    JOIN public.admins a ON a.id=s."adminId" JOIN public.admin_notification_preferences p ON p."adminId"=a.id
    WHERE s.active AND p."pushEnabled" AND s."sessionVersion"=a."sessionVersion"
      AND ka_admin_private.ka_admin_can(a,'notifications.view') AND ka_admin_private.ka_admin_can(a,permission) AND event_type=ANY(p.types);
END $$;
REVOKE ALL ON FUNCTION ka_admin_private.ka_admin_emit(TEXT,TEXT,TEXT,TEXT,JSONB) FROM PUBLIC, anon, authenticated;
