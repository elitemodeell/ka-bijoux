# Didit na KA Bijoux

A integração usa a API v3 diretamente no backend. O MCP serve somente para
administrar a conta autorizada; não verifica clientes dentro do aplicativo.

O fluxo publicado é o Basic KYC existente, com documento brasileiro, prova de
vida passiva, correspondência facial e análise de IP. O preço máximo confirmado
é US$ 0,33; não foram habilitados plano pago nem recarga automática.

## Configuração do servidor

Os segredos `DIDIT_API_KEY` e `DIDIT_WEBHOOK_SECRET` ficam no backend/Vercel.
`DIDIT_APPLICATION_ID` identifica a aplicação Live já existente;
`DIDIT_WORKFLOW_ID` identifica seu workflow. `AGE_PUBLIC_ORIGIN` é exatamente
`https://kabijoux.com.br`. Nenhuma dessas credenciais deve ter prefixo
`NEXT_PUBLIC_` ou `EXPO_PUBLIC_`. As chaves Sandbox nunca entram em produção.

O arquivo local ignorado `.env.didit.local` não é carregado pelo frontend nem
incluído nos pacotes de publicação. Sua ACL Windows restringe leitura ao
usuário atual, SYSTEM e Administradores. As chaves emitidas pelo MCP aparecem
no console da Didit ligadas à conexão autorizada; considerar essa ligação ao
revogar a conexão ou fazer rotação de credenciais.

## Evidência e autorização

- A tentativa pertence ao cliente autenticado e guarda somente o hash do nonce.
- O callback navega; nunca aprova. O aplicativo consulta novamente o servidor.
- O webhook autentica o corpo integral com HMAC-SHA256 e timestamp de entrega.
- O backend busca a decisão atual pela API antes de aplicar qualquer resultado.
- A aprovação exige ambiente Live, workflow correto, vínculo da tentativa,
  documento com método `document`, idade documental >=18, prova de vida e
  correspondência facial aprovadas. Aprovação manual isolada não serve.
- Consentimento biométrico obrigatório pendente/recusado impede aprovação.
- Resultado, datas, referência opaca e validade de 30 dias são persistidos.
  Documentos, selfies, biometria e data de nascimento não são persistidos.
- A mesma aprovação não renova a validade. Revogação, reprovação, expiração e
  retorno à análise retiram a comprovação; eventos de outra tentativa não a alteram.
- As flags de catálogo/mídia e o catálogo APP_STORE continuam independentes.

Não há migration nova: são utilizados os modelos de maioridade existentes.

## Validação e distribuição

Os testes de contrato oficiais no Sandbox não contam como comprovação Live.
O auditor `backend/scripts/audit-didit-live-proof.cjs` consulta o banco oficial
e a API Live, sem registrar identidade ou relatório do fornecedor.
O gerador iOS existente verifica a configuração Live, o workflow documental
publicado, o webhook autenticado e as proteções antes de uma build interna.
A primeira comprovação documental será validada pela pessoa no TestFlight
oficial, conforme solicitado. Isso não autoriza catálogo nem lançamento público.
Só declarar o fluxo Live validado após a comprovação real e a confirmação do
webhook no auditor, sem tratar o Sandbox como evidência de maioridade.

A prévia visual utiliza a tela nativa real renderizada em React Native Web;
não substitui o teste físico de câmera/retorno no iPhone pelo TestFlight.

Referências: [sessões](https://docs.didit.me/sessions-api/create-session),
[webhooks](https://docs.didit.me/integration/webhooks),
[Sandbox](https://docs.didit.me/integration/sandbox-testing),
[preços](https://docs.didit.me/getting-started/pricing).
