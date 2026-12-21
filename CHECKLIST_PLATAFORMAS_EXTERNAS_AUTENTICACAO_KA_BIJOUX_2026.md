# CHECKLIST DE PLATAFORMAS EXTERNAS — AUTENTICAÇÃO KA BIJOUX — 2026

> **ARQUITETURA DE REFERÊNCIA ATUALIZADA EM 03/08/2026.** Supabase Auth é a autoridade principal. Google e e-mail foram homologados; Facebook Login permanece desativado. Este checklist é inventário e não autoriza ativar novos provedores.

Data: 1º de agosto de 2026  
Arquitetura de referência: híbrida controlada; backend KA Bijoux emite a única sessão da aplicação.  
Regra: este checklist não contém valores de secrets e não autoriza publicação.

## Legenda

- **Confirmado**: evidência local ou relatório operacional anterior.
- **Não detectado**: nenhum artefato ou configuração encontrado; não prova inexistência da conta externa.
- **Não confirmado**: depende de consulta/acesso manual ao painel.
- **Bloqueado**: não ativar o botão do provedor até resolver.

## 1. Visão consolidada

| Plataforma | Conta/projeto | Acesso atual | Credenciais necessárias | Responsável | Situação |
|---|---|---|---|---|---|
| Backend/Vercel | `ka-bijoux-backend` | Vínculo local confirmado | Novas envs de auth ainda ausentes | Engenharia + titular Vercel | Pronto para Fase 1 |
| PostgreSQL/Prisma | Banco KA Bijoux | Confirmado por trabalho anterior | Nenhuma credencial nova no repo | Engenharia + responsável pelo backup | Pronto para migration aditiva, após backup |
| Supabase | Projeto usado por Storage/banco | Integração existente | Nenhuma para Supabase Auth | Titular Supabase | Auth não será adotado |
| Firebase | Nenhum projeto/config detectado | Não confirmado | Nenhuma, salvo escolha futura como adaptador SMS | Titular Google Cloud | Ausente/não escolhido |
| Resend | Domínio KA verificado anteriormente | Operacional | Manter secrets atuais | Titular Resend | Pronto para alertas/e-mail |
| Expo/EAS | `@ka-bijoux/ka-bijoux` | Vínculo local confirmado; sessão CLI não revalidada hoje | Login EAS válido na execução | Titular EAS | Parcial |
| Google Cloud/Auth Platform | Não detectado | Não confirmado | Client IDs web/Android/iOS; secret apenas se fluxo web exigir | Titular Google Cloud + engenharia | **Bloqueado** |
| Google Play Console | `com.kabijoux.app` | Package/assinatura local confirmados | SHA-1/SHA-256 do certificado correto | Titular Play Console | Parcial |
| Apple Developer | Não confirmado | Não confirmado | Team ID, Key ID, private key, App ID/capability | Account Holder/Admin Apple | **Bloqueado** |
| App Store Connect | Não confirmado | Não confirmado | App record e permissões adequadas | Account Holder/App Manager | **Bloqueado** |
| Provedor SMS | Não selecionado | Ausente | Conta, serviço Verify, token server-side | Responsável financeiro + engenharia | **Bloqueado** |

## 2. Backend, banco e Vercel

### Evidências atuais

- [x] Projeto Vercel localmente vinculado a `elite-modell-s-projects/ka-bijoux-backend`.
- [x] Domínio de produção: `https://kabijoux.com.br`.
- [x] Prisma/PostgreSQL são a fonte de clientes e dados comerciais.
- [x] Resend permanece responsável por e-mail.
- [ ] Novas variáveis de autenticação criadas.
- [ ] Migrations de autenticação aplicadas.
- [ ] Dashboard/alertas de segurança configurados.

### Ação automática futura

- Validar somente nomes e presença de envs.
- Aplicar `prisma migrate deploy` após backup e auditoria.
- Executar backfill idempotente e relatório de reconciliação.
- Implantar feature flags desligadas por padrão.

### Ação manual

- Confirmar ponto de restauração do banco.
- Inserir secrets no ambiente Production e credenciais de teste separadas em Preview/Development.
- Definir responsáveis por rotação, incidentes e remoção de acessos.

### Matriz Vercel

