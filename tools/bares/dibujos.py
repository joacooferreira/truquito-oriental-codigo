# Dibujos de los carteles de los bares: 6 tiras de 4 (hechas con Gemini, fondo magenta) → public/dibujos.webp, 8 columnas por 3 filas, con transparencia.
import cv2,numpy as np,os
D=os.path.dirname(os.path.abspath(__file__));N=176
def key(bgr):
    f=bgr.astype(np.float32);b,g,r=f[...,0],f[...,1],f[...,2];m=(np.minimum(r,b)-g)/255
    a=1-np.clip((m-.30)/.55,0,1);ex=np.maximum(0,np.minimum(r,b)-g-6);s=np.where(m>.16,ex,0)*np.clip((m-.16)/.2,0,1);r2,b2=r-s*.95,b-s*.95
    near=cv2.dilate((a<.97).astype(np.uint8),np.ones((5,5),np.uint8))>0;e=np.where(near,np.maximum(0,np.minimum(r2,b2)-g),0);r2-=e;b2-=e;a=np.clip((a-.12)/.88,0,1)
    return np.dstack([np.clip(b2,0,255),g,np.clip(r2,0,255),a*255]).astype(np.uint8)
hoja=np.zeros((N*3,N*8,4),np.uint8)
for t in range(6):
    k=key(cv2.imread(f'{D}/h{t}.png'));W=k.shape[1]
    for c in range(4):
        z=k[:,round(W*c/4):round(W*(c+1)/4)];nl,l,st,_=cv2.connectedComponentsWithStats((z[...,3]>50).astype(np.uint8),connectivity=8);z=z.copy()
        for j in range(1,nl):
            if st[j][4]<60:z[l==j]=0
        a=z[...,3]>50;ys=np.where(a.any(1))[0];xs=np.where(a.any(0))[0];z=z[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1];q=(N-8)/max(z.shape[:2]);p=z.astype(np.float32);p[...,:3]*=p[...,3:]/255
        p=cv2.resize(p,None,fx=q,fy=q,interpolation=cv2.INTER_AREA);p[...,:3]/=np.maximum(p[...,3:],1)/255;h,w=p.shape[:2];i=t*4+c;y,x=i//8*N+(N-h)//2,i%8*N+(N-w)//2;hoja[y:y+h,x:x+w]=np.clip(p,0,255)
cv2.imwrite(f'{D}/../../public/dibujos.webp',hoja,[cv2.IMWRITE_WEBP_QUALITY,86])
v=np.full(hoja.shape[:2]+(3,),(70,92,30),np.uint8);a=hoja[...,3:]/255.;cv2.imwrite('/tmp/dib.png',(v*(1-a)+hoja[...,:3]*a).astype(np.uint8));print(os.path.getsize(f'{D}/../../public/dibujos.webp')//1024,'KB')
