import {googlePlayHandler} from '@/lib/distribution-context';
import {GET as handleGET} from '@/app/api/orders/[id]/route';
export const dynamic='force-dynamic';
export const GET=googlePlayHandler(handleGET);