- Production: credenciais reais exclusivas KA Bijoux, callbacks em `https://kabijoux.com.br`, flags inicialmente desligadas.
- Preview: clientes externos de teste e callbacks de preview previamente allowlisted, ou mocks; nunca credenciais SMS/Apple/Meta reais sem necessidade aprovada.
- Development: sandbox/mocks e callbacks locais explicitamente separados; localhost nunca entra na allowlist de produção.
- Domínios: confirmar domínio canônico e impedir callback em domínio antigo.
- Variáveis: verificar presença por nome e escopo sem exportar valores; toda credencial confidencial permanece server-side.
- Responsável: engenharia prepara a lista; titular Vercel insere/autoriza secrets e revisa escopos.

## 3. Supabase e Firebase

### 3.1 Supabase

- Banco/Storage: **integração existente**.
- Supabase Auth: **não ativo no fluxo da aplicação**; o cliente de Storage usa sessão desabilitada.
- Decisão: não habilitar Auth na arquitetura escolhida, evitando um segundo emissor de sessão.
- Ação manual: nenhuma de Auth. Preservar projeto, policies e chaves atuais; não mover service role para frontend.
- Responsável: titular do projeto Supabase e engenharia para auditoria de policies.

### 3.2 Firebase

- Projeto Firebase: **não detectado**.
- Firebase Auth/Phone: **ausente**.
- Android: `google-services.json` **ausente**.
- iOS: `GoogleService-Info.plist` **ausente**.
- Fingerprints/configuração de apps Firebase: **não confirmadas**.
- Decisão: Firebase não será fonte de usuários nem de sessão. Pode ser comparado como adaptador gerenciado de Phone Auth na Fase 3, mas só será criado se vencer a seleção de fornecedor.
- Se escolhido para telefone: criar projeto exclusivo KA, registrar Android/iOS, SHA-1/SHA-256, Play Integrity/reCAPTCHA, APNs no iOS, números fictícios de teste, billing e limites. O backend ainda emitirá a sessão KA.
- Responsável: titular Google Cloud/Firebase + engenharia; contratação/billing pelo responsável financeiro.

## 4. Google Cloud / Google Auth Platform

### Estado

- Projeto/conta Google Cloud dedicado à KA Bijoux: **não detectado**.
- Tela de consentimento/branding: **não confirmada**.
- Client web: **ausente no código/env auditado**.
- Client Android: **ausente**.
- Client iOS: **ausente**.
- Domínios autorizados e política: **não confirmados**.

### Configuração manual obrigatória

- [ ] Criar ou selecionar projeto Google pertencente à KA Bijoux, sem reutilizar projeto da EliteModell.
- [ ] Configurar Google Auth Platform: nome KA Bijoux, e-mail de suporte, domínio `kabijoux.com.br`, política de privacidade e termos.
- [ ] Confirmar status de publicação/audiência e concluir verificação de marca quando exigida.
- [ ] Criar client Web para validação no backend/site.
- [ ] Criar client Android para package `com.kabijoux.app`.
- [ ] Registrar SHA-1 e SHA-256 do certificado que realmente assina cada canal: EAS/internal e Play App Signing.
- [ ] Criar client iOS para bundle `com.kabijoux.app` quando Apple estiver pronta.
- [ ] Registrar apenas redirect URIs HTTPS e callbacks definidos pelo backend; não usar localhost em produção.
- [ ] Guardar qualquer client secret apenas na Vercel; IDs públicos podem ser distribuídos de forma controlada.

### Validação técnica antes de ativar

- [ ] Nonce aleatório por tentativa e validado no servidor.
- [ ] ID token validado por assinatura/JWKS, issuer, audience, `exp` e nonce.
- [ ] `sub` usado como `providerUserId`; e-mail não é chave do provedor.
- [ ] Fluxos testados: primeiro cadastro, retorno, cancelamento, conta sem e-mail utilizável, e-mail já existente e provedor indisponível.
- [ ] Botão segue branding oficial e permanece oculto enquanto flag estiver desligada.

