# KA Bijoux — causa da indisponibilidade +18 na build56

## Resultado confirmado

O lote anterior contém exatamente22 cadastros, não22 autorizações para iOS. O relatório adult-commercial-review.json de15/12 às00:27UTC registrou A=0, B=20, C=2. A consulta atual ao banco oficial encontrou zero produtos desse lote aprovados para APP_STORE e zero aprovações por canal no conjunto198. Nenhuma decisão de aprovação desses22 foi localizada no histórico consultado.

A captura do usuário mostra corretamente maioridade comprovada. O erro de expectativa está na implementação do catálogo: a build56 não contém consulta de produtos na tela Sex Shop. Ela renderiza uma mensagem fixa para qualquer estado VERIFIED. O SHA-256 da tela atual coincide com o inventário efetivamente enviado da build56. A distribuição atual foi reconfirmada na Apple: VALID / IN_BETA_TESTING.

## Cadeia de bloqueios

1. mobile/app/sex-shop.tsx: ramo verified com mensagem fixa, sem listagem de produto.
2. backend/lib/google-play-distribution.ts: exclusão local geral de isRestrictedProduct/sex-shop, inclusive APP_STORE. A regra não foi retornada pela Apple.
3. backend/app/api/admin/app-store-distribution/route.ts: impede aprovar conteúdo detectado como restrito nesse fluxo; aceita somente GENERAL/LINGERIE_NEUTRAL.
4. backend/lib/adult-commercial.ts: decideAdultReview registra decisões WEB_FULL e declara appChannelsUnchanged; não autoriza iOS.
5. Banco:22 inativos, HIDDEN, REVIEW, ADMIN; APP_STORE=PLAY_REVIEW_REQUIRED. Produto/categoria/subcategoria sem aprovação correspondente.
6. Produção: ADULT_CATALOG_ENABLED=false e ADULT_MEDIA_PRIVATE_READY=false; canReadAdult fica fechado mesmo com prova válida. Nenhuma flag foi alterada.
7. mobile/lib/product-media-policy.ts: recusa /api/adult/ e bucket adulto; serializers/rotas de imagem também exigem aprovação e origem compatível. Remover só o texto não faria as imagens ou o checkout funcionarem.

