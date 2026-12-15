// Records the assistant's delegated visual comparison, never a commercial,
// policy or human approval. The source photographs remain the authoritative reference.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'artifacts/home-adult-shortcut'),file=path.join(out,'adult-image-correction-manifest.json');
const report=JSON.parse(fs.readFileSync(file)),render=JSON.parse(fs.readFileSync(path.join(out,'adult-image-comparison-render.json')));
assert.equal(render.registeredImages,report.products.length*2);assert(render.publicNetworkBlocked&&render.privateScreenshots);
const holds={
 '3104000001500':{status:'HOLD_SOURCE_AMBIGUITY',reason:'A foto original mostra duas apresentações distintas; cadastro simples UN não comprova kit nem qual embalagem corresponde à unidade em estoque.'},
 '3104000004698':{status:'HOLD_LABEL_FIDELITY',reason:'Etiqueta de preço removida na v2, mas os textos legais pequenos foram reconstruídos. Não há prova suficiente da fidelidade desses dados.'},
 '3104000004719':{status:'HOLD_LABEL_FIDELITY',reason:'A v2 preserva a posição da etiqueta, mas reconstrói números de lote/validade que não podem ser confirmados com segurança pela referência.'},
 '3104000004727':{status:'HOLD_LABEL_FIDELITY',reason:'Arte gerada, porém a etiqueta de lote/validade pequena foi reconstruída e não pode ser confirmada pela referência.'}
};
for(const a of report.products){const hold=holds[a.sku];a.visualQA=hold?.status??'NO_VISIBLE_DIVERGENCE_OBSERVED';a.visualQANotes=hold?.reason??'Comparação da referência Bling com a arte: sem divergência física evidente de produto, cor, embalagem, marca, quantidade e rótulo principal. Sem preço ou selo comercial externo. Não certifica composição, eficácia, especificações técnicas ou lote físico.';a.visualQAAt=new Date().toISOString();a.visualQAOperator='Codex — inspeção visual delegada pelo usuário';a.commercialApproval=false;a.policyApproval=false;}
report.reworkNotes={'3104000004698':'v2: remover etiqueta de varejo e preço; reprovada por texto legal reconstruído.','3104000004719':'v2: preservar etiqueta de fábrica; reprovada por números reconstruídos.','3104000003407':'v2: remover etiqueta de varejo lateral, preservar frasco, tampa e rótulo principal.'};
report.reviewDefinition='Inspeção visual documental das 11 folhas privadas de comparação. Ausência de divergência evidente não é certificação técnica ou aprovação de venda. Nenhuma aprovação humana é simulada.';
fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({generated:report.products.length,visuallyAccepted:report.products.filter(a=>a.visualQA==='NO_VISIBLE_DIVERGENCE_OBSERVED').length,held:report.products.filter(a=>a.visualQA.startsWith('HOLD_')).length,commercialApprovals:0}));
