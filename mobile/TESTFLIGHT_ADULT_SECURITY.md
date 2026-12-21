<!-- CURRENT_AUTHORIZED_RELEASE_START -->
## Estado vigente — operações autorizadas em 11/12/2026

Esta seção prevalece sobre os registros históricos abaixo. O responsável autorizou os quatro itens de `next-release-approval.html`, incluindo os manifestos imutáveis de 124 origens e 168 produtos/10 categorias. A geração e o envio ao TestFlight interno continuam condicionados ao preflight completo aprovado; nenhuma publicação na App Store está autorizada.

- Backend publicado: `dpl_CuksMtAU9tA9hhcLXxB1hEL7bCS3`, revisão `shared-media-subcategory-v1`. Overrides de deploy `ADULT_CATALOG_ENABLED=false` e `ADULT_MEDIA_PRIVATE_READY=false`. Validação remota inicial: 602 verificações aprovadas, 244 caminhos web restritos negados; banner e catálogo geral preservados.
- Storage: 124 originais públicos retirados após comprovar 69 novas cópias privadas e 21 conteúdos privados existentes; 620 verificações de URLs antigas aprovadas, zero respostas públicas. Dados comerciais e demais objetos preservados.
- A conferência corrigiu uma dependência omitida pelo inventário anterior: o produto geral inativo FAIXA BRASIL usava fotografia de gel íntimo (item visual256). O objeto já pertence à lista autorizada; não houve ampliação da exclusão. A associação foi comprovada incorreta, o produto permanece intacto e o arquivo já integra a quarentena publicada. Suplemento: `../artifacts/adult-media/authorized-124-dependency-correction.json`.
- APP_STORE: 168 produtos gerais e10 categorias aprovados transacionalmente na lista autorizada. Oito pendências comerciais,198 produtos restritos e324 gerais inativos não receberam aprovação.
- Apple: rascunho1.1.4 criado sem submissão à revisão pública, override18+ confirmado e conteúdo de avaliações de clientes declarado. Nenhuma comprovação etária foi inventada. Assinatura validada e build50 conferido antes da geração. APNs: chave vinculada confirmada no EAS; entrega em dispositivo ainda não testada.
- Entrega iOS: build EAS c106d90e-11ac-47e5-ab2e-5a1504012bff, versão 1.1.4 (50), estado FINISHED; submissão 3c697c71-fcfe-4011-a8b1-29f6125700a9: FINISHED. Processamento Apple VALID e acesso do grupo interno Team (Expo) confirmados. Nenhuma submissão à revisão pública da App Store foi feita.
- Correção da geração: o comando agora fornece ao resolvedor real do Expo o ambiente validado pelo preflight. A primeira tentativa, com metadados1.1.3 (49), foi cancelada antes de qualquer submissão; três testes de regressão verificam a resolução efetiva1.1.4 (50), APP_STORE e OTA desativado. A chave APNs foi copiada para diretório protegido fora do Git, preservando o original e todas as outras credenciais.
- Validação final: 14/14 controles remotos aprovados;580 endpoints,236 negações de mídia privada,204 fotografias gerais preservadas,164 detalhes de produtos iOS,9 variações e512 opções vinculadas. Testes locais: 976 aprovados, 0 falhas, 3 ignorados. A compra real e a execução no iPhone ainda não foram feitas.
- Empacotamento: corrigida a regra que excluía também o necessário mobile/app.json. A verificação da árvore original incluiu267 arquivos/24MB e60 imagens nativas sem correspondência restrita. O EAS padrão faz uma cópia temporária; o comando local `node scripts/build-ios-without-project-copy.cjs`, a partir de mobile/, mantém o preflight integral e `--freeze-credentials`, usando compactação direta sem clone/cópia do projeto. Artefatos privados, arquivos de credenciais e chaves privadas ficam excluídos. Esse comando só inicia o build quando todas as verificações passarem.
- Não foram executadas migrations, alterados checksums, preços, estoque, clientes, pedidos ou histórico financeiro. A área adulta continua fechada. Nenhum teste de compra real/cobrança foi criado; testes funcionais no iPhone dependem do build.