São bloqueios internos, com mistura de revisão pendente e política preventiva mais ampla. Não há evidência de que a Apple tenha ordenado bloquear cada SKU ou toda a categoria. Isso também não é evidência de que ela tenha aprovado os22 produtos. A [diretriz1.1.4](https://developer.apple.com/app-store/review/guidelines/#objectionable-content) trata conteúdo explicitamente sexual; não se deve presumir elegibilidade só por classificação18+ nem proibir todo cosmético só por estar em uma categoria local.

## Comunicação da Apple

A mensagem da build56 consultada trata ITMS-90725: aviso sobre SDK e exigência futura para novos envios, sem rejeição por catálogo adulto. [Mensagem original](https://mail.google.com/mail/u/?authuser=brunorochalp3%40gmail.com#all/1a279c39ad3cad72). Busca específica por rejeição/Guideline/Action Needed da KA não retornou mensagens. Limite: a caixa conectada não substitui uma auditoria completa do histórico do Resolution Center. O estado atual da build é válido e em teste interno.

## Os22 cadastros e o impedimento individual

Todos estão sem aprovação APP_STORE, com as restrições descritas acima; a coluna seguinte destaca bloqueios adicionais. Coincidência nominal sanitária não prova o fabricante exato, mas exige esclarecer sua identidade antes de venda.

| SKU | Produto | Revisão atual | Estoque local | Indício sanitário nominal a esclarecer |
|---|---|---|---:|---|
| 3104000004711 | Paracetaduro Sexy Gel | REVIEW_REQUIRED | 1 | GEL PARA MASSAGEM CORPORAL PARACETADURO |
| 3104000004694 | Masturbador EGG Stepper Rosa | BLOCKED | 7 | Sem coincidência específica neste cruzamento; não é liberação sanitária |
| 3104000004713 | Vamos Ser Feliz Gel | REVIEW_REQUIRED | 10 | GEL PARA MASSAGEM CORPORAL VAMOS SER FELIZ |
| 3104000004723 | Dando uma Gostoso Gel | REVIEW_REQUIRED | 2 | Sem coincidência específica neste cruzamento; não é liberação sanitária |
| 3104000004708 | Janumete Gel | REVIEW_REQUIRED | 3 | Sem coincidência específica neste cruzamento; não é liberação sanitária |
| 3104000004710 | Pirocaxona Gel | REVIEW_REQUIRED | 5 | Sem coincidência específica neste cruzamento; não é liberação sanitária |
| 3104000004310 | Desodorante Íntimo Doce Paixão | REVIEW_REQUIRED | 1 | Sem coincidência específica neste cruzamento; não é liberação sanitária |
| 3104000001491 | Nabucetim Sex 18ml | REVIEW_REQUIRED | 3 | GEL PARA MASSAGEM CORPORAL NABUCETIM |
| 3104000002208 | GEL KU LOKO SEXY | REVIEW_REQUIRED | 5 | Sem coincidência específica neste cruzamento; não é liberação sanitária |
| 3104000004804 | BOLINHAS SEXY BABALUU MORANGO | REVIEW_REQUIRED | 1 | Sem coincidência específica neste cruzamento; não é liberação sanitária |
| 3104000004380 | SEXY DRINK | REVIEW_REQUIRED | 6 | Sem coincidência específica neste cruzamento; não é liberação sanitária |
| 3104000004794 | BOLINHAS SEXY POP MORANGO C/ CHAMPANHE | REVIEW_REQUIRED | 1 | Sem coincidência específica neste cruzamento; não é liberação sanitária |
| 3104000004792 | BOLINHAS SEXY POP UVA | REVIEW_REQUIRED | 0 | Sem coincidência específica neste cruzamento; não é liberação sanitária |
| 3104000004311 | Desodorante Íntimo Tutti Frutti | REVIEW_REQUIRED | 1 | Sem coincidência específica neste cruzamento; não é liberação sanitária |
| 3104000004707 | Beijo Grego Gel | REVIEW_REQUIRED | 1 | Sem coincidência específica neste cruzamento; não é liberação sanitária |
| 3104000004712 | Fofatoba Gel | REVIEW_REQUIRED | 5 | Sem coincidência específica neste cruzamento; não é liberação sanitária |
| 3104000004703 | Kama Sutra Gel | REVIEW_REQUIRED | 4 | Sem coincidência específica neste cruzamento; não é liberação sanitária |
| 3104000004705 | Metioulate Gel | REVIEW_REQUIRED | 2 | GEL PARA MASSAGEM CORPORAL METIOULATE |
| 3104000004688 | PAU DE CAVALO SPRAY 40ML SEXY | REVIEW_REQUIRED | 1 | Sem coincidência específica neste cruzamento; não é liberação sanitária |
| 3104000004704 | Rivosex Gel | REVIEW_REQUIRED | 5 | GEL PARA MASSAGEM CORPORAL RIVOSEX |
| 3104000003408 | TESAO DE EGUA 10ML SEX | REVIEW_REQUIRED | 3 | Sem coincidência específica neste cruzamento; não é liberação sanitária |
| 3104000004392 | TESAO DE VACA 10ML SEX | REVIEW_REQUIRED | 2 | Sem coincidência específica neste cruzamento; não é liberação sanitária |

Os desodorantes3104000004310 e3104000004311 são candidatos a uma avaliação de apresentação neutra, não produtos já aprovados. Para concluir essa revisão faltam identificação comprovada do fabricante e apresentação/rotulagem completa, origem/autorização e documentação comercial/sanitária aplicável. Não foi inferido CNPJ ou regularidade pela imagem gerada/corrigida. O Masturbador EGG3104000004694 possui bloqueio explícito; Bolinhas Uva3104000004792 não possui estoque. Nenhum foi reclassificado automaticamente.

## Execução e limite real

Consultas atuais de banco, histórico, flags, configuração Didit e Apple concluídas. Testes atuais:145 aprovados cobrindo distribuição, retorno nativo, revisão comercial, mídia, carrinho e checkout. Esses testes comprovam as proteções e a causa do bloqueio; não são evidência de catálogo positivo em produção. A própria captura é evidência de verificação aceita sem produtos. Não houve impersonação de cliente, compra real, criação de prova de idade nem liberação de SKU.

A liberação anterior não foi implementada. Não foi publicada uma correção de disponibilidade nem gerada outra build nesta rodada, porque não existe um conjunto de produtos elegíveis aprovado/comprovado para colocar na vitrine com segurança. O objetivo de exibir e comprar esses itens no iPhone continua pendente; não foi declarado resolvido. Uma build nova que apenas trocasse a mensagem repetiria o problema.

Antes de distribuir a correção funcional, é necessário fechar uma lista específica e documentada de apresentação neutra permitida, registrar a revisão por APP_STORE e implementar/testar a seleção autenticada, proxy privado de imagens, detalhes/variantes/carrinho/checkout por esse mesmo critério. Não ligar flags globais, não abrir bucket e não usar a web completa como desvio. A autorização do proprietário para esta investigação não substitui o material comercial/sanitário ausente.

107 galerias e sete rascunhos preservados; nenhuma imagem, preço, estoque, Didit ou política foi modificada. Nenhuma comunicação externa enviada.
