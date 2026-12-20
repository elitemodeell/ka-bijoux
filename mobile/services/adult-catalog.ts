import { api, MOBILE_API_PREFIX } from './api';
import { fetchPrivateCatalog } from '@/lib/private-catalog-cache';
import { useAuthStore } from '@/stores/authStore';
export const INITIAL_ADULT_FILTER='q=&subcategory=&sort=createdAt&pageSize=12';
export function fetchAdultPage(owner:string,token:string,filter:string,page:number,signal?:AbortSignal,preferPrefetch=false){
  const state=useAuthStore.getState();
  if(state.customer?.id!==owner || state.token!==token) return Promise.reject(Error('Private session changed'));
  const query=`${filter}&page=${page}`;
  return fetchPrivateCatalog(owner,token,query,async(signal,etag)=>{
    const response=await api.get(`${MOBILE_API_PREFIX}/adult-catalog?${query}`,{signal,headers:{'x-ka-reviewed-catalog':'reviewed-v1',...(etag?{'If-None-Match':etag}:{})},validateStatus:code=>code===200||code===304});
    return {status:response.status,body:response.data?.data,etag:response.headers.etag};
  },signal,preferPrefetch);
}
