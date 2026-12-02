-- Run only INSIDE the db-check transaction, which always rolls these records back.
DO $$ DECLARE affected INTEGER;
BEGIN
  INSERT INTO public.admins(id,name,email,password,role,permissions,active,"sessionVersion","mustChangePassword","updatedAt")
  VALUES('ka-password-transaction-proof','TESTE rollback','ka-password-transaction-proof@example.invalid','not-a-real-password','EMPLOYEE',ARRAY['orders.view'],true,1,true,now());
  IF ka_admin_private.ka_admin_can((SELECT a FROM public.admins a WHERE id='ka-password-transaction-proof'),'orders.view') THEN RAISE EXCEPTION 'temporary password capability leak'; END IF;
  UPDATE public.admins SET "emailVerifiedAt"=now(),"mustChangePassword"=false,"passwordResetTokenHash"=repeat('a',64),"passwordResetExpiresAt"=now()+interval '30 minutes',"passwordResetSessionVersion"=1 WHERE id='ka-password-transaction-proof';
  IF NOT ka_admin_private.ka_admin_can((SELECT a FROM public.admins a WHERE id='ka-password-transaction-proof'),'orders.view') THEN RAISE EXCEPTION 'permission unexpectedly removed'; END IF;
  UPDATE public.admins SET password='new-test-hash',"sessionVersion"=2,"passwordResetTokenHash"=NULL
    WHERE id='ka-password-transaction-proof' AND "sessionVersion"=1 AND "passwordResetTokenHash"=repeat('a',64) AND "passwordResetExpiresAt">now();
  GET DIAGNOSTICS affected=ROW_COUNT;
  IF affected<>1 THEN RAISE EXCEPTION 'valid reset not applied'; END IF;
  UPDATE public.admins SET password='replayed-test-hash' WHERE id='ka-password-transaction-proof' AND "sessionVersion"=1 AND "passwordResetTokenHash"=repeat('a',64);
  GET DIAGNOSTICS affected=ROW_COUNT;
  IF affected<>0 THEN RAISE EXCEPTION 'reset replay allowed'; END IF;
  IF EXISTS(SELECT 1 FROM public.admins WHERE id='ka-password-transaction-proof' AND (role<>'EMPLOYEE' OR permissions<>ARRAY['orders.view'])) THEN RAISE EXCEPTION 'permissions changed'; END IF;
  IF has_table_privilege('anon','public.admins','SELECT') OR has_table_privilege('authenticated','public.admins','UPDATE') OR has_function_privilege('anon','ka_admin_private.ka_admin_can(public.admins,text)','EXECUTE') THEN RAISE EXCEPTION 'privilege exposure'; END IF;
END $$;
