const fs=require('node:fs'); const path=require('node:path'); const {parseEnv}=require('node:util'); const {randomUUID,randomBytes}=require('node:crypto'); const bcrypt=require('bcryptjs'); const {PrismaClient}=require('@prisma/client');
const root=path.resolve(__dirname,'..'); Object.assign(process.env,parseEnv(fs.readFileSync(path.join(root,'.env'),'utf8')));
const prisma=new PrismaClient();const prefix=`admin-release-proof-${randomUUID()}`;const origin='https://kabijoux.com.br';const password=`Ka!${randomBytes(20).toString('base64url')}1`;
const report={mode:process.argv[2],origin,startedAt:new Date().toISOString(),checks:[],metrics:[]};const ids=[];let recipientId;
function check(name,condition){if(!condition)throw new Error(`FAILED: ${name}`);report.checks.push(name);}
async function call(route,{cookie,method='GET',body,redirect='manual'}={}){
 const start=performance.now();const response=await fetch(new URL(route,origin),{method,headers:{...(cookie?{cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect,signal:AbortSignal.timeout(30000)});
 const text=await response.text();let json;try{json=JSON.parse(text);}catch{}return{response,text,json,ms:Math.round(performance.now()-start),bytes:Buffer.byteLength(text)};
}
async function account(role,permissions=[]){
 const id=`${prefix}-${role}`;ids.push(id);const email=`${id}@example.invalid`;
 await prisma.admin.create({data:{id,email,name:`TESTE controlado ${role}`,role,permissions,password:await bcrypt.hash(password,12)}});
 const login=await call('/api/auth/admin/login',{method:'POST',body:{email,password}});check(`${role} login`,login.response.status===200);
 const cookie=login.response.headers.get('set-cookie')?.split(';')[0];check(`${role} individual secure cookie`,!!cookie && /HttpOnly/i.test(login.response.headers.get('set-cookie')));
 return{id,cookie};
}
(async()=>{
 if(!['baseline','release'].includes(report.mode))throw new Error('Use baseline or release');
 const owner=await account('SUPER_ADMIN');
 for(const route of ['/admin/dashboard','/admin/produtos','/admin/pedidos']){
   const result=await call(route,{cookie:owner.cookie});check(`${route} HTTP 200`,result.response.status===200);
   report.metrics.push({route,httpStatus:result.response.status,htmlAndRscBytes:result.bytes,responseMs:result.ms});
 }
 if(report.mode==='release'){
   const manager=await account('MANAGER',['dashboard.view','orders.view','notifications.view']);
   const staff=await account('EMPLOYEE',['dashboard.view','orders.view','orders.update_status','products.view','notifications.view']);
   const settings=await call('/api/admin/notification-settings',{cookie:staff.cookie});check('staff cannot manage email recipients',settings.response.status===403);
   const team=await call('/api/admin/team',{cookie:manager.cookie});check('manager cannot manage team',team.response.status===403);
   const forbidden=await call('/admin/configuracoes/notificacoes',{cookie:staff.cookie});check('direct forbidden URL is blocked',[303,307].includes(forbidden.response.status)&&forbidden.response.headers.get('location')?.includes('/admin/acesso-negado'));
   const self=await call(`/api/admin/team/${staff.id}`,{method:'PATCH',cookie:staff.cookie,body:{role:'SUPER_ADMIN'}});check('staff cannot escalate own privileges',self.response.status===403);
   const products=await call('/api/products',{method:'POST',cookie:staff.cookie,body:{}});check('product creation blocked before input validation',products.response.status!==200&&products.response.status!==201);
   const notices=await call('/api/admin/notifications',{cookie:staff.cookie});check('staff notification API authorized',notices.response.status===200);check('notification response private no-store',notices.response.headers.get('cache-control')?.includes('no-store'));
   const forgedRead=await call('/api/admin/notifications',{method:'PATCH',cookie:staff.cookie,body:{all:true,adminId:owner.id}});check('notification user ID injection rejected',forgedRead.response.status===422);
   const created=await call('/api/admin/notification-settings',{method:'POST',cookie:owner.cookie,body:{action:'create',recipient:{name:'TESTE Resend — sem acesso',email:'delivered@resend.dev',active:true,types:['PAYMENT_CONFIRMED']}}});
   check('owner can create independent email recipient',created.response.status===201);recipientId=created.json.data.id;
   check('recipient creates no authentication account',await prisma.admin.count({where:{email:'delivered@resend.dev'}})===0&&await prisma.customer.count({where:{email:'delivered@resend.dev'}})===0);
   const edit=await call('/api/admin/notification-settings',{method:'PATCH',cookie:owner.cookie,body:{id:recipientId,recipient:{name:'TESTE Resend editado',email:'delivered@resend.dev',active:true,types:['PAYMENT_CONFIRMED']}}});check('owner can edit email recipient',edit.response.status===200);
   const test=await call('/api/admin/notification-settings',{method:'POST',cookie:owner.cookie,body:{action:'test',id:recipientId}});check('test email queued asynchronously',test.response.status===202);
   let delivery;
   for(let attempt=0;attempt<12;attempt++){
     delivery=await prisma.adminNotificationDelivery.findFirst({where:{eventId:test.json.data.eventId,targetId:recipientId},select:{status:true,providerId:true,lastError:true}});
     if(delivery?.status==='SENT'||delivery?.status==='FAILED')break;
     await new Promise(resolve=>setTimeout(resolve,1000));
   }
   check('queued test accepted by Resend',delivery?.status==='SENT'&&!!delivery.providerId);report.testDelivery=delivery;
   const preference=await call('/api/admin/notifications/preferences',{method:'PATCH',cookie:staff.cookie,body:{soundEnabled:true}});check('sound preference persisted per user',preference.response.status===200);
   const disabled=await call(`/api/admin/team/${staff.id}`,{method:'PATCH',cookie:owner.cookie,body:{active:false}});check('owner can deactivate employee',disabled.response.status===200);
   const revoked=await call('/api/admin/notifications',{cookie:staff.cookie});check('disabled staff session revoked immediately',revoked.response.status===401);
   const removed=await call('/api/admin/notification-settings',{method:'DELETE',cookie:owner.cookie,body:{id:recipientId}});check('owner can remove independent recipient',removed.response.status===200);recipientId=null;
 }
 report.completedAt=new Date().toISOString();console.log(JSON.stringify(report,null,2));
})().catch(error=>{report.failure=error.message;console.error(JSON.stringify(report,null,2));process.exitCode=1;}).finally(async()=>{
 // Delete only the unpredictable records belonging to this controlled proof.
 if(recipientId)await prisma.adminEmailRecipient.deleteMany({where:{id:recipientId,email:'delivered@resend.dev'}});
 for(const id of ids){
   await prisma.adminNotification.deleteMany({where:{adminId:id}});await prisma.adminNotificationPreference.deleteMany({where:{adminId:id}});
   await prisma.adminRealtimeTicket.deleteMany({where:{adminId:id}});await prisma.adminPushSubscription.deleteMany({where:{adminId:id}});
   await prisma.admin.deleteMany({where:{id,email:`${id}@example.invalid`}});
 }
 await prisma.$disconnect();
});
