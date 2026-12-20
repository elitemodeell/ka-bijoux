# Dados necessários para fechar a ETAPA 5D

Responder com informações reais, sem placeholders:

1. razão social ou nome empresarial/civil do fornecedor;
2. CPF ou CNPJ aplicável;
3. endereço comercial completo;
4. nome do controlador/encarregado LGPD, quando aplicável;
5. canal oficial de privacidade;
6. e-mail oficial de suporte;
7. nome/função do responsável pelo atendimento;
8. política de atendimento a menores;
9. prazos de retenção por categoria de dado.

Não haverá suporte por WhatsApp.

## Acessos e confirmações operacionais

Também são necessários:

- confirmação administrativa de que o Supabase `sxohqngzypmxtmuulfoa` é produção;
- definição ou criação do ambiente de homologação;
- acesso ao DNS de `kabijoux.com.br`;
- valores gerados pelo Zoho para verificação, MX, SPF e DKIM;
- conta/domínio verificado no Resend e chave de backend;
- banco Redis Upstash e credenciais REST;
- credenciais **Sandbox** e token de webhook do Asaas;
- seleção/revisão do commit que poderá ser publicado;
- um celular Android conectado e autorizado por USB.

## Registros DNS ainda não disponíveis

Em 28/07/2026, A, AAAA, CNAME, MX, TXT e DMARC não foram encontrados para o domínio. Os valores abaixo não podem ser inventados:

| Finalidade | Tipo | Host | Valor | Prioridade | Onde adicionar | Como testar |
|---|---|---|---|---|---|---|
| Site raiz | A ou ALIAS | `@` | fornecido pela Vercel após associar o domínio | não aplicável | painel DNS do registrador | Vercel Domains, `Resolve-DnsName` e HTTPS |
| Site www | CNAME | `www` | fornecido pela Vercel | não aplicável | painel DNS do registrador | resolução, redirecionamento e HTTPS |
| Zoho | TXT | fornecido pelo Zoho | token gerado pelo Zoho | não aplicável | painel DNS do registrador | botão Verify no Zoho e consulta TXT |
| Recebimento | MX | `@` | servidores exibidos pela região da conta Zoho | prioridades exibidas pelo Zoho | painel DNS do registrador | consulta MX e mensagem real recebida |
| SPF | TXT | `@` | valor recomendado pelo Zoho para a conta | não aplicável | painel DNS do registrador | consulta TXT e cabeçalhos de mensagem |
| DKIM | TXT | seletor fornecido pelo Zoho | chave pública gerada pelo Zoho | não aplicável | painel DNS do registrador | Verify DKIM e cabeçalhos |
| DMARC | TXT | `_dmarc` | política aprovada pelo proprietário após SPF/DKIM | não aplicável | painel DNS do registrador | consulta TXT e relatório/cabeçalhos |

Antes de adicionar qualquer registro, listar os registros existentes no painel do registrador e preservar tudo cuja função não esteja comprovadamente obsoleta.
