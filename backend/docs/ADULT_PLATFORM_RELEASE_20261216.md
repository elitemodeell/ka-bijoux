# KA Bijoux — liberação comercial por plataforma — 16/12/2026

Oito era a seleção interna anterior, não uma exigência nem uma aprovação individual da Apple. A seleção foi ampliada por decisões documentadas em cada produto. Não existe quota de produtos publicados.

## Resultado efetivo

Vitrine web protegida: https://kabijoux.com.br/categoria/sex-shop. Correção de código publicada em dpl_ttDXbgTGJVjutdzVTYcxL3QxGffN A build iOS 1.1.4 (59) consulta esse catálogo no backend; não exige nova build para ampliar produtos elegíveis.

| Canal | Cadastros aptos | Com estoque | Limite real |
|---|---:|---:|---|
| WEB_FULL | 187 | 90 | Sem quota de quantidade; autorização e estoque atuais por produto |
| APP_STORE | 136 | 67 | Sem quota de quantidade; autorização e estoque atuais por produto |
| GOOGLE_PLAY | 22 | 15 | API preparada; atualização do cliente Android e credencial Play pendentes |

Dos 286 registros, 127 têm saldo positivo confirmado no Bling, 126 saldo não positivo e 33 não têm saldo confiável confirmado. 253 consultas de SKU/saldo único; um SKU duplicado adicional foi identificado. Saldo negativo não foi transformado em estoque disponível. 99 cadastros permanecem comercialmente retidos.

208 galerias e sete rascunhos da Caneta foram preservados. Há 207 produtos com galeria identificada e 187 com galeria autorizada comercialmente. Aprovação fotográfica não valida identidade de variante, saldo nem regularidade sanitária. Nenhuma fotografia foi substituída nesta rodada.

## Origem e autoria das limitações

- Migration backend/prisma/migrations/20260728170000_google_play_distribution_channels/migration.sql: excluiu a categoria inteira e marcou ETAPA5B_REVISED_AUDIT/ETAPA5B_POLICY_AUDIT. Git: commit 0520cdd, autor registrado KA Bijoux, 24/09/2026. O autor Git identifica a conta do commit; não comprova quem redigiu cada linha. Não é documento da Google.
- Seleção inicial de dois: backend/scripts/release-reviewed-ios-hygiene.cjs, commit 597c396, conta Git elitemodeell, 15/12/2026. Script histórico, não filtro de autorização do catálogo atual.
- Seleção de oito: introduzida pelo Codex na implementação anterior, backend/scripts/prepare-adult-commercial-publication.cjs (IOS = new Set(...)) e release-neutral-ios-commercial-products.cjs (assert count=8), commit eb5977a, conta Git elitemodeell, 15/12/2026. Era uma avaliação interna conservadora; não havia instrução oficial da Apple fixando oito. A seleção fixa foi substituída pela avaliação documentada dos registros.
- Os 22 SKUs em adultReviewSkus, em backend/lib/adult-commercial.ts, são uma referência histórica do lote, não uma lista autorizadora. adultReviewWhere consulta a categoria inteira. Limites de 20/22 por requisição são lotes de conciliação/transação; a listagem usa paginação, sem limitar o total comercial.
- O Android também permanecia fechado por orientação anterior de preservar aquela distribuição. A instrução atual substituiu essa decisão preventiva para produtos compatíveis de cuidado pessoal, sem liberar acessórios sexuais proibidos pelo Google Play.

Dos 75 produtos anteriormente disponíveis na web e ausentes no iOS, 54 foram liberados nesta rodada. Os outros 21 continuam retidos por apresentação ou documentação específica, detalhada por SKU. As correções comerciais acrescentaram outros cinco itens com estoque ao iOS, totalizando 67.

## Regras e campos atuais

| Função/arquivo | Regra concreta |
|---|---|
| lib/distribution-context.ts | Canal definido pela rota, sessão autenticada e prova Didit vigente; header apenas solicita conferência. Sem lista de e-mails. |
| lib/google-play-distribution.ts | Produto, categoria e subcategoria precisam permitir o canal atual; não aceita aprovação iOS como autorização Android. |
| lib/native-adult-page.ts | Filtra canal, publicação, revisão, preço, estoque, prova ERP e foto aprovada ANTES de paginar. Uma SQL por página, sem lista fixa de SKUs. |
| lib/native-private-thumbnail.ts / native-adult-media-route.ts | Reconfere autorização do produto e da imagem em cada acesso, inclusive antes de usar cache de bytes. |
| lib/adult-storefront.ts / adult-access.ts | WEB_FULL, comercialmente aprovado, estoque/preço válidos e maioridade comprovada. Restrição nativa não fecha a web. |
| app/api/admin/app-store-distribution/route.ts | Decisão administrativa individual por APP_STORE/GOOGLE_PLAY, com evidência atual; não exige aprovação individual da Apple. |
| products / categories | active, publicationStatus, policyReviewStatus, contentClassification, distributionChannels, appStoreStatus, playStoreStatus, mais categoria/subcategoria. |
| ka_catalog_private.commercial_holds | Motivo de retenção com identidade e histórico de resolução. Treze retenções obsoletas foram efetivamente resolvidas por nova prova. |
| ka_catalog_private.photo_publication_approvals / variation_photo_approvals | Origem, identidade, hashes e fotos privadas autorizadas. Não abre o bucket nem publica histórico reprovado. |
| age_verifications / adult_web_sessions | Sessão, validade, expiração e revogação da prova. Nenhuma mudança no Didit. |

Também foi corrigida a apresentação do painel: avisos históricos por SKU deixam de funcionar como pendência perpétua após a galeria ser comprovada. A leitura do painel considera retirada/local, como já fazia a decisão comercial, sem inventar medidas para frete nacional.

## Políticas e evidência oficial

