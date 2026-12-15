# Bling API v3 — ambiente local seguro

Esta configuração reutiliza o aplicativo privado **Exportar Produtos**. Ela não cria, exclui, revoga ou publica nada no Bling.

## Reutilização das credenciais existentes

O cliente lê somente as quatro variáveis `BLING_*` necessárias, nesta ordem: processo atual, valores não vazios de `backend/.env.bling.local`, valores não vazios da `.env.local` na raiz oficial KA. Valores vazios do arquivo do backend não escondem a configuração existente na raiz. Nenhuma outra credencial de serviço é importada.

Se for necessário ajustar uma configuração já existente, use o arquivo local:

`C:\projeto\KA Bijoux\backend\.env.bling.local`

Não copie credenciais já encontradas na raiz para criar outra configuração. O aplicativo existente usa `BLING_CLIENT_ID`, `BLING_CLIENT_SECRET` e `BLING_REDIRECT_URI`; o retorno cadastrado é preservado. Não crie outro aplicativo nem altere escopos para executar este fluxo.

O arquivo `.env.bling.local` e o diretório `.secrets` são ignorados pelo Git. Nunca copie os valores para documentação, terminal compartilhado, conversa ou GitHub.

## Autorizar o aplicativo existente

No diretório `backend`:

```powershell
npm run bling:oauth:status
npm run bling:oauth:authorize
```

Para abrir exclusivamente o Chrome existente, use `node scripts/bling-oauth-local.cjs authorize --open-chrome`. O navegador padrão não é utilizado e nenhum perfil é copiado ou criado.

Abra o endereço exibido e autorize o aplicativo existente. Se o redirecionamento já usar `localhost`, o retorno será capturado automaticamente. Se usar outro endereço, copie a URL completa de retorno para o prompt temporário. O retorno OAuth é validado pelo endereço e pelo `state`; os tokens são gravados atomicamente em `backend/.secrets/bling-oauth.json` e nunca são impressos.

## Validar somente leitura

```powershell
npm run bling:oauth:verify
```

A validação consulta uma amostra mínima de produtos/SKUs, detalhe com imagens, categorias e estoque. A camada local bloqueia métodos de escrita e qualquer endpoint fora dessa lista.

## Renovação automática

Enquanto o cliente local é o proprietário da autorização, ele renova o `access_token` dois minutos antes do vencimento. Os tokens são protegidos por ACL NTFS antes da gravação no Windows e substituídos atomicamente. Quando a autorização é entregue ao backend oficial, o registro local é preservado e marcado `official-KA-backend`; ele deixa de renovar o mesmo refresh token, evitando concorrência entre consumidores.

Para gerar um snapshot comercial somente quando necessário:

```powershell
npm run bling:snapshot
```

Esse comando percorre o catálogo e não deve ser usado para repetir auditorias já concluídas.

## Backend oficial e saldo autorizado

`backend/lib/bling-oauth.ts` reutiliza a mesma identidade do aplicativo e fixa seu fingerprint e o Supabase oficial. O par de tokens fica cifrado com AES-256-GCM na tabela privada `ka_catalog_private.bling_oauth_credentials`, no banco existente. Clientes anônimos/autenticados não têm acesso. A chave fica somente no segredo de backend `BLING_TOKEN_ENCRYPTION_KEY`. `BLING_CLIENT_ID` e `BLING_CLIENT_SECRET` continuam pertencendo ao aplicativo existente.

A renovação é serializada por bloqueio transacional PostgreSQL e substitui o par cifrado atomicamente entre instâncias serverless. Tokens revogados, chave inválida, outro projeto/aplicativo ou falha do fornecedor mantêm a venda protegida. O cliente de leitura do estoque recebe o token desse cofre, sem dados de autorização vindos do frontend.

O aplicativo existente retorna `estoque.saldoVirtualTotal` em `/produtos`. Esse saldo real é usado quando completo para todos os SKUs/IDs solicitados; o saldo zero é preservado. O endpoint separado `/estoques/saldos` retornou 403 com os escopos atuais. Não foram ampliadas permissões: os mesmos saldos foram conferidos pela conexão Bling disponível. Campos ausentes não são inventados nem substituídos por snapshots antigos.

O script `node scripts/connect-existing-bling-backend.cjs` faz preparação sem mutação. `--apply` exige correspondência exata dos 22 produtos, conta/time/projeto Vercel oficiais, flags adultas fechadas e aplica somente a migration privada específica, sem executar migrations alheias. Credenciais de produção preexistentes não são sobrescritas. Nenhum código ou token deve ser enviado por chat.

Referência do protocolo: [documentação oficial do Bling](https://developer.bling.com.br/aplicativos).