Evidências atuais: `data/authorized-release-tests.json`, `data/current-backend-published-validation.json`, `data/current-authorized-media-124.json` e `data/current-authorized-app-store.json` quando concluídos; detalhes privados e recibos em `../artifacts/adult-media/authorized-release-operations.jsonl`. Os arquivos de aprovação originais não foram regravados.
<!-- CURRENT_AUTHORIZED_RELEASE_END -->

# TestFlight na infraestrutura atual — orientação vigente

**A estratégia foi alterada pelo usuário: este perfil utiliza o projeto atual, sem staging separado.** A configuração foi executada localmente e comparada com as variáveis reais do EAS `production`. `testflight-adult-security` mantém APP_STORE, canal próprio e OTA desativado, com API/site/Supabase atuais explícitos. O procedimento vigente, backup verificado, migration direcionada, evidências e comandos estão em [CURRENT_TESTFLIGHT_RELEASE.md](../backend/CURRENT_TESTFLIGHT_RELEASE.md).

**Atualização vigente:** a migration +18 foi aplicada sob autorização condicional, após backup fresco, restauração transacional real de 46 tabelas no PostgreSQL local existente, 39 conferências financeiras e revisão das dependências. As seis migrations antigas não foram executadas; o histórico/checksum financeiro e os dados comerciais foram preservados. O backend ainda não foi publicado e o Storage não foi alterado. O preflight completo continua bloqueado por readiness HTTP 404, com assinatura e disponibilidade de 1.1.4 (50) confirmadas novamente.

Entrada iOS local `Sex Shop +18` agora abre a tela nativa `app/acesso-18.tsx`, com apresentação neutra e consulta autenticada de status. Ela não disponibiliza catálogo ou imagens e não redireciona para o site adulto; mesmo uma conta verificada não ganha liberação automática. O banner web mantém o comportamento existente. `app-store-review/age-rating-draft.json` contém somente a proposta local de classificação 18 e os itens de revisão, sem atualização na Apple. Declared Age Range ainda não foi integrado ao Expo SDK 54; não usar DOB, CPF, booleanos locais ou sinais Apple do cliente como aprovação no backend. O SDK/entitlement e o fluxo nativo real exigem uma etapa própria de validação.

Validação mais recente: **873 testes aprovados, zero falhas e três ignorados**, TypeScript backend/mobile e lint mobile sem erros; testes mobile de comércio, autenticação, privacidade, masonry e push passaram. Não houve execução em iPhone, geração/submissão de build ou atualização OTA. Os números antigos abaixo são históricos.

O preflight completo ainda bloqueia o build: backend publicado sem as rotas novas e catálogo/imagem adulta ainda públicos. **O bloqueio Apple foi resolvido:** o auditor reutiliza em memória a chave já vinculada ao app no EAS; nenhuma chave privada foi gravada ou exibida. A Apple confirmou assinatura ativa correspondente ao EAS, Apple Sign In/APNs e disponibilidade de **1.1.4 (50)**: 44 builds inspecionados, maior número 49. A ausência da `.p8` local não bloqueia mais esta máquina autenticada no EAS. Não executar implantação, SQL, alterações de Storage, aprovações ou build/envio sem as respectivas autorizações.

Use `npm run test:testflight-security -- --env-file .env.local` na pasta mobile. O modo `--config-only` já passou com os valores reais; não libera build por si só. Os arquivos antigos de staging e o histórico abaixo foram preservados, mas **as exigências de criar/separar infraestrutura e usar preview descritas abaixo foram substituídas e não devem ser executadas para este perfil**.

Validação final desta estratégia: **845 testes aprovados, zero falhas e três ignorados**; TypeScript backend/mobile e Prisma aprovados; lint mobile com zero erros e 56 avisos anteriores. O preflight verifica também as origens Supabase das mídias restritas, não apenas o proxy do site. A chave APNs não aparece vinculada à credencial iOS no EAS; a entrega push ainda precisa de validação/configuração autorizada, independentemente da assinatura já confirmada.

# Histórico da preparação anterior — staging (substituído)

**Status: código preparado localmente; build de homologação ainda bloqueado por ambiente e validações Apple. Nenhum build ou envio foi iniciado.**

Continuação técnica executada: configuração local com segredos novos, bootstrap SQL exclusivo, seed sintético, executor sem herança dotenv, readiness HTTP e preflight completo estão em [procedimento de staging](../backend/prisma/staging/README.md). Validação atual: **813 aprovados, zero falhas e três ignorados**. Os gates completos agora consultam EAS/staging/Apple em modo somente leitura, em vez de permanecerem fixos como verificações manuais. Os serviços externos e o arquivo Apple continuam pendentes; nenhuma alteração remota foi realizada.

