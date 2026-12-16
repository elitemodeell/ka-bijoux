import {NextRequest} from 'next/server';
import {googlePlayHandler,hasReviewedNativeAccess,reviewedNativeCustomerId} from '@/lib/distribution-context';
import {freshCatalogResponse} from '@/lib/fresh-catalog-cache';
import {GET as products} from '@/app/api/mobile/products/route';
import {adultDenied} from '@/lib/adult-access';
export const dynamic='force-dynamic';
export const GET=googlePlayHandler(async(req:NextRequest)=>{
  if(!hasReviewedNativeAccess())return adultDenied();
  const url=new URL(req.url);url.searchParams.set('reviewedAdult','true');
  const request=new NextRequest(url,{headers:req.headers});
  return freshCatalogResponse(request,()=>products(request),undefined,`google-play-adult:${reviewedNativeCustomerId()}`);
});
