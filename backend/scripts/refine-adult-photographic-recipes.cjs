// Reject destructive automatic masks. Keep the authentic photographic context
// where clear shells, fine cables or a supporting hand cannot be isolated safely.
const fs=require('node:fs'),path=require('node:path');
const file=path.resolve(__dirname,'../../artifacts/home-adult-shortcut/adult-nongenerative-recipes.json'),recipes=JSON.parse(fs.readFileSync(file));
const handheld=new Set(['4916','4930','4917','4922','4923','4926','4918','4920','4929','4919','4921','4931','4927']);
for(const [sku,r]of Object.entries(recipes)){r.outputVersion='v4';r.maskVersion=r.version;r.strategy='PRESERVE_PHOTOGRAPHIC_CONTEXT';r.padding=handheld.has(sku.slice(-4))?.10:.035;}
const polygons={
 '3104000004915':[[501,340],[520,338],[537,347],[550,369],[558,399],[563,448],[561,506],[551,598],[520,774],[495,911],[460,1116],[449,1195],[434,1223],[415,1230],[379,1226],[343,1217],[322,1206],[313,1191],[318,1144],[329,1089],[356,935],[387,756],[413,611],[433,507],[447,456],[465,401],[485,360]],
 '3104000004925':[[700,728],[737,743],[750,789],[740,857],[548,1434],[521,1500],[486,1532],[438,1535],[378,1516],[330,1475],[321,1445],[342,1370],[562,902],[642,765]],
 '3104000004924':[[503,500],[530,495],[549,508],[561,535],[570,575],[573,624],[570,716],[560,904],[548,1085],[539,1167],[536,1250],[525,1296],[506,1315],[471,1320],[431,1311],[401,1293],[392,1261],[398,1180],[405,1141],[422,970],[440,815],[462,639],[481,548]],
 '3104000004938':[[405,330],[420,285],[452,251],[485,236],[520,235],[570,243],[607,263],[634,300],[646,340],[649,400],[651,447],[664,487],[676,511],[676,528],[666,544],[644,552],[630,565],[641,700],[637,840],[631,960],[631,1050],[642,1155],[657,1228],[671,1280],[686,1322],[693,1358],[682,1387],[658,1405],[620,1418],[560,1423],[491,1419],[434,1405],[398,1393],[351,1397],[298,1401],[229,1390],[184,1368],[155,1335],[141,1287],[136,1210],[144,1143],[168,1092],[203,1054],[244,1031],[285,1028],[324,1040],[350,1070],[365,1091],[372,1033],[367,985],[376,940],[379,820],[380,710],[391,560],[391,480],[396,405],[404,360]]
};
for(const [sku,polygon]of Object.entries(polygons))Object.assign(recipes[sku],{strategy:'REVIEWED_MANUAL_PHOTOGRAPHIC_MASK',silhouettePixels:polygon,safetyDilation:4,maskVersion:'v4'});
for(const sku of ['3104000004744','3104000004743','3104000000080'])Object.assign(recipes[sku],{strategy:'REVIEWED_PACKAGE_MASK',maskVersion:'v2'});
for(const [sku,rect]of Object.entries({'3104000004760':[0.0,.23,1.0,.93],'3104000004752':[.02,.30,.99,.91],'3104000004758':[0.0,.25,1.0,.98],'3104000004917':[.18,.08,.83,.83],'3104000004930':[.24,.10,.82,.86],'3104000004916':[.20,.17,.80,.86]}))Object.assign(recipes[sku],{strategy:'PRESERVE_PHOTOGRAPHIC_CONTEXT',rect,padding:.02,outputVersion:'v5'});
recipes['3104000004778']={crop:{left:235,top:65,width:730,height:1380},outputVersion:'v1'};
recipes['3104000004779']={crop:{left:210,top:60,width:680,height:1195},outputVersion:'v1'};
fs.writeFileSync(file,JSON.stringify(recipes,null,2)+'\n');console.log(JSON.stringify({recipes:Object.keys(recipes).length,prior58Modified:false}));
