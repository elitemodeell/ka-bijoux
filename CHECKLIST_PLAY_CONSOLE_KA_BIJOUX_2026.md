# Checklist Google Play — KA Bijoux

## Pré-envio técnico concluído

- [x] Variante Google Play sem catálogo incompatível validada no artefato.
- [x] AAB novo gerado com `versionCode 9` e `versionName 1.1.0`.
- [x] Pacote `com.kabijoux.app`.
- [x] Assinatura da upload key validada.
- [x] Bundletool aprovado.
- [x] minSdk 24; targetSdk e compileSdk 36.
- [x] Alinhamento de bibliotecas nativas para páginas de 16 KB aprovado.
- [x] Scan do AAB: zero segredos e zero conteúdo proibido.
- [x] Identidade oficial e controlador LGPD publicados.
- [x] Política de privacidade e exclusão de conta públicas por HTTPS.
- [x] E-mail oficial e Resend homologados.
- [x] Fluxo Android completo homologado em aparelho real.
- [x] Deploy e smoke de produção aprovados.

## Artefato autorizado

- AAB: `artifacts/android/release/KA-Bijoux-1.1.0-vc9-google-play.aab`
- SHA-256: `3EFA2DF9DE684D0083B383498437D6034B659E049F8C03F2F0E1CECB57B62869`
- Certificado SHA-256: `23:B9:A9:E4:77:7D:F6:9F:A7:6B:54:9A:B8:BD:CC:E8:8C:BE:23:A4:56:AB:A2:09:D6:8D:93:EA:5B:D1:08:A2`

Não enviar artefatos antigos. Somente o AAB `vc9` acima está autorizado por esta auditoria.

## Ações na Play Console

- [ ] Criar/abrir o aplicativo KA Bijoux na conta autorizada.
- [ ] Ativar Play App Signing e aceitar os termos pelo titular.
- [ ] Enviar o AAB `vc9`.
- [ ] Confirmar package e versionCode exibidos pela Console.
- [ ] Preencher política de privacidade: `https://kabijoux.com.br/privacidade`.
- [ ] Preencher exclusão de conta: `https://kabijoux.com.br/excluir-conta`.
- [ ] Preencher Acesso ao app com credenciais de revisão mantidas somente na Console.
- [ ] Revisar Data Safety conforme `MATRIZ_DATA_SAFETY_KA_BIJOUX_2026.md`.
- [ ] Preencher classificação indicativa e público-alvo conforme o binário final.
- [ ] Informar venda de bens físicos e ausência de anúncios.
- [ ] Adicionar notas da versão de `TEXTOS_GOOGLE_PLAY_KA_BIJOUX_2026.md`.
- [ ] Conferir o relatório de pré-lançamento e a integridade do app.
- [ ] Iniciar a faixa de teste/publicação aplicável à conta.

## Play App Signing

A chave de upload atual é RSA 2048 e não deve ser trocada. A chave de assinatura do app será criada/protegida pela Google Play e terá certificado diferente. Nunca registrar senha, chave privada ou keystore neste documento.

**Status técnico:** APTO PARA ENVIO À GOOGLE PLAY.
