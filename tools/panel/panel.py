# Piezas del panel de la partida (hechas con Gemini, fondo magenta) → public/cartel-crema.webp, cartel-madera.webp, pizarra.webp y pared.webp.
import cv2,numpy as np,os
D=os.path.dirname(os.path.abspath(__file__));P=D+'/../../public/'
def corta(n,q):
    b=cv2.imread(f'{D}/{n}.png').astype(np.float32);B,G,R=b[...,0],b[...,1],b[...,2];m=(np.minimum(R,B)-G)/255
    d=m<.35;ys=np.where(d.mean(1)>.5)[0];xs=np.where(d.mean(0)>.5)[0];b=b[ys[0]+1:ys[-1],xs[0]+1:xs[-1]];m=m[ys[0]+1:ys[-1],xs[0]+1:xs[-1]]
    a=1-np.clip((m-.12)/.4,0,1);ex=np.clip(np.minimum(b[...,2],b[...,0])-b[...,1]-4,0,None)*(m>.08);b[...,0]-=ex;b[...,2]-=ex
    z=np.dstack([b,a*255]);z[...,:3]*=a[...,None];z=cv2.resize(z,None,fx=q,fy=q,interpolation=cv2.INTER_AREA);z[...,:3]/=np.maximum(z[...,3:],1)/255;return np.clip(z,0,255).astype(np.uint8)
c=corta('crema',.548);cv2.imwrite(P+'cartel-crema.webp',c,[cv2.IMWRITE_WEBP_QUALITY,86]);z=corta('pizarra',.56);cv2.imwrite(P+'pizarra.webp',z,[cv2.IMWRITE_WEBP_QUALITY,86])
# El de madera sale del verde: misma pintura gastada, en marrón.
v=cv2.imread(P+'cartel-verde.webp',cv2.IMREAD_UNCHANGED);h=cv2.cvtColor(v[...,:3],cv2.COLOR_BGR2HSV);g=h[...,0]>27;h[...,0][g]=11;h[...,1][g]=np.clip(h[...,1][g].astype(int)*1.1+30,0,170);w=v.copy();w[...,:3]=cv2.cvtColor(h,cv2.COLOR_HSV2BGR);cv2.imwrite(P+'cartel-madera.webp',w,[cv2.IMWRITE_WEBP_QUALITY,84])
p=np.clip(cv2.imread(D+'/pared.png').astype(np.float32)*1.25,0,255).astype(np.uint8);cv2.imwrite(P+'pared.webp',cv2.resize(p,(540,960),interpolation=cv2.INTER_CUBIC),[cv2.IMWRITE_WEBP_QUALITY,88])
for n in['cartel-crema','pizarra','cartel-madera','pared']:print(n,cv2.imread(P+n+'.webp',cv2.IMREAD_UNCHANGED).shape,os.path.getsize(P+n+'.webp')//1024,'KB')
