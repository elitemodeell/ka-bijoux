# Publicação do Lote 002

Data: 01/12/2026  
Projeto Supabase: `sxohqngzypmxtmuulfoa`

## Resultado

- 40 produtos publicados como ativos e disponíveis para compra.
- 40 SKUs e 40 IDs Bling distintos.
- 40 imagens WebP validadas, associadas individualmente e enviadas ao Storage.
- Canais habilitados: loja virtual e API do aplicativo.
- 47 produtos do Lote 001 preservados.
- Itens 001, 002, 028 e 089 não publicados, conforme autorização.
- Nenhuma informação foi alterada no Bling.

Os preços e estoques utilizados são históricos. Essa condição está registrada nos campos internos `researchNotes`, `playStoreReviewNotes` e no controle permanente, para atualização quando o Bling estiver regularizado. Ela não aparece como bloqueio ou mensagem “Em breve” para o cliente.

## Verificações executadas

- Pré-publicação: nenhum conflito por ID local, SKU ou ID Bling.
- Pós-publicação: 40 ativos, 40 `PUBLISHED`, 40 `WEB_FULL`, 40 `GOOGLE_PLAY`, 40 `PLAY_ALLOWED` e 40 imagens.
- Busca por SKU: produto localizado corretamente.
- Categoria: produto localizado em “Capinhas e acessórios de celular”.
- Página de produto: imagem, nome, preço, estoque e botão de compra exibidos.
- Carrinho: inclusão, quantidade e total conferidos.
- Layout: conferido em desktop e celular.
- API móvel: resposta HTTP 200 contendo o SKU publicado.

## Evidências visuais

As capturas reais estão em `tmp/lote-002-publication-audit/screenshots`:

- `01-vitrine-desktop.png`
- `02-busca-sku-desktop.png`
- `03-categoria-desktop.png`
- `04-produto-desktop.png`
- `05-carrinho-desktop.png`
- `06-produto-mobile.png`
- `07-vitrine-mobile.png`

## Registros permanentes

- `image-selection.json`: associação entre item, SKU, original e WebP publicado.
- `publication-record.json`: produto, slug, URL pública, preço e estoque históricos.
- `../catalog-production-control.json`: controle central dos lotes e estados de publicação.
- `scripts/prepare-lot002-catalog-images.cjs`: preparação reprodutível das imagens.
- `scripts/publish-lot002-catalog.cjs`: publicação protegida, reparo de metadados e auditoria somente leitura.

## Pendência comercial

Quando o acesso atual ao Bling estiver normalizado, revisar preço, estoque e situação comercial dos 40 produtos. Não é necessário republicar imagens nem recriar produtos.
