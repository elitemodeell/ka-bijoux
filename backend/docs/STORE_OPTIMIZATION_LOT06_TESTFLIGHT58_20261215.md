# KA Bijoux — loja, Lote 06 e TestFlight 58

## Pacote prioritário — resultado final

**136 dos 137 SKUs do ZIP possuem galeria privada validada.** Foram reaproveitadas 98 artes idênticas, preservada uma galeria correta com versão alternativa e aplicadas 37 imagens adicionais. Quatro artes foram substituídas por tratamento não generativo da foto original do respectivo SKU, com verificação dos pixels. Todos os 137 SKUs foram conferidos no Bling. Os dois ZIPs e o CSV continuam intactos.

**Pendente no pacote: 3104000004846**, cuja etiqueta de preço encobre parte do rótulo. Falta uma fotografia limpa; o texto oculto não foi reconstruído.

**Total desta execução: 137 imagens aplicadas e 208 produtos distintos com galerias corrigidas**, preservando as 107 anteriores e os sete rascunhos. O catálogo tem 286 registros adultos; dois continuam disponíveis no iOS e os demais 284 permanecem fechados para distribuição. Nenhum produto novo foi liberado comercialmente. Nocucedim recebeu a imagem privada correspondente à referência oficial, mantendo seu bloqueio comercial e a pendência sobre apresentação/unidade entregue.

Babbaloo e Love Lub foram conferidos pelos SKUs, variantes e embalagens reais. A campanha renomeada como Babbaloo Tutti Frutti, já utilizada por outro SKU, foi substituída pela foto original vinculada ao SKU correto. Cinco novos rascunhos tiveram a classificação corrigida. Preservativos permanece uma categoria privada, sem autorização iOS.

Lista dos 137 SKUs e evidências: `artifacts/home-adult-shortcut/lot06-sku-package-final-evidence.json`, `lot06-sku-package-private-import-receipt.json`, `lot06-sku-package-photographic-repairs.json` e `lot06-sku-package-private-taxonomy.json`. As seções sobre a primeira pasta abaixo registram a etapa anterior ao recebimento do ZIP.

Entrega verificada em 2026-12-16T00:25:14.900Z. Projeto original: `C:\projeto\KA Bijoux`. Backend oficial: https://kabijoux.com.br. Publicação: `dpl_56HZ82zPnSVC5qLwcAPm3dssDgN9`, região `gru1` (São Paulo).

