import {createHash,timingSafeEqual} from 'node:crypto';
import {syncApprovedAdultCommerce} from '@/lib/adult-commercial-sync';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export const maxDuration=300;
export async function GET(req:Request){
 const secret=process.env.CRON_SECRET;
 if(!secret||!timingSafeEqual(createHash('sha256').update(req.headers.get('authorization')??'').digest(),createHash('sha256').update(`Bearer ${secret}`).digest()))return new Response(null,{status:401});
 try{return Response.json(await syncApprovedAdultCommerce(),{headers:{'Cache-Control':'private, no-store'}});}
 catch{return new Response(null,{status:503,headers:{'Cache-Control':'private, no-store'}});}
}
