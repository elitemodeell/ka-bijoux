# Lote 002 — procedimento recuperado e preparação

## Procedimento comprovado do Lote 001

O commit `5d0c0f0` (`Publish validated phone case lot 001`) registrou o procedimento completo.

1. `review-lot001-download-images.cjs` indexou as imagens de Downloads, calculou hashes e criou IDs de revisão.
2. `prepare-lot001-catalog-images.cjs` associou manualmente cada item a um ID de revisão, preservou os originais, separou versões descartadas e bloqueou divergências individualmente.
3. As imagens aprovadas foram normalizadas com Sharp: rotação automática, fundo branco, espaço de 1200×1200, sRGB e WebP qualidade 86.
4. `image-selection.json` guardou arquivo original, SHA256 original, arquivo WebP e SHA256 final.
5. `publish-lot001-catalog.cjs preview` consultou conflitos por ID local, SKU e ID Bling sem gravar.
6. A aplicação exigiu a frase de aprovação `APPLY_KA_BIJOUX_LOT001_PRODUCTION`, validou o project ref `sxohqngzypmxtmuulfoa` e criou backup prévio.
7. O upload usou o bucket `products`, caminho imutável contendo ID Bling e SHA256, com `upsert: false`.
8. Os produtos foram inseridos numa transação serializável. Uma falha removia os uploads novos.
9. A verificação posterior confirmou produto ativo, status `PUBLISHED`, imagem, canais `WEB_FULL`, `GOOGLE_PLAY` e `ADMIN`, e `PLAY_ALLOWED`.
10. `publication-record.json`, `linked-catalog-options.json` e `catalog-production-control.json` foram atualizados como registros permanentes.

Resultado confirmado agora no Supabase: 47 produtos do Lote 001 continuam ativos, publicados, com imagem e habilitados para web/aplicativo. Os itens 48, 49 e 50 foram bloqueados por divergência visual; portanto, o procedimento anterior já seguia a regra de não bloquear o lote inteiro.

## Aplicação ao Lote 002

Das 118 imagens visualizadas, 47 produtos possuem candidato visual suficientemente identificável para iniciar preparação local. Outros 53 precisam de revisão visual ou referência adicional. Esta divisão está em `preparation-audit.json`.

“Candidato” não significa aprovado para publicação: significa que modelo/categoria e finalidade visual podem ser associados com confiança suficiente para repetir o pipeline de normalização e conferência. Preço, estoque, situação e identidade comercial atuais ainda dependem do Bling.

As associações mais fortes são os arquivos que já contêm item e SKU: 062, 063, 064, 068, 069, 070, 089 e 090. Os demais candidatos foram separados por nome específico e inspeção visual de modelo/categoria, sem usar apenas ordem cronológica.

## Responsividade

A captura anterior feita apenas com `--window-size` produziu um recorte enganoso no celular. Uma medição real por Chrome DevTools com viewport móvel de 390×844 confirmou, nas páginas de carrinho, produto e vitrine:

- `innerWidth`: 390 px;
- `clientWidth`: 390 px;
- `scrollWidth`: 390 px;
- nenhum elemento de conteúdo causando rolagem horizontal.

Os únicos elementos que ultrapassam visualmente o quadro na página de produto são círculos decorativos absolutamente posicionados dentro de contêineres com `overflow-hidden`. A grade tablet observada é o fluxo masonry intencional, não overflow.

Por isso não foi feita alteração corretiva de CSS baseada naquele falso positivo. Alterar o layout sem um defeito reproduzível contrariaria a preservação da estrutura que já funciona.

## Estado para próxima etapa

- Preparação visual imediata possível: 47 produtos.
- Revisão visual/referência adicional: 53 produtos.
- Validação comercial no Bling: pendente para os 100 produtos.
- Duplicidades no Supabase: zero.
- Publicação autorizada: não.