**TestFlight 1.1.4 (58): disponível para instalação interna.** Apple: `VALID / IN_BETA_TESTING`; grupo existente `Team (Expo)`, inclusão confirmada. [App Store Connect](https://appstoreconnect.apple.com/apps/6798015933/testflight/ios). Não houve submissão definitiva para revisão/publicação na App Store.

## Desempenho e correções

A vitrine esperava a rede porque a persistência pública estava desativada. A assinatura de cada resposta lia tabelas completas. As relações do catálogo geravam várias viagens sequenciais ao banco. O runtime estava em iad1, nos EUA, enquanto o Supabase oficial é sa-east-1; o Fluid Compute também mantinha iad1, apesar de o repositório já configurar gru1. O processo de publicação passou a verificar a configuração ativa e a região realmente implantada.

Foram implementados cache público persistente validado, exibição imediata do cache com atualização em segundo plano, primeiros oito produtos em uma consulta com relações, seções secundárias independentes e revisão transacional pequena que invalida alterações de preço, estoque e política. O checkout continua consultando os valores e a autorização atuais.

Na área privada, a entrada consulta diretamente o catálogo autorizado. O status Didit não é reconciliado novamente para uma comprovação já válida. Identidade e comprovação são reaproveitadas somente dentro da mesma requisição; catálogo e imagens têm cache limitado e protegido, com limpeza ao sair, trocar sessão ou revogar. Toda entrega pelo servidor continua sujeita à autorização atual e à elegibilidade do produto.

| Observação HTTP na estação Windows | Antes | Depois |
|---|---:|---:|
| Catálogo completo da home, primeira resposta | 6.645 ms | 313 ms |
| Catálogo completo, cache do servidor | 885 ms | 91 ms |
| Primeiros oito produtos, nova rota reduzida | inexistente | 582 ms |
| Primeiros oito, cache do servidor | inexistente | 86 ms |

As observações frias são a primeira chamada observada após publicação, com hit/miss registrado; não representam reinicialização forçada do runtime. A comparação não mede desenho nativo, Wi-Fi ou rede celular no iPhone. Os 19 segundos relatados pelo cliente não foram reproduzidos como cronômetro físico nesta estação. Tempos dos handlers privados, fotos e limites de medição constam do JSON da entrega. As metas de 0,5 s para desenho com cache e 1 s para entrada no iPhone ainda precisam de medição no aparelho; não foram declaradas atingidas por inferência.

**Amostra fria posterior à importação: 2.582 ms**, com 245 ms na leitura da revisão e 675 ms no carregamento cronometrado do catálogo. As três chamadas seguintes, com cache do servidor, levaram 312, 114 e 113 ms. A primeira amostra após a publicação havia levado 582 ms. Portanto a meta de 2 s sem cache não foi atingida consistentemente. O tempo restante inclui etapas fora dessas consultas cronometradas; não foi separado entre inicialização da função, transporte e cliente. Não foi apresentado como uma medição de renderização no iPhone.

## Nova tela

Interface vinho/bordô/rosé/dourado, banner proporcional, busca, categorias com fotos autorizadas, ordenação, favoritos, carrinho, duas colunas e carregamento incremental. Categorias vazias ou sem produtos autorizados não aparecem. Foram retiradas a confirmação repetida de maioridade, a paginação 1/1 e os botões redundantes. O painel existente passou a listar os cadastros privados completos com paginação e imagens carregadas sob demanda.

Capturas locais privadas: `artifacts/adult-media/official-age-catalog-verified-390-1.png` e `official-age-catalog-verified-320-1.35.png`. São renderizações do componente nativo por React Native Web/Chromium com dados oficiais e fronteira de autenticação controlada; não são capturas de um iPhone físico.

## Importação comprovada

**118 arquivos encontrados**, sem subpastas ou ZIPs: 117 hashes únicos, 109 SKUs identificados e uma campanha sem identidade. Apenas quatro SKUs distintos estavam escritos nos nomes; os demais foram reconciliados individualmente com fotografias e cadastros do Bling. Não há evidência de 137 SKUs nessa pasta.

**100 imagens de 100 SKUs aplicadas ao catálogo privado**: 43 cadastros existentes (12 identidades reconciliadas) e 57 novos rascunhos de SKUs reais do ERP. Um duplicado binário e sete versões alternativas foram descartados da importação. As 107 galerias e sete rascunhos anteriores foram preservados; 31 produtos receberam campanha adicional sem substituir a foto anterior. O total é 176 produtos distintos com galerias corrigidas, e não 207.

WebP até 1.400 px e miniaturas de 256/512 px foram gravados somente no bucket privado oficial e conferidos por hash após leitura. Nenhuma chamada generativa foi utilizada nesta rodada. Todos os 118 originais em Downloads conservaram seus hashes. Lista completa dos 100 SKUs, origem e hashes: `artifacts/home-adult-shortcut/lot06-final-evidence.json` e `lot06-private-import-receipt.json`.

Babaluu foi separado de Baba de Moça e vinculado às variantes reais. As oito variantes Love Lub foram conferidas; as campanhas com tampas incorretas foram recusadas em favor das versões correspondentes. Nomes e descrições foram padronizados com Bling e rótulos verificáveis; composição, medidas, eficácia e regularidade não foram inventadas. As fotos próprias permanecem independentes da sincronização de imagens do ERP.

## Artes inicialmente rejeitadas — histórico da primeira pasta

Esta tabela registra as rejeições iniciais. O resultado atual do pacote prioritário está no início deste documento; os casos recuperados não continuam pendentes por causa desta tabela histórica.

| SKU / identificação | Motivo específico |
|---|---|
| 3104000004694 | Bling mostra EGG Stepper/Magical Kiss; a campanha mostra Easy Beat e outra estampa/embalagem. Não corresponde ao SKU. |
| 3104000008199 | Dados foram acrescentados à composição do jogo; a quantidade e os componentes do kit não estão comprovados na referência original. |
| 3104000004846 | A arte mantém etiqueta de preço R$ 10 no produto. Não importada como arte final sem preço; não reconstruí o rótulo. |
| Sem SKU — Loka Estudante | Loka Estudante: arquivo sem SKU, nenhuma identidade exata encontrada no cadastro/consulta Bling por Estudante. Não atribuído por semelhança. |
| 3104000008079 | Lubrigel sachê: original L:26CT8TA; arte L:28CT8TA. Texto de lote foi alterado; não foi reconstruído ou corrigido artificialmente. |
| 3104000001767 | Preservativos Rilex: SKU candidato 3104000001767 não tem foto original no Bling; marca, kit e sabores da campanha não puderam ser vinculados com segurança. |
| 3104000003405 | Tesão de Touro: SKU 3104000003405 sem foto original atual no Bling. Não comprovada a apresentação exata da campanha. |
| 3104000004690 | A embalagem original diz ORGASTIC LOVE; a arte altera o nome para ORGASM LOVE. Rótulo divergente. |
| 3104000004744 | Dedeira roxa: a referência mostra dedeiras texturizadas em outra embalagem; a arte apresenta um dispositivo alongado com outro formato. Modelo não corresponde. |
| 3104000004829 | Hot Menta: referência atual 15 ml em outra apresentação; campanha cria caixa Forsexy 30 ml. Volume e embalagem divergentes. |

Pendências de dados: cinco SKUs têm saldo negativo no Bling (4749, 8044, 8081, 4740 e 4847, todos com prefixo 310400000). Os saldos locais existentes foram preservados. Os 57 novos rascunhos não têm peso/medidas confirmados na origem e permanecem privados; não receberam dimensões fictícias. Marca estava vazia nos 100 cadastros do ERP e EAN em 86; informações de marca foram acrescentadas somente quando comprováveis nos rótulos. Ausência de EAN não foi transformada em exigência inventada da Apple.

## Disponibilidade e testes

**iOS: dois produtos disponíveis** após comprovação válida: Desodorante Íntimo Doce Paixão (3104000004310) e Tutti Frutti (3104000004311), ambos R$ 17 e saldo 1. Android: catálogo adulto continua fechado. Web adulta: flags gerais existentes continuam fechadas. Os demais registros adultos continuam bloqueados individualmente; a importação fotográfica não aprova comercialmente nem concede elegibilidade iOS.

1288 testes aprovados, zero falhas e 6 ignorados; os três testes de integração oficiais foram executados separadamente com leitura real do banco/Storage. TypeScript web e mobile aprovados; build Vercel e build iOS concluídas. O candidato publicado passou por 23 verificações remotas de navegação, autenticação, webhook, mídia privada e administração. Oito layouts entre 320–430 px e fontes 1/1,35 passaram pela inspeção visual.

Os handlers oficiais retornaram os dois produtos, categorias, detalhes, fotos e seleção direta para checkout. Esses produtos não têm variações. Carrinho, estoque compartilhado, variações, Pix/cartão e revogação foram cobertos pelas respectivas suítes; não houve impersonação de cliente, compra cobrada nem teste físico no iPhone. Portanto a jornada paga no aparelho não foi declarada concluída.

Nenhuma conta, projeto, Supabase, Bundle ID, verificação Didit ou proteção de mídia foi trocada. Nenhum clone ou worktree foi criado. Os registros de worktrees preexistentes foram preservados e não foram avaliados para remoção.
