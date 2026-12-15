// Independent decoded-pixel audit: retain original RGB and print; only the
// explicitly documented retailer-price area may change. Alpha=0 must be white.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),sharp=require('sharp');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'artifacts/home-adult-shortcut'),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
async function main(){const report=JSON.parse(fs.readFileSync(path.join(out,'adult-nongenerative-manifest.json'))),recipes=JSON.parse(fs.readFileSync(path.join(out,'adult-nongenerative-recipes.json'))),rows=[];
 for(const a of report.products){const bytes=fs.readFileSync(path.join(root,a.path)),original=fs.readFileSync(path.join(root,a.originalFile));assert.equal(hash(bytes),a.sha256);assert.equal(hash(original),a.originalSha256);const source=await sharp(original).removeAlpha().raw().toBuffer(),output=await sharp(bytes).removeAlpha().raw().toBuffer(),w=a.sourceWidth,c=a.recipe.crop,left=Math.floor((a.width-c.width)/2),top=Math.floor((a.height-c.height)/2),patch=a.recipe.retailPricePatch;
  let alpha=null;if(a.recipe.maskSha256){const r=recipes[a.sku],maskFile=path.join(root,`artifacts/adult-media/mask-${a.sku}-${r.maskVersion??r.version}.png`),mask=fs.readFileSync(maskFile);assert.equal(hash(mask),a.recipe.maskSha256);alpha=await sharp(mask).greyscale().raw().toBuffer();}
  let originalPixels=0,removedBackgroundPixels=0,retailPricePixels=0;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const sx=x+c.left,sy=y+c.top,s=(sy*w+sx)*3,d=((y+top)*a.width+x+left)*3;
   if(alpha&&!alpha[sy*w+sx]){assert(output[d]===255&&output[d+1]===255&&output[d+2]===255,'Removed background not white');removedBackgroundPixels++;continue;}
   if(patch&&sx>=patch.left&&sx<patch.left+patch.width&&sy>=patch.top&&sy<patch.top+patch.height){assert(patch.fill.every((v,k)=>output[d+k]===v));retailPricePixels++;continue;}
   assert(output[d]===source[s]&&output[d+1]===source[s+1]&&output[d+2]===source[s+2],'Original RGB changed outside authorized retailer-price removal');originalPixels++;
  }
  rows.push({sku:a.sku,passed:true,originalPixels,removedBackgroundPixels,retailPricePixels,labelsReconstructed:false,resampled:false});
 }
 const receipt={at:new Date().toISOString(),passed:true,generativeCalls:0,products:rows};fs.writeFileSync(path.join(out,'adult-nongenerative-pixel-verification.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify({passed:true,products:rows.length,originalPixels:rows.reduce((n,r)=>n+r.originalPixels,0),reconstructedLabels:0}));
}
main().catch(e=>{console.error('Photographic pixel verification failed: '+e.name+'; '+e.message);process.exitCode=2});
