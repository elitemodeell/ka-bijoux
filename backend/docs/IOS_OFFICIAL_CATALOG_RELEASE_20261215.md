# Catálogo oficial +18 na build 1.1.4 (57)

Em 15/12/2026 foram liberados dois produtos de higiene do catálogo oficial para APP_STORE. O cliente continua autorizado exclusivamente pela autenticação e pela comprovação documental Didit válida. Não foi criada lista de e-mails, catálogo paralelo, identidade adicional ou tratamento diferente para revisores.

| SKU | Produto | Preço preservado | Estoque preservado |
|---|---|---:|---:|
| 3104000004310 | Desodorante Íntimo Doce Paixão | R$ 17,00 | 1 |
| 3104000004311 | Desodorante Íntimo Tutti Frutti | R$ 17,00 | 1 |

## Correção aplicada

Os dois registros estavam inativos, HIDDEN, em modo REVIEW e disponíveis somente em ADMIN. A categoria Sex Shop e a subcategoria Desodorantes Íntimos também estavam bloqueadas. A estrutura nativa da build 57 já consulta o backend e apresenta cartões reais; não era necessário recompilar para alimentar essa seleção.

A revisão interna confirmou apresentação de higiene sem conteúdo explícito nas fotografias originais e oficiais. A consulta atual ao Bling confirmou identidade, formato simples, preço, saldo e fotografias por SKU. Os bytes das originais atuais corresponderam às referências existentes; as galerias privadas foram baixadas e conferidas por SHA-256, sem substituição. A liberação registrou a origem no controle fotográfico existente e decisões auditadas nos dois produtos e nas duas categorias. Nenhum trigger foi removido.

Os produtos passaram a PUBLISHED/SINGLE e receberam distribuição ADMIN/APP_STORE. As descrições foram limitadas à identificação do produto e da unidade fotografada, retirando chamadas eróticas sem comprovação; o texto anterior permanece no registro de auditoria. Não foram inventadas composição, eficácia, fabricante ou certificação sanitária.

No painel, referências de fabricante e regularidade deixaram de ser campos universalmente obrigatórios para a compatibilidade iOS. Continuam disponíveis quando aplicáveis. Origem das imagens, conferência de embalagem, descrição, finalidade não explícita e integridade do cadastro continuam verificadas. Essa é uma decisão interna da KA, não uma aprovação individual de cada SKU exigida pela Apple. As regras sobre conteúdo explícito continuam aplicáveis: https://developer.apple.com/app-store/review/guidelines/#objectionable-content.

As flags globais da vitrine web continuam inalteradas. O Android não recebeu esses produtos. O site e as demais categorias mantêm seus filtros existentes. O bucket continua privado, com leitura por proxy autenticado e comprovação de idade válida. Nenhum preço, estoque, dimensão, variação ou galeria foi alterado.

## Evidências

- `artifacts/home-adult-shortcut/ios-official-hygiene-release.json`: dois registros aplicados; todos os preços, estoques, variações e galerias comparados antes/depois; demais produtos idênticos.
- `artifacts/home-adult-shortcut/testflight-56-catalog-preservation.json`: 107 galerias preservadas, 106 arquivos aprovados e sete rascunhos conferidos por hash; 196 registros adultos restantes fechados.
- `artifacts/home-adult-shortcut/testflight-57-existing-product-decisions.json`: consulta dos 198 registros e das sete fontes anteriores; dois elegíveis, sem inferir liberação comercial a partir de aprovação de imagens.
- `artifacts/home-adult-shortcut/ios-official-hygiene-handler-evidence.json`: handlers reais com banco e armazenamento oficiais; dois cartões, detalhes HTTP 200, fotos HTTP 200 e seleção DIRECT HTTP 200. Categoria e subcategoria com contagem dois. Miniaturas de 256 pixels: 2.862 e 3.350 bytes.
- `artifacts/adult-media/official-age-ui-validation.json`: tela nativa renderizada em React Native Web com os dados oficiais retornados pelos handlers; oito combinações de largura 320/375/390/430 e escala de fonte 1/1,35; fotografias carregadas, sem transbordamento. Capturas permanecem privadas no mesmo diretório.
- `artifacts/home-adult-shortcut/ios-reviewed-catalog-tests.json`: 1.275 testes passaram, zero falhas, cinco ignorados (incluindo a consulta oficial que exige execução explícita). A consulta oficial opt-in passou separadamente em dois testes. TypeScript passou.
- `artifacts/home-adult-shortcut/storefront-candidate-checks.json`: 23 verificações do candidato publicado, preservando recusas anônimas, assinatura do webhook, catálogo geral, carrinho autenticado, home cascata e administração protegida.
- `artifacts/home-adult-shortcut/storefront-production-promotion.json`: recibo da promoção no projeto oficial ka-bijoux-backend, equipe elite-modell-s-projects, domínio kabijoux.com.br.
- `artifacts/home-adult-shortcut/ios-apple-testflight-57.json`: Apple confirmou VALID/IN_BETA_TESTING no grupo interno existente. As notas de teste foram atualizadas para informar os dois produtos e o escopo real da validação.

