DO $$ DECLARE affected INTEGER;
BEGIN
 INSERT INTO public.admins(id,name,email,password,role,permissions,active,"updatedAt")
 VALUES('ka-security-sql-proof','TESTE rollback','ka-security-sql-proof@example.invalid','not-a-password','EMPLOYEE',ARRAY['orders.view','notifications.view'],true,now());
 IF ka_admin_private.ka_admin_can((SELECT a FROM public.admins a WHERE id='ka-security-sql-proof'),'orders.view') THEN RAISE EXCEPTION 'unverified admin capability leak'; END IF;
 UPDATE public.admins SET "emailVerifiedAt"=now() WHERE id='ka-security-sql-proof';
 IF NOT ka_admin_private.ka_admin_can((SELECT a FROM public.admins a WHERE id='ka-security-sql-proof'),'orders.view') THEN RAISE EXCEPTION 'verified permission lost'; END IF;
 IF ka_admin_private.ka_admin_can((SELECT a FROM public.admins a WHERE id='ka-security-sql-proof'),'financial.view') THEN RAISE EXCEPTION 'permission elevation'; END IF;
 INSERT INTO public.admin_email_recipients(id,name,email,active,"updatedAt") VALUES('ka-recipient-sql-proof','TESTE rollback','ka-recipient-sql-proof@example.invalid',true,now());
 PERFORM ka_admin_private.ka_admin_emit('ka-security-sql-unverified','PAYMENT_CONFIRMED',NULL,NULL,'{}'::jsonb);
 IF EXISTS(SELECT 1 FROM public.admin_notification_deliveries WHERE "targetId"='ka-recipient-sql-proof') THEN RAISE EXCEPTION 'commercial data leak'; END IF;
 UPDATE public.admin_email_recipients SET "emailVerifiedAt"=now() WHERE id='ka-recipient-sql-proof';
 PERFORM ka_admin_private.ka_admin_emit('ka-security-sql-verified','PAYMENT_CONFIRMED',NULL,NULL,'{}'::jsonb);
 IF NOT EXISTS(SELECT 1 FROM public.admin_notification_deliveries WHERE "targetId"='ka-recipient-sql-proof') THEN RAISE EXCEPTION 'verified fanout missing'; END IF;
 INSERT INTO public.admin_mfa_challenges(id,"adminId","sessionVersion","expiresAt") VALUES('ka-challenge-sql-proof','ka-security-sql-proof',1,now()+interval '5 minutes');
 DELETE FROM public.admin_mfa_challenges WHERE id='ka-challenge-sql-proof';
 GET DIAGNOSTICS affected=ROW_COUNT; IF affected<>1 THEN RAISE EXCEPTION 'challenge consumption failed'; END IF;
 DELETE FROM public.admin_mfa_challenges WHERE id='ka-challenge-sql-proof';
 GET DIAGNOSTICS affected=ROW_COUNT; IF affected<>0 THEN RAISE EXCEPTION 'challenge replay'; END IF;
 IF has_table_privilege('anon','public.admin_mfa_challenges','SELECT') OR has_table_privilege('authenticated','public.admin_mfa_challenges','UPDATE') THEN RAISE EXCEPTION 'MFA privileges exposed'; END IF;
 IF NOT (SELECT rowsecurity FROM pg_tables WHERE schemaname='public' AND tablename='admin_mfa_challenges') THEN RAISE EXCEPTION 'MFA RLS missing'; END IF;
END $$;
