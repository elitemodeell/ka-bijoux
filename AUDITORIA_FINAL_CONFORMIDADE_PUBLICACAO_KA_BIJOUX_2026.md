# Auditoria final de conformidade e publicação — KA Bijoux

**Data de encerramento:** 03/08/2026  
**Status:** encerrada  
**Veredito:** **APTO PARA ENVIO À GOOGLE PLAY**

## Identificação oficial

- Razão social: KABIJOUX LTDA
- CNPJ: 31.042.012/0001-02
- Representante legal: Karla Antunes Almeida
- Endereço: Rua Capitão Vicente, 110, Centro, Itaúna - MG, CEP 35680-056, Brasil
- E-mail: adm@kabijoux.com.br
- Produção: https://kabijoux.com.br

Os dados são centralizados em `backend/lib/legal-identity.ts` e usados nas páginas legais e institucionais.

## Homologação manual aprovada

O proprietário confirmou como concluídos, em aparelho Android real: Google Login, login por e-mail, persistência de sessão, logout e novo login, carrinho, endereço, entrega, checkout, pagamento, Resend e fluxo ponta a ponta. Nenhuma dessas etapas permanece pendente.

## Validações automáticas finais

- Backend TypeScript: aprovado.
- Mobile TypeScript: aprovado.
- Prisma Generate: aprovado.
- Backend Vitest: 33 arquivos e 349 testes aprovados.
- Mobile: Auth UI 26/26, Google Auth 23/23 e Commerce 19/19.
- Build web: aprovado com Next.js `16.3.0`; 42 páginas estáticas geradas e audit de produção com zero vulnerabilidades.
- Android `lintVitalRelease`: aprovado.
- APK e AAB release: gerados pelo Gradle com a mesma chave de upload já existente.
- APK: assinatura v2 aprovada; pacote `com.kabijoux.app`; minSdk 24; targetSdk/compileSdk 36; alinhamento 16 KB aprovado.
- AAB: `bundletool 1.18.3 validate` e `jarsigner -verify` aprovados.
- Scan estático dos artefatos: zero segredos e zero conteúdo proibido.
- Scan do código ativo: zero segredo rastreado, placeholder, TODO/FIXME ou referência antiga de Facebook Login.
- `git diff --check`: aprovado na conclusão.

O Expo Doctor aprovou 15/17 verificações e manteve dois avisos estruturais conhecidos: React 18 do backend e React 19 do mobile no mesmo monorepo; além da presença intencional do projeto Android nativo junto ao `app.json`. O build Gradle release e o lint nativo aprovados demonstram que esses avisos não bloqueiam o binário.

## Release Android

- versionName: `1.1.0`
- versionCode: `9`
- APK: `artifacts/android/release/KA-Bijoux-1.1.0-vc9-release.apk`
- SHA-256 APK: `20A379F01C96616B58BC5D32735777E73BD43F29DD61BC2184B4456DC1822C24`
- AAB: `artifacts/android/release/KA-Bijoux-1.1.0-vc9-google-play.aab`
- SHA-256 AAB: `3EFA2DF9DE684D0083B383498437D6034B659E049F8C03F2F0E1CECB57B62869`
- SHA-256 do certificado de upload: `23:B9:A9:E4:77:7D:F6:9F:A7:6B:54:9A:B8:BD:CC:E8:8C:BE:23:A4:56:AB:A2:09:D6:8D:93:EA:5B:D1:08:A2`

## Produção

- Deploy Vercel: `dpl_EicHHUFJ9oNkUHpnYm5FCWdUdGxx`
- Alias: https://kabijoux.com.br
- Smoke: 17/17 rotas e APIs responderam HTTP 200 por HTTPS.
- Rotas legais verificadas: `/privacidade`, `/termos`, `/cookies`, `/entrega`, `/contato`, `/trocas-e-devolucoes`, `/cancelamento-e-reembolso`, `/excluir-conta` e `/sobre`.

## Correção de segurança Supabase — 04/08/2026

- Alerta `rls_desativado_em_publico` reproduzido na base de produção.
- Tabelas afetadas: `_prisma_migrations`, `account_deletion_audits`, `account_deletion_requests`, `payment_webhook_events` e `rate_limit_buckets`.
- Migration aplicada: `20260804173000_complete_public_rls`.
- Resultado: RLS ativo em `26/26` tabelas do schema `public`.
- Privilégios `anon` e `authenticated` revogados nas cinco tabelas operacionais afetadas.
- Teste PostgREST anônimo: HTTP `401`.
- APIs públicas do backend após a correção: HTTP `200`.
- Auditor reutilizável: `backend/scripts/audit-supabase-rls.cjs`.

## Encerramento

Não há bloqueio técnico comprovado para o envio do AAB `versionCode 9`. O upload, preenchimento dos formulários e aceite dos termos da Play Console continuam sendo ações operacionais do titular da conta, não pendências do binário.