## Evidências e pendências reais

| Item | Resultado |
| --- | --- |
| Expo/EAS | SDK 54; EAS CLI instalado 20.5.1; projeto oficial `@ka-bijoux/ka-bijoux`, `0d5ab81a-3a19-47f3-96e6-90d8e2767e93`; conta autenticada com papel Owner na organização |
| Perfil | `testflight-adult-security`, distribuição store, ambiente preview, canal próprio; `APP_STORE`, homologation, OTA desativado, dotenv automático desativado |
| Identidade | `com.kabijoux.app`; App Store Connect `6798015933`; suporte a iPad e Sign in with Apple preservados |
| Versão candidata | **1.1.4 (50), ainda NÃO confirmada como disponível na Apple**. App base/produção preservado em 1.1.3 (49) |
| Histórico EAS | Consulta somente leitura retornou 8 builds iOS; mais recente no EAS: 1.0.1 (14), 23/09/2026. Não abrange os builds posteriores de outros serviços, como Codemagic |
| Assinatura cadastrada no EAS | Certificado válido de 05/08/2026 a 05/08/2027; perfil APP_STORE marcado active, expiração 05/08/2027. São metadados do EAS, não confirmação atual de revogação/capacidades na Apple |
| Chave de submissão EAS | Cadastrada com papel APP_MANAGER; equipe `YF8JRZUL75`. Não foi usada para enviar nada. A credencial de app tem appleTeam/pushKey ausentes no retorno consultado: validar entitlements Apple Sign In e APNs antes do build |
| Consulta direta Apple | Bloqueada: `KA_BIJOUX_ASC_P8_PATH` aponta para arquivo inexistente. KEY_ID/ISSUER_ID existem no ambiente. Não foram geradas chaves substitutas |
| Ambiente EAS preview | **Usa URLs de produção** para API/site/Supabase, com variáveis compartilhadas entre production/preview/development. Não foi modificado. A resolução do app de homologação rejeita esses valores |
| Homologação | Templates e validadores locais criados; infraestrutura isolada, schema migrado, autenticação, catálogo Apple e sandbox ainda não configurados/validados |
| Armazenamento | C: com aproximadamente 5,3 GiB livres. Sem clone, worktree, cópia do projeto, exportação Metro ou build pesado. Instalação substituiu somente um pacote existente (FlashList; cerca de 1,1 MB descompactado) |

Não se deve iniciar o build com o preview atual. Após autorização separada, separar os valores de preview dos de production, preservando a atribuição/valor de produção. Alternativamente, um ambiente EAS customizado depende do plano e de ajuste explícito no perfil/validador. Não presumir que uma URL de preview ou alias significa banco isolado.

## Correções locais nesta preparação

