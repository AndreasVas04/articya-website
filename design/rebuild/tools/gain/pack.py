# The renders made into the page's files: twine.webp (211 mm of it, it tiles), pegs.webp (four side by side), knot.webp,
# shade.webp (what a peg, and at its right edge the twine, leave of the light on the paper: ratios, not sRGB).
# python pack.py <folder with the renders> <folder for the files>
import numpy as np, cv2, os, sys
from PIL import Image
R_,D=[os.path.join(os.path.abspath(p),'') for p in sys.argv[1:3]]; os.chdir(R_)
rd=lambda f: cv2.imread(f,cv2.IMREAD_UNCHANGED).astype(np.float64)/65535
lin=lambda c: np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); srgb=lambda c: np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
def save(a,n,q=88):
    a=np.clip(a,0,1)
    if a.shape[2]==4:
        # colour carried a little past the edge, so nothing dark is drawn in when it is made smaller
        rgb,al=a[...,:3],a[...,3:]; w=al.copy(); c=rgb*al
        for _ in range(5): c=cv2.blur(c,(3,3)); w=cv2.blur(w[...,0],(3,3))[...,None]; m=al>.004; f=np.where(w>1e-5,c/np.maximum(w,1e-5),0); rgb=np.where(m,rgb,f); w=np.maximum(w,al); c=rgb*np.where(m,1,(w>1e-5))
        a=np.concatenate([rgb,al],2)
    b=(a[...,[2,1,0]+([3] if a.shape[2]==4 else [])]*255+.5).astype(np.uint8); Image.fromarray(b).save(D+n,quality=q,method=6,alpha_quality=100,exact=True); print(n,b.shape,os.path.getsize(D+n)//1024,'KB')
if os.path.exists('twine.png'): t=rd('twine.png'); save(t,'twine.webp')
P=np.zeros((396,512,4))
for v in range(4): P[:,v*128+4:v*128+124]=rd(f'peg-{v}.png')
save(P,'pegs.webp')
n=rd('sh-none.png')[...,:3]; a=rd('sh-shade.png')[...,:3]; r=rd('sh-rope.png')[...,:3]
n,a,r=[lin(x) for x in (n,a,r)]; base=cv2.GaussianBlur(n,(0,0),6)
k=(np.arange(n.shape[0])[:,None]>=17)           # the sheet starts 2.7 mm over the twine's middle (row 16.8 of 208)
sa=np.where(k[...,None],a/np.maximum(n,1e-4),1); sr=np.where(k[...,None],r/np.maximum(n,1e-4),1)
sa=cv2.bilateralFilter(np.clip(sa,0,1).astype(np.float32),5,.08,1.4); band=sr.mean(1,keepdims=True)
print('deepest shadow',sa.min((0,1)).round(3),'band',band.min((0,1)).round(3))
o=np.ones((208,256,3)); o[:,:240]=sa; o[:,240:]=band; save(np.clip(o,0,1),'shade.webp',94)      # ratios, linear
if os.path.exists('knot.png'):
    k=rd('knot.png'); h,w=k.shape[:2]; y,x=np.mgrid[0:h,0:w]; X=(x+.5)/14-17; Yy=(y+.5)/14-6.6; r=np.sqrt(((X-9.3)/1.75)**2+((Yy-.05)/2.15)**2); e=np.clip((1.06-r)/.12,0,1)*.93       # the hole, under the twine
    rgb=k[...,2::-1]; a=k[...,3]; oa=a+e*(1-a); c=(rgb*a[...,None]+np.array([.075,.062,.045])*(e*(1-a))[...,None])/np.maximum(oa,1e-6)[...,None]; o=np.dstack([c[...,::-1],oa]); save(o,'knot.webp')
