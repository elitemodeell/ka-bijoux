/* Controlled broadcast proof; no payments, products, email or consumer notifications. */
const fs=require('node:fs'); const path=require('node:path'); const {parseEnv}=require('node:util'); const {randomUUID,randomBytes}=require('node:crypto');
const {PrismaClient}=require('@prisma/client'); const {createClient}=require('@supabase/supabase-js');
const root=path.resolve(__dirname,'..'); Object.assign(process.env,parseEnv(fs.readFileSync(path.join(root,'.env'),'utf8')));
const prisma=new PrismaClient(); const id=`notification-proof-${randomUUID()}`; const topic=`admin-notifications:${randomBytes(32).toString('hex')}`;
const client=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
let channel;
(async()=>{
 await prisma.admin.create({data:{id,name:'TESTE notificações (temporário)',email:`${id}@example.invalid`,password:randomBytes(32).toString('hex'),role:'EMPLOYEE',permissions:['notifications.view','orders.view'],active:true}});
 await prisma.adminRealtimeTicket.create({data:{topic,adminId:id,sessionVersion:1,expiresAt:new Date(Date.now()+120000)}});
 const received=new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>reject(new Error('No realtime broadcast received within 15 seconds')),15000);
   channel=client.channel(topic,{config:{private:true}}).on('broadcast',{event:'notifications_changed'},payload=>{clearTimeout(timeout);resolve(payload.payload);});
 });
 // Attach rejection before waiting for subscription.
 received.catch(()=>{});
 await new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>reject(new Error('Realtime subscription timed out')),12000);
   channel.subscribe((status,error)=>{if(status==='SUBSCRIBED'){clearTimeout(timeout);resolve();}else if(['CHANNEL_ERROR','TIMED_OUT'].includes(status)){clearTimeout(timeout);reject(new Error(`Realtime ${status}: ${error?.message?.replace(/(?:apikey|access_token)=[^&\s]+/g,'key=[redacted]')??'no detail'}`));}});
 });
 const event=await prisma.adminNotificationEvent.create({data:{key:id,type:'ORDER_CREATED',payload:{orderNumber:'TESTE-SEM-VENDA',paymentStatus:'AGUARDANDO'}}});
 await prisma.adminNotification.create({data:{adminId:id,eventId:event.id,type:'ORDER_CREATED'}});
 const payload=await received;
 if(!payload || typeof payload.id!=='string' || Object.keys(payload).some(key=>key!=='id')) throw new Error('Unexpected realtime payload');
 await prisma.admin.update({where:{id},data:{active:false,sessionVersion:{increment:1}}});
 const access=await prisma.$queryRaw`SELECT ka_admin_private.ka_admin_realtime_allowed(${topic}) AS allowed`;
 if(access[0].allowed)throw new Error('Disabled staff ticket accepted');
 console.log(JSON.stringify({subscribed:true,broadcastReceived:true,payloadContainsOnlyInvalidationId:true,disabledStaffTicketRevoked:true}));
})().catch(error=>{console.error(error.code??error.message);process.exitCode=1;}).finally(async()=>{
 if(channel) await client.removeChannel(channel);client.realtime.disconnect();
 // Only delete records created by this script, matched by unpredictable id.
 await prisma.adminNotification.deleteMany({where:{adminId:id}});
 await prisma.adminRealtimeTicket.deleteMany({where:{adminId:id}});
 await prisma.adminNotificationEvent.deleteMany({where:{key:id}});
 await prisma.admin.deleteMany({where:{id,email:`${id}@example.invalid`}});
 await prisma.$disconnect();
});