- `scripts/homologation-config.cjs`, `app.config.js`, `scripts/testflight-security-preflight.cjs`: validação comum de origens, rejeição de produção, userinfo, portas de entrada locais, caminhos/query/hash e placeholders; chaves públicas Supabase, rejeitando chave secreta/service-role e JWT de outro projeto. Isso não substitui confirmação da propriedade de uma chave opaca nem da infraestrutura que responde à URL.
- `eas.json`, `package.json`: dotenv automático desligado para este perfil; preflight no hook EAS pre-install. O hook é somente uma checagem de configuração, nunca uma aprovação automática para publicação.
- `lib/distribution.ts`, `app/(tabs)/index.tsx`: iOS não lê/grava o catálogo persistido da home, evitando reaproveitar resultados do canal anterior após atualizar o app. Android mantém o comportamento existente. Estado já renderizado e caches nativos de imagens gerais precisam ser observados nos testes de dispositivo; não há revogação remota instantânea de pixels já exibidos.
- `../backend/app/api/mobile/home/route.ts`: APP_STORE usa a apresentação geral definida no código, sem imagens/áudio personalizados pelo CMS web sem revisão. As apresentações web/Play e o banner web Sex Shop foram preservados. Os 19 caminhos móveis de catálogo/comércio têm equivalentes `/api/app-store`.
- `scripts/check-apple-testflight.cjs`: consulta Apple somente com GET, pagina todo o histórico permitido, confere bundle e detecta colisão/número antigo, inclusive builds enviados fora do EAS. Não cria credenciais ou submissões. Não imprime JWT/chave privada.
- `.env.homologation.example`, `../backend/homologation.env.example`, `../backend/scripts/check-homologation.cjs`, `../.gitignore`: preparação local de ambiente separado, sem valores operacionais. Backend exige banco Supabase do projeto staging, SSL, Asaas sandbox, Sex Shop fechado e ausência de credenciais operacionais Bling/Meta/email neste primeiro estágio.
- `app.json`: corrigidos textos de finalidade de câmera/fotos que continham `?` no lugar de letras acentuadas.
- `eslint.config.js`, `.easignore`: contexto Node para arquivos CJS; saídas locais dist-* fora do lint/pacote EAS. Nenhum artefato existente removido.
- `package.json`, `package-lock.json`, `scripts/validate-masonry.cjs`: FlashList alinhado de 2.3.3 para **2.0.2**, recomendado pelo SDK instalado. O teste compara com o contrato do SDK e continua verificando masonry, fotos integrais, favoritos e carrinho. As demais dependências não foram atualizadas.
- Testes adicionados/ampliados: `../backend/tests/testflight-security.test.ts`, `app-store-distribution.test.ts`, `app-store-home-route.test.ts`. Incluem composição real do handler da home com banco sintético, canais concorrentes, cabeçalhos falsificados, cache, origens inseguras, configuração Expo e colisões Apple.

O checkout já tinha alterações de outras tarefas além das 57 mencionadas. Nenhuma limpeza, reset, commit ou sobrescrita de trabalho anterior foi feita. Não houve mudanças em produtos, preços, estoques, clientes ou serviços externos.

## Preparar o ambiente após autorização externa

1. Provisionar backend web/API e projeto Supabase exclusivos de homologação, com dados sintéticos e segredos novos. Não copiar banco/clientes/tokens de produção. Usar os templates, salvando valores reais somente em `.env.homologation.local` ignorado pelo Git ou no gerenciador do ambiente autorizado.
2. Validar offline com `node backend/scripts/check-homologation.cjs --env-file backend/.env.homologation.local`, executado da raiz. O script apenas lê o arquivo: não aplica SQL e não contata integrações.
3. Após aprovação da infraestrutura, aplicar migrations revisadas **somente no banco staging**, implantar o backend correspondente e revisar individualmente produtos/categorias gerais para APP_STORE. A nova API depende desse schema. Um catálogo vazio é o resultado esperado antes dessas revisões; não aprovar em lote nem copiar aprovações Play.
4. Configurar Supabase Auth/redirects OAuth, Apple Sign In para a equipe/bundle corretos, armazenamento de perfil e APNs de homologação. Verificar que web/API e autenticação usam o mesmo projeto isolado.
5. Configurar Asaas sandbox e frete sandbox; não usar pagamentos ou webhooks reais. As integrações comerciais permanecem no código. Para testar Bling, autorizar uma empresa/conta de teste separada e revisar cron/sincronização; o template inicial deixa credenciais Bling ausentes para impedir sincronização acidental. O validador inicial deve continuar sem credenciais operacionais — um ensaio Bling conectado exige seu próprio ambiente revisado.
6. Manter `ADULT_CATALOG_ENABLED=false` e `ADULT_MEDIA_PRIVATE_READY=false`. O app iOS inicial não precisa abrir Sex Shop. A abertura real da web ainda depende de fornecedor contratado, callback homologado e migração privada/revogação dos URLs de mídia existentes. Não existe fornecedor contratado/adaptador nativo certificado nesta entrega e nenhuma maioridade foi aprovada de verdade.
7. Corrigir a configuração EAS preview **sem modificar produção**. Preencher as três URLs HTTPS e a chave pública do projeto Supabase staging. Validar esse mesmo conjunto no computador e no EAS; não depender do `.env.local` atual, que contém configuração de produção.
8. Restaurar a chave `.p8` autorizada fora do repositório ou fornecer outra credencial de leitura autorizada. Validar acesso à Apple, associação Apple Developer, acordos, certificados, perfil com Apple Sign In/APNs e número disponível. Se o histórico superar 50, ajustar apenas `KA_IOS_HOMOLOGATION_BUILD_NUMBER` no perfil de segurança, repetir o auditor e a resolução Expo; não alterar app.json de produção para essa finalidade.