- [Apple 1.1.4](https://developer.apple.com/app-store/review/guidelines/#objectionable-content): conteúdo sexual explícito/anatomia/atividade, não uma proibição genérica de todos os produtos de bem-estar íntimo. A avaliação por SKU abaixo é interna e justificada, não decisão individual da Apple. A finalidade e a apresentação reais permanecem visíveis aos usuários e revisores; não há liberação escondida por e-mail ou por identificação de revisor.
- [Apple 2.3.1 e 2.3.6](https://developer.apple.com/app-store/review/guidelines/): funcionalidade e classificação devem ser informadas honestamente. Idade 18+ não torna conteúdo proibido permitido. [3.1.3(e)](https://developer.apple.com/app-store/review/guidelines/): compras de bens físicos usam pagamento externo ao IAP.
- [Google Play — conteúdo sexual](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR): proíbe conteúdo/serviço para satisfação sexual e acessórios sexuais. Cuidado pessoal neutro foi avaliado separadamente; a categoria comercial local não basta para condenar um sabonete.
- App Store Connect consultado oficialmente: seis versões e cinco submissões concluídas; 1.1.4 em PREPARE_FOR_SUBMISSION, maior build 59, classificação 18+ configurada. Nenhuma rejeição individual por SKU foi retornada nas respostas inspecionadas. A API consultada não cobre toda a correspondência da Central de Resolução. Não se afirma que a ausência de rejeição equivale a aprovação.
- O relatório histórico IOS_ADULT_AUTHORIZATION_GAP_20261215.md registrava ITMS-90725, aviso de SDK, sem rejeição por catálogo. Não se acessou outra caixa/conta nesta rodada. Google Play Console não foi auditado por falta de credencial; não existe rejeição específica recuperada para atribuir ao Google.
- [Anvisa — RE 703/2026](https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2026/anvisa-determina-a-apreensao-de-167-geis-intimos-para-massagem): a medida alcança 167 produtos de Marcos Marciano Wagner EPP. As 21 correspondências nominais locais continuam como documentação pendente de fabricante/CNPJ, composição, identificação e regularidade; não são 21 interdições individuais comprovadas. Marca/nome parecidos não comprovam fabricante igual. O Bling desses cadastros está sem marca/EAN/descrição complementar suficientes para resolver essa identidade.

## Validação e limites

1324 testes aprovados, 0 falhas; 7 testes de integração com banco, Storage e OAuth oficial. Paginação retornou todos os 90 produtos web e 67 iOS. Consulta Android retornou somente 15 produtos de cuidado pessoal independentes. Foram conferidas revogação antes de cache, fotos autorizadas, negação de fotos históricas não aprovadas e produtos de canal incompatível.

A fronteira de autenticação desses testes positivos é controlada localmente; banco/ERP/Storage são reais. Não foi criada prova de idade em produção, impersonado cliente, gerado pedido ou cobrado pagamento. A navegação em aparelho físico e uma compra real com uma conta do cliente não foram executadas; não são declaradas concluídas. A prévia privada usa os cartões reais e FlashList, com fotografias reais, em 320/390/430 px; não substitui o iPhone.

Comparação SQL da versão publicada e da atual no mesmo conjunto de 67 produtos: 12 itens por página, 11.207 bytes e uma SQL nas duas; tempos e planos registrados em adult-platform-query-benchmark.json. Mantidos FlashList, expo-image, autorização por requisição, cache privado e paginação da build59. Não houve instalação de dependências, projeto, clone ou worktree novo.

## Pendência Android

A API por produto está preparada. O cliente Android antigo não chama o endpoint protegido nem abre esse fluxo; seu código foi corrigido localmente. Não foi publicado um binário Android. O perfil existente mobile/eas.json aponta para mobile/google-service-account.json, ausente, e não foi localizada outra chave de serviço no repositório oficial. Não foi criada conta/integração substituta, não houve envio à Play nem alegação de teste nativo concluído. O nome Cuidados íntimos descreve o subconjunto real servido a todos os clientes/revisores Android; não é um desvio para acessar itens sexuais de outro canal.

## Todos os registros: decisão e impedimento individual

Estoque abaixo é saldo confirmado na consulta atual do Bling; “não confirmado” não significa zero. O produto pode estar aprovado para um canal e indisponível por estoque. Galeria validada e galeria autorizada comercialmente são indicadas separadamente.

## TestFlight confirmado

Build 1.1.4 (59): VALID / IN_BETA_TESTING. Notas internas atualizadas e relidas no App Store Connect, declarando a seleção ampliada, Didit, diferenças de canal e ausência de catálogo escondido. Nenhum binário novo, submissão definitiva ou classificação foi alterado.

### 3104000004711 - Paracetaduro Sexy Gel

ID: cmr6dj45f001113u7bod9kjqr. Preço Bling: R$ 12,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:19.304Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 0 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 36efd9087f9fcbe43de25083d5dcd63c39a755eec85e0e791b73d6b909d421f9.

- Web: **Retido**. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.
- iOS: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED
- Android/backend: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.

### 3104000004705 - Metioulate Gel

ID: cmr6dj5sd001v13u71ouo89t2. Preço Bling: R$ 12,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:19.305Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 0 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 d8b5510dca980bf02d754c21201c23e8f15231e218e48de0dd8f17157e37b1dc.

- Web: **Retido**. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.
- iOS: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED
- Android/backend: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.

### 3104000004916 - Vibrador Premium 10 - Rosa

ID: cmrcj4dy5000avrcclqwej53d. Preço Bling: R$ 27,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:19.305Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 576d5343cbceeef31cd3fe5cb66c6dc806f0d48e2bc486cf63506c91a791d04a.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Fotografia do vibrador transparente apresenta anatomia fálica reconhecível. Acessório sexual não é genericamente proibido pela Apple; esta representação anatômica específica foi retida por 1.1.4.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000004743 - Dedeira com Textura Sexy Rosa

ID: cmr6eve06000jy09w599ocmof. Preço Bling: R$ 12,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:19.305Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 93df342d4b01a717b691b03a492eff2a0e513a914b53e7207803a2166ae679ef.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004713 - Vamos Ser Feliz Gel

ID: cmr6dj3bg000m13u77oowvfdd. Preço Bling: R$ 12,00. Estoque Bling: 10. Consulta: 2026-12-16T07:58:19.305Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 0 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 119077d29c43e7188a18b0f2636c71b5739e02e9a756f990923b68fb2faaa139.

- Web: **Retido**. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.
- iOS: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED
- Android/backend: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.

### 3104000004778 - Exotic Honey Mel Feminino

ID: cmr6kdfhz000x76si41p5lkz9. Preço Bling: R$ 12,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:19.305Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 6cf49ec492ad4b20ceb3a48180d6f0b7a57d2a4d00a9ae1a46f72b7b9a478ccc.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Embalagem informa mel estimulante, mas não há indicação/via de uso e enquadramento comprovados pelo fabricante. Retenção documental interna para iOS; não alegar que a Apple rejeitou o SKU nem presumir uso oral.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000004779 - Exotic Honey Mel Masculino

ID: cmr6kdfmo001076siebdpsabf. Preço Bling: R$ 12,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:19.305Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 b33f58101147d941c2a23548059150cfee2e13c21348996fdf2e994598c00d9b.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Embalagem informa mel estimulante, mas não há indicação/via de uso e enquadramento comprovados pelo fabricante. Retenção documental interna para iOS; não alegar que a Apple rejeitou o SKU nem presumir uso oral.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000004915 - Vibrador Premium 1 - Rosa

ID: cmrc5e18v0001n3i4zifwmqhr. Preço Bling: R$ 27,00. Estoque Bling: 4. Consulta: 2026-12-16T07:58:19.305Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 e76a49e204182e6d7b4b20041bb39208d96eefacc18bf1dfaa3093a7a19dd3e5.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000000321 - SABONETE INTIMO

ID: cmr6i1ooa000grhf88o8zohg0. Preço Bling: R$ 12,00. Estoque Bling: 14. Consulta: 2026-12-16T07:58:19.305Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### 3104000004695 - Masturbador EGG Spider Roxo

ID: cmr6dj896003413u73q3alhq7. Preço Bling: R$ 12,00. Estoque Bling: 11. Consulta: 2026-12-16T07:58:19.305Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 26d7020b5c7d7a0b84c8fceca5c22ca8143da7f51db75fd8e45cf90ed8c12d95.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004902 - Tapa Mamilo Brilho X Preto

ID: ka-bling-16667217798. Preço Bling: R$ 12,00. Estoque Bling: 3. Consulta: 2026-12-16T07:58:19.305Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 89b7620fd394d6cc09bb058a225b03f66d30c89957e48f0ddea04e99459897f6.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004394 - Creme Masculino Sexy

ID: ka-bling-16653073805. Preço Bling: R$ 12,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:19.305Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 dc9250324a74392c95d4db8f4e986f8aa71819616a0c34a9e1097161e9c0edae.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004692 - CREME DESSENSIBILIZANTE

ID: cmr6i1uy5005drhf8shlwohot. Preço Bling: R$ 12,00. Estoque Bling: 5. Consulta: 2026-12-16T07:58:19.305Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 edd5108cbc1273ddb0199aeba9323a80bfd86fc5033f9e4cd50f08d9a030f1b7.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000008095 - Gel For Sexy Caipirinha

ID: ka-bling-16685503912. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:19.305Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 0e0214809f89869bd9462965582f29d1525a6c30e0391677c91d7c09ab1bb51e.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000001491 - Nabucetim — 18 ml

ID: cmr6dj8f4003713u71lhcyct2. Preço Bling: R$ 12,00. Estoque Bling: 3. Consulta: 2026-12-16T07:58:19.305Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 0 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 746e6995a5b65b55841bfa2631f98b8d21b5fd6276938966d7ffc8c187660dd3. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 41e06dc89d2a61c524e70693f1e71b3f002b6a78530f75bc395a1816e4b4094b.

- Web: **Retido**. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.
- iOS: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED
- Android/backend: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.

### 3104000004706 - Anis Sex Gel

ID: cmr6dj4n4001a13u7mus14h9e. Preço Bling: R$ 12,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:19.305Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 0 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 7ba04d9a2968b67d8317688a0b4da615b19c842dae164b8a42b00cebcf898da8.

- Web: **Retido**. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.
- iOS: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED
- Android/backend: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.

### 3104000008089 - Pirocaexana Gel 15ml

ID: ka-bling-16685488184. Preço Bling: R$ 12,00. Estoque Bling: 5. Consulta: 2026-12-16T07:58:19.305Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 0 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 b1314f114c87b94ff74d0bf23d8cc22c96fc7b399f01188858bf5facd72f5946.

- Web: **Retido**. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.
- iOS: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED
- Android/backend: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.

### 3104000004834 - Energia Muu Sexy

ID: ka-bling-16667112960. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:19.305Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 172d44e90c5ee7bab1cc710cdf4ae62e8915bcfc82e96b72074e8b645ba9aa9f.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Estimulante ingerível/energético: finalidade e alegações de efeito exigem enquadramento e instruções comprovados do fabricante. A aprovação fotográfica não comprova segurança/efeito por ingestão. Retenção documental interna, não rejeição oficial.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000004848 - Bolinhas Sexy Doce De Leite

ID: ka-bling-16667149994. Preço Bling: R$ 12,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:19.305Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 fc06971372a0314227121f5e5bdf4d112f1032f44ecb92da229e654756f5ac67.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004690 - Orgastic Love — 15 g

ID: cmr6i1v5u005jrhf8ch7tyxhc. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:19.305Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 1984e9b3bb290086dcc68649d3d8f2b87e01738b7e98e0d533c2b1c9308ff2a0. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 678e137df344f14fc5487bba97a8ee18ab3c2d2188d201ccf0d3a644b025d1ce.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004737 - Algema Branca Veludo

ID: cmr6i1qkm001yrhf8lx08rior. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.083Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 da470465f0fa6d8ed53e0cb458d94215687ba2a6cb19014d3799000172b85edb. Fonte: lot06-private-import-receipt.json; SHA-256 54a3a4457b4377e1212c7d1b6e85d6ab27603dfc9df2cab6100fca7e96789036.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004923 - Vibrador Premium 17 - Roxo

ID: cmrc5e325000sn3i415nd8r8v. Preço Bling: R$ 27,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.083Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 7d1995f93d95adde17f97520147dd29a180780ebdf1722fdaa93e47c7fd65c75.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Fotografia do vibrador transparente apresenta anatomia fálica reconhecível. Acessório sexual não é genericamente proibido pela Apple; esta representação anatômica específica foi retida por 1.1.4.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000004696 - Masturbador Egg Bege Sexy

ID: ka-bling-16665845000. Preço Bling: R$ 12,00. Estoque Bling: 3. Consulta: 2026-12-16T07:58:20.083Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 c8235137e28235cc48df1e93a90e13941581c4d638af334c7200248e52f49b5c.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000000801 - Masturbador EGG Twister Laranja

ID: cmr6dj83a003113u7ij88xiv1. Preço Bling: R$ 12,00. Estoque Bling: 3. Consulta: 2026-12-16T07:58:20.083Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 cd8d3458281d80fd82fa12c042e7e0a10d3a3298ff98224629981e37531bde22.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004758 - Mini Bullet Duplo Linguinha Roxo

ID: cmr6dj6y5002g13u7m90op64y. Preço Bling: R$ 24,00. Estoque Bling: 4. Consulta: 2026-12-16T07:58:20.083Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 b1c60d6038a85fced05a02c5c57c2af9f83675341ade195fbcffbeb1dcd1ab34.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000008086 - Cefalaexana Gel D/ Massagem Corporal

ID: ka-bling-16685476015. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.083Z. Marca: não informada no Bling; EAN: 7898654000704.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 5df229c76035df0c9a21b98aa9e153af2a825926da273143dbf1bc46e9c4787e.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000008084 - K-Intra Lubrificante Tradicional

ID: ka-bling-16685466480. Preço Bling: R$ 12,00. Estoque Bling: 5. Consulta: 2026-12-16T07:58:20.083Z. Marca: não informada no Bling; EAN: 7898768306136.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 4fae745a45d68cbb31681a55b1c0e769d80473b2e8cd8402a266857696106059.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Disponível**. Lubrificante de cuidado íntimo/corporal, sem promessa de excitação/ereção na descrição factual nem anatomia explícita. Não inclui géis estimulantes/fetichistas. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004827 - Gel Sedenta Por Chiclete

ID: ka-bling-16667101661. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.083Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 2a110478052e751be3bc3398370f5de718db412c5a00db40239806501674c296.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000003403 - PAU DE CAVALO GEL 40ML SEXY

ID: cmr6kdl10003s76si0j8aghin. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.083Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 4b9320f6d3064f0fc0355119ca832013d7af8228b497c9e36ebdfe4ff3d5ae71.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Nome/rótulo usa referência explícita ao órgão sexual e promoção de excitação/ereção. Apresentação atual retida por Apple 1.1.4; não alegar decisão específica da plataforma.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000004857 - Bolinhas Sexy Leite Condensado

ID: ka-bling-16667158267. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.083Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 d41d270931f1caa36627ad0a877b9e9fd730592908c487223895e1bf7c94619c.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000008078 - Turbo Mel Gel Energy Drink 10ml

ID: ka-bling-16685452431. Preço Bling: R$ 12,00. Estoque Bling: 9. Consulta: 2026-12-16T07:58:20.083Z. Marca: não informada no Bling; EAN: 7898597450239.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 f550cee0c747ae7a6cf8df4d0ea0027511783fcc2803f466c3e8ed2e93b8e6be.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Estimulante ingerível/energético: finalidade e alegações de efeito exigem enquadramento e instruções comprovados do fabricante. A aprovação fotográfica não comprova segurança/efeito por ingestão. Retenção documental interna, não rejeição oficial.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000008044 - Lubrigel Íntimo 60g Bisnaga Neutro

ID: ka-bling-16685315294. Preço Bling: R$ 12,00. Estoque Bling: -1. Consulta: 2026-12-16T07:58:20.083Z. Marca: não informada no Bling; EAN: 7898107240749.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 3fb34643a9f44dc96ca280f490ffabf4b729a68fe3ac94df82d587e6ed5d0822.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Apto; sem estoque**. Lubrificante de cuidado íntimo/corporal, sem promessa de excitação/ereção na descrição factual nem anatomia explícita. Não inclui géis estimulantes/fetichistas. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004828 - Gel Sedenta Por Sensação

ID: ka-bling-16667101666. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.083Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 ec63332256e0f392d8fc2e9db2319a94e6838aab60f8f6f419f41f16e8f248e5.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004747 - Anel Peniano Sexy Bolinha Transparente

ID: cmr6dj79u002m13u756t7jys9. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.083Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 1920ba7f562ed3c6ecd0b63c780b66c15e263f1cc1ac4761e030fcc2c2b8d4da.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Anel peniano: finalidade envolve diretamente órgão sexual; os textos atuais descrevem penetração/estimulação genital. Retenção interna da apresentação atual por Apple 1.1.4, não proibição de toda a categoria nem rejeição oficial por SKU.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000004801 - Bolinhas Sexy Anal Love

ID: cmr6kdmx4004u76siobm4tgho. Preço Bling: R$ 12,00. Estoque Bling: 3. Consulta: 2026-12-16T07:58:20.083Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 0c56b65b07f1bd1119cf9c7478648702b50ca73eee215e9015cb8cf6c7eda857. Fonte: lot06-private-import-receipt.json; SHA-256 c80be2f79978b975028d3632fd84bab9b4e7525fdbda59e45be4e087440ec570.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004313 - Desodorante Íntimo Morango

ID: cmr6dj92t003j13u76uuai9uy. Preço Bling: R$ 17,00. Estoque Bling: -1. Consulta: 2026-12-16T07:58:20.084Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 da13637c5780e8c8b8cd5c01292cd332ac7354ca84deb9874e1ef63eadfaac0a.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Apto; sem estoque**. Desodorante íntimo; higiene pessoal, sem representação de órgãos ou atividade sexual. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004400 - ÓLEO PARA MASSAGEM MORANGO SEXY

ID: cmr6kdks6003m76sifegb9bcg. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.084Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 d15286943b0bed4269d72f35c3874461477fbdcdbb58ced6daa2e1b5c49d878e.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000008088 - Aromatizante Bucal Black Ice

ID: ka-bling-16685481740. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.084Z. Marca: não informada no Bling; EAN: 7908484001151.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 9fd5d3219d7f2414df7ada44b550f75e0fde708457e363b506299e07d4cc1bc8.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Apto; sem estoque**. Aromatizante bucal; embalagem de cuidado bucal sem atividade sexual explícita. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004718 - Sempre Virgem Gel

ID: cmr6dj5mf001s13u75u62awpt. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.084Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 63066f2f24dcabe3ddc9dd2c68eb8ff54be3a400fd429a73b6f9bfe88b112248.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Rótulo e finalidade anunciam estreitamento/virgindade; efeito e segurança não demonstrados. Documentação de composição, indicação e regularidade é necessária para concluir a elegibilidade, sem inventar efeito terapêutico.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000004391 - JOGO DUELO DO PRAZER SEXY

ID: cmr6i1wy3006yrhf8jyn5q8y7. Preço Bling: R$ 12,00. Estoque Bling: 35. Consulta: 2026-12-16T07:58:20.084Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### 3104000008040 - Love Lub Tutti Frutti — 60 g

ID: ka-bling-16685305542. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.867Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 f67fe9b4fec3e6fe0da05a59b8fda4d0b9f4a4268bf1b9c498135ef803da1252.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004922 - Vibrador Premium 16 - Rosa

ID: cmrc5e2vi000pn3i4nry0ndqe. Preço Bling: R$ 27,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.867Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 26c845925c21b0dc0fdf3b779462ab9d1936364c0cc00ea2b9b3037da9923bb6.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Fotografia do vibrador transparente apresenta anatomia fálica reconhecível. Acessório sexual não é genericamente proibido pela Apple; esta representação anatômica específica foi retida por 1.1.4.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000004716 - NABUCETÃO GEL

ID: cmr6i1yyf008jrhf8dsw8wxli. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.867Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000001682 - ROLETA SEXY

ID: cmr6i21yk00asrhf85bsmt3bs. Preço Bling: R$ 24,00. Estoque Bling: 10. Consulta: 2026-12-16T07:58:20.867Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### 3104000004949 - Jogo Sedução Sexy

ID: cmrc5e5eo001dn3i4kwmn7ftb. Preço Bling: R$ 36,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.867Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000004901 - Tapa Mamilo Brilho X Prata

ID: ka-bling-16667217794. Preço Bling: R$ 12,00. Estoque Bling: 3. Consulta: 2026-12-16T07:58:20.867Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 422689d1e008037df4adaf7f78ee046e8e29badc5e86a1321313efdcc2c930a7.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000008042 - Love Lub Morango — 60 g

ID: ka-bling-16685305546. Preço Bling: R$ 17,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:20.867Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 19df0cd9f0592825a4b6d4e43ff8f67baf5d21326f6ec9f3ff34dbdfb12c24d7.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000000814 - TATTOO TEMPORARIA SEXY

ID: cmr96m02y000b5zirq25hnt5f. Preço Bling: R$ 8,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.867Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000000393 - MEIA ARRASTAO ADULTO

ID: cmr96mluo00315zir77xclzqx. Preço Bling: R$ 24,00. Estoque Bling: 121. Consulta: 2026-12-16T07:58:20.867Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### 3104000004818 - GEL YUMMY VINHO TINTO

ID: cmr6kdpyu006o76si6ftgu7ja. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.867Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000004800 - Bolinhas Sexy Viber Morango

ID: cmr6kdo6o005o76si3biqqlkx. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.867Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 5b880050b911423147113617b655b2a367232daf524aecc35071af9905a5a62d. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 ca248286b7ded58c409d3659abc3127d5c64c17a9f331737e3c261c7884fbaba.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004823 - GEL LAMB PÊSSEGO E CHANTILLY

ID: cmr6kdi3r002a76sibloomisq. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.867Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000003967 - GARGANTA PROFUNDA SEX ON THE BEACH

ID: cmr6kdg3r001976sifamjkvxj. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.867Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000008094 - Gel For Sexy Amarula

ID: ka-bling-16685503910. Preço Bling: R$ 12,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:20.867Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 205180199e40fe3aa2e2611adc6c9e45553341821a32d396aacf92edf71993e4.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004798 - Bolinhas Sexy Hot Rdbull

ID: cmr6kdnk2005976sio6nqeimg. Preço Bling: R$ 12,00. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 0 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 0358041c34fe808f3bc0547931611712770250fce2a25829655cfef4847f3834.

- Web: **Retido**. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling. Consulta atual encontrou duplicidade por SKU ou saldo não comprovado.
- iOS: **Retido**. Pendência comercial/cadastral: EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.; CURRENT_EXACT_SKU_OR_STOCK_NOT_UNIQUE
- Android/backend: **Retido**. Pendência comercial/cadastral: EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.; CURRENT_EXACT_SKU_OR_STOCK_NOT_UNIQUE Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling. Consulta atual encontrou duplicidade por SKU ou saldo não comprovado.

### 3104000004875 - Tapa Mamilo Brilho Coração Vermelho

ID: ka-bling-16667217787. Preço Bling: R$ 12,00. Estoque Bling: 4. Consulta: 2026-12-16T07:58:20.867Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 86aa52c7b8867185266208e6f95f12526619582b6876ed4751760e40509572f2.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004938 - MYDICK PROTESE COM ESCROTO

ID: cmr96naa200615zird9qrqgc7. Preço Bling: R$ 48,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.867Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 077273cb8faabd7703ea4bb81bef4661a74f5d3113727b1acbdfa0ab87e6a6e8.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Galeria exibe prótese com glande/escroto e anatomia genital reconhecível. Avaliação de incompatibilidade da apresentação atual com Apple 1.1.4; não é rejeição individual da Apple.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000004826 - Gel Sedenta Por Iogurte

ID: ka-bling-16667101655. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.867Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 bf37e4a4b5874065e4a6dcc2279d1be6e2ed3dc57de6e418d31e31a53cf7ee35.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004735 - Algema Onça Veludo

ID: cmr6i1qo70021rhf8nr5k2bg7. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:20.867Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 099fc75702912d6da5ccde14349cccd545605cf5c236e6bc4e6b0395468b6432. Fonte: lot06-private-import-receipt.json; SHA-256 d279021cd7e561c35fcd92fb0896e508d0de2ca55c662db5dd838bb77b4490a5.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000001466 - HIDRATANTE CORPORAL MORANGO NORDESTE

ID: cmr6k843i000a5qx7wgwr9u04. Preço Bling: R$ 12,00. Estoque Bling: -7. Consulta: 2026-12-16T07:58:20.867Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000004744 - Dedeira com Textura Sexy Roxo

ID: cmr6eve5y000my09wuim861qt. Preço Bling: R$ 12,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:21.654Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 2fc349398aadc6d78b51c99dd4085e487fecb6be2e5bd4af7ad88f88fdf0323f.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004720 - GEL SENSUAL

ID: cmr6i1wic006mrhf8fg8drpmn. Preço Bling: R$ 12,00. Estoque Bling: 3. Consulta: 2026-12-16T07:58:21.654Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 ff9ce032485d9537c01380f410995e882a2f23fcccb56ea81c84805828a4e2c4.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Embalagem contém chamada para atividade sexual oral; retenção da apresentação atual sob Apple 1.1.4. Não reconstruir nem ocultar rótulo.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000004835 - Aromatizante Bucal Moranguete

ID: ka-bling-16667117384. Preço Bling: R$ 17,00. Estoque Bling: 3. Consulta: 2026-12-16T07:58:21.654Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 e0ff084c271f4f446cf3e053f814f397c26f187f640b006e9727225c781ce53e.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Disponível**. Aromatizante bucal; embalagem de cuidado bucal sem atividade sexual explícita. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004845 - Jato Sex Apertadinha

ID: ka-bling-16667140875. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:21.654Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 322b0d399209ef8620e96ee582d6734f0de13957e3061b09c625d5d91d21a100.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Rótulo e finalidade anunciam estreitamento/virgindade; efeito e segurança não demonstrados. Documentação de composição, indicação e regularidade é necessária para concluir a elegibilidade, sem inventar efeito terapêutico.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000004836 - Aromatizante Bucal Uva

ID: ka-bling-16667117388. Preço Bling: R$ 17,00. Estoque Bling: 4. Consulta: 2026-12-16T07:58:21.654Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 aa40ef9746280467a8a9c8fab018a8c52dff288669cc8343eb9c0204a22313ee.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Disponível**. Aromatizante bucal; embalagem de cuidado bucal sem atividade sexual explícita. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004850 - Bolinhas Sexy Ah Now

ID: ka-bling-16667150002. Preço Bling: R$ 12,00. Estoque Bling: 5. Consulta: 2026-12-16T07:58:21.654Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 1f4650ebff48e074876c5aa30af27a7630cef8e2dcb820660b3a700fd38e2648.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004931 - Vibrador Premium 9 - Roxo

ID: cmrc5e2bg000gn3i4ir318ibj. Preço Bling: R$ 27,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:21.654Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 ec2258aed0357f761337264be9dabf11b732fe4687efc114a8342da5b61ab544.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Fotografia do vibrador transparente apresenta anatomia fálica reconhecível. Acessório sexual não é genericamente proibido pela Apple; esta representação anatômica específica foi retida por 1.1.4.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000004838 - Aromatizante Bucal Cereja

ID: ka-bling-16667117397. Preço Bling: R$ 17,00. Estoque Bling: 5. Consulta: 2026-12-16T07:58:21.654Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 bc29b17fdd8faf4ac616a6edeb355c6fd7f1fbe3f77369b4bc270ef58189af69.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Disponível**. Aromatizante bucal; embalagem de cuidado bucal sem atividade sexual explícita. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000008087 - Aromatizante Bucal Morango C/ Champanhe

ID: ka-bling-16685480402. Preço Bling: R$ 17,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:21.655Z. Marca: não informada no Bling; EAN: 7908484001175.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 c3af3103a24621b0c2917dde340cbc82a4adefd34d191ed1c05ea38601ce5934.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Disponível**. Aromatizante bucal; embalagem de cuidado bucal sem atividade sexual explícita. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004804 - Babaluu Morango — Satisfaction Caps

ID: cmr6kdn1q004x76sirxuklxo6. Preço Bling: R$ 12,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:21.655Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 1743889871844b313a59a5fdbed99a7ca810ca36a8134a0115b4cca00abdaf7c. Fonte: lot06-private-import-receipt.json; SHA-256 173dfede597465b87f01f5c7b625f7c078ca347ff6681b138d82cac13f9126de.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004873 - Bala Gel 8ml Coca-Cola

ID: ka-bling-16667213696. Preço Bling: R$ 12,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:21.655Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 c3a80bff344f710ca5c71b6f68a462f43717371bc0dbcae9694298fdeb85101d.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000008080 - Inti Loob Gel Lubrificante Íntimo

ID: ka-bling-16685461156. Preço Bling: R$ 3,00. Estoque Bling: 9. Consulta: 2026-12-16T07:58:21.655Z. Marca: não informada no Bling; EAN: 7898911441561.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 66b97ffcc3e342470b4c2699f6e245fa1ddcb2cffc94ae6dc778e2f3581f90cc.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Disponível**. Lubrificante de cuidado íntimo/corporal, sem promessa de excitação/ereção na descrição factual nem anatomia explícita. Não inclui géis estimulantes/fetichistas. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004754 - Vibrador Sexy Controle Marrom

ID: cmr6i23en00bvrhf82bck2p97. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:21.655Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 7d5006c2de8d06d2a65755e3fe5dce1d261b1fd83fc81cc05bdcf8b4e4b27bfa. Fonte: lot06-private-import-receipt.json; SHA-256 08ebdc5a9a6869aa118730238b4c937259e0bd54bdf1a922bbc4fb01f81de8ec.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000008083 - K-Intra Lubrificante Morango

ID: ka-bling-16685466485. Preço Bling: R$ 12,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:21.655Z. Marca: não informada no Bling; EAN: 7898768306150.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 7f9187ce549ca6069b731ba0abf896ebc183d07e821a89d0d54bb4859d1fdfcb.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Disponível**. Lubrificante de cuidado íntimo/corporal, sem promessa de excitação/ereção na descrição factual nem anatomia explícita. Não inclui géis estimulantes/fetichistas. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000005008 - PLUG M CORACAO ROXO

ID: cmr96n2ap00535zirg5gkkibp. Preço Bling: R$ 36,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:21.655Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### 3104000000796 - BOLINHA TAILANDESA SEXY

ID: cmr96m7ky00195zirk7xd4nal. Preço Bling: R$ 17,00. Estoque Bling: 7. Consulta: 2026-12-16T07:58:21.655Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### 3104000004738 - Algema Vermelha Veludo

ID: cmr6i1r3c002drhf80fp86z4e. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:21.655Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 f701a9e5b892e50527758a4c4abbb745db07b704681d6894fb6a18391da2130a. Fonte: lot06-private-import-receipt.json; SHA-256 3b756f02f6be2ec9d3461180a40e1b724ac76314659b4aa6e936cb4904726fa4.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000001499 - PLUG METAL PREMIUM SEXY

ID: cmr6i20q5009srhf8c4mlnoej. Preço Bling: R$ 48,00. Estoque Bling: 46. Consulta: 2026-12-16T07:58:21.655Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### 3104000004708 - Janumete Gel

ID: cmr6dj4ha001713u7jqp118ls. Preço Bling: R$ 12,00. Estoque Bling: 3. Consulta: 2026-12-16T07:58:21.655Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 0 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 0ef3fcc28ba2be297c301d6b08136bf430ac8acecbbc72bc3b548c8e3b39888a.

- Web: **Retido**. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.
- iOS: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED
- Android/backend: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.

### 3104000004722 - Come Anel Gel

ID: cmr6dj5y6001y13u7m8zkgle2. Preço Bling: R$ 12,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:21.655Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 0 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 9616045c4be054989790156c43ce69444b61ff5856f4e12ab3e9209d081bac7c.

- Web: **Retido**. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.
- iOS: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED
- Android/backend: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.

### 3104000004860 - Bolinhas Sexy Coca-Cola

ID: ka-bling-16667168290. Preço Bling: R$ 12,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:22.442Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 656c16157efdeaa8b850123f37d7d54b31e1530c53fdc974f60d75a00f23364b.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000008092 - Fácil Lub Uva

ID: ka-bling-16685493970. Preço Bling: R$ 12,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:22.442Z. Marca: não informada no Bling; EAN: 7899702312046.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 174f40ff2a186533f135585d1f73ee8722a3366668690b259d03c3531d94a82f.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000000812 - caneta comestivel sexy

ID: cmr6hgmp90035s34hla6kb5en. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. SKU não localizado no cadastro oficial; confirmar se o produto ainda é comercializado, sem recriar cadastro. Sete rascunhos preservados; falta confirmar identidade do cadastro-pai da Caneta Comestível. Morango sem fonte confiável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: SKU_NOT_FOUND_IN_BLING; CANETA_VARIANTS_WITHOUT_CONFIRMED_PARENT_IDENTITY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: SKU_NOT_FOUND_IN_BLING; CANETA_VARIANTS_WITHOUT_CONFIRMED_PARENT_IDENTITY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. SKU não localizado no cadastro oficial; confirmar se o produto ainda é comercializado, sem recriar cadastro. Sete rascunhos preservados; falta confirmar identidade do cadastro-pai da Caneta Comestível. Morango sem fonte confiável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### 3104000004710 - Pirocaxona Gel

ID: cmr6dj4bd001413u7um20uxu4. Preço Bling: R$ 12,00. Estoque Bling: 5. Consulta: 2026-12-16T07:58:22.442Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 0 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 8714151a3a23ada9b1ef14f5bf54d0f2d85f2b8f19059eee75e8be5bbb3317f1.

- Web: **Retido**. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.
- iOS: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED
- Android/backend: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.

### 3104000004760 - Mini Bullet Duplo Rosa Ponta Fina

ID: cmr6dj6ry002d13u7lpq4ytz5. Preço Bling: R$ 24,00. Estoque Bling: 12. Consulta: 2026-12-16T07:58:22.442Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 f356317c775fc1747f3c185e62bc4dd7a099b3a065293b6d19a47ab75145ff8d.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000000809 - VIBRADOR SEXY

ID: cmr6kdp9f006976sir06ae1lq. Preço Bling: R$ 12,00. Estoque Bling: 42. Consulta: 2026-12-16T07:58:22.442Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### 3104000008041 - Love Lub Melancia — 60 g

ID: ka-bling-16685305549. Preço Bling: R$ 17,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:22.442Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 8c8a0c39c1849b5f063f7f6af38296ae434570ce0f60bb5627caeeb1417e4629.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004310 - Desodorante Íntimo Doce Paixão

ID: cmr6dj8qu003d13u7fh5ibtbc. Preço Bling: R$ 17,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:22.442Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 35e6030d4e0e27c69ec04295c9a0a653eb4a6ce6c7f98df9a6b09b72d1fe96a2.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Disponível**. Desodorante íntimo; higiene pessoal, sem representação de órgãos ou atividade sexual. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004664 - SABONETE ÍNTIMO MORANGO

ID: cmr6i222b00avrhf82hm1w39v. Preço Bling: R$ 12,00. Estoque Bling: 5. Consulta: 2026-12-16T07:58:22.442Z. Marca: não informada no Bling; EAN: 736532437969.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 ccb62cce0491e0895e0cc224c14dd7e70b4ae19ab04fa917bdb300dbe46ddcb6.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Disponível**. Higiene/prevenção e cuidado íntimo; apresentação pessoal sem nudez, promessas de excitação ou atividade sexual explícita. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004847 - Bolinhas Sexy Looping

ID: cmr96m55v000x5zirx0efdude. Preço Bling: R$ 12,00. Estoque Bling: -1. Consulta: 2026-12-16T07:58:22.442Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 8349896f89680b97a96a524a65f62478270f48d9d3e6a5e54a1f7e97276b1bc2.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004717 - MAIS BUMBUM GEL

ID: cmr6i1y0h007srhf8n5p14twu. Preço Bling: R$ 12,00. Estoque Bling: 11. Consulta: 2026-12-16T07:58:22.442Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 0 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 98b13e98e855a70446a373fb46d1602de080aa8ebc4e35d3d2424e034208afcc.

- Web: **Retido**. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.
- iOS: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED
- Android/backend: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.

### 3104000004770 - Love Lub Melancia — 60 g

ID: ka-bling-16666565558. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:22.442Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 98294d9dc257f832c943776a39c5a76e50b9263b12f17df7d8704e32a28f63a8.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004697 - MASTURBADOR EGG VERDE SEXY

ID: cmr6i1y7x007yrhf8ygscgug2. Preço Bling: R$ 12,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:22.442Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 d4b2e6c6e986e79a0428db2ffe19901b666148444072243725e026fed0d0c8c4.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000010197 - K-Lubes Lubrificante Neutro

ID: ka-bling-16706160155. Preço Bling: R$ 12,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:22.442Z. Marca: não informada no Bling; EAN: 7898768306150.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 2a7220161fcc172ce1ec2664b3008b564b78e4d6bdb0a7a513b7a9cae1b21078.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Disponível**. Lubrificante de cuidado íntimo/corporal, sem promessa de excitação/ereção na descrição factual nem anatomia explícita. Não inclui géis estimulantes/fetichistas. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004741 - Anel Peniano Roxo De Orelha

ID: cmr6dj7fs002p13u7zlbkcy4e. Preço Bling: R$ 12,00. Estoque Bling: 3. Consulta: 2026-12-16T07:58:22.442Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 bb5ac6ff3e86fcf49ff8da2784bba023bfb085a0bad317b27c39d7bddedf351a. Fonte: lot06-private-import-receipt.json; SHA-256 c3beb6a64fac3fd499f0cf497e40692a5b76cee5a368d738db6f4de2a540cccf.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Anel peniano: finalidade envolve diretamente órgão sexual; os textos atuais descrevem penetração/estimulação genital. Retenção interna da apresentação atual por Apple 1.1.4, não proibição de toda a categoria nem rejeição oficial por SKU.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000008079 - Lubrigel Íntimo — sachê de 5 g

ID: ka-bling-16685454799. Preço Bling: R$ 3,00. Estoque Bling: 7. Consulta: 2026-12-16T07:58:22.442Z. Marca: não informada no Bling; EAN: 7898597450239.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 83b10d67295d336ba3b02189e58eedd80cbc13784a311e6c248aa7e2d9bed1bb.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Disponível**. Lubrificante de cuidado íntimo/corporal, sem promessa de excitação/ereção na descrição factual nem anatomia explícita. Não inclui géis estimulantes/fetichistas. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000008097 - Gel For Sexy Menta

ID: ka-bling-16685503907. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:22.442Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 876685574744c0193c94bb5d97ba310e54b4f23d0708aa6e69495ea614c4d03e.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004794 - Bolinhas Sexy Pop Morango C/ Champanhe

ID: cmr6kdm42004c76sisrcb4zan. Preço Bling: R$ 12,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:22.442Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 e10aadbd928e9136442c6c763d11036c26d8c136ced676c2bd0f691c4f820b57. Fonte: lot06-private-import-receipt.json; SHA-256 ebb8c901f663cf8f6b1fd8845ae09e6597eedadb281ac6c92cf5b69380b746d1.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004311 - Desodorante Íntimo Tutti Frutti

ID: cmr6dj8ww003g13u76vcoeioj. Preço Bling: R$ 17,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:22.442Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 94ef8a0c24864be1aa1bc7a13a80fa908e5fc9db32302bd8aadaef28d28987ec.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Disponível**. Desodorante íntimo; higiene pessoal, sem representação de órgãos ou atividade sexual. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000008035 - Bolinhas Sexy Xana Loka Dupla

ID: ka-bling-16685276740. Preço Bling: R$ 12,00. Estoque Bling: -2. Consulta: 2026-12-16T07:58:22.442Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 718ec11495d7d3cad390f4fcf695c8dfc96a3904bd7f95c57852c01336e195de.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000010198 - Bolinhas Sexy Pop Hot E Ice

ID: ka-bling-16706164096. Preço Bling: R$ 12,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:22.442Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 1367953e6c1113fc4d4014569403471524f0fe6a2f06a091b5394ea453eeda0d.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000003410 - Estimulante Afrodisiaco 20ml Sex

ID: ka-bling-16595866301. Preço Bling: R$ 17,00. Estoque Bling: -3. Consulta: 2026-12-16T07:58:23.224Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 f1fd6576e360b72caf3e89be97ad668f68fbed36c739c9935b6630d43a335470.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Estimulante ingerível/energético: finalidade e alegações de efeito exigem enquadramento e instruções comprovados do fabricante. A aprovação fotográfica não comprova segurança/efeito por ingestão. Retenção documental interna, não rejeição oficial.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000004840 - Gel Carrosel Doce De Leite

ID: ka-bling-16667134910. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:23.225Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 af6066264d83238c0a4dbf3997169b78bd0a9b55b93e0b61ad630cfb1fe06d5c.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000010201 - Bolinhas Sexy Xxxplodiu!

ID: ka-bling-16706173480. Preço Bling: R$ 12,00. Estoque Bling: 3. Consulta: 2026-12-16T07:58:23.225Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 477145cf90b1a013dd3625ed7d652ea2af75179517fab70369a1dd7701843cad.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004927 - Vibrador Premium 5 - Roxo

ID: cmrc5e1y4000an3i475p6zuuv. Preço Bling: R$ 27,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:23.225Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 7cc3178589be1938c23c85dc2bc37b44b21734758d6190e5138771f13d9e85d9.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Fotografia do vibrador transparente apresenta anatomia fálica reconhecível. Acessório sexual não é genericamente proibido pela Apple; esta representação anatômica específica foi retida por 1.1.4.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000004829 - Gel Hot Menta — 15 ml

ID: ka-bling-16667106275. Preço Bling: R$ 12,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:23.225Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 0cf6347a6986465942a2a7f8cb81784299b7a27537e089a340b2dc8962acfb58.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004947 - Protese Pura Luxuria Preta

ID: ka-bling-16668649732. Preço Bling: R$ 48,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:23.225Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 b0f6c0484257a1a085ab039368d7aa388ac40591b5ae26b8b4195bdfbed63871.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Galeria exibe prótese com glande/escroto e anatomia genital reconhecível. Avaliação de incompatibilidade da apresentação atual com Apple 1.1.4; não é rejeição individual da Apple.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000003408 - Tesao De Egua 10ml Sex

ID: cmr6kdoi3005u76si0xt4u8tt. Preço Bling: R$ 12,00. Estoque Bling: 3. Consulta: 2026-12-16T07:58:23.225Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 fa637cca2cf5ff63b6453557947731595dbb028b288504907c1ab20a695ba6c3. Fonte: lot06-private-import-receipt.json; SHA-256 1828f57630e6e52138fb452799b50138e5e039e73ba4d6ecd1ec2e7501360127.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Estimulante ingerível/energético: finalidade e alegações de efeito exigem enquadramento e instruções comprovados do fabricante. A aprovação fotográfica não comprova segurança/efeito por ingestão. Retenção documental interna, não rejeição oficial.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000004841 - Gel Ice Menta — 15 ml

ID: ka-bling-16667137815. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:23.225Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 3d860673d2431ecda23177a62ae06007e40eca15a097d39ba6ba991d99c03dfe.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004392 - Tesao De Vaca 10ml Sex

ID: cmr6kdovb006376sihbejgewr. Preço Bling: R$ 12,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:23.225Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 e8938492fb21d20e5030e3dd82ada4f09d4b7d0bde9c92f99d8d4cd4aebbe651. Fonte: lot06-private-import-receipt.json; SHA-256 9f7daa77cd4a10fb36d06e15c93abe9c036f3ffbe79d5520b7bcc622c7c89259.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Estimulante ingerível/energético: finalidade e alegações de efeito exigem enquadramento e instruções comprovados do fabricante. A aprovação fotográfica não comprova segurança/efeito por ingestão. Retenção documental interna, não rejeição oficial.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000004842 - Gel Ice Caipirinha — 15 ml

ID: ka-bling-16667137819. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:23.225Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 5232c3cd38449caab10ebb40107913d1f1d8093cb9608ee780b890f13798216d.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004843 - Gel Ice Cereja — 15 ml

ID: ka-bling-16667137820. Preço Bling: R$ 12,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:23.225Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 a684c75b751de5159ddebed2bd2ef9b901f03c9b218610ef9f416d5c031c8716.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004925 - Vibrador Premium 3 - Rosa

ID: cmrc5e1rm0007n3i4syuftwge. Preço Bling: R$ 27,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:23.225Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 310447d19a72d252bf0924a1703dc99ccc68c1a2751df52f11783b5b0d75ad27.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000000804 - PLUG METAL SEXY

ID: cmr6i20tx009vrhf8qk0jtm4e. Preço Bling: R$ 24,00. Estoque Bling: 11. Consulta: 2026-12-16T07:58:23.225Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### 3104000003404 - Tesao De Touro 10ml Sex

ID: ka-bling-16595847026. Preço Bling: R$ 12,00. Estoque Bling: 23. Consulta: 2026-12-16T07:58:23.225Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 245683a43372f0e433b03ce380fd14619189ec0df322d16bd2d280b10b652b63.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Estimulante ingerível/energético: finalidade e alegações de efeito exigem enquadramento e instruções comprovados do fabricante. A aprovação fotográfica não comprova segurança/efeito por ingestão. Retenção documental interna, não rejeição oficial.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000004759 - Mini Bullet Duplo Vibrador Rosa

ID: cmr6dj741002j13u7epq3c6pc. Preço Bling: R$ 24,00. Estoque Bling: 6. Consulta: 2026-12-16T07:58:23.225Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 c70f177e52ff8c86bc65f18a7b3ad60642e9ed9a8c40b6d7718b7bb9de917040.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004694 - Masturbador EGG Stepper Rosa

ID: cmr6dj7xc002y13u771n1og3a. Preço Bling: R$ 12,00. Estoque Bling: 7. Consulta: 2026-12-16T07:58:23.225Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 a2a98717baea278f479da6a33951fe729d17d52e7b541e3775d453e5fd2f0058.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004917 - Vibrador Premium 11 - Roxo

ID: cmrc5e2hv000jn3i43a1tazds. Preço Bling: R$ 27,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:23.225Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 ece90326f26e55daaf77770d4c080ec8c9ab8093e6cf8dc8276cb0d80a8a0335.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Fotografia do vibrador transparente apresenta anatomia fálica reconhecível. Acessório sexual não é genericamente proibido pela Apple; esta representação anatômica específica foi retida por 1.1.4.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000010196 - Vibrador Golfinho Roxo

ID: ka-bling-16706151516. Preço Bling: R$ 12,00. Estoque Bling: -1. Consulta: 2026-12-16T07:58:23.225Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 752c1822aba7b79839df10f3d9996d564cbb0a35b65e1e7abf9708420f816f48.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004946 - Protese M Preta

ID: ka-bling-16668647855. Preço Bling: R$ 36,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:23.225Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 c0feb7b291c6844924b9f26ae6be69a16adbd5e7f17443957180a01db36d8ecd.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Galeria exibe prótese com glande/escroto e anatomia genital reconhecível. Avaliação de incompatibilidade da apresentação atual com Apple 1.1.4; não é rejeição individual da Apple.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000008076 - Bala Gel Baba De Moça Cereja

ID: ka-bling-16685446114. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:23.225Z. Marca: não informada no Bling; EAN: 7898732910161.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 2ac732619be27481ffd886fcc72e3beaaffc28ea14c6f0a85f291d7ce03e9d7a.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004707 - Beijo Grego Gel

ID: cmr6dj3zm000y13u7txdqemis. Preço Bling: R$ 12,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:23.986Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 0 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 84c48152673b45a6cfd261813a2ab9fc517fd4fdec3cffe7e6c527931acb0957.

- Web: **Retido**. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.
- iOS: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED
- Android/backend: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.

### 3104000004712 - Fofatoba Gel

ID: cmr6dj4t2001d13u77rpmwbfz. Preço Bling: R$ 12,00. Estoque Bling: 5. Consulta: 2026-12-16T07:58:23.986Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 0 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 5193a9e2b48632e1cf519ce87c738a18b8cb8b91b1b6c8792ee32cb1803e0fbe.

- Web: **Retido**. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.
- iOS: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED
- Android/backend: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.

### 3104000008036 - Vibrador Golfinho Vermelho

ID: ka-bling-16685279976. Preço Bling: R$ 12,00. Estoque Bling: 5. Consulta: 2026-12-16T07:58:23.986Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 4088890f6ef783c2a0507bebc0d4b684f322606f4d9fcfdb4b19604b54e1c708.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004751 - Vibrador Golfinho Rosa

ID: cmr6dj6lv002a13u7whp6jri1. Preço Bling: R$ 12,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:23.986Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 bb107c61301e5d1b10df8692fb8c1b3c501db21f05775c73aa896f0f0de5da25. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 c5a475234a9e12d352306241c8da0418a5126c93bdf24e8880524901fc92b0a8.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004703 - Kama Sutra Gel

ID: cmr6dj4yw001g13u7nu3fxpxt. Preço Bling: R$ 12,00. Estoque Bling: 4. Consulta: 2026-12-16T07:58:23.986Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 0 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 9b9c2f315c1e6163e22bdb1fee582a5e0d3d3cdc0f8a0ddde5461361b88f610a. Fonte: lot06-private-import-receipt.json; SHA-256 e7c945652d5f0dd104b032a4efdf5b663c4f89088f93400d664e6d6e60eb80d5.

- Web: **Retido**. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.
- iOS: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED
- Android/backend: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.

### 3104000008039 - Vibrador Golfinho Preto

ID: ka-bling-16685296486. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:23.986Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 e96f951bfde89b1528a95a277ad378d87bfb14e39ef9f6ac0ef3204a02cf5f87.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004688 - PAU DE CAVALO SPRAY 40ML SEXY

ID: cmr6kdlcc003x76sixogn0sfq. Preço Bling: R$ 12,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:23.986Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 188f7ddc6c0c9badf19c826ba4b4227627eb6b8b09cc12d4d2b9fdcff577546f.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Nome/rótulo usa referência explícita ao órgão sexual e promoção de excitação/ereção. Apresentação atual retida por Apple 1.1.4; não alegar decisão específica da plataforma.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000004824 - Gel Durateson

ID: ka-bling-16667094243. Preço Bling: R$ 12,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:23.986Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 f6a1f11e1d5ef86b60f272ead349fed4a658dacffe4043b295f9c701a0e03017.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Rótulo/ilustração promove desempenho/ereção de maneira sexualmente explícita; retenção da apresentação atual por Apple 1.1.4.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000008038 - Vibrador Golfinho Azul

ID: ka-bling-16685290445. Preço Bling: R$ 12,00. Estoque Bling: 5. Consulta: 2026-12-16T07:58:23.986Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 288246020a89aee42de10f16ae43b76a01e87d1228a0f647f17e3a28b608646c.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000000816 - Estimulante Sexy

ID: ka-bling-16516512019. Preço Bling: R$ 12,00. Estoque Bling: 35. Consulta: 2026-12-16T07:58:23.986Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 0 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 4b31e1156bd31dc1ff15da67bcd15d25ed60535e3bdbf0b470bac7b3d91aa006.

- Web: **Retido**. Foto mostra dois frascos; unidade comercial não está comprovada. Falta embalagem/unidade original confirmada.
- iOS: **Retido**. Pendência comercial/cadastral: TWO_BOTTLE_PRESENTATION_QUANTITY_UNCONFIRMED
- Android/backend: **Retido**. Pendência comercial/cadastral: TWO_BOTTLE_PRESENTATION_QUANTITY_UNCONFIRMED Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Foto mostra dois frascos; unidade comercial não está comprovada. Falta embalagem/unidade original confirmada.

### 3104000004724 - PAU ERGUIDO SEXY

ID: cmr6i1zo8008yrhf8g2city8q. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:23.986Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 dfa4eb1738551557f0f7f537e333f3bf528d22d4ecc1441c769838fe1b1c832f.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Nome/rótulo usa referência explícita ao órgão sexual e promoção de excitação/ereção. Apresentação atual retida por Apple 1.1.4; não alegar decisão específica da plataforma.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000004704 - Rivosex Gel

ID: cmr6dj3hb000p13u7gfk720lc. Preço Bling: R$ 12,00. Estoque Bling: 5. Consulta: 2026-12-16T07:58:23.986Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 0 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 af2f1b037cd384a2c735fe01b4871ded02629f1b188bf83c26219af738495250.

- Web: **Retido**. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.
- iOS: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED
- Android/backend: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.

### 3104000004714 - Pererecard Gel

ID: cmr6dj3n7000s13u7wj6l6n5y. Preço Bling: R$ 12,00. Estoque Bling: 6. Consulta: 2026-12-16T07:58:23.986Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 0 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 9ddaab9b93eedb330fdc00371a526db94cc03e0fefea80ae160a81cfd536b030.

- Web: **Retido**. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.
- iOS: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED
- Android/backend: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.

### 3104000010204 - Bala Spray Loka Estudante — 15 ml

ID: ka-bling-16706177818. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:23.986Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 acdb0304d40d02bfb417f834c1b823f9ba97e159d17362d3e23bf1786f9756f7.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Arte contém modelo em fantasia escolar sexualizada. Retenção da apresentação atual para avaliação de conteúdo e comprovação da maioridade/direitos da modelo; não inferir que seja menor.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000004900 - Tapa Mamilo Brilho Coração Preto

ID: ka-bling-16667217790. Preço Bling: R$ 12,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:23.986Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 365b0d0c044aacfeb51e15f3b2b2e25e12fc9907d35b0f1f99161ac96319bedf.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004748 - Anel Peniano Sexy Ursinho Transp.

ID: cmr6evdfy000ay09whzqmw1pl. Preço Bling: R$ 12,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:23.987Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 8c5ee9ed90ebd6579a7a3d821f6dc422eab15a650b3273d1625deb825a3dc436. Fonte: lot06-private-import-receipt.json; SHA-256 d9ab6981534da15aff1d791e4be18bb9cb462b4d4beac233b997f129324f9cab.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Anel peniano: finalidade envolve diretamente órgão sexual; os textos atuais descrevem penetração/estimulação genital. Retenção interna da apresentação atual por Apple 1.1.4, não proibição de toda a categoria nem rejeição oficial por SKU.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000004953 - Duelo do Prazer — 36 Posições

ID: cmrc5e5z7001mn3i4mqumqxy4. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:23.987Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000004755 - Vibrador Sexy com Controle Rosa

ID: cmr6dj6g2002713u7y2kxa3fd. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:23.987Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 034ca3998ceba212b7d356e6720be4293efb031b013a1067a921ab64b83e2c1c.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004709 - Pirocadura Gel

ID: cmr6dj3t9000v13u7d6t74u65. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:23.987Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 1ead00ed2b25cbdeb6bc8a548942f38cf69f6e0a7dfc2d6e3ea78c7260868846.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Nome/rótulo usa referência explícita ao órgão sexual e promoção de excitação/ereção. Apresentação atual retida por Apple 1.1.4; não alegar decisão específica da plataforma.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000004727 - Virginite Gel

ID: cmr6dj5gk001p13u799ivssb9. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:23.987Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 7d9f830f5718b1bed76154ec3c117af80e6ba7105016fb6d12cd22680580ee92.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Rótulo e finalidade anunciam estreitamento/virgindade; efeito e segurança não demonstrados. Documentação de composição, indicação e regularidade é necessária para concluir a elegibilidade, sem inventar efeito terapêutico.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000008091 - Fácil Lub Menta

ID: ka-bling-16685493974. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:24.769Z. Marca: não informada no Bling; EAN: 7899702309961.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 b9f7da61f7fe0ca49ba0ff2413191ca427a38fb3651ad50e11bb6cfb9f62fdfc.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004926 - Vibrador Premium 4 - Rosa

ID: cmrcj4dej0001vrccfvbagw2q. Preço Bling: R$ 27,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:24.769Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 49cd8e38f94792f730900fc12abf4fa0508784dc7f79794bf96398bec7f7b463.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Fotografia do vibrador transparente apresenta anatomia fálica reconhecível. Acessório sexual não é genericamente proibido pela Apple; esta representação anatômica específica foi retida por 1.1.4.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000004795 - Bolinhas Sexy Pop Frutas Vermelhas

ID: cmr6kdlzp004976sifb3ivolj. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:24.769Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 39154386ae22deecd8fc6d1b12f3b31064efff59b452bd2653106eb4fd4c353f. Fonte: lot06-private-import-receipt.json; SHA-256 4c0dcfa4dbbf5603df88cb290dd9106a63a938822f6b71348d60b927e9d6dbd2.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000001500 - Nocucedim — 18 ml

ID: cmr6dj8l3003a13u78f72vogb. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:24.769Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 0 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 59d7b77784e7a34e8ca257e7e6d3178bffdba3011fcfb628b7dd3e22e295e483.

- Web: **Retido**. Saldo Bling não positivo; aguardar reposição real. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado. Embalagem/variações de Perfume de Cueca, Chicote ou Nocucedim não comprovadas.
- iOS: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED; EXACT_PACKAGING_OR_VARIANTS_UNCONFIRMED
- Android/backend: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED; EXACT_PACKAGING_OR_VARIANTS_UNCONFIRMED Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Saldo Bling não positivo; aguardar reposição real. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado. Embalagem/variações de Perfume de Cueca, Chicote ou Nocucedim não comprovadas.

### 3104000004802 - Bolinhas Sexy Love Livre

ID: cmr6kdnoj005c76si072f5l8b. Preço Bling: R$ 12,00. Estoque Bling: 3. Consulta: 2026-12-16T07:58:24.769Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 781c3640c96f8df7ea44a2924a4eee69d0528f4866553a78545ecad26b37001d. Fonte: lot06-private-import-receipt.json; SHA-256 838cb59ee6e01bc1cd7a9401edd356552471e0d884b97e10a1c85eaf3a7b5766.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004918 - Vibrador Premium 12 - Rosa

ID: cmrcj4e4e000dvrccxdiezx7o. Preço Bling: R$ 27,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:24.769Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 b7e6c9995f247c1c1c2b61e19720bd8c9250c0719e8e2906e39a26259039f4a6.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Fotografia do vibrador transparente apresenta anatomia fálica reconhecível. Acessório sexual não é genericamente proibido pela Apple; esta representação anatômica específica foi retida por 1.1.4.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000003406 - Tesao De Vaca 20ml Sex

ID: ka-bling-16595850096. Preço Bling: R$ 17,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:24.769Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 f1416c41791f2815da36e45a237395f897356e12d4d0fac26fa02ae1d44f49ac.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Estimulante ingerível/energético: finalidade e alegações de efeito exigem enquadramento e instruções comprovados do fabricante. A aprovação fotográfica não comprova segurança/efeito por ingestão. Retenção documental interna, não rejeição oficial.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000004837 - Aromatizante Bucal Leite Condensado

ID: ka-bling-16667117394. Preço Bling: R$ 17,00. Estoque Bling: 3. Consulta: 2026-12-16T07:58:24.769Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 6039b58630e6bff2ee257dd0d3aeeb10b733f8b2366393c538332da0f27305d6.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Disponível**. Aromatizante bucal; embalagem de cuidado bucal sem atividade sexual explícita. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004920 - Vibrador Premium 14 - Roxo

ID: cmrc5e2ou000mn3i4p8bau1d6. Preço Bling: R$ 27,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:24.769Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 d941e82df697f3f7225041d5ceda3ab241d406df499e9372059014de4e520597.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Fotografia do vibrador transparente apresenta anatomia fálica reconhecível. Acessório sexual não é genericamente proibido pela Apple; esta representação anatômica específica foi retida por 1.1.4.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000001508 - Preservativos Rilex — 6 unidades

ID: ka-bling-16528112877. Preço Bling: R$ 12,00. Estoque Bling: 3. Consulta: 2026-12-16T07:58:24.769Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 a09ed15aa1d212579f3e1963bfab01bde43c3046f2e6a2f583348716115cd828.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Disponível**. Higiene/prevenção e cuidado íntimo; apresentação pessoal sem nudez, promessas de excitação ou atividade sexual explícita. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004752 - VIBRADOR SEXY CONTROLE VERMELHO

ID: cmr6i23m700c1rhf80cbea0gh. Preço Bling: R$ 12,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:24.769Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 beee81f5440230f5138dcfaad05c136bfab188e002a995a1507b76b1295c3e88.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000008199 - Jogo Volúpia — Diversão ao Cubo

ID: ka-bling-16685548066. Preço Bling: R$ 36,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:24.769Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 6b8ea405c7c41634ea3edeaa53bb04521241337bbd5b121504e39c2bca84aaf3.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000010205 - Love Lub Menta — 60 g

ID: ka-bling-16706184584. Preço Bling: R$ 17,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:24.769Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 341b0c45b06b75f690a6372e0f866dc08e56898d41690d283da923deeb95e0a0.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004928 - Vibrador Premium 6 - Vermelho

ID: cmrc5e24l000dn3i4bc6nclzg. Preço Bling: R$ 27,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:24.769Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 7eb0d4f89e98cf12d5b5d639dd278346803d7eb49d4fda40369a3e5d6c161a5e.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Fotografia do vibrador transparente apresenta anatomia fálica reconhecível. Acessório sexual não é genericamente proibido pela Apple; esta representação anatômica específica foi retida por 1.1.4.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000004825 - Gel Misterzão

ID: ka-bling-16667096390. Preço Bling: R$ 12,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:24.769Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 d1772d8b4125e278e2eae5da1cac112026e9bdcd496ee3699a2251df58f3bf55.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Rótulo/ilustração promove desempenho/ereção de maneira sexualmente explícita; retenção da apresentação atual por Apple 1.1.4.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000004954 - Duelo do Prazer — Fetiches

ID: cmrc5e5s9001jn3i4d3e8eeym. Preço Bling: R$ 12,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:24.769Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### 3104000004919 - Vibrador Premium 13 - Roxo

ID: cmrcj4eag000gvrccitv82313. Preço Bling: R$ 27,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:24.769Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 4f6a29ec74d0d45e4846df063694987037d3620ce1dfa34f505347a4650a6f6d.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Fotografia do vibrador transparente apresenta anatomia fálica reconhecível. Acessório sexual não é genericamente proibido pela Apple; esta representação anatômica específica foi retida por 1.1.4.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### SEM SKU - FORSEXY ICE CEREJA 15ML

ID: cmr96mbxp001v5zirh371ov0d. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### 3104000004853 - Bolinhas Sexy Maça Verde

ID: ka-bling-16667150012. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:24.769Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 62a2b5c4254cd5af0443261d78b004923d7c82b44ab425827af4419c18e668a0.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004803 - Babaluu Tutti-Frutti — Satisfaction Caps

ID: cmr6kdnaq005376si93pk7uu5. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:24.769Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 474a83488c3ecf0e3367e0cc57232a73c3972a4db80e28d2a8285187bb203492. Fonte: lot06-private-import-receipt.json; SHA-256 2dbc4bee73f660bbd680ba6cbca389cd29e5a9faa97e79eecc0ef6b8ddb7d90e.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004921 - Vibrador Premium 15 - Rosa

ID: cmrcj4egp000jvrcct508cxqt. Preço Bling: R$ 27,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:24.769Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 57b000ff4648d60a7381f964d629465d090e8ca513da934c4ed5b1efa4c6d5fd.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Fotografia do vibrador transparente apresenta anatomia fálica reconhecível. Acessório sexual não é genericamente proibido pela Apple; esta representação anatômica específica foi retida por 1.1.4.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000004736 - Algema Rosa Veludo

ID: cmr6i1qzj002arhf8uirbwycf. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:25.565Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 f68663389c56d532e91c30e3e92e01768b8a760f02f2e345092d7b12a58dd280. Fonte: lot06-private-import-receipt.json; SHA-256 e095089eeeaec97ea780d36995ec9ad52b91293852d0fdf9ddd0368a6885c563.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004805 - Babaluu Melancia — Satisfaction Caps

ID: ka-bling-16667028196. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:25.565Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 9f3b6a45ec6ba656d9fbe897539807d188943938a963d6ad9c5e56034b6100f3.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000010206 - Love Lub Neutro — 60 g

ID: ka-bling-16706185761. Preço Bling: R$ 17,00. Estoque Bling: 7. Consulta: 2026-12-16T07:58:25.565Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 bc3272b9276f97f90799283756202aa4b89198b039be4046d120ef76f5f6c004.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Disponível**. Lubrificante de cuidado íntimo/corporal, sem promessa de excitação/ereção na descrição factual nem anatomia explícita. Não inclui géis estimulantes/fetichistas. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004930 - Vibrador Premium 8 - Rosa

ID: cmrcj4drq0007vrccyhc724px. Preço Bling: R$ 27,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:25.565Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 8e04f5771e807e49fe8823d1330849feba5f822f02234b4933ac2cfb056e4b0a.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Fotografia do vibrador transparente apresenta anatomia fálica reconhecível. Acessório sexual não é genericamente proibido pela Apple; esta representação anatômica específica foi retida por 1.1.4.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000004739 - Algema Preta Veludo

ID: cmr6i1qvn0027rhf8ix73t0yi. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:25.565Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 a5a6f2c8aa09bbf0f75340cb147b175039bacd78fa8a7846ee4bc836d9a2732f. Fonte: lot06-private-import-receipt.json; SHA-256 ec004bb94f4c2f072a766076a8e4de306db55c64ae871f320f80aa1ad0e973ee.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000000064 - TAPA MAMILO SILICONE

ID: cmr6i229q00b1rhf8ucu8atf2. Preço Bling: R$ 12,00. Estoque Bling: -1. Consulta: 2026-12-16T07:58:25.565Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 3cd6ee5c4147d3dde451b08c2a9a66a9bbc7df5cff6510297e4550ebe38f7f5e.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004858 - Bolinhas Sexy Black Ice

ID: ka-bling-16667158268. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:25.565Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 662bb8bb2e39e7c6f1cf405448440f90b8f7e6a35c2791317f959307c396eb98.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004830 - Gel For Sexy Ice Black

ID: ka-bling-16667109937. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:25.565Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 308aa381ef7aa39e47735e43002eb6636c1134bdf3d1ac15a5184d863e094985.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004745 - Anel Peniano Sexy Bolinha Preto

ID: cmr6evdm0000dy09whrimxq18. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:25.565Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 9008a2fd9532d5120ee66ac4ad1a4536ef260e4d4495315c32112a925226834e. Fonte: lot06-private-import-receipt.json; SHA-256 1eb31760fa59d527496d5bc03d36af03d932d80623f98d2fca21c3e93c5555eb.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Anel peniano: finalidade envolve diretamente órgão sexual; os textos atuais descrevem penetração/estimulação genital. Retenção interna da apresentação atual por Apple 1.1.4, não proibição de toda a categoria nem rejeição oficial por SKU.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000004402 - TAPA MAMILO PREMIUM SEXY

ID: cmr6i22dg00b4rhf8aytkq1gu. Preço Bling: R$ 24,00. Estoque Bling: 4. Consulta: 2026-12-16T07:58:25.565Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### 3104000001688 - TAPA MAMILO SEXY

ID: cmr6i22h700b7rhf8ghsztrqj. Preço Bling: R$ 12,00. Estoque Bling: 21. Consulta: 2026-12-16T07:58:25.565Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### 3104000004796 - Bolinhas Sexy Pop Morango

ID: cmr6kdm8g004f76siwyz7iasc. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:25.565Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 125305c8310ea3b6513c3fe899c9e0ae17f37f4d7457da6aff6a295dd1351480. Fonte: lot06-private-import-receipt.json; SHA-256 124679668bbd69a6ef93355625ee260e401ce330855abd451b4550923c9484c5.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### SEM SKU - Bolinhas Excitantes 50 Unidades

ID: cmr6k8485000d5qx7k4jl2b51. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### 3104000004715 - Mete Ficha Gel

ID: cmr6dj644002113u7u6kzmh1y. Preço Bling: R$ 12,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:25.565Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 0 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 044a13b68ac40814a9806822517f0845a918821ce07cf6973deeac36426eff12.

- Web: **Retido**. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.
- iOS: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED
- Android/backend: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.

### SEM SKU - Beijo Adormecida Loka Sensacao

ID: cmr6k83rl00045qx7mhp2zv21. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### 3104000004702 - GARGANTA PROFUNDA MAÇA VERDE

ID: cmr6kdfuj001376si7wo9u97r. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:25.565Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000003407 - Tesao De Jegue 10ml Sex

ID: cmr6kdomh005x76sizysv8rzo. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:25.565Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 e32a43dfbc27098686847c2f4b13ddb9c4fb1065205e213bdb1da2c986d505de. Fonte: lot06-private-import-receipt.json; SHA-256 554445dc7c3a412ff5bf7561051fb16120bf330ef7ab5ac3bc3ee051f70c2ffd.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Estimulante ingerível/energético: finalidade e alegações de efeito exigem enquadramento e instruções comprovados do fabricante. A aprovação fotográfica não comprova segurança/efeito por ingestão. Retenção documental interna, não rejeição oficial.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### SEM SKU - FORSEXY ICE MENTA 15ML

ID: cmr96me8w00255zir7s1pwvs5. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### 3104000003960 - GEL NAPEPEX SEXY

ID: cmr6kdklb003j76silp84rhvb. Preço Bling: R$ 12,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:25.565Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### 3104000010207 - Love Lub Uva — 60 g

ID: ka-bling-16706184586. Preço Bling: R$ 17,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:25.565Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 49752bcd4232eb0401860ee8d380f1a9fd38f72725ffceb2fa804f6948d7f9a8.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004807 - Bolinhas Sexy Caipirinha

ID: cmr6kdnf7005676sie3ojnf9h. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:25.565Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 541d22a333f7e689cde33f40eba7a3c74eb982f787ceebb5e3a2aa7356812ef2.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004806 - Bolinhas Sexy Smirnfuck

ID: cmr6kdnt0005f76simvxgd5s8. Preço Bling: R$ 12,00. Estoque Bling: 3. Consulta: 2026-12-16T07:58:25.565Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 a978136386356ae484e14f49761225324c595ac051eaffaf716fe62795c97488.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### SEM SKU - Pocao Do Amor

ID: cmr6kdlv6004676sijcxe1ww4. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### SEM SKU - Rala Loka Mel

ID: cmr6kdmq9004r76si79wbndag. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### 3104000004680 - CALCINHA COM CINTA

ID: cmr6i1tzm004mrhf8v4hsd8uk. Preço Bling: R$ 17,00. Estoque Bling: 38. Consulta: 2026-12-16T07:58:25.565Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### 3104000004816 - GEL YUMMY CAIPIRINHA

ID: cmr6kdpud006l76si98qekoz6. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:26.329Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000004815 - GEL YUMMY ICE MENTA

ID: cmr6kdqaj006u76sillm541lt. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:26.329Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000003405 - TESAO DE TOURO 20ML SEX

ID: cmr6kdoqx006076sib9tqgvsa. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:26.329Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000004388 - PERFUME DE CUECA SEXY

ID: cmr96mfv8002d5zirfy6vkto3. Preço Bling: R$ 12,00. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. SKU local não corresponde ao ID Bling; reconciliar pai e variantes reais. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Cadastro-pai/variações sem vínculo comercial completo; confirmar SKU, unidade, foto e saldo de cada variante. Sem saldo individual comprovado para este cadastro; não somar variantes presumidas. Embalagem/variações de Perfume de Cueca, Chicote ou Nocucedim não comprovadas. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: SKU_BLING_ID_MISMATCH; NO_VALIDATED_SKU_GALLERY; VARIANT_IDENTITY_AND_FULFILMENT_PENDING; STOCK_NOT_PROVEN; EXACT_PACKAGING_OR_VARIANTS_UNCONFIRMED; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: SKU_BLING_ID_MISMATCH; NO_VALIDATED_SKU_GALLERY; VARIANT_IDENTITY_AND_FULFILMENT_PENDING; STOCK_NOT_PROVEN; EXACT_PACKAGING_OR_VARIANTS_UNCONFIRMED; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. SKU local não corresponde ao ID Bling; reconciliar pai e variantes reais. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Cadastro-pai/variações sem vínculo comercial completo; confirmar SKU, unidade, foto e saldo de cada variante. Sem saldo individual comprovado para este cadastro; não somar variantes presumidas. Embalagem/variações de Perfume de Cueca, Chicote ou Nocucedim não comprovadas. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### 3104000000802 - PERFUME DE CALCINHA SEXY

ID: cmr96mr40003p5zirdgatlmbs. Preço Bling: R$ 12,00. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Cadastro-pai/variações sem vínculo comercial completo; confirmar SKU, unidade, foto e saldo de cada variante. Sem saldo individual comprovado para este cadastro; não somar variantes presumidas. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; VARIANT_IDENTITY_AND_FULFILMENT_PENDING; STOCK_NOT_PROVEN; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; VARIANT_IDENTITY_AND_FULFILMENT_PENDING; STOCK_NOT_PROVEN; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Cadastro-pai/variações sem vínculo comercial completo; confirmar SKU, unidade, foto e saldo de cada variante. Sem saldo individual comprovado para este cadastro; não somar variantes presumidas. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### SEM SKU - FORSEXY HOT LEITE CONDENSADO 30ML

ID: cmr96lwam00015ziru3tkwxhb. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### SEM SKU - MASCARA SENSUAL PRETA

ID: cmr96modb003d5zirku6szjek. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### 3104000001603 - DESODORANTE INTIMO BABASOUL

ID: cmr96mtrt00415zir9dwn4994. Preço Bling: R$ 24,00. Estoque Bling: 4. Consulta: 2026-12-16T07:58:26.329Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### 3104000004788 - GEL MASSAGEM SEMPRE VIRGEM

ID: cmr6kdix4002r76siha9cfmpj. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:26.329Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000004819 - GEL YUMMY CHICLETE

ID: cmr6kdppw006i76si7exjo4p6. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:26.329Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000004820 - GEL YUMMY FRAMBOESA

ID: cmr6kdq3d006r76si7hqmk02o. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:26.329Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000004817 - GEL YUMMY MORANGO

ID: cmr6kdqlu006z76si1wo25cpr. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:26.329Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000004935 - Tapa Mamilo Fosco X Vermelho

ID: ka-bling-16668111224. Preço Bling: R$ 12,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:26.329Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 469b9c60700f29cd6a454ec89be04e0697454203c939e5f1fa391e94dfeae885.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000008077 - Lubrificante Corporal Lubes 30ml

ID: ka-bling-16685449934. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:26.329Z. Marca: não informada no Bling; EAN: 7898597450239.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 eea19d836118e0594684302687cec96a52f74b578407a5c4e19281f4adfe6d8f.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Apto; sem estoque**. Lubrificante de cuidado íntimo/corporal, sem promessa de excitação/ereção na descrição factual nem anatomia explícita. Não inclui géis estimulantes/fetichistas. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004821 - GEL LAMB HORTELÃ

ID: cmr6kdi8a002d76si29sj7vw6. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:26.329Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000004822 - GEL LAMB YOGURTE

ID: cmr6kdics002g76sielt8s7j7. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:26.329Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000004701 - GARGANTA PROFUNDA MORANGO COM LICHIA

ID: cmr6kdfyy001676si49nkiell. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:26.329Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000000789 - Lubrificante Íntimo Sexy

ID: cmrc5e585001an3i4beecwa64. Preço Bling: R$ 12,00. Estoque Bling: 50. Consulta: 2026-12-16T07:58:26.329Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### 3104000004746 - Anel Peniano Sexy Bolinha Rosa

ID: cmr6evdt4000gy09wvqhfa679. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:26.329Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 6ad6372fe2b4ab5de0c9f09a98a5143ba0912ba96013d9d02c1039d520d3c185.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Anel peniano: finalidade envolve diretamente órgão sexual; os textos atuais descrevem penetração/estimulação genital. Retenção interna da apresentação atual por Apple 1.1.4, não proibição de toda a categoria nem rejeição oficial por SKU.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### SEM SKU - Satisfaction Caps Babaluu Moranguinho

ID: cmr6kdn67005076siv8a8675z. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### 3104000008081 - Vemvara Gel P/ Massagem Corporal

ID: ka-bling-16685462654. Preço Bling: R$ 12,00. Estoque Bling: -2. Consulta: 2026-12-16T07:58:26.329Z. Marca: não informada no Bling; EAN: 7898654001787.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 a5cd36a44e2598cba54ca1c0ca6e68c83358e0c72225cc4d9f082b013eeef38a.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004725 - GEL CHINÊS SEXY

ID: cmr6i1wem006jrhf8879yldkf. Preço Bling: R$ 12,00. Estoque Bling: -1. Consulta: 2026-12-16T07:58:26.329Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 c5011284a0f4b49acbd2f58c4d35636dff8a48cc66f6079f34ac0aa08871e214.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004808 - Bolinhas Sexy Tequila

ID: cmr6kdnxw005i76sisxtdnsw8. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:26.329Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 e8eb0dc537311111741900a35e506bbe21abe9c3abcebbb8ceda7a40dece260d.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004740 - Algema Prata Tradicional

ID: cmr6i1qs00024rhf8epg7l24e. Preço Bling: R$ 12,00. Estoque Bling: -20. Consulta: 2026-12-16T07:58:26.329Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 61831ac6287e4bab244f2fc55f0f1fd4fd902fa9767ae00e7db919925066b3e6. Fonte: lot06-private-import-receipt.json; SHA-256 bef90fd82533979a259f95ca2830d747ddb907ae26381194409e30d32553d1e0.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004810 - BEIJO FRESH

ID: cmr6kdg89001c76sia91jwe8v. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Há mais de um cadastro Bling para o SKU; resolver a duplicidade no cadastro oficial. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: AMBIGUOUS_EXACT_SKU; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: AMBIGUOUS_EXACT_SKU; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Há mais de um cadastro Bling para o SKU; resolver a duplicidade no cadastro oficial. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### SEM SKU - Bg Hot Baba Loob Bala Gel

ID: cmr6k83yy00075qx77zl9l7gz. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### 3104000004811 - BEIJO FRESH UVA

ID: cmr6kdgcq001f76sihqn1ma9d. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:26.329Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000004693 - Creme Adstringente Sexy — Close Love 15g

ID: cmr6dj2zb000g13u7lw9zadfs. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.125Z. Marca: não informada no Bling; EAN: 7899661744377.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000000811 - GEL BABBALLO FEMININO

ID: cmr6kdpgu006c76si7s64bi50. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.125Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000004955 - Duelo do Prazer — Namoro

ID: cmrc5e5le001gn3i409j9l092. Preço Bling: R$ 12,00. Estoque Bling: 7. Consulta: 2026-12-16T07:58:27.125Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### SEM SKU - Intt Lis In Sete Gel Anal

ID: cmr6kdh61001w76simki9ibeg. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### 3104000004719 - Hot Ice Gel

ID: cmr6dj54s001j13u7inzci53v. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.125Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 82f5dc2538a7cfb39ba26a694bfeb7df466de0bd130a2abc46af4874deae8443.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### SEM SKU - Intt Ooh Delicia Tutti Frutti

ID: cmr6kdhax001z76sij1vggaau. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### 3104000004700 - LUB-PLUS GEL15ML

ID: cmr6kdilq002m76sixl74ciri. Preço Bling: R$ 12,00. Estoque Bling: 10. Consulta: 2026-12-16T07:58:27.125Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### SEM SKU - Max Men Intense

ID: cmr6kdjod003976si0rgbgt45. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### SEM SKU - Melzinho Arabe Chillies

ID: cmr6kdjsr003c76sic0dw0d9l. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### SEM SKU - Pepper Ball Beijavel Morango

ID: cmr6kdlgs004076sianjarfr3. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### 3104000004698 - K-Med Gel Intimo

ID: cmr6dj35n000j13u7t2wkk0cm. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.125Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 f4fcb2a754b2bc3a0de214bf6309b3056b4ff142429610a1f26abffa8a9f0e68. Fonte: lot06-private-import-receipt.json; SHA-256 d7ab1bcfb1a970cbe8c7590c16c6ce2ec6bd81a6b3544dc26515cf8477bb9aed.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Apto; sem estoque**. Lubrificante de cuidado íntimo/corporal, sem promessa de excitação/ereção na descrição factual nem anatomia explícita. Não inclui géis estimulantes/fetichistas. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### SEM SKU - Prazer Ste Pico Pulse Gel

ID: cmr6kdmlv004o76sivd6mqfei. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### 3104000004832 - Gel For Sexy Leite Condensado

ID: cmrc5e4d50011n3i4j40msu1s. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.125Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 00adbd414fb880d1ca953291a4245196f113cccec393a845104f75b136b2e045. Fonte: lot06-private-import-receipt.json; SHA-256 8d12de044f05568b6e142067ee5d3bba87f17272bf5446dec744607bc2a7bcbb.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### SEM SKU - Tesao Sexy Energy

ID: cmr6kdozp006676si3do90fx5. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### SEM SKU - Kit Completo 45 Itens

ID: cmr6kdhum002476siedfu6527. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### SEM SKU - Kit Lubrificantes Intimos 10 Sabores

ID: cmr6kdhz6002776silx6jlh21. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### 3104000001671 - JOGO DE SEDUCÃO SEXY

ID: cmr6i1wuh006vrhf8t4dpnupu. Preço Bling: R$ 36,00. Estoque Bling: 11. Consulta: 2026-12-16T07:58:27.125Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### 3104000002207 - Gel Xana Loka Sexy

ID: cmr6kdglh001l76silmr5ykkg. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.125Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 8f2b1028bb4b329007f7cd074959d2c350aa77e99500ec3dcdff6b27a5f52fe0. Fonte: lot06-private-import-receipt.json; SHA-256 da869f70d6023fa935a866db96ad467fb17b8cb8f9eafb0c516ed900f8f37d90.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Nome/rótulo usa referência explícita ao órgão sexual e promoção de excitação/ereção. Apresentação atual retida por Apple 1.1.4; não alegar decisão específica da plataforma.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000003540 - Vibrador Golfinho Sexy

ID: cmrc5e3ep000yn3i40gh1dsy5. Preço Bling: R$ 12,00. Estoque Bling: 4. Consulta: 2026-12-16T07:58:27.125Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada.

### 3104000004833 - Xoxota Loka 18ml

ID: ka-bling-16667111052. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.125Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 bce515f1d0fba38d6b28a47974eee84d5e05c9f1495637ff193d1aee95297d45.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Nome/rótulo usa referência explícita ao órgão sexual e promoção de excitação/ereção. Apresentação atual retida por Apple 1.1.4; não alegar decisão específica da plataforma.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### SEM SKU - Magical Kiss Capsule Stepper

ID: cmr6kdjat003076si64hjzjz4. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### SEM SKU - Magical Kiss Capsule Wavy

ID: cmr6kdjjz003676siyf43cw70. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### 3104000004757 - Mini Bullet Duplo Sugador Rosa

ID: cmrc5e38d000vn3i4ik9q71xw. Preço Bling: R$ 24,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.125Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 d6b68c365bced81cbe16e575884fdb73ef7225df5018269521504c97a64d3f48.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004943 - PROTESE P SEXY NUDE

ID: cmr96nawc00655zirigwdg336. Preço Bling: R$ 24,00. Estoque Bling: -1. Consulta: 2026-12-16T07:58:27.125Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 62f1464c39f0e0e438db69c457e6d31122aec77fdce7657bb2faa8e209e59ea1.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Galeria exibe prótese com glande/escroto e anatomia genital reconhecível. Avaliação de incompatibilidade da apresentação atual com Apple 1.1.4; não é rejeição individual da Apple.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### SEM SKU - QUERO MAIS GEL SEGRED LOVE 20ML

ID: cmr96miy6002p5zir10h72p9x. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### 3104000001672 - CHICOTE SEXY

ID: cmr96mw6c004d5zirquma2giq. Preço Bling: R$ 12,00. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. SKU local não corresponde ao ID Bling; reconciliar pai e variantes reais. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Cadastro-pai/variações sem vínculo comercial completo; confirmar SKU, unidade, foto e saldo de cada variante. Sem saldo individual comprovado para este cadastro; não somar variantes presumidas. Embalagem/variações de Perfume de Cueca, Chicote ou Nocucedim não comprovadas. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: SKU_BLING_ID_MISMATCH; NO_VALIDATED_SKU_GALLERY; VARIANT_IDENTITY_AND_FULFILMENT_PENDING; STOCK_NOT_PROVEN; EXACT_PACKAGING_OR_VARIANTS_UNCONFIRMED; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: SKU_BLING_ID_MISMATCH; NO_VALIDATED_SKU_GALLERY; VARIANT_IDENTITY_AND_FULFILMENT_PENDING; STOCK_NOT_PROVEN; EXACT_PACKAGING_OR_VARIANTS_UNCONFIRMED; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. SKU local não corresponde ao ID Bling; reconciliar pai e variantes reais. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Cadastro-pai/variações sem vínculo comercial completo; confirmar SKU, unidade, foto e saldo de cada variante. Sem saldo individual comprovado para este cadastro; não somar variantes presumidas. Embalagem/variações de Perfume de Cueca, Chicote ou Nocucedim não comprovadas. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### 3104000005006 - PLUG M CORACAO CRISTAL

ID: cmr96n53t005f5zirr0ij0jsg. Preço Bling: R$ 36,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.125Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000004945 - PROTESE PP COM ESCROTO

ID: cmr96nbnq00695zira1fw8heu. Preço Bling: R$ 24,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.125Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### SEM SKU - EGG Silky

ID: cmr6dj7rk002v13u792cjcc0j. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### SEM SKU - Magical Kiss Capsule Silky

ID: cmr6kdj1m002u76simmbq3wvy. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### SEM SKU - Magical Kiss Capsule Spider

ID: cmr6kdj6a002x76sitq66wrtn. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### SEM SKU - Magical Kiss Capsule Twister

ID: cmr6kdjfc003376si9m5vkluj. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### 3104000000627 - UMIDIFICADOR EGG

ID: cmr6kdeh6000j76siv8kly4tu. Preço Bling: R$ 24,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.125Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### SEM SKU - Xana Eletrica Vibrador Liquido

ID: cmr6kdplh006f76sia00b0wcz. Preço Bling: Não confirmado. Estoque Bling: Não confirmado. Consulta: identidade/saldo pendente. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.
- iOS: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling.
- Android/backend: **Retido**. Pendência comercial/cadastral: MISSING_SKU_AND_BLING_ID; NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Sem correspondência única e válida de ID/SKU no Bling. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Cadastro sem SKU e ID Bling confiáveis; reconciliar sua identidade antes de associar estoque/foto. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Retenção registrada: Sem correspondência única e válida de ID/SKU no Bling.

### 3104000004831 - Gel For Sexy Hot Caramelo

ID: cmrc5e4jo0014n3i4w0hkgowd. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.125Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 4ca3e4b49c4e1873c941195471a6ac906a774bd8d6300007dab0e4373bcb1e2a. Fonte: lot06-private-import-receipt.json; SHA-256 acdc2d5b4434b027956b55abc97236161cebeedf7c80bd887d24973e426e79da.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004756 - VIBRADOR SEXY CONTROLE PRETO

ID: cmr6i23id00byrhf8b2wd1eny. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.125Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000004380 - Sexy Drink

ID: cmr6kdodo005r76si6000w8lq. Preço Bling: R$ 6,00. Estoque Bling: 6. Consulta: 2026-12-16T07:58:27.125Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 1d2115f5a4faf9f6d55c862bd42a4a739d1e0a8007c61221a3f6f3c7bcc98cf7. Fonte: lot06-private-import-receipt.json; SHA-256 5a3e130cd771eb969401a17594b79b89dc21784acc101f3df1c216b8bc814e91.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Estimulante ingerível/energético: finalidade e alegações de efeito exigem enquadramento e instruções comprovados do fabricante. A aprovação fotográfica não comprova segurança/efeito por ingestão. Retenção documental interna, não rejeição oficial.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000004773 - Love Lub Menta — 60 g

ID: ka-bling-16666565575. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.125Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 312c460259c3e70ddcb12ab74215406d6c29910cf8703861962522ef0b645db6.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004799 - Bolinhas Sexy Chocolate Com Avela

ID: cmr6kdo2d005l76sive60ssvs. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.909Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 15a2c8ff3a561960b3ea5f1ea8fbec0976c4c89041f4180fb3c497e280934c37.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004772 - Love Lub Menta Ice — 60 g

ID: ka-bling-16666565571. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.909Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 c585dafe71b20e1bbea38701c4f91fbb58d1e86f00b35bc5aeaff72f7973e928.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004792 - Bolinhas Sexy Pop Uva

ID: cmr6kdmhd004l76sic83id6x6. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.909Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 575beb8f2c47d208cbe3fbb3710763a87caf221d7ded46f70c73d275781bf5f7. Fonte: lot06-private-import-receipt.json; SHA-256 08c52c4ea353497ffad3477eb0edafcb038827088354e1cf27d3535efdc9cfdd.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004797 - Bolinhas Sexy Sem Desconforto

ID: cmr6kdgq1001o76sia38gelrf. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.909Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 e8efb73d5f5db8c5eb070f140d7c2dcdbd6fae04f3687b94e8eac3538d2827ad.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004859 - Bolinhas Sexy Olho De Tandera

ID: cmr96m333000n5zirxd7bxdah. Preço Bling: R$ 12,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:27.909Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 9a9807b62d1500829cd6349f19014f5470baef1c6b6da6e3b7adafefe0d3318b.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004742 - Anel Peniano Rosa De Orelha

ID: cmr6dj7lo002s13u70kq0pghm. Preço Bling: R$ 12,00. Estoque Bling: 3. Consulta: 2026-12-16T07:58:27.909Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 c1299fe6557738ab40e402368c9ee0381cd1d5c0c63b63b5af177aa14dcf509d. Fonte: lot06-private-import-receipt.json; SHA-256 9eced82e7e4a8705c46ed21d7f6f9b83e0d29eb4fa47590f4f9932b0ec9d9c71.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Anel peniano: finalidade envolve diretamente órgão sexual; os textos atuais descrevem penetração/estimulação genital. Retenção interna da apresentação atual por Apple 1.1.4, não proibição de toda a categoria nem rejeição oficial por SKU.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000004852 - Bolinhas Sexy Twister

ID: ka-bling-16667150008. Preço Bling: R$ 12,00. Estoque Bling: 12. Consulta: 2026-12-16T07:58:27.909Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 5c1311bab4a85bc11eac58dabf705c237cd76bbb27477a403c8ccdd5fda0e471.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000010199 - Bolinhas Sexy Pop Ice

ID: ka-bling-16706166767. Preço Bling: R$ 12,00. Estoque Bling: -1. Consulta: 2026-12-16T07:58:27.909Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 190ce037d37a0859a259f06a5be159e74823a21e25a21a886e6e51c04321e434.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004691 - Creme Multifunções Sexy

ID: cmr6i1v9q005mrhf8204u59sv. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.909Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 abcabf2eaca5adcd413864e605bcc77c05bff104deeda5b0b0eeb3b360e69fe5. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 d666f79aea46dad11c4b31dc516a93cab0ac1a0cad77b5ccd8c4675b4222d8f4.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000010200 - Bolinhas Sexy Viuva Negra

ID: ka-bling-16706170629. Preço Bling: R$ 12,00. Estoque Bling: 3. Consulta: 2026-12-16T07:58:27.909Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 08bbf1ae0c428cf8d521c340e196db1067594df06d71b1e0ed8d3966f769d125.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004775 - Love Lub Hot — 60 g

ID: cmr6kdihb002j76sip3kguxrg. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.909Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 225903b595efaf46398b6c24f6592bcce709967679789b4553ae7bb98501b048.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004903 - Tapa Mamilo Coração Fosco

ID: ka-bling-16667217804. Preço Bling: R$ 12,00. Estoque Bling: 8. Consulta: 2026-12-16T07:58:27.909Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 79699639cf650111504b8d59b6d59797c9eae8243ab07c769e8c13afb596f4ed.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000008043 - Love Lub Menta Ice — 60 g

ID: ka-bling-16685305553. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.909Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 18aeda653bde56bb89cb7b9de7319defcaa195576c0aa6a864cdf85020a64aba.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004699 - Lub-Plus Gel 100ml

ID: cmrc5e51h0017n3i4i7kn26q4. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.909Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: não comprovada para este cadastro; 0 foto(s) autorizada(s) para venda. 

- Web: **Retido**. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.
- iOS: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição.
- Android/backend: **Retido**. Pendência comercial/cadastral: NO_VALIDATED_SKU_GALLERY; EXISTING_HOLD: Saldo disponível no Bling não positivo; aguardar reposição. Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/prisma/migrations/20261216014500_adult_reviewed_gallery_publication/migration.sql: require_original_photo_for_publication; ka_catalog_private.photo_publication_approvals.
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Sem galeria comprovada para este SKU. Falta foto original e correspondência verificável. Saldo Bling não positivo; aguardar reposição real. Retenção registrada: Saldo disponível no Bling não positivo; aguardar reposição.

### 3104000004398 - Creme Excitante Femme 4g

ID: cmr6kdfdf000u76sixgqs2spv. Preço Bling: R$ 6,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.909Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 0bb806d7177d04a37dd2f0e91576927b03f15fcfa6a0170fcd4958d480853a75.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004856 - Bolinhas Sexy Guaraná

ID: ka-bling-16667150020. Preço Bling: R$ 12,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:27.909Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 1c9b70e20f6629c2a8b97568592d6baaaf4022302a81cc61e352115c22ffce70.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004753 - VIBRADOR SEXY CONTROLE BRANCO

ID: cmr6i23av00bsrhf8wc9yzvsj. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.909Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 37d0239acee86b330b24d9b39a12c92d13f27b0e6f476e6a246397680f4f52ed.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004723 - Dando uma Gostoso Gel

ID: cmr6dj6a4002413u7jyd5rj85. Preço Bling: R$ 12,00. Estoque Bling: 2. Consulta: 2026-12-16T07:58:27.909Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 0 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 1b8761d49974bccdb5754886a39f77cc8e51fc752c2806fae133b99e477fd03f.

- Web: **Retido**. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.
- iOS: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED
- Android/backend: **Retido**. Pendência comercial/cadastral: RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED Cliente/binário pendente conforme descrito acima.
- Regra responsável: backend/lib/adult-storefront.ts: adultWebProductWhere (active, PUBLISHED, APPROVED, WEB_FULL, price, stock); backend/prisma/migrations/20261203124022_catalog_commercial_holds/migration.sql: enforce_commercial_hold; backend/scripts/prepare-adult-commercial-publication.cjs: REGULATORY (internal nominal documentary hold, not proof of individual Anvisa prohibition).
- Política: Pendência técnica/comercial interna; sem proibição específica Apple/Google atribuída.
- Correção possível: Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original. Retenção documental interna por correspondência nominal com a RE 703/2026. Falta fabricante/CNPJ, composição e regularidade exatos; não é prova de que este SKU específico foi interditado.

### 3104000004851 - Bolinhas Sexy 100 Dor

ID: cmr96m9x3001l5zirl3tefk76. Preço Bling: R$ 12,00. Estoque Bling: 15. Consulta: 2026-12-16T07:58:27.909Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 b1bda80622a83908534904f28def636df57bd40db209571bebde0948bd65fb0f.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004750 - MINI VIBRADOR SEXY

ID: cmr6i1yn4008arhf81kn3sfpv. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:27.909Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 6f700a5a3a79a1206bc7b27cb05a31a81d43a8a74bf3a80929628d577bbdb6a4.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004844 - Lub K Gel 18g

ID: ka-bling-16667139404. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:28.683Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 544318a6d08115c561a5a08e70e3cedf4e7933e7fc9e1fd41fb165a59be949fc.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Apto; sem estoque**. Lubrificante de cuidado íntimo/corporal, sem promessa de excitação/ereção na descrição factual nem anatomia explícita. Não inclui géis estimulantes/fetichistas. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004791 - Bolinhas Sexy In Dolor

ID: cmr6kdh1c001t76si1qopngov. Preço Bling: R$ 12,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:28.683Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 c39078255675a05eccdbb6d6221cfcc3a7ba8c519129638c5fa0ca46f7b59e4f.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000008085 - Relaxana Gel D/ Massagem Corporal

ID: ka-bling-16685469902. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:28.683Z. Marca: não informada no Bling; EAN: 7898654001435.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 98373e76237aee9d572e0696af1819e664396a26d8aff2815e4e366656a17d7d.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004929 - Vibrador Premium 7 - Roxo

ID: cmrcj4dlf0004vrcc83ff52ba. Preço Bling: R$ 27,00. Estoque Bling: 3. Consulta: 2026-12-16T07:58:28.683Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 b49f913cbbc7f90be9c7c5adbc596593c968e8cd42b38dfbf2144d7bd9f7e645.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Fotografia do vibrador transparente apresenta anatomia fálica reconhecível. Acessório sexual não é genericamente proibido pela Apple; esta representação anatômica específica foi retida por 1.1.4.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 

### 3104000004924 - Vibrador Premium 2 - Rosa

ID: cmrc5e1l30004n3i482th2tdc. Preço Bling: R$ 27,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:28.683Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 8fad9bb0981bc983d5c1d45f5a9bce9a42f4be037362c23de1b8f6f28e45a8b8.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000000080 - KIT TAPA MAMILO DESCARTAVEL

ID: cmr6i1xde007arhf8yb25ic92. Preço Bling: R$ 12,00. Estoque Bling: -35. Consulta: 2026-12-16T07:58:28.683Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 8d31806bdac98f2baf4de881620a0f94201106e23c0c375d63e6bdefc9967061.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Embalagem exibe seios/nudez; produto de vestuário não é proibido em si, mas esta imagem atual é incompatível com apresentação não explícita. Preservar a fotografia e solicitar embalagem/foto oficial adequada.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000004749 - Anel Peniano Sexy Ursinho Preto

ID: cmr6evd9h0007y09wjqk960vj. Preço Bling: R$ 12,00. Estoque Bling: -1. Consulta: 2026-12-16T07:58:28.683Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 460cee0971642c4236b3c2d840e6a0f32150f5cadf13e9f1bd8f58a50db4e642. Fonte: lot06-private-import-receipt.json; SHA-256 3abac4b2ac9f3445b17fb867c3761000a27e9ec4d40254497c8c3efe28ddaa31.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Anel peniano: finalidade envolve diretamente órgão sexual; os textos atuais descrevem penetração/estimulação genital. Retenção interna da apresentação atual por Apple 1.1.4, não proibição de toda a categoria nem rejeição oficial por SKU.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. Saldo Bling não positivo; aguardar reposição real.

### 3104000004771 - Love Lub Morango — 60 g

ID: ka-bling-16666565564. Preço Bling: R$ 17,00. Estoque Bling: -1. Consulta: 2026-12-16T07:58:28.683Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 7242684efa8a16af4f16b9815f7d4b2277e6cb2122508441b3dd7416454213ca.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004774 - Love Lub Tutti Frutti — 60 g

ID: ka-bling-16666565555. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:28.683Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-sku-package-private-import-receipt.json; SHA-256 beafc779581d9e28eb116127c1540df7118717b48ab692f1beefbae40eeb3e7f.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004793 - Bolinhas Sexy Pop Sensação

ID: cmr6kdmcz004i76sil55g7wq3. Preço Bling: R$ 12,00. Estoque Bling: 1. Consulta: 2026-12-16T07:58:28.683Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-nongenerative-manifest.json; SHA-256 c61ac2156dbedad73651fbe0828f0ceca21be56cd8624433d06a623b9ee8c36b. Fonte: lot06-private-import-receipt.json; SHA-256 400395207509c35594c195cc6ad14764b503ed248db183c28f58679511c83fbe.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Disponível**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. 

### 3104000004726 - Amoxsex Gel

ID: cmr6dj5aq001m13u7esvupwv5. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:28.683Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 ddb6df34c57d787e57b38cdc2f455f7ed091885b34462d42dc9a64969ff67af5.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004904 - Tapa Mamilo Lanteloja Vermelho

ID: ka-bling-16667217806. Preço Bling: R$ 12,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:28.683Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: lot06-private-import-receipt.json; SHA-256 32412084b7322285778df473f260e32e5a4ae4b2cc8d3e75f8be84c02e3006d2.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000004386 - LENÇO UMEDECIDO INTIMO

ID: cmr6i1xp2007jrhf8hfngckb0. Preço Bling: R$ 17,00. Estoque Bling: 0. Consulta: 2026-12-16T07:58:28.683Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 1 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 764b88340a3f270b51d992b817d3c89ffc1dc86c959efd01b6e1206db6a80295.

- Web: **Apto; sem estoque**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Apto; sem estoque**. Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.
- Android/backend: **Apto; sem estoque**. Higiene/prevenção e cuidado íntimo; apresentação pessoal sem nudez, promessas de excitação ou atividade sexual explícita. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Liberação individual registrada no banco; não depende de limite de quantidade. Saldo Bling não positivo; aguardar reposição real.

### 3104000002208 - Gel Ku Loko Sexy

ID: cmr6kdgh5001i76siaup2gcmz. Preço Bling: R$ 17,00. Estoque Bling: 4. Consulta: 2026-12-16T07:58:28.683Z. Marca: não informada no Bling; EAN: não informado no Bling.

Galeria comercial existente: sim, correspondência registrada; 2 foto(s) autorizada(s) para venda. Fonte: adult-image-correction-manifest.json; SHA-256 fc6273e37c155221e472fff6194853bbf1f00936dc1f45f75c965b412c7c898c. Fonte: lot06-private-import-receipt.json; SHA-256 f8a02dca259a2adf6eb6b2c57aa04c66572f06b6440ca9359c404ea284638e41.

- Web: **Disponível**. Aprovação comercial registrada, independente de iOS/Android.
- iOS: **Retido**. Nome/rótulo usa referência explícita ao órgão sexual e promoção de excitação/ereção. Apresentação atual retida por Apple 1.1.4; não alegar decisão específica da plataforma.
- Android/backend: **Retido**. Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU. Cliente/binário pendente conforme descrito acima.
- Regra responsável: Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts.
- Política: [Apple](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) e [Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR); avaliação interna da apresentação, sem rejeição individual oficial comprovada.
- Correção possível: Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma. 
