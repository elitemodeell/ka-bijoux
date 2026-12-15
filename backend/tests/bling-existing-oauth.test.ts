import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import path from "node:path";
import crypto from "node:crypto";
function client(files: Record<string,string>, env: Record<string,string> = {}) {
 const module={exports:{} as any},writes:any[]=[],protect=vi.fn((file:string)=>writes.push(["protect",file])),fetcher=vi.fn();
 const source=readFileSync(resolve(__dirname,"../scripts/lib/bling-oauth-client.cjs"),"utf8");
 const fsp={mkdir:vi.fn(),writeFile:vi.fn(async(file:string,data:string)=>{writes.push(["write",file,data])}),rename:vi.fn()};
 const fs={existsSync:(file:string)=>Object.hasOwn(files,file.replace(/\\/g,"/")),readFileSync:(file:string)=>files[file.replace(/\\/g,"/")]};
 runInNewContext(source,{module,exports:module.exports,__dirname:"/ka/backend/scripts/lib",require:(name:string)=>({"node:crypto":crypto,"node:fs":fs,"node:fs/promises":fsp,"node:path":path.posix,"./private-local-file.cjs":{protect}}[name]),process:{env,pid:1},Buffer,URL,URLSearchParams,AbortSignal,fetch:fetcher});
 return {api:module.exports,env,fetcher,writes,protect,fsp};
}
const root="BLING_CLIENT_ID=existing-app\nBLING_CLIENT_SECRET=existing-secret\nBLING_REDIRECT_URI=http://localhost/\nUNRELATED_ACCOUNT_SECRET=must-not-load\n";
describe("reuse the existing KA OAuth configuration",()=>{
 it("uses existing root credentials when the backend placeholder file is blank, without importing unrelated settings",()=>{const c=client({"/ka/backend/.env.bling.local":"BLING_CLIENT_ID=\nBLING_CLIENT_SECRET=\n","/ka/.env.local":root});expect(c.api.safeStatus()).toMatchObject({clientIdConfigured:true,clientSecretConfigured:true,redirectUriConfigured:true,authorized:false});expect(c.env).not.toHaveProperty("UNRELATED_ACCOUNT_SECRET");expect(JSON.stringify(c.api.safeStatus())).not.toContain("existing-secret")});
 it("preserves explicit process configuration and nonempty backend configuration",()=>{const c=client({"/ka/backend/.env.bling.local":"BLING_CLIENT_ID=backend-app\nBLING_CLIENT_SECRET=backend-secret","/ka/.env.local":root},{BLING_CLIENT_ID:"process-app"});expect(c.api.requireConfig()).toMatchObject({clientId:"process-app",clientSecret:"backend-secret"})});
 it("fails without creating another application or inventing credentials",()=>{const c=client({});expect(()=>c.api.requireConfig()).toThrow();expect(c.fetcher).not.toHaveBeenCalled();expect(c.fsp.writeFile).not.toHaveBeenCalled()});
 it("does not allow ERP write/resource endpoints through the existing read client",async()=>{const c=client({"/ka/.env.local":root});await expect(c.api.blingRead("/contatos")).rejects.toThrow();expect(c.fetcher).not.toHaveBeenCalled()});
 it("protects a rotated token file before writing any secret bytes",async()=>{const c=client({"/ka/.env.local":root});c.fetcher.mockResolvedValue({ok:true,json:async()=>({access_token:"access-synthetic",refresh_token:"refresh-synthetic",expires_in:3600})});await c.api.exchangeAuthorizationCode("synthetic-code");expect(c.writes[0][2]).toBe("");expect(c.writes[1][0]).toBe("protect");expect(c.writes[2][2]).toContain("access-synthetic");expect(c.fsp.rename).toHaveBeenCalledOnce()});
});
