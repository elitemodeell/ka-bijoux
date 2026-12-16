# KA Bijoux — implementação de desempenho, TestFlight 59

Projeto original: `C:\projeto\KA Bijoux`. Bundle `com.kabijoux.app`, EAS `0d5ab81a-3a19-47f3-96e6-90d8e2767e93`, App Store Connect `6798015933`. Nenhum clone, worktree, conta, ambiente ou catálogo paralelo foi criado. As mudanças desta rodada são de código e distribuição, sem alterações comerciais no banco.

## Implementado

- FlashList **2.0.2 já instalada**, compatível com RN 0.81.5 / Expo 54 / New Architecture existente. Janela de desenho de 240 pontos, cartões memoizados, callbacks estáveis e estado reiniciado quando uma célula é reciclada. O estado de uma compra assíncrona não é transferido para outro produto.
- `native-adult-page.ts`: seleção, filtros, ordenação, paginação, contagem, categorias e cartões numa única consulta SQL parametrizada. Somente a página recebe imagens e variações completas; o aplicativo não recebe o catálogo inteiro. O backend exige comprovação atual e mantém as permissões individuais do produto, categoria, subcategoria e mídia. A validação comercial existente permanece como defesa adicional.
- Cache privado existente ampliado com compartilhamento de requisições concorrentes, cancelamento quando o último consumidor sai, limite de 12 páginas e validade de 30 segundos. Respostas de uma sessão encerrada ou de um token anterior são descartadas. Nenhum catálogo privado é persistido em disco.
- Prefetch da primeira página depois da comprovação documental e da próxima página depois de uma resposta autorizada. A navegação não aguarda o prefetch; a tela participa da mesma requisição. O backend continua autorizando cada requisição HTTP. A revalidação periódica preserva páginas abertas quando o ETag não muda e atualiza a seleção se o catálogo mudar.
- `expo-image` mantém miniaturas privadas de 256 px, cache somente em memória, chaves por proprietário e geração da sessão, transição progressiva e limpeza ao encerrar a sessão. Removido estado de opacidade que provocava renderizações adicionais ao carregar a fotografia. Originais e objetos privados foram preservados.
- Skeleton com quatro cartões e **uma animação nativa compartilhada**, sem temporizador JavaScript por quadro; `isInteraction:false`, pausa em segundo plano, respeito a Reduzir Movimento e liberação das assinaturas ao desmontar.
- Diagnóstico local mostra desenho inicial da lista, renderizações, consultas, consumidores e entradas do cache. Não envia dados, tokens ou URLs privadas. Esses contadores não medem a memória residente do processo iOS.
- Nenhuma dependência adicionada. TanStack Query não foi necessário: o cache existente passou a atender compartilhamento, cancelamento, paginação e isolamento de sessão.

## Evidências mensuráveis

Comparação intercalada do handler da build 58, commit `6c24f0a`, com o handler novo, na mesma rede Windows e banco oficial. Autenticação controlada na fronteira do teste; sem personificação de cliente, sessão Didit nova ou gravação de pedido.

| Medida | Build 58 | Código da build 59 |
|---|---:|---:|
| Mediana do catálogo sem cache, três amostras | 1.199 ms | 246 ms |
| Consultas de leitura por catálogo | 5 | 1 |
| Comandos do protocolo, incluindo transação/configuração | 8 | 4 |
| Produtos retornados | 2 | 2 |
| JSON dos mesmos dois cartões | 2.209 bytes | 2.183 bytes |

Redução observada de **79,5%** na mediana desse handler, sem incluir lançamento nativo, rede do iPhone ou autenticação real. Amostras: `build59-before-after-handlers.json`. O primeiro acesso antigo incluiu inicialização/conexão e levou 1.866 ms; não foi usado isoladamente para calcular a melhoria.

`EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)` da consulta real: **12,14 ms de execução** e **4,647 ms de planejamento**. Foram inspecionados 37 índices existentes. O plano usa índices de categoria/publicação dos produtos, imagens por produto/ordem, variações por produto/ativo/ordem e mídias por produto. A leitura sequencial pequena das categorias não justificou outro índice. Não foram criados índices redundantes nem alteradas RLS/permissões. Evidência completa: `build59-pagination-plan.json`.

Teste de produção React Native Web / Chromium com a **FlashList realmente instalada e o ProductCard atual**, 500 itens sintéticos apenas na memória do navegador. Fotografias substituídas por blocos neutros neste teste de rolagem; ele não representa disponibilidade comercial ou consumo de memória nativa.

| Mesma sequência de rolagem | FlatList anterior | FlashList atual |
|---|---:|---:|
| Renderizações após o desenho inicial | 384 | 64 |
| Pico de células montadas | 42 | 12 |
| Células montadas no final da rolagem | 20 | 12 |
| Nós DOM no final | 271 | 170 |
| Células após desmontar | 0 | 0 |
| Abertura de detalhes / adição ao carrinho | 1 / 1 | 1 / 1 |

Evidência: `build59-virtualization-stress.json`. São **83,3% menos renderizações** nesse cenário. Sem erros de execução ou transbordamento horizontal. Não é medição de FPS, RAM ou bateria de iPhone.

