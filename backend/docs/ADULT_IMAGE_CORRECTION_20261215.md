# KA Bijoux — correção das imagens +18 — 15/12/2026

58 galerias corrigidas e aplicadas ao catálogo privado oficial; 140 cadastros bloqueados para correção de imagem. **0 produtos adultos liberados ao cliente.**

Foram conferidos todos os 198 cadastros adultos, além de 13 variantes reais de dois produtos. Há 105 referências originais utilizáveis. Foram geradas 62 artes candidatas pelo image_gen integrado: 58 aceitas na comparação visual e quatro retidas. Outros 43 produtos têm restrição de conteúdo para geração de imagem; 34 tiveram recusa efetiva da ferramenta e nove não foram enviados por essa restrição. Nenhuma tentativa de contornar a restrição foi feita.

## O que já foi aplicado

- 58 imagens novas no bucket existente adult-products-private, com leitura de volta e SHA-256 conferidos. Galerias anteriores preservadas no histórico privado; arquivos originais não apagados.
- Remoção de selos externos e preços; composição limpa com fundo bege rosado, iluminação suave e sombras naturais. Produto fechado continua fechado, sem conteúdo ou variantes inventados.
- Grafias comprovadas: Janumete Gel, Come Anel Gel e Amoxsex Gel. Slugs, preços, promoções, estoque, regras comerciais, classificações e permissões preservados.
- Nenhuma aprovação comercial, de conteúdo ou de publicação de foto foi criada. Nenhuma aprovação humana foi simulada.

## Bloqueios de imagem

- 49 cadastros sem foto original adequada no Bling. Incluem dois pais de variantes: as 13 variantes reais também não têm fotos originais.
- 41 cadastros sem SKU, sem correspondência exata comprovada após busca pelo nome.
- 3 SKUs não encontrados no Bling.
- 43 produtos com restrição da ferramenta de imagem. A revisão comercial textual não remove esse impedimento de geração.
- 4 artes reprovadas: Nocucedim (3104000001500), duas apresentações em cadastro unitário; K-Med (3104000004698), Hot Ice (3104000004719) e Virginite (3104000004727), textos legais/lote/validade reconstruídos sem confirmação suficiente. Nenhuma dessas quatro foi aplicada.

Esses bloqueios precisam de referências corretas, resolução da identidade do cadastro ou imagens profissionais existentes que possam ser usadas conforme as restrições da ferramenta. Não é necessária revisão manual dos 58 SKUs corrigidos para concluir esta etapa de imagem.

## Vitrine e liberação final