## Verificações executadas e limites

- Suíte completa do backend: **799 testes aprovados, zero falhas, três ignorados** (97 arquivos aprovados, um ignorado), incluindo controles +18, callbacks/expiração/revogação, carrinho/checkout, Bling e Asaas com dependências simuladas. Resultado final no arquivo `../backend/data/testflight-preparation-tests.json`.
- TypeScript do backend e mobile aprovado; schema Prisma válido, sem aplicar migrations.
- Testes locais de autenticação/Apple, Google (26), comércio (32), privacidade/permissões (28), CPF (13), push (10) e masonry aprovados. São testes locais de contratos/fluxos, não uma instalação iOS.
- Lint mobile sem erros; existem 56 avisos anteriores, principalmente tipos, imports e dependências de hooks. Não houve limpeza ampla desses arquivos.
- `expo install --check` passou após alinhar FlashList. Resolução `expo config --type prebuild` passou com dados **sintéticos**, identificados como teste de configuração: 1.1.4 (50), APP_STORE, OTA false e canal testflight-adult-security. Nenhuma conectividade staging foi certificada por esse teste.
- Preflight real retorna código 2/PENDING corretamente: faltam URLs/chave staging e validações manuais. Checagem Apple retorna código 2 porque a chave local está ausente. Esses bloqueios não foram convertidos em sucesso artificial.
- Windows sem Xcode: nenhum archive/IPA, simulador, iPhone ou TestFlight foi executado. Não foi feito build Next/Metro pesado, nem conexão ao banco, fornecedor de idade, Storage, Asaas ou Bling reais.

Antes da distribuição, testar em iPhone/iPad: inicialização, autenticação Apple/Google/email, troca de conta/logout, links, catálogo/busca/favoritos, carrinho/pagamentos sandbox, perfil/permissões e notificações. Confirmar 404/bloqueio por ID/slug adulto, imagens restritas, ausência de entrada para catálogo incompatível e nenhuma recuperação do catálogo antigo offline. Exercitar a verificação real de idade na web staging somente com fornecedor e processo autorizados, sem manipular evidências de contas.

## Comandos para a próxima versão — NÃO executados

Na raiz, depois de preencher o arquivo exclusivo e configurar o staging autorizado:

```powershell
node backend/scripts/check-homologation.cjs --env-file backend/.env.homologation.local
Set-Location 'C:\projeto\KA Bijoux\mobile'
npm run test:testflight-security -- --env-file .env.homologation.local --config-only
npm run test:testflight-apple
```

`--config-only` aprova apenas a configuração local. O preflight completo compara o arquivo com o EAS preview e consulta a readiness autenticada e a Apple; exige evidência de callback sandbox e bloqueia quando faltam credenciais/dependências. Nenhuma variável `...APPROVED=true` certifica esses gates ou substitui teste em aparelho.

**Somente após resolver os bloqueios e autorizar a criação do build remoto**:

```powershell
eas build --platform ios --profile testflight-adult-security --non-interactive --freeze-credentials
```

Esse comando cria um build remoto e faz upload do código ao EAS; não foi executado. Não usar `--auto-submit`, tags de release ou o workflow Codemagic de produção para esta homologação. `--freeze-credentials` impede alteração automática das credenciais existentes; se estiverem inválidas/incompletas, corrigir sob autorização própria.

**Somente com outra autorização para upload ao App Store Connect/TestFlight**, substituir o ID pelo UUID exato retornado pelo build autorizado:

```powershell
eas submit --platform ios --profile testflight-adult-security --id <UUID_DO_BUILD_IOS_VALIDADO> --non-interactive
```

Usar o ID exato evita escolher um build de produção com `--latest`. O envio disponibiliza o binário para processamento no App Store Connect/TestFlight, podendo alcançar grupos internos automáticos já configurados. Não equivale a aprovação/publicação na App Store. Contato beta, grupos, notas e eventual Beta App Review também requerem revisão e autorização; não foram alterados.

## Apple: conteúdo, classificação e privacidade

