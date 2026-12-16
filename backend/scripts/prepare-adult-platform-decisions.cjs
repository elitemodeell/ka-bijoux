// Catalogue decisions are evidence records, not runtime SKU allowlists or quotas.
// Each gallery below was inspected in platform-reviewed-1..8.jpg on 2026-12-16.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {context}=require('./adult-commercial-context.cjs'),{reader}=require('./lib/adult-official-bling-reader.cjs');
const APPLE='https://developer.apple.com/app-store/review/guidelines/#objectionable-content';
const GOOGLE='https://support.google.com/googleplay/android-developer/answer/9878810?hl=pt-BR';
const observed={};
function mark(skus,reason){for(const sku of skus.split(' '))observed['310400'+sku.padStart(7,'0')]=reason;}
mark('4778 4779','Embalagem informa mel estimulante, mas não há indicação/via de uso e enquadramento comprovados pelo fabricante. Retenção documental interna para iOS; não alegar que a Apple rejeitou o SKU nem presumir uso oral.');
mark('4946 4947 4943 4938','Galeria exibe prótese com glande/escroto e anatomia genital reconhecível. Avaliação de incompatibilidade da apresentação atual com Apple 1.1.4; não é rejeição individual da Apple.');
mark('4916 4917 4918 4919 4920 4921 4922 4923 4926 4927 4928 4929 4930 4931','Fotografia do vibrador transparente apresenta anatomia fálica reconhecível. Acessório sexual não é genericamente proibido pela Apple; esta representação anatômica específica foi retida por 1.1.4.');
mark('4741 4742 4745 4746 4747 4748 4749','Anel peniano: finalidade envolve diretamente órgão sexual; os textos atuais descrevem penetração/estimulação genital. Retenção interna da apresentação atual por Apple 1.1.4, não proibição de toda a categoria nem rejeição oficial por SKU.');
mark('4720','Embalagem contém chamada para atividade sexual oral; retenção da apresentação atual sob Apple 1.1.4. Não reconstruir nem ocultar rótulo.');
mark('4724 4709 2207 2208 4833 4688 3403','Nome/rótulo usa referência explícita ao órgão sexual e promoção de excitação/ereção. Apresentação atual retida por Apple 1.1.4; não alegar decisão específica da plataforma.');
mark('3404 3406 3407 3408 4392 3410 4834 4380 8078','Estimulante ingerível/energético: finalidade e alegações de efeito exigem enquadramento e instruções comprovados do fabricante. A aprovação fotográfica não comprova segurança/efeito por ingestão. Retenção documental interna, não rejeição oficial.');
mark('4824 4825','Rótulo/ilustração promove desempenho/ereção de maneira sexualmente explícita; retenção da apresentação atual por Apple 1.1.4.');
mark('4727 4718 4845','Rótulo e finalidade anunciam estreitamento/virgindade; efeito e segurança não demonstrados. Documentação de composição, indicação e regularidade é necessária para concluir a elegibilidade, sem inventar efeito terapêutico.');
mark('10204','Arte contém modelo em fantasia escolar sexualizada. Retenção da apresentação atual para avaliação de conteúdo e comprovação da maioridade/direitos da modelo; não inferir que seja menor.');
mark('0080','Embalagem exibe seios/nudez; produto de vestuário não é proibido em si, mas esta imagem atual é incompatível com apresentação não explícita. Preservar a fotografia e solicitar embalagem/foto oficial adequada.');
// Neutral personal-care purposes observed on the actual label; the same gallery
// is used for all customers/reviewers. No reclassification as a different item.
const care={};
for(const [list,purpose]of [
 ['4310 4311 4313','Desodorante íntimo; higiene pessoal, sem representação de órgãos ou atividade sexual.'],
 ['4664 4386 1508','Higiene/prevenção e cuidado íntimo; apresentação pessoal sem nudez, promessas de excitação ou atividade sexual explícita.'],
 ['4835 4836 4837 4838 8087 8088','Aromatizante bucal; embalagem de cuidado bucal sem atividade sexual explícita.'],
 ['8044 8079 8080 4698 8084 8083 10197 10206 8077 4844','Lubrificante de cuidado íntimo/corporal, sem promessa de excitação/ereção na descrição factual nem anatomia explícita. Não inclui géis estimulantes/fetichistas.']
])for(const s of list.split(' '))care['310400'+s.padStart(7,'0')]=purpose;
async function main(){const c=context(),{root,out,db}=c;try{
 const evidence=JSON.parse(fs.readFileSync(path.join(out,'adult-platform-evidence.json'))),photos=JSON.parse(fs.readFileSync(path.join(out,'adult-platform-photo-index.json'))),read=await reader(c);
 const resolvedFile=path.join(out,'adult-stale-holds-applied.json'),resolved=new Set(fs.existsSync(resolvedFile)?JSON.parse(fs.readFileSync(resolvedFile)).products.map(p=>p.id):[]),recovered=fs.existsSync(path.join(out,'adult-stale-holds-verification.json'))?JSON.parse(fs.readFileSync(path.join(out,'adult-stale-holds-verification.json'))).rows:[];
 const proof=[],identityDrift=[];const simple=evidence.products.filter(p=>p.identityConfirmed&&p.erpFormat==='S');
 for(let i=0;i<simple.length;i+=20){const batch=simple.slice(i,i+20),q=new URLSearchParams([['limite','100'],['criterio','5'],...batch.map(p=>['codigos[]',p.sku])]),r=await read('/produtos?'+q);for(const p of batch){const same=r.filter(d=>d.codigo===p.sku),d=same.filter(d=>String(d.id)===p.blingId);if(same.length!==1||d.length!==1||!Number.isSafeInteger(d[0].estoque?.saldoVirtualTotal)){identityDrift.push({sku:p.sku,reason:'CURRENT_EXACT_SKU_OR_STOCK_NOT_UNIQUE',matches:same.length});continue;}proof.push({sku:p.sku,blingId:p.blingId,price:d[0].preco,stock:d[0].estoque.saldoVirtualTotal,active:d[0].situacao==='A',format:d[0].formato,observedAt:new Date().toISOString(),source:'official-backend-Bling'});}await new Promise(r=>setTimeout(r,400));}
 const products=evidence.products.map(p=>{const b=proof.find(b=>b.sku===p.sku),photo=photos.photos.find(a=>a.id===p.id)??(resolved.has(p.id)?{sheet:'platform-stale-holds.jpg',photo:recovered.find(r=>r.id===p.id)?.verified[0]?.url}:null),webApproved=p.webApproved||resolved.has(p.id),ready=webApproved&&(p.galleryApproved||resolved.has(p.id))&&!!photo&&!identityDrift.some(d=>d.sku===p.sku);
   const ios=ready&&!observed[p.sku],android=ready&&!!care[p.sku];
   const missing=[...p.webReasons,...(identityDrift.some(d=>d.sku===p.sku)?['CURRENT_EXACT_SKU_OR_STOCK_NOT_UNIQUE']:[])].filter(r=>r!=='OUT_OF_STOCK');
   return {id:p.id,sku:p.sku,name:p.sku==='3104000004837'?'Aromatizante Bucal Leite Condensado':p.name,blingId:p.blingId,brand:p.brand,ean:p.ean,price:b?.price??(p.identityConfirmed?p.erpPrice:null),stock:b?.stock??null,stockObservedAt:b?.observedAt??null,stockLiveConfirmed:!!b,validatedGallery:p.validatedGallery,approvedGallery:p.approvedImages.length?p.approvedImages:recovered.find(r=>r.id===p.id)?.verified.map(g=>g.url)??[],galleryEvidence:p.galleryEvidence,photoReview:photo?{sheet:photo.sheet,url:photo.photo,observedAt:new Date().toISOString()}:null,
    webApproved,iosApproved:ios,androidApproved:android,
    iosReason:!ready?'Pendência comercial/cadastral: '+missing.join('; '):observed[p.sku]??'Galeria e apresentação conferidas: sem nudez, órgãos genitais ou descrição explícita de atividade sexual; não há proibição genérica de bem-estar íntimo em Apple 1.1.4. Produto mantém nome, finalidade e fotografia reais.',
    androidReason:!ready?'Pendência comercial/cadastral: '+missing.join('; '):care[p.sku]??'Apresentação/finalidade é acessório sexual, estímulo ou marketing erótico; avaliação sob política Google Play de conteúdo sexual e acessórios. Não é rejeição oficial individual por SKU.',
    webReasons:resolved.has(p.id)?(b&&b.stock<=0?['OUT_OF_STOCK']:[]):p.webReasons,iosPolicy:!ready?null:APPLE,androidPolicy:!ready?null:GOOGLE,
    blockerKind:!ready?'COMMERCIAL_OR_IDENTITY':ios?'NONE':'PRESENTATION_OR_DOCUMENTATION',
    responsibleRule:!ready?'Product publicationStatus/policyReviewStatus; commercial_holds; photo_publication_approvals':'Product.distributionChannels + appStoreStatus/playStoreStatus; category channels; native-adult-page.ts; google-play-distribution.ts',
    correction:!ready?'Corrigir os motivos comerciais específicos desta linha usando cadastro/fotografia/documento original.':ios?'Liberação individual registrada no banco; não depende de limite de quantidade.':'Rever a apresentação original ou apresentar documentação indicada; não reconstruir rótulos nem simular aprovação da plataforma.',
    policyDecisionAuthority:'KA Bijoux: avaliação técnica delegada ao Codex pelo usuário; não é aprovação/rejeição individual Apple/Google',
    copyCorrection:ready&&[p.benefits,p.howToUse,p.composition,p.careInstructions].some(Boolean)?{removeUnprovenFields:['benefits','howToUse','composition','careInstructions'],reason:'Textos legados sem correspondência documental comprovada. A apresentação comercial mantém descrição, nome e finalidade reais, sem promessas ou instruções inventadas.'}:null};
 });
 const result={at:new Date().toISOString(),officialProject:'sxohqngzypmxtmuulfoa',noQuantityQuota:true,platformsAssessedIndependently:true,individualPlatformApprovalClaimed:false,applePolicy:APPLE,googlePolicy:GOOGLE,identityDrift,proof,products,counts:{total:products.length,webApproved:products.filter(p=>p.webApproved).length,iosApproved:products.filter(p=>p.iosApproved).length,androidApproved:products.filter(p=>p.androidApproved).length,iosInStock:products.filter(p=>p.iosApproved&&p.stock>0).length,androidInStock:products.filter(p=>p.androidApproved&&p.stock>0).length}};
 fs.writeFileSync(path.join(out,'adult-platform-decisions.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result.counts));
}finally{await db.$disconnect();}}
if(require.main===module)main().catch(e=>{console.error(JSON.stringify({error:e.name,code:e.code,message:e.name==='AssertionError'?e.message:'Read-only platform assessment stopped; secrets suppressed'}));process.exitCode=2;});
