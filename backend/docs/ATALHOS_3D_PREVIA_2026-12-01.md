# Atalhos 3D — prévia local

Os seis WebP de Downloads/KA-Bijoux-Icones-3D/otimizados foram copiados sem transformação para backend/public/images/shortcuts-3d e mobile/assets/home/shortcuts-3d. Os hashes SHA-256 das três localizações coincidem. Todos têm 256 × 256 pixels e canal alfa. Os originais foram preservados.

Componentes alterados: backend/components/loja/QuickCategoryBar.tsx e mobile/app/(tabs)/index.tsx. Destinos mantidos: /produtos?new=true, /produtos?promo=true, /produtos?sort=createdAt, /categoria/bijuterias, /categoria/capinhas-acessorios-celular e /produtos.

Loja executada em http://localhost:3000. Capturas reais em artifacts/atalhos-3d-antes-producao.png, artifacts/atalhos-3d-depois-320.png, artifacts/atalhos-3d-depois-390.png, artifacts/atalhos-3d-depois-768.png, artifacts/atalhos-3d-depois-1440.png e artifacts/atalhos-3d-depois-home.png. Imagens inspecionadas; seis imagens carregadas e ausência de overflow horizontal nas quatro larguras. O indicador de desenvolvimento do Next foi ocultado apenas para as capturas posteriores.

React Native: assets locais com contentFit contain, dimensões adaptadas à largura e resposta ao toque do TouchableOpacity existente. TypeScript passou. A execução Expo Web foi tentada após instalar react-native-web localmente sem modificar manifests ou lockfiles. O npm reconciliou dependências locais (91 adicionadas, 132 removidas, 147 alteradas). O preset Babel existente foi resolvido por NODE_PATH somente no processo. A execução visual permaneceu bloqueada: expo-asset não resolve expo/internal/bundle-origin. Não há validação visual nativa de Android/iOS; ela permanece pendente. Não houve build de loja, commit, push ou deploy nesta tarefa.

## Conclusão após aprovação

O usuário aprovou a prévia e autorizou a conclusão e publicação da loja. A incompatibilidade local foi corrigida declarando expo-asset ~12.0.14 (versão indicada pelo Expo 54), babel-preset-expo ~54.0.12 e react-native-web ~0.21.0 no manifesto e lockfile mobile. A home compilou e executou via Expo Web sem o ajuste temporário de NODE_PATH.

A captura real artifacts/atalhos-3d-react-native-web.png foi inspecionada. Para permitir consultas do navegador local, o teste encaminhou exclusivamente GETs às respostas reais da API de produção e respondeu aos preflights CORS dentro do Playwright. Nenhuma configuração CORS de produção foi alterada e nenhuma escrita comercial foi permitida pelo teste.

Os seis atalhos foram clicados na home React Native Web: Novidades abriu /produtos?new=true; Promoções abriu /produtos?promo=true; Lançamentos abriu /produtos?sort=createdAt; Bijuterias abriu /produtos?category=bijuterias; Capinhas abriu /produtos?category=capinhas-acessorios-celular; Categorias abriu /produtos. Essas conversões são da navegação existente.

Validação: TypeScript mobile sem erros; 41 testes de home/Stories passaram. Não há dispositivo Android conectado, e o Windows não oferece simulador iOS: inspeção nativa permanece pendente e não deve ser confundida com a validação React Native Web. Nenhuma submissão às lojas ou atualização OTA foi realizada. O código mobile e os assets estão preparados para a próxima versão validada nos dispositivos.

Publicação web confirmada: commit dc501cc, deployment dpl_9Ex6UDwv4nJcmokSnZ8bwDYZeAFV em Production Ready. O domínio kabijoux.com.br apresentou os seis elementos de imagem e os seis destinos esperados. Captura: artifacts/atalhos-3d-producao.png. Nas telas mobile menores que 375 px, o rótulo pode ocupar duas linhas para evitar abreviação. As capturas React Native Web de 320 e 768 px foram inspecionadas.

## Build iOS consolidado autorizado — 2026-12-01

- Escopo: somente TestFlight, sem publicação pública na App Store. Nenhum localhost, emulador, clone ou build local nesta execução.
- Código enviado: commit `fbd637991fe5c0970676eeb8c2d387a8dbbd1bad`, sobre `3ff06ca`, preservando as melhorias anteriores.
- React Native conferido: seis WebP locais em `mobile/assets/home/shortcuts-3d`, atalhos na home, `MasonryColumns`, `ProductCard` e consulta `instagramStoriesApi.getActive()` ao tocar nos Stories. Produtos e informações comerciais continuam carregados pelo backend.
- Validações locais leves: TypeScript passou; lint sem erros (48 avisos existentes); teste Masonry passou. Endpoint de Stories retornou HTTP 200 e `source: active_story`. Isso não substitui teste visual no iPhone.
- Versão `1.1.1`, build mínimo `44`; o workflow consulta a Apple e incrementa se necessário. Bundle ID `com.kabijoux.app`, Apple ID `6798015933` e certificados existentes preservados.
- Uma única execução remota solicitada via API: `6b0eb82e603c1973563d80cc`, workflow `ka-bijoux-ios-testflight`, em https://codemagic.io/app/6a8ace7c5cac1caa32697ffd/build/6b0eb82e603c1973563d80cc.
- O build anterior 43 havia sido processado pela Apple, mas sua tarefa posterior falhou ao associar explicitamente o grupo interno `Team (Expo)`: `Cannot add internal group to a build`. Removida apenas essa associação do YAML; distribuição interna automática/manual continua sendo gerenciada no App Store Connect. `submit_to_app_store: false` mantido.
- A chave Apple referenciada pela configuração local não está no caminho esperado. Nenhuma credencial foi recriada ou extraída: a consulta de numeração, assinatura e envio usam as credenciais remotas existentes do Codemagic.
- Estado verificado após mais de 15 minutos em 2026-12-01: `waiting`, `startedAt: null`, nenhuma etapa iniciada e nenhuma tarefa de upload criada. A página pública de status indicava sistemas operacionais. O envio ainda não está concluído. Não repetir a solicitação de build; acompanhar este mesmo ID até o processamento final.
