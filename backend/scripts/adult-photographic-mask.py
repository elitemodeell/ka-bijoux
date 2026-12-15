"""Classical, non-generative foreground masking; never reconstruct RGB pixels."""
import sys,json,cv2,numpy as np
source,recipe_file,sku,destination=sys.argv[1:]
recipe=json.load(open(recipe_file,encoding='utf-8'))[sku]
cv2.setNumThreads(1)
image=cv2.imread(source,cv2.IMREAD_COLOR)
if image is None: raise ValueError('Photo unavailable')
original_h,original_w=image.shape[:2]
if recipe.get('silhouettePixels'):
    alpha=np.zeros((original_h,original_w),np.uint8)
    cv2.fillPoly(alpha,[np.array(recipe['silhouettePixels'],np.int32)],255)
    radius=recipe.get('safetyDilation',0)
    if radius: alpha=cv2.dilate(alpha,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(radius*2+1,radius*2+1)))
    assert cv2.imwrite(destination,alpha)
    sys.exit(0)
scale=min(1.0,960/max(original_h,original_w))
if scale<1: image=cv2.resize(image,(round(original_w*scale),round(original_h*scale)),interpolation=cv2.INTER_AREA)
h,w=image.shape[:2]
x0,y0,x1,y1=recipe['rect']
x0,y0,x1,y1=round(x0*w),round(y0*h),round(x1*w),round(y1*h)
assert 0<=x0<x1<=w and 0<=y0<y1<=h
mask=np.full((h,w),cv2.GC_BGD,np.uint8)
mask[y0:y1,x0:x1]=cv2.GC_PR_FGD
for poly in recipe.get('foreground',[]):
    cv2.fillPoly(mask,[np.array([[round(x*w),round(y*h)] for x,y in poly],np.int32)],cv2.GC_FGD)
for poly in recipe.get('background',[]):
    cv2.fillPoly(mask,[np.array([[round(x*w),round(y*h)] for x,y in poly],np.int32)],cv2.GC_BGD)
cv2.setRNGSeed(139)
cv2.grabCut(image,mask,None,np.zeros((1,65),np.float64),np.zeros((1,65),np.float64),5,cv2.GC_INIT_WITH_MASK)
alpha=np.where((mask==cv2.GC_FGD)|(mask==cv2.GC_PR_FGD),255,0).astype(np.uint8)
# A reviewed outer silhouette can preserve clear components that have the
# same color as the photographed background. It copies their original pixels.
if recipe.get('silhouette'):
    alpha[:]=0
    cv2.fillPoly(alpha,[np.array([[round(x*w),round(y*h)] for x,y in recipe['silhouette']],np.int32)],255)
assert cv2.countNonZero(alpha)>100
if scale<1: alpha=cv2.resize(alpha,(original_w,original_h),interpolation=cv2.INTER_NEAREST)
assert cv2.imwrite(destination,alpha)
