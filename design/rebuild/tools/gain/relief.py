# A sheet that has been handled: gentle waves, a few old bends, the grain of its fibres. It tiles. relief.webp: r and g the
# slope, b the tone. python relief.py <folder for the file>
import numpy as np, os, sys
from PIL import Image
N=1024; rng=np.random.default_rng(3); f=np.fft.fftfreq(N)*N; R=np.hypot(*np.meshgrid(f,f))
def band(lo,hi,p=1.):
    a=np.fft.fft2(rng.normal(size=(N,N))); w=np.exp(-(np.log(np.maximum(R,1e-6)/np.sqrt(lo*hi))/np.log(hi/lo)*1.6)**2)/np.maximum(R,1)**p; w[0,0]=0; g=np.real(np.fft.ifft2(a*w)); return g/g.std()
slope=lambda h: (np.gradient(h,axis=1),np.gradient(h,axis=0))
wave=band(2,6)*1.0; mid=band(10,30)*.05; grain=band(150,440,.3)*.0060
# old bends: long nearly straight ones, each a crease between two slopes that dies away on both sides
yy,xx=np.mgrid[0:N,0:N].astype(float); crease=np.zeros((N,N)); warp=band(2,5)*16
for k in range(26):
    a=rng.uniform(0,np.pi); ca,sa=np.cos(a),np.sin(a); cx,cy=rng.uniform(0,N,2); L=rng.uniform(60,230); w=rng.uniform(14,34); A=rng.uniform(.35,1.)*rng.choice([-1,1])
    dx=(xx-cx+N/2)%N-N/2; dy=(yy-cy+N/2)%N-N/2; u=dx*ca+dy*sa; v=-dx*sa+dy*ca+warp*.35
    crease+=A*np.exp(-np.abs(v)/w)*np.exp(-(u/L)**4)
h=wave*2.0+mid*2.2+crease*1.5+grain*9
gx,gy=slope(np.pad(h,2,mode='wrap')); gx,gy=gx[2:-2,2:-2],gy[2:-2,2:-2]; s=np.hypot(gx,gy).std()*1.7; gx/=s*4; gy/=s*4
tone=band(60,300,.4)*.6+band(5,20)*.18; o=np.stack([.5+gx*.5,.5+gy*.5,.5+tone*.13],2); print('slope clip',(np.abs(gx)>1).mean())
o=(np.clip(o,0,1)*255+.5).astype(np.uint8).reshape(512,2,512,2,3).astype(np.float32).mean((1,3))
f=os.path.join(sys.argv[1],'relief.webp'); Image.fromarray((o+.5).astype(np.uint8)).save(f,quality=86,method=6); print(os.path.getsize(f)//1024,'KB')
