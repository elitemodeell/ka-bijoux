-- Run with the notification migration INSIDE a transaction and ROLLBACK.
-- No external gateway/email calls. No changes to real products, customers or orders.
DO $$ DECLARE oid TEXT:='ka-notification-test-order'; eid TEXT; n INTEGER;
BEGIN
  INSERT INTO admins(id,name,email,password,role,active,permissions,"sessionVersion","updatedAt") VALUES
    ('ka-notification-test-staff','TESTE rollback','ka-notification-test@example.invalid','not-a-real-password','EMPLOYEE',true,ARRAY['notifications.view','orders.view'],1,now()),
    ('ka-notification-test-denied','TESTE sem permissão','ka-denied-test@example.invalid','not-a-real-password','EMPLOYEE',true,ARRAY[]::text[],1,now()),
    ('ka-notification-test-disabled','TESTE desativado','ka-disabled-test@example.invalid','not-a-real-password','EMPLOYEE',false,ARRAY['notifications.view','orders.view'],1,now());
  INSERT INTO admin_email_recipients(id,name,email,"updatedAt") VALUES('ka-test-recipient','Destinatário independente','delivered@resend.dev',now());
  INSERT INTO customers(id,name,email,"passwordHash","updatedAt") VALUES('ka-test-customer','TESTE rollback','ka-customer-test@example.invalid','not-a-password',now());
  INSERT INTO orders(id,"orderNumber",subtotal,total,"shippingType","customerId","updatedAt") VALUES(oid,'TESTE-SEM-COBRANCA-1048',189.90,189.90,'RETIRADA','ka-test-customer',now());
  INSERT INTO order_items(id,"productName",quantity,"unitPrice","totalPrice","orderId","productId")
    SELECT 'ka-test-item','Item de teste rollback',3,63.30,189.90,oid,id FROM products LIMIT 1;
  INSERT INTO payments(id,method,status,amount,"orderId",provider,"externalPaymentId","updatedAt")
    VALUES('ka-test-payment','PIX','AGUARDANDO',189.90,oid,'ASAAS','pay_fake_no_gateway_call',now());
  SET CONSTRAINTS ALL IMMEDIATE;
  SELECT count(*) INTO n FROM admin_notification_events WHERE key='order-created:'||oid;
  IF n<>1 THEN RAISE EXCEPTION 'order_created capture failed'; END IF;
  IF EXISTS(SELECT 1 FROM admin_notification_deliveries WHERE channel='EMAIL' AND "eventId" IN(SELECT id FROM admin_notification_events WHERE "orderId"=oid)) THEN RAISE EXCEPTION 'unpaid order generated email'; END IF;
  UPDATE payments SET status='PAGO' WHERE id='ka-test-payment';
  IF EXISTS(SELECT 1 FROM admin_notification_events WHERE key='PAYMENT_CONFIRMED:'||oid) THEN RAISE EXCEPTION 'unreconciled payment generated sale'; END IF;
  UPDATE payments SET status='AGUARDANDO' WHERE id='ka-test-payment';
  UPDATE payments SET status='PAGO',"paidAt"=now(),"stockCommittedAt"=now() WHERE id='ka-test-payment';
  UPDATE payments SET status='PAGO',"lastProviderStatus"='RECEIVED' WHERE id='ka-test-payment';
  SELECT id INTO eid FROM admin_notification_events WHERE key='PAYMENT_CONFIRMED:'||oid;
  IF eid IS NULL THEN RAISE EXCEPTION 'confirmed payment not captured'; END IF;
  PERFORM ka_admin_private.ka_admin_emit('PAYMENT_CONFIRMED:'||oid,'PAYMENT_CONFIRMED',oid,oid,'{}');
  SELECT count(*) INTO n FROM admin_notification_deliveries WHERE "eventId"=eid AND channel='EMAIL';
  IF n<>1 THEN RAISE EXCEPTION 'duplicate or missing email delivery'; END IF;
  SELECT count(*) INTO n FROM admin_notifications WHERE "eventId"=eid AND "adminId"='ka-notification-test-staff';
  IF n<>1 THEN RAISE EXCEPTION 'authorized staff missing notification'; END IF;
  IF EXISTS(SELECT 1 FROM admin_notifications WHERE "eventId"=eid AND "adminId" IN('ka-notification-test-denied','ka-notification-test-disabled')) THEN RAISE EXCEPTION 'notification leaked'; END IF;
  IF EXISTS(SELECT 1 FROM admins WHERE email='delivered@resend.dev') OR EXISTS(SELECT 1 FROM customers WHERE email='delivered@resend.dev') THEN RAISE EXCEPTION 'recipient identity unexpectedly created'; END IF;
  IF (SELECT (payload->>'quantity')::int FROM admin_notification_events WHERE id=eid)<>3 THEN RAISE EXCEPTION 'item quantity missing'; END IF;
  INSERT INTO admin_realtime_tickets(topic,"adminId","sessionVersion","expiresAt") VALUES('ka-test-ticket','ka-notification-test-staff',1,now()+interval '10 minutes');
  IF NOT ka_admin_private.ka_admin_realtime_allowed('ka-test-ticket') THEN RAISE EXCEPTION 'valid realtime ticket denied'; END IF;
  UPDATE admins SET "sessionVersion"=2 WHERE id='ka-notification-test-staff';
  IF ka_admin_private.ka_admin_realtime_allowed('ka-test-ticket') THEN RAISE EXCEPTION 'revoked realtime ticket accepted'; END IF;
  UPDATE admin_notification_settings SET enabled=false WHERE type='PAYMENT_REFUSED';
  INSERT INTO admin_notification_settings(type,enabled) VALUES('PAYMENT_REFUSED',false) ON CONFLICT(type) DO UPDATE SET enabled=false;
  PERFORM ka_admin_private.ka_admin_emit('ka-test-disabled-event','PAYMENT_REFUSED',oid,oid,'{}');
  SELECT id INTO eid FROM admin_notification_events WHERE key='ka-test-disabled-event';
  IF eid IS NULL THEN RAISE EXCEPTION 'suppressed event not recorded'; END IF;
  UPDATE admin_notification_settings SET enabled=true WHERE type='PAYMENT_REFUSED';
  PERFORM ka_admin_private.ka_admin_emit('ka-test-disabled-event','PAYMENT_REFUSED',oid,oid,'{}');
  IF EXISTS(SELECT 1 FROM admin_notifications WHERE "eventId"=eid) OR EXISTS(SELECT 1 FROM admin_notification_deliveries WHERE "eventId"=eid) THEN RAISE EXCEPTION 'suppressed event replayed'; END IF;
  IF has_table_privilege('anon','public.admin_email_recipients','SELECT') OR has_table_privilege('authenticated','public.admin_notifications','SELECT') OR has_table_privilege('anon','public.admins','UPDATE') THEN RAISE EXCEPTION 'direct table access granted'; END IF;
  IF has_function_privilege('anon','ka_admin_private.ka_admin_emit(text,text,text,text,jsonb)','EXECUTE') OR has_function_privilege('authenticated','ka_admin_private.ka_admin_recover_notification_events()','EXECUTE') THEN RAISE EXCEPTION 'privileged RPC exposed'; END IF;
  IF has_schema_privilege('anon','ka_admin_private','CREATE') THEN RAISE EXCEPTION 'private schema writable'; END IF;
  RAISE NOTICE 'PASS: official capture; unpaid distinction; financial gate; dedup; independent recipients; per-user isolation; quantity; session revocation; configurable events';
END $$;
