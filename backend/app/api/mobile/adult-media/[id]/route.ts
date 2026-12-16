import {googlePlayHandler} from '@/lib/distribution-context';
import {readNativeAdultMedia} from '@/lib/native-adult-media-route';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export const GET=googlePlayHandler(readNativeAdultMedia);
