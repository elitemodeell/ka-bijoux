import {googlePlayHandler} from '@/lib/distribution-context';
import {GET as handleGET,POST as handlePOST} from '@/app/api/orders/route';
export const dynamic='force-dynamic';
export const maxDuration=60;
export const GET=googlePlayHandler(handleGET);
export const POST=googlePlayHandler(handlePOST);
