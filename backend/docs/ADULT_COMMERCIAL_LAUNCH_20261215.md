# KA Bijoux — implantação comercial +18 — 15/12/2026

Vitrine oficial publicada: https://kabijoux.com.br/categoria/sex-shop. Backend dpl_CM1idBAmPhS7cby8d3rCmUZ2NhQD. Compatível com TestFlight **1.1.4 (59)**; nenhuma nova build necessária.

## Resultado aplicado

| Indicador | Total |
|---|---:|
| Cadastros adultos | 286 |
| Correspondência oficial no Bling | 255 |
| Saldo Bling positivo comprovado | 127 |
| Saldo Bling zero ou negativo | 127 |
| Saldo comercial não confirmado (31 identidades + 1 pai sem saldo próprio) | 32 |
| Galerias corrigidas preservadas | 208 |
| Galerias com vínculo comercial SKU confirmado | 207 |
| Rascunhos de variantes Caneta preservados | 7 |
| Cadastros comercialmente aprovados para web | 173 |
| Disponíveis para venda na web | 83 |
| Aprovados, aguardando reposição | 90 |
| Retidos por pendência comercial/cadastral/regulatória | 113 |
| Disponíveis na seleção iOS protegida | 8 |
| Disponíveis no Android | 0 |

Os 113 retidos e os 90 aprovados sem estoque explicam os 203 que não aparecem na vitrine. Há 44 produtos com saldo positivo entre os retidos. Fotografias prontas não foram refeitas ou removidas. As sete variantes da Caneta são fotografias comprovadas, mas não comprovam o SKU do cadastro-pai; por isso os números 208 galerias e 207 vínculos comerciais são diferentes.

## Correções executadas

- Registro individual da origem/fidelidade das galerias já corrigidas, com comparação SHA-256 da foto atual do Bling e do arquivo privado.
- Remoção dos bloqueios fotográficos antigos apenas quando a imagem substituta correspondente resolveu a divergência. Um bloqueio redundante por estoque não impede mais a reposição real de um cadastro já aprovado; saldo zero/negativo continua impedindo venda.
- Correção da dependência circular que exigia produto publicado antes da aprovação. A decisão autenticada passa a publicar o produto apto somente no canal web.
- Galeria e acesso aos bytes limitados às fotos individualmente aprovadas; originais e referências históricas continuam preservados.
- Paginação web no banco. A seleção iOS usa o registro oficial de reconciliação, sem depender do JSON histórico empacotado; preserva uma consulta SQL por página.
- 14 preços-base e 132 saldos corrigidos para os valores efetivos do Bling. Nenhuma escrita no ERP, desconto, composição, medida ou variante inventada.
- Somente as duas flags de publicação web foram ativadas após validação. Didit, evidências, buckets privados e restrições por produto/canal foram mantidos.

## Distribuição

### iOS

- 3104000004838 — Aromatizante Bucal Cereja
- 3104000004835 — Aromatizante Bucal Moranguete
- 3104000004836 — Aromatizante Bucal Uva
- 3104000008087 — Aromatizante Bucal Morango C/ Champanhe
- 3104000004837 — Aromatizante Bucal Leite Condensado
- 3104000004310 — Desodorante Íntimo Doce Paixão
- 3104000004664 — SABONETE ÍNTIMO MORANGO
- 3104000004311 — Desodorante Íntimo Tutti Frutti