Referência: o Android recomenda Credential Manager e validação do ID token no servidor ([documentação oficial](https://developer.android.com/identity/sign-in/credential-manager-siwg-implementation)).

## 5. Google Play Console

### Estado

- Package Android `com.kabijoux.app`: **confirmado**.
- Keystore/build Android assinado: **confirmado em relatório anterior**.
- Play App Signing: **não confirmado neste levantamento**.
- Fingerprints de assinatura registradas no Google Auth Platform: **não confirmadas**.

### Configuração manual obrigatória

- [ ] Abrir Integridade do app e registrar SHA-1/SHA-256 de App Signing.
- [ ] Distinguir certificado de upload, EAS/internal e certificado distribuído pela Play.
- [ ] Confirmar internal testing antes de produção.
- [ ] Atualizar Data Safety para identificadores, e-mail, telefone, autenticação e diagnóstico conforme coleta real.
- [ ] Disponibilizar exclusão de conta e política de privacidade.
- [ ] Não declarar login social/telefone antes de a função existir na build enviada.

## 6. Apple Developer

### Estado

- Conta Apple Developer disponível: **não confirmada**.
- Team ID: **não detectado**.
- App ID `com.kabijoux.app`: **configuração no portal não confirmada**.
- Capability Sign in with Apple: **não confirmada**.
- Distribution certificate/provisioning profile iOS: **não disponíveis segundo auditoria TestFlight anterior**.

### Configuração manual obrigatória

- [ ] Confirmar assinatura ativa e acesso Account Holder/Admin.
- [ ] Registrar/confirmar App ID explícito `com.kabijoux.app`.
- [ ] Habilitar Sign in with Apple como primary App ID ou agrupá-lo de forma documentada.
- [ ] Regenerar provisioning profiles após habilitar a capability, se necessário.
- [ ] Para web, criar Services ID associado e registrar domínio/callback HTTPS.
- [ ] Registrar fontes de e-mail/relay para mensagens a usuários que ocultarem o e-mail.
- [ ] Criar Sign in with Apple key; guardar `.p8` fora do repositório e inserir material derivado somente no backend.
- [ ] Registrar Team ID, Key ID e Client ID nos secrets server-side.
- [ ] Criar lembrete/runbook de rotação do client secret web antes do vencimento.
- [ ] Configurar notification endpoint server-to-server se a arquitetura/adaptador escolhido suportar e testar revogação.

Habilitar capacidades pode invalidar profiles anteriores e exigir sua regeneração ([Apple Developer](https://developer.apple.com/help/account/identifiers/enable-app-capabilities/)).

### Validação técnica

- [ ] Native Sign in with Apple no iOS; fallback web somente onde necessário.
- [ ] Nonce validado, `sub` usado como ID e resposta inicial de nome persistida uma única vez.
- [x] E-mail relay testado com Resend/remetente autorizado.
- [ ] Cancelamento, credencial revogada e transferência/agrupamento testados.
- [ ] Apple apresentado conforme regras de revisão quando outros logins sociais forem oferecidos.

## 7. App Store Connect

### Estado

- Acesso: **não confirmado**.
- Registro do app: **não confirmado**.
- Build iOS/TestFlight: **não gerada para este projeto de autenticação**.

### Configuração manual obrigatória

- [ ] Confirmar Agreements, Tax and Banking quando aplicável ao fluxo de conta.
- [ ] Criar/confirmar app KA Bijoux com bundle `com.kabijoux.app`.
- [ ] Atualizar App Privacy para e-mail, telefone, user ID e diagnósticos conforme coleta real.
- [ ] Preparar conta de revisão ou modo de demonstração sem expor dados pessoais.
- [ ] Validar exclusão de conta iniciada dentro do app.
- [ ] Usar apenas TestFlight enquanto o projeto estiver em validação; não submeter à revisão pública sem ordem.

## 9. Provedor de SMS/OTP

### Estado

- Provedor escolhido: **não**.
- Conta/contrato: **ausente**.
- Número/serviço Verify: **ausente**.
- Cobertura e preço Brasil: **não avaliados contratualmente**.

### Critérios de seleção

- Entrega transacional no Brasil, suporte a E.164 e relatórios de status.
- API específica de verificação, com OTP gerenciado e proteção contra pumping.
- DPA/LGPD, região/retenção, suboperadores e exportação/eliminação de dados.
- Limites de gasto, alertas, bloqueio geográfico, SLA e suporte.
- Números de teste/sandbox que não enviem SMS real.
- Portabilidade do adaptador: `startVerification` e `checkVerification` independentes do fornecedor.

### Configuração manual obrigatória

- [ ] Comparar pelo menos dois fornecedores na data da contratação.
- [ ] Aprovar orçamento por verificação, piso/teto mensal e responsável financeiro.
- [ ] Criar projeto exclusivo KA Bijoux.
- [ ] Ativar Fraud Guard/equivalente, geo permissions Brasil e limites de velocidade.
- [ ] Criar serviço Verify e credenciais de menor privilégio.
- [ ] Inserir secrets apenas em Vercel Production; Preview/Development usam sandbox/mocks.
- [ ] Configurar alertas de custo, falha, volume anormal e destino inválido.
- [ ] Documentar retenção e base legal/consentimento.

### Política inicial proposta

- OTP de 6 dígitos, TTL 5 minutos, uso único.
- Reenvio após 60 segundos; no máximo 3 envios por 15 minutos e 5 por dia por telefone, sujeito a ajuste por métricas.
- No máximo 5 tentativas por desafio.
- Limites combinados por IP, telefone hash, dispositivo e ASN/risco.
- Resposta sem enumeração; telefone mascarado na UI.
- Telefone não substitui step-up para alteração de dados críticos em caso de risco/SIM swap.

## 10. EAS / Expo

### Estado

- Owner `ka-bijoux`, slug `ka-bijoux` e project ID local: **confirmados**.
- Android package/iOS bundle: `com.kabijoux.app`.
- Nova consulta `eas whoami`: **inconclusiva por timeout**.
- Credenciais Android: **existentes em auditoria anterior**.
- Credenciais iOS: **não confirmadas/ausentes em auditoria TestFlight anterior**.

### Configuração futura

- [ ] Reautenticar/confirmar acesso EAS antes de qualquer build.
- [ ] Adicionar plugins nativos oficiais somente quando o provedor entrar na fase correspondente.
- [ ] Guardar somente IDs públicos apropriados em configuração do app.
- [ ] Adicionar associated domains/universal links e entitlement Apple quando aprovados.
- [ ] Configurar Android intent/app links seguros; não depender de callback OAuth interceptável.
- [ ] Fazer varredura do artefato para secrets e conteúdo adulto.
- [ ] Build interna por provedor; nenhuma publicação automática.

## 11. Inventário de credenciais faltantes — nomes/conceitos, sem valores

### Google

- Web Client ID.
- Android Client ID.
- iOS Client ID.
- Client secret apenas para fluxo confidencial server-side, se aplicável.
- SHA-1/SHA-256 de todas as assinaturas relevantes.

### Apple

- Apple Team ID.
- Apple Key ID.
- Services ID/Client ID web.
- App ID `com.kabijoux.app` com capability.
- Chave privada Sign in with Apple e processo de rotação.
- Certificado/profile para build iOS.

### Meta

- Key hashes Android e configuração iOS.

### SMS

- Identificador da conta/projeto.
- Token server-side de menor privilégio.
- ID do serviço Verify.
- Configuração de sandbox/testes.

### Sessão KA

- Par de chaves de assinatura e Key ID.
- Pepper para hash de refresh/contact lookup.
- Issuer, audience e TTLs aprovados.

## 12. Critérios para liberar cada botão

Um método só pode ficar visível quando todos forem verdadeiros:

- credenciais do ambiente estão presentes;
- painel externo está em modo adequado para testadores/produção;
- callback/fingerprint/bundle/package conferidos;
- backend valida a prova e emite sessão KA;
- vínculo e conflito de conta têm testes;
- logout/revogação funcionam;
- métricas e alertas existem;
- política/termos e exclusão de conta estão compatíveis;
- teste real em plataforma correspondente foi aprovado;
- rollback por feature flag foi ensaiado.

## 13. Resultado

- Google: **BLOCKED para ativação; configuração externa ausente**.
- Apple: **BLOCKED para ativação; conta/Team/capability/credenciais não confirmados**.
- Telefone: **BLOCKED para ativação; provedor e orçamento não escolhidos**.
- Fundação backend: **READY_FOR_PHASE_1**, mediante backup e migrations aditivas.
- Publicação: **NÃO AUTORIZADA**.