APP_STORE permanece fechado por padrão: produto e categoria precisam de revisão Apple independente, classificação permitida e política aprovada. +18 não autoriza conteúdo sexual explícito no app. Não há desbloqueio remoto, WebView/Safari para acesso ao Sex Shop ou comportamento exclusivo para revisores. [Diretriz Apple 1.1.4](https://developer.apple.com/app-store/review/guidelines/).

A classificação etária é calculada pelas respostas verdadeiras no questionário do App Store Connect, conforme o catálogo efetivamente revisado; não foi inventado um número nem alterada a classificação existente. Preparar também App Privacy, conta de revisão, exclusão de conta e capturas apenas do catálogo permitido. [Classificações Apple](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions).

Referências operacionais: [ambientes Expo](https://docs.expo.dev/eas/environment-variables/), [versões/builds](https://docs.expo.dev/build-reference/app-versions/), [envio iOS](https://docs.expo.dev/submit/ios/). Plano Apple Developer, capacidade/plano EAS, infraestrutura Supabase/hosting staging e fornecedor de verificação etária podem ter custos externos; nenhuma contratação foi realizada.

Nenhuma worktree foi criada ou removida nesta preparação. Registros antigos citados em `../backend/ADULT_ACCESS_RELEASE.md` foram preservados; não se recomenda remoção sem a auditoria exigida pelo AGENTS.md.
## Estado vigente em 11/12/2026 — não gerar build com o preflight reprovado

A implementação local foi ampliada sem redesenhar a loja: filtro de mídia antes do cache nativo, bloqueio de URLs conhecidas/transformadas, aprovação de subcategoria até o pagamento, revisão compilada obrigatória do backend e validação real de APNs/classificação no preflight. Perfil `testflight-adult-security`, bundle `com.kabijoux.app`, versão **1.1.4 (50)** e OTA desativado foram preservados.

Validação final: **962 testes aprovados, zero falhas, três ignorados; TypeScript backend/mobile aprovado**. Contratos locais de comércio, autenticação, push e privacidade passaram. O preflight remoto continua reprovado pelos bloqueios reais descritos abaixo; testes locais não equivalem a instalação e compra em iPhone.

As listas finais estão em `../artifacts/adult-media/final-public-retirement-request.html` (124 objetos do Supabase, 69 cópias novas/21 conteúdos existentes a verificar) e `../artifacts/adult-media/app-store-reviewed-selection-request.html` (168 produtos gerais/10 categorias propostos; 8 itens pendentes). Existem também 91 cópias web públicas a fechar pelo deploy preparado. Nenhuma dessas operações remotas foi executada nesta continuação. A área adulta permanece fechada.

O backend atual já tem a migration +18 e o deploy anterior; a readiness responde **503 pelo catálogo APP_STORE sem aprovações**. Não repetir migration nem executar as seis históricas. O novo backend corrigido exige deploy específico. Apple confirma assinatura e número disponível; falta chave APNs vinculada no EAS e a configuração pretendida de 18+ (atual 9+ global/12 Brasil). A chave ASC existente do EAS funciona sem `.p8` local.

Depois das autorizações reunidas e da validação remota completa, no repositório original:

```powershell
Set-Location -LiteralPath 'C:\projeto\KA Bijoux\mobile'
node scripts/testflight-security-preflight.cjs --env-file .env.local
if ($LASTEXITCODE -ne 0) { throw 'Build bloqueado pelo preflight.' }
eas build --platform ios --profile testflight-adult-security --non-interactive --freeze-credentials
```

Somente após o build correto terminar, inspecionar o resultado e enviar o UUID exato:

```powershell
eas submit --platform ios --profile testflight-adult-security --id '<UUID_DO_BUILD_VALIDADO>' --non-interactive
```

A solicitação atual autoriza gerar/enviar **internamente depois de resolver os bloqueios**; não pede nova aprovação redundante para esse mesmo envio. Isso não autoriza App Review ou publicação na App Store. Confirmar processamento e grupo interno no App Store Connect; não usar `--latest` ou distribuição externa automática. Testes reais no iPhone, login Apple/Google, seleção de cores, compra e entrega push ainda precisam de execução com conta/dispositivo autorizado, sem inventar evidência etária ou criar cobrança não aprovada.

Resultados operacionais completos e evidências: [CURRENT_TESTFLIGHT_RELEASE.md](../backend/CURRENT_TESTFLIGHT_RELEASE.md). Os números, ambiente de staging e exigências de aprovação abaixo são históricos e não substituem esta seção.

---