São avaliações internas de compatibilidade das embalagens/finalidades neutras; não alegamos aprovação individual pela Apple. Os demais produtos não foram liberados indiscriminadamente. A referência aplicável é a [diretriz Apple 1.1.4](https://developer.apple.com/app-store/review/guidelines/), e não uma obrigação de aprovação SKU a SKU. Produtos futuros elegíveis poderão entrar pelo backend/painel, mantendo a mesma comprovação e seleção por canal.

### Android

A distribuição existente continua excluindo a seção Sex Shop, conforme a orientação de preservar esse aplicativo. O bloqueio dessa seção é de configuração/fluxo nativo e não significa que todos os oito itens de higiene sejam proibidos. A [política do Google Play](https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR) restringe conteúdo/finalidade sexual e acessórios sexuais; não foi usada para impedir a operação web. Não houve build nem validação física Android nesta entrega.

### Situação sanitária

21 cadastros permanecem com correspondência potencial de nome/apresentação e fabricante/regularidade não esclarecidos. Isso **não significa 21 interdições individualmente comprovadas**. A [medida Anvisa RE 703/2026](https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2026/anvisa-determina-a-apreensao-de-167-geis-intimos-para-massagem) alcança produtos específicos do fabricante indicado, não qualquer gel de outra marca. Exigem fabricante/CNPJ, apresentação/composição, documentação aplicável e situação atual da medida. Perfume de Cueca, Chicote e Nocucedim mantêm suas pendências específicas de embalagem/variações.

## Sincronização e entrega

Rotina registrada na Vercel oficial às **05:17 de São Paulo**, usando o OAuth Bling e o CRON_SECRET existentes. Atualiza somente preço/saldo de cadastros já aprovados, sem aprovar produtos nem publicar fotografias. A mesma rotina foi executada pelo acesso autorizado ao banco/OAuth: **173 atualizados, zero falhas**, em 14108 ms. Preservação de políticas, fotografias, variações, provas Didit e produtos da loja principal conferida por comparação antes/depois. O segredo sensível do agendador não foi lido nem substituído; a primeira execução pelo agendador ainda não foi observada. O checkout reconfirma o Bling ao gerar ou retomar pagamento.

Cadastros sem medidas reais continuam com frete nacional indisponível quando necessário; retirada e entrega local já configuradas permanecem utilizáveis. Isso não impediu sua publicação comercial.

## Evidências e limites dos testes

- TypeScript e build Vercel: aprovados. Suíte: **1313 testes, zero falhas**.
- Cinco testes adicionais com catálogo/banco/Storage/Bling oficiais: 83 cards paginados, dez subcategorias em detalhe/seleção, proteção dos bytes, reconferência comercial e oito cards iOS. Autenticação controlada somente no teste local, sem criar ou personificar conta de cliente.
- Consulta nativa: uma SQL, 243 ms, 239 ms, 245 ms; plano real no JSON de evidências.
- Prévia privada dos oito produtos com FlashList/ProductCard existentes e fotografias reais: larguras 320/390/430, navegação e carrinho simulados na prévia, sem overflow observado. Renderizador Chromium/React Native Web, adaptador de imagem web; não é medição nativa do expo-image.
- Não foram criadas cobranças nem concluídos pedidos reais. Não foi executada nova sessão documental Didit nem teste físico no iPhone/Android; esses itens não foram declarados validados.

JSON completo e motivos por canal: [commercial-286-final.json](../../artifacts/home-adult-shortcut/commercial-286-final.json). Prévia local privada: [390 px](../../artifacts/adult-media/commercial-286-cards-390.png).

## Situação individual dos 286 cadastros

Saldo negativo é preservado como dado do ERP, nunca convertido em disponibilidade. “Retido” no iOS refere-se à seleção interna atual; motivos separados por canal constam do JSON.

| SKU ou ID do cadastro sem SKU | Produto | Saldo Bling | Fotografia validada | Web | iOS | Motivo de indisponibilidade web |
|---|---|---:|---|---|---|---|
| 3104000004711 | Paracetaduro Sexy Gel | 1 | Sim | Retido | Retido | Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas |
| 3104000004694 | Masturbador EGG Stepper Rosa | 7 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004713 | Vamos Ser Feliz Gel | 10 | Sim | Retido | Retido | Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas |
| 3104000004726 | Amoxsex Gel | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004778 | Exotic Honey Mel Feminino | 2 | Sim | Retido | Retido | Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004915 | Vibrador Premium 1 - Rosa | 4 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004779 | Exotic Honey Mel Masculino | 1 | Sim | Retido | Retido | Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000000321 | SABONETE INTIMO | 14 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| 3104000004946 | Protese M Preta | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004947 | Protese Pura Luxuria Preta | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000008036 | Vibrador Golfinho Vermelho | 5 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000008039 | Vibrador Golfinho Preto | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000008038 | Vibrador Golfinho Azul | 5 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004692 | CREME DESSENSIBILIZANTE | 5 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004838 | Aromatizante Bucal Cereja | 5 | Sim | Disponível | Disponível | Apto para web; demais canais avaliados separadamente |
| 3104000004835 | Aromatizante Bucal Moranguete | 3 | Sim | Disponível | Disponível | Apto para web; demais canais avaliados separadamente |
| 3104000004836 | Aromatizante Bucal Uva | 4 | Sim | Disponível | Disponível | Apto para web; demais canais avaliados separadamente |
| 3104000004900 | Tapa Mamilo Brilho Coração Preto | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004706 | Anis Sex Gel | 2 | Sim | Retido | Retido | Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas |
| 3104000004715 | Mete Ficha Gel | 1 | Sim | Retido | Retido | Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas |
| 3104000004748 | Anel Peniano Sexy Ursinho Transp. | 2 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004902 | Tapa Mamilo Brilho X Preto | 3 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004755 | Vibrador Sexy com Controle Rosa | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000008087 | Aromatizante Bucal Morango C/ Champanhe | 1 | Sim | Disponível | Disponível | Apto para web; demais canais avaliados separadamente |
| 3104000004380 | Sexy Drink | 6 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000008076 | Bala Gel Baba De Moça Cereja | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004794 | Bolinhas Sexy Pop Morango C/ Champanhe | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004749 | Anel Peniano Sexy Ursinho Preto | -1 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000008095 | Gel For Sexy Caipirinha | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004860 | Bolinhas Sexy Coca-Cola | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004837 | Aromatizante Bucal Leite Condensado | 3 | Sim | Disponível | Disponível | Apto para web; demais canais avaliados separadamente |
| 3104000004848 | Bolinhas Sexy Doce De Leite | 2 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004793 | Bolinhas Sexy Pop Sensação | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004857 | Bolinhas Sexy Leite Condensado | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004799 | Bolinhas Sexy Chocolate Com Avela | 0 | Sim | Retido | Retido | Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000008078 | Turbo Mel Gel Energy Drink 10ml | 9 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000008091 | Fácil Lub Menta | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004795 | Bolinhas Sexy Pop Frutas Vermelhas | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000008086 | Cefalaexana Gel D/ Massagem Corporal | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004856 | Bolinhas Sexy Guaraná | 2 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000008085 | Relaxana Gel D/ Massagem Corporal | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004797 | Bolinhas Sexy Sem Desconforto | 0 | Sim | Retido | Retido | Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004394 | Creme Masculino Sexy | 2 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004859 | Bolinhas Sexy Olho De Tandera | 2 | Sim | Retido | Retido | Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004737 | Algema Branca Veludo | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004802 | Bolinhas Sexy Love Livre | 3 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000008084 | K-Intra Lubrificante Tradicional | 5 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000010205 | Love Lub Menta — 60 g | 2 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004825 | Gel Misterzão | 2 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004827 | Gel Sedenta Por Chiclete | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004853 | Bolinhas Sexy Maça Verde | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004904 | Tapa Mamilo Lanteloja Vermelho | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004775 | Love Lub Hot — 60 g | 0 | Sim | Retido | Retido | Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004386 | LENÇO UMEDECIDO INTIMO | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004803 | Babaluu Tutti-Frutti — Satisfaction Caps | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000008044 | Lubrigel Íntimo 60g Bisnaga Neutro | -1 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004736 | Algema Rosa Veludo | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004828 | Gel Sedenta Por Sensação | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004805 | Babaluu Melancia — Satisfaction Caps | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004903 | Tapa Mamilo Coração Fosco | 8 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000008043 | Love Lub Menta Ice — 60 g | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004801 | Bolinhas Sexy Anal Love | 3 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000010206 | Love Lub Neutro — 60 g | 7 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004739 | Algema Preta Veludo | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004735 | Algema Onça Veludo | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000000064 | TAPA MAMILO SILICONE | -1 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004928 | Vibrador Premium 6 - Vermelho | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004699 | Lub-Plus Gel 100ml | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000004916 | Vibrador Premium 10 - Rosa | 2 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004930 | Vibrador Premium 8 - Rosa | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004917 | Vibrador Premium 11 - Roxo | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004858 | Bolinhas Sexy Black Ice | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000008088 | Aromatizante Bucal Black Ice | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004830 | Gel For Sexy Ice Black | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004398 | Creme Excitante Femme 4g | 0 | Sim | Retido | Retido | Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000008040 | Love Lub Tutti Frutti — 60 g | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004922 | Vibrador Premium 16 - Rosa | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004745 | Anel Peniano Sexy Bolinha Preto | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004901 | Tapa Mamilo Brilho X Prata | 3 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004923 | Vibrador Premium 17 - Roxo | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004750 | MINI VIBRADOR SEXY | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004796 | Bolinhas Sexy Pop Morango | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000008042 | Love Lub Morango — 60 g | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000003407 | Tesao De Jegue 10ml Sex | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000008094 | Gel For Sexy Amarula | 2 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000010207 | Love Lub Uva — 60 g | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004723 | Dando uma Gostoso Gel | 2 | Sim | Retido | Retido | Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas |
| 3104000001499 | PLUG METAL PREMIUM SEXY | 46 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| 3104000004851 | Bolinhas Sexy 100 Dor | 15 | Sim | Retido | Retido | Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004708 | Janumete Gel | 3 | Sim | Retido | Retido | Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas |
| 3104000004722 | Come Anel Gel | 1 | Sim | Retido | Retido | Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas |
| 3104000004935 | Tapa Mamilo Fosco X Vermelho | 2 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004875 | Tapa Mamilo Brilho Coração Vermelho | 4 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000000812 | caneta comestivel sexy | Não confirmado | Sim (variantes Caneta) | Retido | Retido | SKU não localizado no cadastro oficial atual do Bling; Sete fotos de variantes preservadas; SKU/identidade do cadastro-pai Caneta não confirmado no Bling; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004710 | Pirocaxona Gel | 5 | Sim | Retido | Retido | Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas |
| 3104000008077 | Lubrificante Corporal Lubes 30ml | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004826 | Gel Sedenta Por Iogurte | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004744 | Dedeira com Textura Sexy Roxo | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000008081 | Vemvara Gel P/ Massagem Corporal | -2 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004310 | Desodorante Íntimo Doce Paixão | 1 | Sim | Disponível | Disponível | Apto para web; demais canais avaliados separadamente |
| 3104000004844 | Lub K Gel 18g | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004725 | GEL CHINÊS SEXY | -1 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004720 | GEL SENSUAL | 3 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004717 | MAIS BUMBUM GEL | 11 | Sim | Retido | Retido | Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas |
| 3104000004740 | Algema Prata Tradicional | -20 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004847 | Bolinhas Sexy Looping | -1 | Sim | Retido | Retido | Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004664 | SABONETE ÍNTIMO MORANGO | 5 | Sim | Disponível | Disponível | Apto para web; demais canais avaliados separadamente |
| 3104000004698 | K-Med Gel Intimo | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004845 | Jato Sex Apertadinha | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000002208 | Gel Ku Loko Sexy | 4 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004850 | Bolinhas Sexy Ah Now | 5 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004832 | Gel For Sexy Leite Condensado | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004804 | Babaluu Morango — Satisfaction Caps | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000002207 | Gel Xana Loka Sexy | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004873 | Bala Gel 8ml Coca-Cola | 2 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004791 | Bolinhas Sexy In Dolor | 1 | Sim | Retido | Retido | Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000008080 | Inti Loob Gel Lubrificante Íntimo | 9 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004754 | Vibrador Sexy Controle Marrom | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004833 | Xoxota Loka 18ml | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000008083 | K-Intra Lubrificante Morango | 2 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004738 | Algema Vermelha Veludo | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004831 | Gel For Sexy Hot Caramelo | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000008092 | Fácil Lub Uva | 2 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000008041 | Love Lub Melancia — 60 g | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004770 | Love Lub Melancia — 60 g | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004773 | Love Lub Menta — 60 g | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004772 | Love Lub Menta Ice — 60 g | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004771 | Love Lub Morango — 60 g | -1 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004792 | Bolinhas Sexy Pop Uva | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004774 | Love Lub Tutti Frutti — 60 g | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000010197 | K-Lubes Lubrificante Neutro | 2 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000000804 | PLUG METAL SEXY | 11 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| 3104000004742 | Anel Peniano Rosa De Orelha | 3 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004741 | Anel Peniano Roxo De Orelha | 3 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000008079 | Lubrigel Íntimo — sachê de 5 g | 7 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000008097 | Gel For Sexy Menta | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004311 | Desodorante Íntimo Tutti Frutti | 1 | Sim | Disponível | Disponível | Apto para web; demais canais avaliados separadamente |
| 3104000004690 | Orgastic Love — 15 g | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004707 | Beijo Grego Gel | 1 | Sim | Retido | Retido | Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas |
| 3104000004712 | Fofatoba Gel | 5 | Sim | Retido | Retido | Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas |
| 3104000004852 | Bolinhas Sexy Twister | 12 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000008035 | Bolinhas Sexy Xana Loka Dupla | -2 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000010198 | Bolinhas Sexy Pop Hot E Ice | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000010199 | Bolinhas Sexy Pop Ice | -1 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004691 | Creme Multifunções Sexy | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004703 | Kama Sutra Gel | 4 | Sim | Retido | Retido | Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas |
| 3104000010200 | Bolinhas Sexy Viuva Negra | 3 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000010201 | Bolinhas Sexy Xxxplodiu! | 3 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000003410 | Estimulante Afrodisiaco 20ml Sex | -3 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004705 | Metioulate Gel | 2 | Sim | Retido | Retido | Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas |
| 3104000004688 | PAU DE CAVALO SPRAY 40ML SEXY | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000000816 | Estimulante Sexy | 35 | Sim | Retido | Retido | Foto apresenta dois frascos; unidade comercial/quantidade não confirmada |
| 3104000004840 | Gel Carrosel Doce De Leite | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004824 | Gel Durateson | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004829 | Gel Hot Menta — 15 ml | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004714 | Pererecard Gel | 6 | Sim | Retido | Retido | Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas |
| 3104000004704 | Rivosex Gel | 5 | Sim | Retido | Retido | Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas |
| 3104000003408 | Tesao De Egua 10ml Sex | 3 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004743 | Dedeira com Textura Sexy Rosa | 2 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004841 | Gel Ice Menta — 15 ml | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004953 | Duelo do Prazer — 36 Posições | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000004392 | Tesao De Vaca 10ml Sex | 2 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004842 | Gel Ice Caipirinha — 15 ml | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004843 | Gel Ice Cereja — 15 ml | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004926 | Vibrador Premium 4 - Rosa | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000001491 | Nabucetim — 18 ml | 3 | Sim | Retido | Retido | Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas |
| 3104000001500 | Nocucedim — 18 ml | 0 | Sim | Retido | Retido | Saldo Bling não positivo; venda indisponível até reposição; Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas; Apresentação/variações de Perfume de Cueca, Chicote ou Nocucedim não comprovadas |
| 3104000008089 | Pirocaexana Gel 15ml | 5 | Sim | Retido | Retido | Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas |
| 3104000004918 | Vibrador Premium 12 - Rosa | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004695 | Masturbador EGG Spider Roxo | 11 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004925 | Vibrador Premium 3 - Rosa | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000003404 | Tesao De Touro 10ml Sex | 23 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000003406 | Tesao De Vaca 20ml Sex | 2 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000010196 | Vibrador Golfinho Roxo | -1 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004760 | Mini Bullet Duplo Rosa Ponta Fina | 12 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004920 | Vibrador Premium 14 - Roxo | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004751 | Vibrador Golfinho Rosa | 2 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004697 | MASTURBADOR EGG VERDE SEXY | 2 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000010204 | Bala Spray Loka Estudante — 15 ml | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004752 | VIBRADOR SEXY CONTROLE VERMELHO | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004834 | Energia Muu Sexy | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000008199 | Jogo Volúpia — Diversão ao Cubo | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004696 | Masturbador Egg Bege Sexy | 3 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000001508 | Preservativos Rilex — 6 unidades | 3 | Sim | Retido | Retido | Vínculo da subcategoria está incorreto ou inativo |
| 3104000000801 | Masturbador EGG Twister Laranja | 3 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004758 | Mini Bullet Duplo Linguinha Roxo | 4 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004759 | Mini Bullet Duplo Vibrador Rosa | 6 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004954 | Duelo do Prazer — Fetiches | 1 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| 3104000004929 | Vibrador Premium 7 - Roxo | 3 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004924 | Vibrador Premium 2 - Rosa | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004919 | Vibrador Premium 13 - Roxo | 1 | Sim | Disponível | Retido | Apto para web; demais canais avaliados separadamente |
| 3104000004921 | Vibrador Premium 15 - Rosa | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| cmr96mbxp001v5zirh371ov0d | FORSEXY ICE CEREJA 15ML | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004391 | JOGO DUELO DO PRAZER SEXY | 35 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| 3104000000080 | KIT TAPA MAMILO DESCARTAVEL | -35 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004716 | NABUCETÃO GEL | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000004724 | PAU ERGUIDO SEXY | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000001682 | ROLETA SEXY | 10 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| 3104000004402 | TAPA MAMILO PREMIUM SEXY | 4 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| 3104000001688 | TAPA MAMILO SEXY | 21 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| cmr6k8485000d5qx7k4jl2b51 | Bolinhas Excitantes 50 Unidades | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004949 | Jogo Sedução Sexy | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| cmr6k83rl00045qx7mhp2zv21 | Beijo Adormecida Loka Sensacao | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004702 | GARGANTA PROFUNDA MAÇA VERDE | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| cmr96me8w00255zir7s1pwvs5 | FORSEXY ICE MENTA 15ML | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000003960 | GEL NAPEPEX SEXY | 1 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| 3104000004807 | Bolinhas Sexy Caipirinha | 0 | Sim | Retido | Retido | Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004806 | Bolinhas Sexy Smirnfuck | 3 | Sim | Retido | Retido | Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000003403 | PAU DE CAVALO GEL 40ML SEXY | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| cmr6kdlv6004676sijcxe1ww4 | Pocao Do Amor | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| cmr6kdmq9004r76si79wbndag | Rala Loka Mel | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004680 | CALCINHA COM CINTA | 38 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| 3104000004816 | GEL YUMMY CAIPIRINHA | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000004815 | GEL YUMMY ICE MENTA | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000003405 | TESAO DE TOURO 20ML SEX | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000004388 | PERFUME DE CUECA SEXY | Não confirmado | Pendente | Retido | Retido | SKU local diverge do identificador retornado pelo Bling; conferir o cadastro-pai e seus filhos; Falta galeria com origem e correspondência exata validadas para este cadastro; Produto-pai: opções/SKUs e fotografias das variações precisam de vínculo comercial seguro; Bling não fornece saldo individual confirmado para este cadastro-pai; não somar saldos presumidos; Apresentação/variações de Perfume de Cueca, Chicote ou Nocucedim não comprovadas; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000000802 | PERFUME DE CALCINHA SEXY | Não confirmado | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Produto-pai: opções/SKUs e fotografias das variações precisam de vínculo comercial seguro; Bling não fornece saldo individual confirmado para este cadastro-pai; não somar saldos presumidos; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| cmr96lwam00015ziru3tkwxhb | FORSEXY HOT LEITE CONDENSADO 30ML | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000000814 | TATTOO TEMPORARIA SEXY | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000000393 | MEIA ARRASTAO ADULTO | 121 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| cmr96modb003d5zirku6szjek | MASCARA SENSUAL PRETA | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000001603 | DESODORANTE INTIMO BABASOUL | 4 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| 3104000004788 | GEL MASSAGEM SEMPRE VIRGEM | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Esclarecer fabricante/CNPJ e apresentação vinculados ao nome da RE Anvisa 703/2026; regularidade/aplicabilidade ainda não concluídas; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000004819 | GEL YUMMY CHICLETE | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000004820 | GEL YUMMY FRAMBOESA | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000004817 | GEL YUMMY MORANGO | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000004818 | GEL YUMMY VINHO TINTO | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000004821 | GEL LAMB HORTELÃ | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000004823 | GEL LAMB PÊSSEGO E CHANTILLY | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000004822 | GEL LAMB YOGURTE | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000004701 | GARGANTA PROFUNDA MORANGO COM LICHIA | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000003967 | GARGANTA PROFUNDA SEX ON THE BEACH | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000000789 | Lubrificante Íntimo Sexy | 50 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| cmr6kdn67005076siv8a8675z | Satisfaction Caps Babaluu Moranguinho | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004746 | Anel Peniano Sexy Bolinha Rosa | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004798 | Bolinhas Sexy Hot Rdbull | 0 | Sim | Retido | Retido | Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004808 | Bolinhas Sexy Tequila | 0 | Sim | Retido | Retido | Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004747 | Anel Peniano Sexy Bolinha Transparente | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004313 | Desodorante Íntimo Morango | -1 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004810 | BEIJO FRESH | Não confirmado | Pendente | Retido | Retido | Consulta por SKU sem correspondência única; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004811 | BEIJO FRESH UVA | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| cmr6k83yy00075qx77zl9l7gz | Bg Hot Baba Loob Bala Gel | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004693 | Creme Adstringente Sexy — Close Love 15g | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000000811 | GEL BABBALLO FEMININO | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000004955 | Duelo do Prazer — Namoro | 7 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| 3104000001466 | HIDRATANTE CORPORAL MORANGO NORDESTE | -7 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000004719 | Hot Ice Gel | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| cmr6kdh61001w76simki9ibeg | Intt Lis In Sete Gel Anal | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| cmr6kdhax001z76sij1vggaau | Intt Ooh Delicia Tutti Frutti | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004700 | LUB-PLUS GEL15ML | 10 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| cmr6kdjod003976si0rgbgt45 | Max Men Intense | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| cmr6kdjsr003c76sic0dw0d9l | Melzinho Arabe Chillies | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004400 | ÓLEO PARA MASSAGEM MORANGO SEXY | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| cmr6kdlgs004076sianjarfr3 | Pepper Ball Beijavel Morango | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004709 | Pirocadura Gel | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| cmr6kdmlv004o76sivd6mqfei | Prazer Ste Pico Pulse Gel | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004718 | Sempre Virgem Gel | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| cmr6kdozp006676si3do90fx5 | Tesao Sexy Energy | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004727 | Virginite Gel | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| cmr6kdhum002476siedfu6527 | Kit Completo 45 Itens | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| cmr6kdhz6002776silx6jlh21 | Kit Lubrificantes Intimos 10 Sabores | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000001671 | JOGO DE SEDUCÃO SEXY | 11 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| 3104000003540 | Vibrador Golfinho Sexy | 4 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| 3104000004931 | Vibrador Premium 9 - Roxo | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004927 | Vibrador Premium 5 - Roxo | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004753 | VIBRADOR SEXY CONTROLE BRANCO | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004757 | Mini Bullet Duplo Sugador Rosa | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| cmr6kdjat003076si64hjzjz4 | Magical Kiss Capsule Stepper | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| cmr6kdjjz003676siyf43cw70 | Magical Kiss Capsule Wavy | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000004800 | Bolinhas Sexy Viber Morango | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000005008 | PLUG M CORACAO ROXO | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| 3104000004943 | PROTESE P SEXY NUDE | -1 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000000796 | BOLINHA TAILANDESA SEXY | 7 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| cmr96miy6002p5zir10h72p9x | QUERO MAIS GEL SEGRED LOVE 20ML | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000001672 | CHICOTE SEXY | Não confirmado | Pendente | Retido | Retido | SKU local diverge do identificador retornado pelo Bling; conferir o cadastro-pai e seus filhos; Falta galeria com origem e correspondência exata validadas para este cadastro; Produto-pai: opções/SKUs e fotografias das variações precisam de vínculo comercial seguro; Bling não fornece saldo individual confirmado para este cadastro-pai; não somar saldos presumidos; Apresentação/variações de Perfume de Cueca, Chicote ou Nocucedim não comprovadas; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000005006 | PLUG M CORACAO CRISTAL | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| 3104000004938 | MYDICK PROTESE COM ESCROTO | 0 | Sim | Aprovado; sem estoque | Retido | Saldo Bling não positivo; cadastro e fotos aprovados, aguardando reposição |
| 3104000004945 | PROTESE PP COM ESCROTO | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| cmr6dj7rk002v13u792cjcc0j | EGG Silky | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000000627 | UMIDIFICADOR EGG | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |
| cmr6kdj1m002u76simmbq3wvy | Magical Kiss Capsule Silky | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| cmr6kdj6a002x76sitq66wrtn | Magical Kiss Capsule Spider | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| cmr6kdjfc003376si9m5vkluj | Magical Kiss Capsule Twister | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| cmr6kdplh006f76sia00b0wcz | Xana Eletrica Vibrador Liquido | Não confirmado | Pendente | Retido | Retido | Sem SKU/ID confiável para relacionar o cadastro ao estoque Bling; Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Sem correspondência única e válida de ID/SKU no Bling. |
| 3104000000809 | VIBRADOR SEXY | 42 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Bloqueio cadastral anterior: Imagem comercial sem fotografia original verificável no histórico Bling e sem validação física documentada. |
| 3104000004756 | VIBRADOR SEXY CONTROLE PRETO | 0 | Pendente | Retido | Retido | Falta galeria com origem e correspondência exata validadas para este cadastro; Saldo Bling não positivo; venda indisponível até reposição; Bloqueio cadastral anterior: Saldo disponível no Bling não positivo; aguardar reposição. |

## Reposicao e preservacao do espaco de trabalho

A reposicao soma somente a variacao comprovada do saldo Bling ao saldo local remanescente. Isso permite voltar a vender apos entrada real de estoque sem devolver unidades ja consumidas localmente. Movimentos negativos do ERP tambem sao considerados no controle antes do pagamento. Sem prova anterior, os saldos com pedidos locais continuam conservadores ate reconciliacao. Essa integracao nao cria pedidos nem baixa estoque no Bling.

Nenhuma worktree temporaria foi criada. Foram preservadas as preexistentes C:/projeto/KA Bijoux iOS 11 e os registros antigos C:/projeto/ka-bijoux-production-release-20261014 e C:/projeto/ka-bijoux-security-audit-20261013 (caminhos ausentes no registro Git). Nenhuma exclusao foi executada ou recomendada sem comparar os respectivos commits e arquivos.
