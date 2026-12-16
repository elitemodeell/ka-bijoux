import {googlePlayHandler} from '@/lib/distribution-context';
import {POST as handlePOST} from '@/app/api/shipping/calculate/route';
export const dynamic='force-dynamic';
export const POST=googlePlayHandler(handlePOST);
