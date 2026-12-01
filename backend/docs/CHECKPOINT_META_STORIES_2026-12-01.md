# Checkpoint Meta Stories — 2026-12-01

## Estado confirmado

- Branch implantada: `main`
- Commit-base reimplantado: `db9e6a0` (inclui as implementações posteriores a `7116dbf`)
- Projeto Vercel: `ka-bijoux-backend`
- Ambiente: `Production`
- Variável: `META_SYSTEM_USER_ACCESS_TOKEN`, armazenada como `Secret`
- Credencial local recuperável: `KA-Bijoux/Meta/SystemUserAccessToken`
- Área de transferência limpa depois da gravação e conferência
- Endpoint oficial: HTTP 200
- Fonte observada depois da implantação: `active_story`
- Permalink observado: direto e pertencente a `@kabijoux_`, validado com HTTP 200
- Testes específicos: 38 aprovados em 2 arquivos

## Segurança

Nenhum valor de token integra este checkpoint. O backend usa o segredo exclusivamente no servidor por meio do cabeçalho `Authorization`. Web e mobile recebem somente a URL pública do Story ou o fallback oficial.

## Mobile

A implementação React Native consulta o mesmo endpoint do backend e abre o permalink validado. Novos binários são necessários para levar essa implementação às lojas caso as versões distribuídas sejam anteriores ao commit `7116dbf`. Android e iOS não foram publicados automaticamente por este procedimento.