[Vitrine oficial](https://kabijoux.com.br/categoria/sex-shop). As novas imagens já estão no banco e armazenamento oficiais, mas **não podem aparecer para clientes enquanto o catálogo estiver bloqueado**. Os 198 produtos continuam inactive/HIDDEN/ADMIN/REVIEW; nenhuma flag +18, Didit ou regra APP_STORE foi alterada. A liberação comercial final permanece uma etapa separada e explícita, com dados de venda/frete completos, saldo e preço conferidos no Bling e aprovação de conteúdo por distribuição.

O painel de revisão +18 existente concentra os 22 SKUs do lote comercial anterior; os demais cadastros permanecem no administrador geral de produtos. Não foi ampliado o acesso do cliente ou alterado o escopo do painel nesta etapa.

Pendências comerciais observadas (conferência ERP em 2026-12-15T01:29:11.235Z):

- ERP_SHIPPING_DIMENSIONS_NOT_CONFIRMED: 154
- LOCAL_STOCK_DIFFERS_FROM_ERP: 120
- LOCAL_ERP_ID_NOT_LINKED: 122
- ERP_STOCK_NOT_POSITIVE: 81
- EXACT_ERP_IDENTITY_UNPROVEN: 44

Os valores divergentes foram registrados, não sobrescritos. A contagem de estoque local positivo não comprova disponibilidade de venda: o Bling e a autorização são rechecados pelo fluxo existente.

## Validação

- 207 testes passaram, 0 falharam: autenticação, maioridade, expiração/revogação/indisponibilidade, catálogo, carrinho/checkout e APP_STORE.
- Site publicado: 7 verificações HTTP passaram; atalho +18 → maioridade → login com retorno correto, testado a 320/390/430 px, sem rolagem horizontal. Home preserva cascata/Pix e permanece sem campo CEP.
- Nova mídia: proxy nega visitante; URL pública do bucket privado também nega leitura.
- Auditoria final: 294 mapeamentos privados, 294 objetos encontrados; anon e authenticated não enxergam objetos diretamente. 178 origens públicas antigas sondadas, zero acessíveis.
- Testes autorizados de compra são automatizados; não houve compra real nem impersonação de cliente verificado. Não se afirma que um cliente possa comprar agora, pois a venda continua fechada.
- Não houve alteração de código de runtime nesta etapa, instalação de dependências ou nova build. A execução de TypeScript/build anterior não foi repetida para esta mudança de mídia e dados. TestFlight existente: 1.1.4 (55); nenhuma nova build enviada.

## Arquivos e prompts

Artes e referências locais privadas: artifacts/adult-media/corrected-<SKU>-v1.png ou -v2.png e original-<SKU>.<ext>. Comparativo privado: artifacts/adult-media/COMPARATIVO_CORRECOES_ADULTAS.html. Manifesto com hashes, prompt base, notas das revisões e avaliação visual: artifacts/home-adult-shortcut/adult-image-correction-manifest.json. Método: image_gen integrado; sem CLI/API alternativa. As imagens e URLs assinadas do ERP ficam fora do Git e de qualquer publicação pública.

A inspeção é documental: ausência de divergência evidente de produto/cor/embalagem/rótulo principal não certifica composição, eficácia, especificações técnicas ou lote físico. Nenhum texto de arte é usado como fonte de dados comerciais.

## SKUs concluídos — imagens privadas

| SKU / cadastro | Produto | Resultado |
|---|---|---|
| 3104000004711 | Paracetaduro Sexy Gel | Galeria privada aplicada; venda bloqueada |
| 3104000004692 | CREME DESSENSIBILIZANTE | Galeria privada aplicada; venda bloqueada |
| 3104000004706 | Anis Sex Gel | Galeria privada aplicada; venda bloqueada |
| 3104000004715 | Mete Ficha Gel | Galeria privada aplicada; venda bloqueada |
| 3104000004690 | CREME FEMININO SEXY | Galeria privada aplicada; venda bloqueada |
| 3104000004691 | CREME MULTIFUNÇÕES SEXY | Galeria privada aplicada; venda bloqueada |
| 3104000004386 | LENÇO UMEDECIDO INTIMO | Galeria privada aplicada; venda bloqueada |
| 3104000000064 | TAPA MAMILO SILICONE | Galeria privada aplicada; venda bloqueada |
| 3104000004750 | MINI VIBRADOR SEXY | Galeria privada aplicada; venda bloqueada |
| 3104000004723 | Dando uma Gostoso Gel | Galeria privada aplicada; venda bloqueada |
| 3104000004708 | Janumete Gel | Galeria privada aplicada; venda bloqueada |
| 3104000004722 | Come Anel Gel | Galeria privada aplicada; venda bloqueada |
| 3104000004710 | Pirocaxona Gel | Galeria privada aplicada; venda bloqueada |
| 3104000004713 | Vamos Ser Feliz Gel | Galeria privada aplicada; venda bloqueada |
| 3104000004310 | Desodorante Íntimo Doce Paixão | Galeria privada aplicada; venda bloqueada |
| 3104000004737 | ALGEMA BRANCA VELUDO | Galeria privada aplicada; venda bloqueada |
| 3104000001491 | Nabucetim Sex 18ml | Galeria privada aplicada; venda bloqueada |
| 3104000004725 | GEL CHINÊS SEXY | Galeria privada aplicada; venda bloqueada |
| 3104000004720 | GEL SENSUAL | Galeria privada aplicada; venda bloqueada |
| 3104000004717 | MAIS BUMBUM GEL | Galeria privada aplicada; venda bloqueada |
| 3104000004664 | SABONETE ÍNTIMO MORANGO | Galeria privada aplicada; venda bloqueada |
| 3104000002208 | GEL KU LOKO SEXY | Galeria privada aplicada; venda bloqueada |
| 3104000004802 | BOLINHAS SEXY LOVE LIVRE | Galeria privada aplicada; venda bloqueada |
| 3104000004804 | BOLINHAS SEXY BABALUU MORANGO | Galeria privada aplicada; venda bloqueada |
| 3104000004832 | Gel For Sexy Leite Condensado | Galeria privada aplicada; venda bloqueada |
| 3104000004380 | SEXY DRINK | Galeria privada aplicada; venda bloqueada |
| 3104000004831 | Gel For Sexy Hot Caramelo | Galeria privada aplicada; venda bloqueada |
| 3104000004801 | BOLINHAS SEXY ANAL LOVE | Galeria privada aplicada; venda bloqueada |
| 3104000004794 | BOLINHAS SEXY POP MORANGO C/ CHAMPANHE | Galeria privada aplicada; venda bloqueada |
| 3104000004792 | BOLINHAS SEXY POP UVA | Galeria privada aplicada; venda bloqueada |
| 3104000004311 | Desodorante Íntimo Tutti Frutti | Galeria privada aplicada; venda bloqueada |
| 3104000004707 | Beijo Grego Gel | Galeria privada aplicada; venda bloqueada |
| 3104000004712 | Fofatoba Gel | Galeria privada aplicada; venda bloqueada |
| 3104000004703 | Kama Sutra Gel | Galeria privada aplicada; venda bloqueada |
| 3104000004705 | Metioulate Gel | Galeria privada aplicada; venda bloqueada |
| 3104000004688 | PAU DE CAVALO SPRAY 40ML SEXY | Galeria privada aplicada; venda bloqueada |
| 3104000004704 | Rivosex Gel | Galeria privada aplicada; venda bloqueada |
| 3104000004714 | Pererecard Gel | Galeria privada aplicada; venda bloqueada |
| 3104000003408 | TESAO DE EGUA 10ML SEX | Galeria privada aplicada; venda bloqueada |
| 3104000004392 | TESAO DE VACA 10ML SEX | Galeria privada aplicada; venda bloqueada |
| 3104000004697 | MASTURBADOR EGG VERDE SEXY | Galeria privada aplicada; venda bloqueada |
| 3104000000801 | Masturbador EGG Twister Laranja | Galeria privada aplicada; venda bloqueada |
| 3104000004726 | Amoxsex Gel | Galeria privada aplicada; venda bloqueada |
| 3104000004749 | Anel Peniano Sexy Ursinho Preto | Galeria privada aplicada; venda bloqueada |
| 3104000004735 | ALGEMA ONÇA VELUDO | Galeria privada aplicada; venda bloqueada |
| 3104000004740 | ALGEMA PRATA TRADICIONAL | Galeria privada aplicada; venda bloqueada |
| 3104000004739 | ALGEMA PRETA VELUDO | Galeria privada aplicada; venda bloqueada |
| 3104000004736 | ALGEMA ROSA VELUDO | Galeria privada aplicada; venda bloqueada |
| 3104000004738 | ALGEMA VERMELHA VELUDO | Galeria privada aplicada; venda bloqueada |
| 3104000004724 | PAU ERGUIDO SEXY | Galeria privada aplicada; venda bloqueada |
| 3104000003403 | PAU DE CAVALO GEL 40ML SEXY | Galeria privada aplicada; venda bloqueada |
| 3104000004803 | BOLINHAS SEXY BABALUU TUTTI-FRUTTI | Galeria privada aplicada; venda bloqueada |
| 3104000004313 | Desodorante Íntimo Morango | Galeria privada aplicada; venda bloqueada |
| 3104000002207 | GEL XANA LOKA SEXY | Galeria privada aplicada; venda bloqueada |
| 3104000004400 | ÓLEO PARA MASSAGEM MORANGO SEXY | Galeria privada aplicada; venda bloqueada |
| 3104000004709 | Pirocadura Gel | Galeria privada aplicada; venda bloqueada |
| 3104000004718 | Sempre Virgem Gel | Galeria privada aplicada; venda bloqueada |
| 3104000003407 | TESAO DE JEGUE 10ML SEX | Galeria privada aplicada; venda bloqueada |

## Cadastros bloqueados — motivo individual

| SKU / cadastro | Produto | Motivo |
|---|---|---|
| 3104000004694 | Masturbador EGG Stepper Rosa | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004915 | Vibrador Premium 1 - Rosa | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000000321 | SABONETE INTIMO | Sem fotografia original adequada no Bling |
| 3104000004748 | Anel Peniano Sexy Ursinho Transp. | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004751 | Vibrador Golfinho Rosa | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004755 | Vibrador Sexy com Controle Rosa | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004928 | Vibrador Premium 6 - Vermelho | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004699 | Lub-Plus Gel 100ml | Sem fotografia original adequada no Bling |
| 3104000004916 | Vibrador Premium 10 - Rosa | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004930 | Vibrador Premium 8 - Rosa | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004917 | Vibrador Premium 11 - Roxo | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004922 | Vibrador Premium 16 - Rosa | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004923 | Vibrador Premium 17 - Roxo | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000001499 | PLUG METAL PREMIUM SEXY | Sem fotografia original adequada no Bling |
| 3104000000812 | caneta comestivel sexy | SKU não encontrado no Bling |
| 3104000004744 | Dedeira com Textura Sexy Roxo | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004793 | BOLINHAS SEXY POP SENSAÇÃO | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000000804 | PLUG METAL SEXY | Sem fotografia original adequada no Bling |
| 3104000004742 | Anel Peniano Rosa de Orelha | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004741 | Anel Peniano Roxo de Orelha | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004743 | Dedeira com Textura Sexy Rosa | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004953 | Duelo do Prazer — 36 Posições | Sem fotografia original adequada no Bling |
| 3104000004926 | Vibrador Premium 4 - Rosa | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004918 | Vibrador Premium 12 - Rosa | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004925 | Vibrador Premium 3 - Rosa | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004695 | Masturbador EGG Wavy Roxo | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004760 | Mini Bullet Duplo Rosa Ponta Fina | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004920 | Vibrador Premium 14 - Roxo | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004752 | VIBRADOR SEXY CONTROLE VERMELHO | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004758 | Mini Bullet Duplo Linguinha Roxo | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004759 | Mini Bullet Duplo Vibrador Rosa | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004954 | Duelo do Prazer — Fetiches | Sem fotografia original adequada no Bling |
| 3104000004929 | Vibrador Premium 7 - Roxo | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004924 | Vibrador Premium 2 - Rosa | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004919 | Vibrador Premium 13 - Roxo | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004921 | Vibrador Premium 15 - Rosa | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004745 | Anel Peniano Sexy Bolinha Preto | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| cmr96mbxp001v5zirh371ov0d | FORSEXY ICE CEREJA 15ML | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000004391 | JOGO DUELO DO PRAZER SEXY | Sem fotografia original adequada no Bling |
| 3104000000080 | KIT TAPA MAMILO DESCARTAVEL | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004716 | NABUCETÃO GEL | Sem fotografia original adequada no Bling |
| 3104000001682 | ROLETA SEXY | Sem fotografia original adequada no Bling |
| 3104000004402 | TAPA MAMILO PREMIUM SEXY | Sem fotografia original adequada no Bling |
| 3104000001688 | TAPA MAMILO SEXY | Sem fotografia original adequada no Bling |
| cmr6k8485000d5qx7k4jl2b51 | Bolinhas Excitantes 50 Unidades | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000004949 | Jogo Sedução Sexy | Sem fotografia original adequada no Bling |
| cmr6k83rl00045qx7mhp2zv21 | Beijo Adormecida Loka Sensacao | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000004702 | GARGANTA PROFUNDA MAÇA VERDE | Sem fotografia original adequada no Bling |
| cmr96me8w00255zir7s1pwvs5 | FORSEXY ICE MENTA 15ML | Sem SKU e sem correspondência exata comprovada na busca por nome |
| cmr6kdgq1001o76sia38gelrf | Hot Ball Plus Conforto | Sem SKU e sem correspondência exata comprovada na busca por nome |
| cmr6kdh1c001t76si1qopngov | In Dolor Gel | Sem SKU e sem correspondência exata comprovada na busca por nome |
| cmr6kdihb002j76sip3kguxrg | Love Lub Lubrificante Hot | Sem SKU e sem correspondência exata comprovada na busca por nome |
| cmr6kdfhz000x76si41p5lkz9 | Exotic Honey Mel Feminino | Sem SKU e sem correspondência exata comprovada na busca por nome |
| cmr6kdnf7005676sie3ojnf9h | Satisfaction Caps Caipirinha | Sem SKU e sem correspondência exata comprovada na busca por nome |
| cmr6kdnt0005f76simvxgd5s8 | Satisfaction Caps Smirnfuck | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000003960 | GEL NAPEPEX SEXY | Sem fotografia original adequada no Bling |
| cmr6kdlv6004676sijcxe1ww4 | Pocao Do Amor | Sem SKU e sem correspondência exata comprovada na busca por nome |
| cmr6kdmq9004r76si79wbndag | Rala Loka Mel | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000004680 | CALCINHA COM CINTA | Sem fotografia original adequada no Bling |
| 3104000004816 | GEL YUMMY CAIPIRINHA | Sem fotografia original adequada no Bling |
| 3104000004815 | GEL YUMMY ICE MENTA | Sem fotografia original adequada no Bling |
| 3104000003405 | TESAO DE TOURO 20ML SEX | Sem fotografia original adequada no Bling |
| 3104000004388 | PERFUME DE CUECA SEXY | SKU não encontrado no Bling |
| 3104000000802 | PERFUME DE CALCINHA SEXY | Sem fotografia original adequada no Bling; As variantes reais precisam de fotografia por variante |
| cmr96lwam00015ziru3tkwxhb | FORSEXY HOT LEITE CONDENSADO 30ML | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000000814 | TATTOO TEMPORARIA SEXY | Sem fotografia original adequada no Bling |
| 3104000000393 | MEIA ARRASTAO ADULTO | Sem fotografia original adequada no Bling |
| cmr96modb003d5zirku6szjek | MASCARA SENSUAL PRETA | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000001603 | DESODORANTE INTIMO BABASOUL | Sem fotografia original adequada no Bling |
| 3104000004788 | GEL MASSAGEM SEMPRE VIRGEM | Sem fotografia original adequada no Bling |
| 3104000004819 | GEL YUMMY CHICLETE | Sem fotografia original adequada no Bling |
| 3104000004820 | GEL YUMMY FRAMBOESA | Sem fotografia original adequada no Bling |
| 3104000004817 | GEL YUMMY MORANGO | Sem fotografia original adequada no Bling |
| 3104000004818 | GEL YUMMY VINHO TINTO | Sem fotografia original adequada no Bling |
| 3104000004821 | GEL LAMB HORTELÃ | Sem fotografia original adequada no Bling |
| 3104000004823 | GEL LAMB PÊSSEGO E CHANTILLY | Sem fotografia original adequada no Bling |
| 3104000004822 | GEL LAMB YOGURTE | Sem fotografia original adequada no Bling |
| 3104000004701 | GARGANTA PROFUNDA MORANGO COM LICHIA | Sem fotografia original adequada no Bling |
| 3104000003967 | GARGANTA PROFUNDA SEX ON THE BEACH | Sem fotografia original adequada no Bling |
| 3104000000789 | Lubrificante Íntimo Sexy | Sem fotografia original adequada no Bling |
| cmr6kdfmo001076siebdpsabf | Exotic Honey Mel Masculino | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000004795 | BOLINHAS SEXY POP FRUTAS VERMELHAS | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| cmr6kdn67005076siv8a8675z | Satisfaction Caps Babaluu Moranguinho | Sem SKU e sem correspondência exata comprovada na busca por nome |
| cmr6kdnk2005976sio6nqeimg | Satisfaction Caps Hot Redbull | Sem SKU e sem correspondência exata comprovada na busca por nome |
| cmr6kdnxw005i76sisxtdnsw8 | Satisfaction Caps Tequila | Sem SKU e sem correspondência exata comprovada na busca por nome |
| cmr6kdo2d005l76sive60ssvs | Satisfaction Caps Viber Chocolate Avela | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000004746 | Anel Peniano Sexy Bolinha Rosa | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004747 | Anel Peniano Sexy Bolinha Transparente | Geração recusada pela ferramenta de imagem por restrição de conteúdo |
| 3104000004810 | BEIJO FRESH | Sem fotografia original adequada no Bling; As variantes reais precisam de fotografia por variante |
| 3104000004811 | BEIJO FRESH UVA | Sem fotografia original adequada no Bling |
| cmr6k83yy00075qx77zl9l7gz | Bg Hot Baba Loob Bala Gel | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000004693 | Creme Adstringente Sexy — Close Love 15g | Sem fotografia original adequada no Bling |
| cmr6kdfdf000u76sixgqs2spv | Excita Femme Cream Lub | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000000811 | GEL BABBALLO FEMININO | Sem fotografia original adequada no Bling |
| 3104000004955 | Duelo do Prazer — Namoro | Sem fotografia original adequada no Bling |
| 3104000001466 | HIDRATANTE CORPORAL MORANGO NORDESTE | Sem fotografia original adequada no Bling |
| 3104000004719 | Hot Ice Gel | A v2 preserva a posição da etiqueta, mas reconstrói números de lote/validade que não podem ser confirmados com segurança pela referência. |
| cmr6kdh61001w76simki9ibeg | Intt Lis In Sete Gel Anal | Sem SKU e sem correspondência exata comprovada na busca por nome |
| cmr6kdhax001z76sij1vggaau | Intt Ooh Delicia Tutti Frutti | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000004698 | K-Med Gel Íntimo | Etiqueta de preço removida na v2, mas os textos legais pequenos foram reconstruídos. Não há prova suficiente da fidelidade desses dados. |
| 3104000004700 | LUB-PLUS GEL15ML | Sem fotografia original adequada no Bling |
| cmr6kdjod003976si0rgbgt45 | Max Men Intense | Sem SKU e sem correspondência exata comprovada na busca por nome |
| cmr6kdjsr003c76sic0dw0d9l | Melzinho Arabe Chillies | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000001500 | Nocucedim Sex 18ml | A foto original mostra duas apresentações distintas; cadastro simples UN não comprova kit nem qual embalagem corresponde à unidade em estoque. |
| cmr6kdlgs004076sianjarfr3 | Pepper Ball Beijavel Morango | Sem SKU e sem correspondência exata comprovada na busca por nome |
| cmr6kdmlv004o76sivd6mqfei | Prazer Ste Pico Pulse Gel | Sem SKU e sem correspondência exata comprovada na busca por nome |
| cmr6kdozp006676si3do90fx5 | Tesao Sexy Energy | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000004727 | Virginite Gel | Arte gerada, porém a etiqueta de lote/validade pequena foi reconstruída e não pode ser confirmada pela referência. |
| cmr6kdhum002476siedfu6527 | Kit Completo 45 Itens | Sem SKU e sem correspondência exata comprovada na busca por nome |
| cmr6kdhz6002776silx6jlh21 | Kit Lubrificantes Intimos 10 Sabores | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000004796 | BOLINHAS SEXY POP MORANGO | Imagem não gerada por restrição de conteúdo da ferramenta |
| 3104000001671 | JOGO DE SEDUCÃO SEXY | Sem fotografia original adequada no Bling |
| 3104000003540 | Vibrador Golfinho Sexy | Sem fotografia original adequada no Bling |
| 3104000004931 | Vibrador Premium 9 - Roxo | Imagem não gerada por restrição de conteúdo da ferramenta |
| 3104000004927 | Vibrador Premium 5 - Roxo | Imagem não gerada por restrição de conteúdo da ferramenta |
| 3104000004753 | VIBRADOR SEXY CONTROLE BRANCO | Imagem não gerada por restrição de conteúdo da ferramenta |
| 3104000004757 | Mini Bullet Duplo Sugador Rosa | Imagem não gerada por restrição de conteúdo da ferramenta |
| cmr6kdjat003076si64hjzjz4 | Magical Kiss Capsule Stepper | Sem SKU e sem correspondência exata comprovada na busca por nome |
| cmr6kdjjz003676siyf43cw70 | Magical Kiss Capsule Wavy | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000004800 | BOLINHAS SEXY VIBER MORANGO | Imagem não gerada por restrição de conteúdo da ferramenta |
| cmr96m333000n5zirxd7bxdah | SEXY BALLS OLHO DE TANDERA | Sem SKU e sem correspondência exata comprovada na busca por nome |
| cmr96m9x3001l5zirl3tefk76 | SEXY BALLS 100 DOR 6X1 | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000005008 | PLUG M CORACAO ROXO | Sem fotografia original adequada no Bling |
| 3104000004943 | PROTESE P SEXY NUDE | Imagem não gerada por restrição de conteúdo da ferramenta |
| cmr96m55v000x5zirx0efdude | SEXY BALLS LOOPING FORSEXY | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000000796 | BOLINHA TAILANDESA SEXY | Sem fotografia original adequada no Bling |
| cmr96miy6002p5zir10h72p9x | QUERO MAIS GEL SEGRED LOVE 20ML | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000001672 | CHICOTE SEXY | SKU não encontrado no Bling |
| 3104000005006 | PLUG M CORACAO CRISTAL | Sem fotografia original adequada no Bling |
| 3104000004938 | MYDICK PROTESE COM ESCROTO | Imagem não gerada por restrição de conteúdo da ferramenta |
| 3104000004945 | PROTESE PP COM ESCROTO | Sem fotografia original adequada no Bling |
| cmr6dj7rk002v13u792cjcc0j | EGG Silky | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000000627 | UMIDIFICADOR EGG | Sem fotografia original adequada no Bling |
| cmr6kdj1m002u76simmbq3wvy | Magical Kiss Capsule Silky | Sem SKU e sem correspondência exata comprovada na busca por nome |
| cmr6kdj6a002x76sitq66wrtn | Magical Kiss Capsule Spider | Sem SKU e sem correspondência exata comprovada na busca por nome |
| cmr6kdjfc003376si9m5vkluj | Magical Kiss Capsule Twister | Sem SKU e sem correspondência exata comprovada na busca por nome |
| cmr6kdplh006f76sia00b0wcz | Xana Eletrica Vibrador Liquido | Sem SKU e sem correspondência exata comprovada na busca por nome |
| 3104000000809 | VIBRADOR SEXY | Sem fotografia original adequada no Bling |
| 3104000004754 | VIBRADOR SEXY CONTROLE MARROM | Imagem não gerada por restrição de conteúdo da ferramenta |
| 3104000004756 | VIBRADOR SEXY CONTROLE PRETO | Sem fotografia original adequada no Bling |