A consulta oficial dos handlers usa uma fronteira de autorização controlada localmente, sem emitir JWT, assumir uma conta real ou alterar a Didit. Ela usa produtos e objetos privados reais; não constitui prova de sessão física no iPhone. A seleção DIRECT valida a seleção para checkout sem gravar carrinho, reservar estoque ou criar cobrança. Não foi realizada compra real. Carrinho e checkout permanecem nas rotas existentes, cobertos pelos testes de regressão; sua conclusão em uma sessão real no iPhone ainda precisa ser observada. Não se declara essa etapa executada.

## Pendências da seleção de 22

Os outros 20 produtos continuam retidos individualmente, sem condicionar a disponibilidade dos dois liberados.

| SKU | Produto | Pendência específica |
|---|---|---|
| 3104000004711 | Paracetaduro | Apresentação semelhante a medicamento; finalidade e enquadramento não esclarecidos. |
| 3104000004694 | EGG Stepper Rosa | Finalidade explícita; bloqueio de conteúdo preservado e cor não comprovada. |
| 3104000004713 | Vamos Ser Feliz | Finalidade e identificação completa da apresentação precisam de fonte verificável. |
| 3104000004723 | Dando uma Gostoso | Chamada erótica na embalagem; não neutralizar artificialmente a fotografia. |
| 3104000004708 | Janumete | Divergência histórica de grafia e apresentação semelhante a medicamento. |
| 3104000004710 | Pirocaxona | Embalagem PIROCAEXANA diverge do nome resumido; identidade não reconciliada. |
| 3104000001491 | Nabucetim | Chamadas eróticas e apresentação semelhante a medicamento. |
| 3104000002208 | Ku Loko | Finalidade exata não comprovada por rótulo completo/ficha. |
| 3104000004804 | Babalu Morango | Aplicação, composição e quantidade da apresentação exata não confirmadas. |
| 3104000004380 | Sexy Drink | Uso e alegações impressas precisam de comprovação específica. |
| 3104000004794 | Pop Morango com Champagne | Aplicação e composição não confirmadas. |
| 3104000004792 | Pop Uva | Estoque zero, além da aplicação ainda não esclarecida. |
| 3104000004707 | Beijo Grego | Finalidade e rótulo completo pendentes. |
| 3104000004712 | Fofatoba | Referência sexual na embalagem; não alterar o produto para aparentar outro. |
| 3104000004703 | Kama Sutra | Finalidade e identificação completa ainda não comprovadas. |
| 3104000004705 | Metioulate | Identidade e enquadramento da apresentação precisam de confirmação. |
| 3104000004688 | Pau de Cavalo Spray | Alegações de estimulante e finalidade não comprovadas. |
| 3104000004704 | Rivosex | Apresentação semelhante a medicamento; finalidade não esclarecida. |
| 3104000003408 | Tesão de Égua | Alegação de estimulante/afrodisíaco; uso e enquadramento não comprovados. |
| 3104000004392 | Tesão de Vaca | Alegação de estimulante/afrodisíaco; uso e enquadramento não comprovados. |

Os demais 176 registros continuam com suas pendências históricas, sem alteração de imagens ou de decisões. Não foram classificados como proibidos pela Apple apenas por pertencerem à categoria, nem foi presumida incidência de medida sanitária por semelhança de nome.

## Como conferir

No TestFlight oficial, confirmar versão 1.1.4 (57), entrar com a conta de cliente e abrir Sex Shop +18. Uma comprovação Didit válida deve carregar os dois produtos. Fotografias e preço aparecem nos cartões; o toque abre os detalhes e os controles existentes de compra. Esses dois SKUs são produtos simples, sem variações cadastradas: não foi inventado um seletor de variantes. A build 57 não possui filtros próprios de categoria/subcategoria dentro da nova tela; os dados existem no backend e nos detalhes, mas acrescentar esses controles nativos exige outra build. A inclusão posterior de novos produtos efetivamente elegíveis na estrutura existente é feita pelo catálogo administrativo, sem recompilar os cartões.
