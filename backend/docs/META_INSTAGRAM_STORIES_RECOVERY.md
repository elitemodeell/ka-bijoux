# Recuperação da integração Meta/Instagram Stories

## Referências seguras

- Conta oficial: `@kabijoux_`
- Instagram User ID: `17841408604488101`
- Projeto Vercel: `ka-bijoux-backend`
- Variável Vercel Production: `META_SYSTEM_USER_ACCESS_TOKEN` (tipo `Secret`)
- Credencial local do Windows: `KA-Bijoux/Meta/SystemUserAccessToken`
- Persistência local: Gerenciador de Credenciais do Windows, credencial genérica, escopo da máquina local

O valor do token não deve ser registrado em arquivos, comandos, relatórios, logs ou no Git.

## Recuperação

1. Ler a credencial `KA-Bijoux/Meta/SystemUserAccessToken` pela API do Gerenciador de Credenciais do Windows, mantendo o valor somente em memória.
2. Confirmar o acesso de leitura ao Instagram User ID acima pela Meta Graph API.
3. Enviar o valor por `stdin` para `vercel env add META_SYSTEM_USER_ACCESS_TOKEN production --sensitive --yes --cwd backend`.
4. Reimplantar o deployment Production mais recente. Não implantar uma cópia antiga nem o diretório local quando ele contiver alterações alheias.
5. Validar `https://kabijoux.com.br/api/instagram/stories`:
   - com Story ativo, `data.source` deve ser `active_story` e `data.url` deve apontar diretamente para `/stories/kabijoux_/...`;
   - sem Story ativo ou se a Meta estiver temporariamente indisponível, `data.source` deve ser `profile_fallback` e o link deve apontar para o perfil oficial de Stories.
6. Confirmar que o token não aparece em respostas HTTP, JavaScript público ou código mobile.

## Implementação

- Backend: `app/api/instagram/stories/route.ts`
- Web: `components/loja/KABijouxStories.tsx`
- Mobile: `mobile/app/(tabs)/index.tsx` e `mobile/services/api.ts`
- Atualização web: consulta inicial e nova consulta a cada 60 segundos
- Cache da API: `s-maxage=45`, com `stale-while-revalidate=120`