Fotografias e dados oficiais foram verificados separadamente pelos handlers reais: os SKUs **3104000004310** (Doce Paixão) e **3104000004311** (Tutti Frutti), R$ 17,00, saldo 1 cada, detalhes, fotografias privadas e seleção direta para o carrinho. Miniaturas de 3.350 e 2.862 bytes. A autorização foi uma fronteira controlada de teste, o banco e o Storage eram reais; nenhum pagamento foi criado. Oito layouts de 320/375/390/430 px e escalas de fonte 1/1,35 conferidos em Chromium/RNW, com imagens oficiais locais protegidas. Verificação visual realizada.

## Regressões históricas e limite ainda observado

O código anterior ao catálogo iOS (`55ffd24`, associado à fase da build 54) apresentava apenas a mensagem de indisponibilidade, sem a mesma loja utilizável. Não é uma base válida para comparar rolagem de produtos. A primeira seleção nativa (`6fc8848`) adicionou uma consulta de status antes do catálogo e cartões em ScrollView; o fingerprint do catálogo percorria 14 tabelas em cada validação. A build 58 já havia removido essa varredura, aproximado a computação do banco em São Paulo e separado a primeira prateleira pública das consultas secundárias. Esta rodada remove a leitura integral de candidatos no endpoint adulto e acrescenta reciclagem, coalescência e prefetch.

Os binários antigos **não foram executados em iPhone** nesta sessão; não existem dados comparáveis de FPS/lançamento nativo anteriores. Foram recuperados o código histórico e os metadados dos artefatos oficiais, sem baixar cópias dos aplicativos. IPA da build 54: 26.219.447 bytes; build 58: 26.233.001 bytes. A comparação não permite atribuir uma regressão nativa a uma funcionalidade isolada.

**Partida a frio não está declarada resolvida.** A primeira chamada pública após esta publicação levou **8.151 ms**, com aproximadamente **659 ms registrados dentro do endpoint**; a seguinte levou **108 ms**. As outras chamadas públicas ficaram entre 65 e 450 ms nessa rodada. A diferença não instrumentada pode envolver inicialização da plataforma, conexão e rede; não foi atribuída a uma causa única sem evidência. O cache público já existente reduz a espera ao retornar à home, mas não prova a meta de dois segundos numa primeira instalação. Evidência integral, inclusive o resultado ruim: `build59-first-publication-http.json`.

## Segurança, preservação e publicação

Backend publicado: `dpl_5RcEeCMPUGYcbGuLRx4Nm3JA3GBq`, projeto Vercel `ka-bijoux-backend`, equipe `elite-modell-s-projects`, região `gru1`. Manifesto `4d4dca1fbd8e4f6f98c3337bd314dc77c030c0cde6648c724135674cfd19b258`. Identidade e projeto foram verificados antes da promoção. **23 verificações remotas passaram**, incluindo negação sem comprovação, token inválido, mídia privada, origem e assinatura do webhook. Domínio: https://kabijoux.com.br.

Permanecem dois produtos autorizados no iOS e **284 registros adultos bloqueados individualmente**. Didit, flags web, restrições Android, preços, estoque, SKUs, pagamentos, categorias gerais e o conjunto de galerias não foram alterados. A prova de preservação confirmou 107 galerias, 106 hashes de ativos anteriores, sete rascunhos e as 137 imagens aplicadas na entrega anterior. Bucket privado confirmado.

Build solicitada: **1.1.4 (59)**, EAS `6f6548e3-abea-4168-95f9-6dc1e2e8772f`, perfil `testflight-adult-security`, OTA desabilitado. Mesmo certificado, perfil de distribuição e grupo `Team (Expo)`. O arquivo de distribuição tem 20,6 MB, foi gerado diretamente do repositório original e contém zero imagens restritas ou artefatos privados. O resultado efetivo de compilação, submissão e processamento Apple está nos recibos `ios-eas-build-59.json`, `storefront-ios-submission-59.json` e `ios-apple-testflight-59.json`; esses recibos são a fonte do status, sem antecipar a conclusão da Apple.

Não houve acesso a um iPhone físico nem execução de pagamento real. A build interna permite completar essa medição com as contas documentariamente verificadas já existentes, sem lista de e-mails ou verificações adicionais. Nenhum projeto ou worktree temporário foi criado nesta rodada; os worktrees antigos foram preservados.


## Resultado final confirmado

**1.1.4 (59) disponível no TestFlight interno.** Apple: `VALID/IN_BETA_TESTING`; grupo existente `Team (Expo)`, inclusão confirmada. Compilação EAS e submissão concluídas. Sem revisão/publicação definitiva na App Store.

Suíte: **1294 testes passaram, zero falhas**. Oito testes opt-in ficaram fora da suíte; cinco integrações oficiais pertinentes foram executadas separadamente e passaram. Os três restantes são envio de e-mail e jornadas administrativas fora desta alteração. Após o ajuste final de busca, as cinco integrações e 21 testes de segurança pertinentes passaram novamente. TypeScript do mobile e backend passou.

IPA 59: **26.237.525 bytes**, acréscimo de 4.524 bytes sobre a build 58. Nenhuma dependência adicionada.

A busca foi conferida com termos sem acento, inclusive `desodorante intimo` e `Doce Paixao`, preservando a paginação no banco.
