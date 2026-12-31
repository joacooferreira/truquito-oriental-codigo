# Dorsos, lugares, insignias de premios, marcos y bordados a partir de las hojas de arte/src (cada hoja viene en dos mitades, -L y -R).
import cv2,numpy as np
S='./taller/arte/src/';P='./public/'
def hoja(n):
    L,R=cv2.imread(S+n+'-L.png'),cv2.imread(S+n+'-R.png');f=np.zeros((756,1341,3),np.uint8);f[:,:672]=L[:756,:672];f[:,672:]=R[:756,:669];return f
def webp(p,im,q=84): cv2.imwrite(P+p,im,[cv2.IMWRITE_WEBP_QUALITY,q])
def alfa(bgr): # saca el magenta y su tinte del borde
    f=bgr.astype(np.float32);b,g,r=f[...,0],f[...,1],f[...,2];m=np.clip((np.minimum(r,b)-g)/255,0,1);a=1-np.clip((m-.22)/.5,0,1)
    near=cv2.dilate((a<.97).astype(np.uint8),np.ones((5,5),np.uint8))>0;ex=np.where(near,np.maximum(0,np.minimum(r,b)-g),0)
    return np.dstack([np.clip(b-ex,0,255),g,np.clip(r-ex,0,255),np.clip((a-.08)/.92,0,1)*255]).astype(np.uint8)
def piezas(im,minimo):
    n,lab,st,ce=cv2.connectedComponentsWithStats((im[...,3]>90).astype(np.uint8),connectivity=8);return [st[i][:4] for i in range(1,n) if st[i][4]>minimo]
for h,ks in(('dorsosA',['leopardo','mate','faro']),('dorsosB',['sol','ceibo','pampa'])):
    f=hoja(h);a=alfa(f);c=sorted(piezas(a,60000),key=lambda s:s[0]);assert len(c)==3,c
    for k,(x,y,w,hh) in zip(ks,c):
        d=f[y+3:y+hh-3,x+3:x+w-3];d=cv2.resize(d,(300,462),interpolation=cv2.INTER_AREA if w>300 else cv2.INTER_CUBIC)
        cre=np.median(d[4:10,60:240].reshape(-1,3),0) # esquinas: crema en vez de magenta, el redondeo lo pone la página
        m=(np.minimum(d[...,2],d[...,0]).astype(int)-d[...,1])>18;e=np.zeros(m.shape,bool);e[:26,:26]=e[:26,-26:]=e[-26:,:26]=e[-26:,-26:]=True;m=cv2.dilate((m&e).astype(np.uint8),np.ones((5,5),np.uint8))>0;d[m]=cre
        webp(f'cartas/dorso-{k}.webp',d,82)
for k in('rambla','parrillero','rancho','estancia'): webp(f'lugar-{k}.webp',hoja(k),78)
# insignias: tira de 8x4
a=alfa(hoja('premios'));c=piezas(a,9000);assert len(c)==32,len(c);c.sort(key=lambda s:(round(s[1]/175),s[0]));T=116;o=np.zeros((T*4,T*8,4),np.uint8)
for i,(x,y,w,h) in enumerate(c): d=cv2.resize(a[y:y+h,x:x+w],(T-4,T-4),interpolation=cv2.INTER_AREA);r,q=divmod(i,8);o[r*T+2:r*T+T-2,q*T+2:q*T+T-2]=d
webp('premios.webp',o)
# marcos: se llevan todos al mismo hueco interior (100 de 200) y centrados en él
a=alfa(hoja('marcos'));c=piezas(a,9000);assert len(c)==8,len(c);c.sort(key=lambda s:(round(s[1]/370),s[0]));T=300;o=np.zeros((T,T*8,4),np.uint8)
for i,(x,y,w,h) in enumerate(c):
    s=a[y:y+h,x:x+w];hue=(s[...,3]<60).astype(np.uint8);n,lab,st,ce=cv2.connectedComponentsWithStats(hue);j=max(range(1,n),key=lambda j:st[j][4] if not(st[j][0]==0 or st[j][1]==0 or st[j][0]+st[j][2]==w) else 0)
    r=np.sqrt(st[j][4]/np.pi);k=66/r;cx,cy=ce[j];M=np.float32([[k,0,T/2-cx*k],[0,k,T/2-cy*k]]);pm=s.astype(np.float32);pm[...,:3]*=pm[...,3:]/255
    d=cv2.warpAffine(cv2.GaussianBlur(pm,(0,0),.5),M,(T,T),flags=cv2.INTER_AREA);z=np.maximum(d[...,3:],1)/255;d[...,:3]/=z;o[:,i*T:(i+1)*T]=np.clip(d,0,255);print(i,round(r),round(w*k),round(h*k))
webp('marcos.webp',o)
# bordados: solo el hilo; la transparencia sale del brillo
f=hoja('bordados');g=f.max(2);n,lab,st,ce=cv2.connectedComponentsWithStats((cv2.dilate(g,np.ones((25,25),np.uint8))>70).astype(np.uint8));c=[st[i][:4] for i in range(1,n) if st[i][4]>20000];assert len(c)==6,c
c.sort(key=lambda s:(s[1]>300,s[0]))
for k,(x,y,w,h) in zip(['sol','mate','leopardo','ancla','pampa','ceibo'],c):
    x0,y0=int(x+w/2-160),int(y+h/2-160);d=np.zeros((320,320),np.uint8);s=g[max(0,y0):y0+320,x0:x0+320];d[max(0,-y0):max(0,-y0)+s.shape[0],:s.shape[1]]=s
    al=np.clip((d.astype(np.float32)-26)/170,0,1)*255;o=np.zeros((320,320,4),np.uint8);o[...,:3]=(96,200,240);o[...,3]=al;webp(f'bordado-{k}.webp',o,80)
