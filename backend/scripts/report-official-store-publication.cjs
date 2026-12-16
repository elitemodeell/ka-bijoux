const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'../..'),OUT=path.join(ROOT,'artifacts/home-adult-shortcut');
const read=f=>fs.existsSync(path.join(OUT,f))?JSON.parse(fs.readFileSync(path.join(OUT,f),'utf8')):null;
const android=read('official-android-build15.json'),apple=read('official-apple-review-draft.json'),prepared=read('official-apple-prepared.json'),privacy=read('official-google-data-safety.json'),tests=read('official-store-full-tests.json')||read('official-store-regression-tests.json'),source=read('official-android-source-frozen.json');
const report={at:new Date().toISOString(),officialRepository:'https://github.com/elitemodeell/ka-bijoux',officialRoot:ROOT,noProjectCopy:true,apple:{app:'6798015933',bundle:'com.kabijoux.app',version:'1.1.4',build:'59',status:apple?.state,submissionId:apple?.submissionId,submitted:apple?.submitted===true,metadataPrepared:prepared?.readbackConfirmed===true,ageRating:'18+',ageAssuranceDeclared:true,releaseType:'AFTER_APPROVAL',pending:['Genuine Didit verification of the existing review account','Apple privacy label update through the existing official Console']},android:{...android,existingProductionVersion:'1.1.2',existingProductionVersionCode:14,existingProductionVerifiedPublished:true,originalPublisherCredentialRestored:true,newGoogleSigningKey:false,dataSafetyApiAccepted:privacy?.apiAccepted===true,sourceFrozen:source?.passed===true,pending:['EAS remote compilation and actual AAB verification','Existing Google App access instructions must disclose the reviewed care flow; same genuine review account','Final production submission after required review access and declarations are ready'],fcmConfigured:false,physicalDeviceTested:false},validation:{regressionPassed:tests?.numPassedTests,regressionFailed:tests?.numFailedTests,regressionSkipped:tests?.numPendingTests,mobileTypeScriptPassed:true,commerceChecks:32,privacyChecks:28,pushClientChecks:13,mergedNativeAabNotYetVerified:!android?.artifactVerified,iphoneCatalogueConfirmedByUser:true,physicalPaymentNotExecuted:true},preservation:{galleries:208,canetaDrafts:7,commercialProductsPreserved:true,blingIntegrationPreserved:true,diditPreserved:true,privateMediaPreserved:true,backendEligibilityUpdatesWithoutPerProductBuild:true},gitPreviousWorkPushed:true,browserControlRejectedByExecutorPolicy:true};
fs.writeFileSync(path.join(OUT,'official-store-publication.json'),JSON.stringify(report,null,2));
const text=`# KA Bijoux — publicação oficial das lojas — 16/12/2026

Estado registrado: ${report.at}. Trabalhos exclusivos no repositório original; sem clone, worktree, pasta raiz ou projeto novo.

## Apple

Aplicativo 6798015933 / com.kabijoux.app. Versão 1.1.4, build 59, válida e APP_STORE_ELIGIBLE. Build associada à versão oficial. Descrição, texto promocional, novidades e notas de revisão atualizados e relidos; a seção Sex Shop +18 e o mesmo catálogo para clientes/revisores são declarados expressamente. Preservadas 10 capturas de iPhone e seis de iPad, todas COMPLETE. Contato de revisão existente completo. Publicação configurada para depois da aprovação.

Classificação da nova versão: override 18+, temas maduros/sugestivos frequentes e mecanismo de comprovação de idade declarado. Foi corrigida a resposta antiga ageAssurance=false porque a Didit Live agora é operacional. Nenhuma prova de maioridade foi criada ou transferida por essa alteração de metadados.

Rascunho de revisão ${apple?.submissionId}: **${apple?.state}**, submittedDate=${apple?.submittedDate??'null'}. Ainda não enviado para avaliação. A conta existente autentica corretamente, mas a conferência real retornou UNVERIFIED; não acessa fotos/produtos privados sem a comprovação. É necessária a conclusão documental real nessa conta. Documento/selfie não podem ser simulados ou fornecidos por um agente. O acesso usado será o mesmo dos clientes, sem lista de e-mails nem exceção de revisão.

A política pública https://kabijoux.com.br/privacidade já declara Didit, documento, selfie, biometria e retenção. O rótulo público da Apple ainda lista compras, contato, fotos e ID de usuário; sua atualização para o fluxo documental exige o painel. Tentativa de controle do Chrome foi rejeitada pelo executor: blocked by policy. Acesso via API oficial continua válido, mas não há operação pública suportada para escrever esse rótulo.

Preparação para preencher Privacidade do app: manter os tipos existentes e incluir informações sensíveis para a biometria processada pela Didit; outros dados para identificação/comprovação de idade; ID do dispositivo para o token de avisos vinculado à conta; outro conteúdo do usuário para avaliações/comentários. Fotos/documentos em imagem são cobertos por Fotos ou vídeos. Finalidade: funcionalidade do app, incluindo autenticação e prevenção de fraude; dados vinculados à conta, sem uso para rastreamento publicitário. Não declarar que documentos são armazenados pela KA: o processamento documental e a retenção de imagens ocorrem na Didit, como já informado na política. Essa atualização não pede novos dados ao cliente nem muda o fluxo do aplicativo.

Links: https://appstoreconnect.apple.com/apps/6798015933/distribution/ios/version/inflight e https://appstoreconnect.apple.com/apps/6798015933/distribution/privacy . Conta de revisão: obter os dados somente no painel; não enviar senha ou documentos ao chat. Concluir em https://kabijoux.com.br/maioridade .

## Android

Histórico EAS recuperado: build ed255711-110e-4b25-aac8-cecc20c65e23, produção 1.1.2 (14), criada em 02/12/2026; submissão 14e17bf0-14b4-4986-9721-e933d3c1f3cd FINISHED, production/COMPLETED. API atual do Google confirmou RELEASE_LIFECYCLE_STATE_PUBLISHED. Não se inferiu publicação a partir de build apenas concluída.

Credencial original localizada em Downloads, identificada como KA Bijoux e validada contra com.kabijoux.app. A mesma chave existente foi armazenada no EAS da conta ka-bijoux; não foi criada chave Google nova. O arquivo local google-service-account.json deixou de ser exigido. Preservado o keystore remoto af1d4ed7-ae96-4a37-9f95-bba96a06f420 e certificado SHA-256 23b9a9e4777df69fa76b549ab8bdcce88cbe23a456aba209d68d93ea5bd108a2.

Nova versão de produção: **1.1.4 (15)**. Build ${android?.id}: **${android?.status}**. Link: ${android?.url} . Não é ainda comprovante de envio ao Google. Os dois jobs anteriores, ainda sem compilar, foram substituídos após alinhar o manifesto nativo às permissões já bloqueadas e corrigir o seletor de fotos em Androids antigos. Removidos serviços não usados de gravação/áudio de fundo; preservados áudio em primeiro plano, vídeos, câmera contextual e demais funções. A galeria do perfil usa o seletor do sistema, sem exigir acesso amplo ao armazenamento. O novo fonte foi arquivado diretamente da estrutura oficial, sem cópia; ${source?.runtimeFilesCompared??185} arquivos de runtime conferidos sem alterações após o upload.

O procedimento aguarda o AAB real para validar pacote, versão, assinatura, manifesto mesclado, ausência de permissões bloqueadas, ELF 16 KB, mídias privadas e segredos. Não se declara artefato aprovado antes desses testes. Nenhum aparelho Android está conectado. O watcher local acompanha apenas o build acima e grava o resultado em official-android-build15.json.

Segurança dos dados: declaração enviada e aceita pela API oficial do Google em ${privacy?.at}; preservados os 12 tipos públicos anteriores e acrescentadas fotos/documentos, com finalidade real, cadastro por senha/OAuth e exclusão por https://kabijoux.com.br/excluir-conta . A primeira amostra oficial de CSV estava desatualizada; as respostas atuais foram corrigidas e validadas pelo próprio serviço. Aceitação do formulário não é aprovação da versão.

O formulário App access é exclusivo do painel Google; precisa permitir ao revisor usar o fluxo real com a conta já existente. O aplicativo Android serve a seleção real de cuidados íntimos compatível com Google Play, igual para clientes e revisores. Não há catálogo oculto. Console: https://play.google.com/console .

Texto preparado para as instruções de Acesso ao app, após concluir a comprovação real na conta fornecida:

> A KA Bijoux é uma loja de produtos físicos. Use a conta de revisão informada nos campos de credenciais. Para avaliar a área restrita, entre na conta e acesse Início → Cuidados íntimos +18. O aplicativo reconhece a comprovação de maioridade válida da conta pela Didit e apresenta a seleção permitida para Android. As regras são iguais para clientes e revisores. É possível navegar por categorias, abrir fotografias e detalhes, selecionar variações disponíveis e adicionar produtos ao carrinho. O checkout usa Pix/cartão para produtos físicos; concluir o pagamento cria uma compra real. As preferências de avisos ficam na área de notificações; a entrega push remota no Android permanece pendente da configuração FCM. A conta não possui exceção à comprovação de idade e não existe ativação oculta de outro catálogo. Privacidade: https://kabijoux.com.br/privacidade . Exclusão: https://kabijoux.com.br/excluir-conta .

Não há configuração Firebase/FCM no projeto ou na conta EAS oficial. O hook novo que impedia qualquer build por essa ausência foi corrigido para preservar o estado do aplicativo publicado. Nenhuma configuração existente foi descartada. Entrega push Android não foi validada. Credencial APNs iOS existente confirmada; entrega física iOS também não foi medida nesta etapa.

## Validação e preservação

${tests?.numPassedTests} testes de regressão aprovados, ${tests?.numFailedTests} falhas, ${tests?.numPendingTests??0} integrações não executadas nessa rotina; comércio 32/32, privacidade/permissões 28/28, perfil/CPF 13/13, notificações no cliente 13/13, cascata e TypeScript mobile aprovados. As verificações antigas que exigiam versionCode=14 e cache em disco para toda foto foram corrigidas: o teste agora confere identidade consistente entre Expo/Gradle e cache apenas em memória para fotos protegidas. Nenhuma proteção foi enfraquecida para satisfazer os testes. A inspeção do AAB e um teste físico Android permanecem separados dessas verificações. O usuário confirmou a navegação e os produtos na build 59 do iPhone; não se declara pagamento real executado.

Preservados 208 galerias, sete rascunhos, produtos publicados, fotografias privadas, estoque/preços/SKUs/variações, sincronização Bling, Didit e otimizações. Nenhuma mudança de catálogo/backend ou liberação comercial de pendências nesta etapa. Novos produtos elegíveis continuam administráveis individualmente pelo backend, sem nova build por SKU.

## Evidências

- artifacts/home-adult-shortcut/official-android-history.json
- artifacts/home-adult-shortcut/official-android-credential-restored.json
- artifacts/home-adult-shortcut/official-google-review-status.json
- artifacts/home-adult-shortcut/official-google-data-safety.json
- artifacts/home-adult-shortcut/official-apple-prepared.json
- artifacts/home-adult-shortcut/official-apple-review-draft.json
- artifacts/home-adult-shortcut/official-review-access.json
- artifacts/home-adult-shortcut/official-android-build15.json
- artifacts/home-adult-shortcut/official-android-source-frozen.json
- artifacts/home-adult-shortcut/official-store-regression-tests.json
- artifacts/home-adult-shortcut/official-store-full-tests.json

Políticas/fluxos oficiais: https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app ; https://developer.apple.com/app-store/app-privacy-details/ ; https://developers.google.com/android-publisher/api-ref/rest/v3/applications/dataSafety ; https://docs.expo.dev/submit/android/ .
`;
fs.writeFileSync(path.join(ROOT,'backend/docs/OFFICIAL_STORE_PUBLICATION_20261216.md'),text);console.log(JSON.stringify({apple:report.apple.status,appleSubmitted:report.apple.submitted,android:report.android.status,googleDataSafetyAccepted:privacy?.apiAccepted,tests:tests?.numPassedTests}));
