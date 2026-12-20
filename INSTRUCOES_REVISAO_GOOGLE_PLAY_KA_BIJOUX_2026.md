# Instruções para revisão da Google Play — KA Bijoux

**Release:** `1.1.0` (`versionCode 9`)  
**Pacote:** `com.kabijoux.app`

## Acesso público

Sem login, o revisor pode abrir o aplicativo, navegar na página inicial e categorias permitidas, pesquisar, abrir produtos e usar o carrinho local. Login é necessário para favoritos sincronizados, endereços, entrega vinculada à conta, checkout, pedidos, exportação e exclusão dentro do app.

## Conta de revisão

Criar uma conta não administrativa, reutilizável e sem OTP obrigatório. Manter usuário e senha apenas no campo seguro da Play Console; não registrar credenciais no código, Git ou documentação.

Texto sugerido para a Console:

> Public features include home, allowed categories, search, product details and local cart. Sign-in is required for synchronized favorites, addresses, delivery, checkout, orders, data export and in-app account deletion. Use the reusable non-admin review credentials supplied in Play Console. No administrator access is required.

## Roteiro autenticado

1. Perfil > Entrar.
2. Usar a conta informada na Play Console.
3. Abrir um produto e adicioná-lo ao carrinho.
4. Carrinho > Continuar.
5. Selecionar ou criar endereço.
6. Escolher uma opção de entrega disponível.
7. Abrir os métodos de pagamento retornados pelo servidor.
8. Consultar Pedidos.
9. Usar exportação de dados, se necessário.
10. Testar exclusão apenas com conta descartável própria para essa finalidade.

## Funcionamento relevante

- O provedor financeiro ativo é Asaas; o app exibe apenas métodos habilitados pelo backend.
- Cartão usa checkout hospedado; número completo e CVV não passam pelo app ou backend.
- O retorno do navegador não confirma pagamento; webhook/conciliação determina o estado final.
- Retirada na loja e mototáxi aparecem somente conforme as regras de entrega configuradas.
- Não há anúncios nem Facebook Login.
- Google Login e e-mail/senha estão ativos.
- Idioma principal: português do Brasil.
- Suporte: `adm@kabijoux.com.br`.
- Privacidade: `https://kabijoux.com.br/privacidade`.
- Exclusão: `https://kabijoux.com.br/excluir-conta`.

## Conformidade do artefato

O AAB `vc9` passou pelos testes de variante Google Play e pelo scan do conteúdo empacotado, com zero conteúdo proibido e zero segredos. A homologação funcional em aparelho real foi concluída e aprovada.
