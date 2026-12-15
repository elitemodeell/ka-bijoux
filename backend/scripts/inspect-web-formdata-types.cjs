// Read-only compiler diagnosis of upload request types.
const ts=require('typescript'),path=require('node:path');
const root=path.resolve(__dirname,'..'),file=ts.readConfigFile(path.join(root,'tsconfig.json'),ts.sys.readFile),cfg=ts.parseJsonConfigFileContent(file.config,ts.sys,root),p=ts.createProgram(cfg.fileNames,cfg.options),checker=p.getTypeChecker();
const source=p.getSourceFile(path.join(root,'app/api/admin/products/upload/route.ts'));
function visit(n){if(ts.isVariableDeclaration(n)&&n.name.getText()==='formData'){const type=checker.getTypeAtLocation(n.name);console.log(JSON.stringify({type:checker.typeToString(type),declarations:type.symbol?.declarations?.map(d=>d.getSourceFile().fileName),get:!!checker.getPropertyOfType(type,'get')}));}ts.forEachChild(n,visit);}visit(source);
