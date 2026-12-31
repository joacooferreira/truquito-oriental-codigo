# Fachada del inicio e íconos del menú (hoja 4x2 con fondo magenta).
import cv2,numpy as np,importlib.util,sys
sys.argv=['x'];sp=importlib.util.spec_from_file_location('r','./tools/recorte.py');r=importlib.util.module_from_spec(sp);sp.loader.exec_module(r)
S='./taller/arte/src/';O='./public/'
def hoja(n):
    L,R=cv2.imread(S+n+'-L.png'),cv2.imread(S+n+'-R.png');f=np.zeros((756,1344,3),np.uint8);f[:,:]=(255,0,255);f[:,:672]=L[:756,:672];f[:,672:]=R[:756,:672];return f
f=hoja('fachada')[:,:1340];cv2.imwrite(O+'fachada.webp',f,[cv2.IMWRITE_WEBP_QUALITY,86])
f=hoja('menu');f[:,1339:]=(255,0,255);k=r.key(f);cs=[]
for y in range(2):
    for x in range(4):
        c=k[y*378:y*378+378,x*336:x*336+336];a=c[...,3]>40;ys=np.where(a.any(1))[0];xs=np.where(a.any(0))[0];c=c[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1]
        z=184/max(c.shape[:2]);c=cv2.resize(c,None,fx=z,fy=z,interpolation=cv2.INTER_AREA);o=np.zeros((192,192,4),np.uint8);h,w=c.shape[:2];o[(192-h)//2:(192-h)//2+h,(192-w)//2:(192-w)//2+w]=c;cs.append(o)
cv2.imwrite(O+'menu.webp',np.hstack(cs),[cv2.IMWRITE_WEBP_QUALITY,88])
# Carteles de madera: 3 en una hoja; cada uno queda como imagen para border-image (esquinas fijas, centro que se estira).
f=hoja('carteles');f[:,1339:]=(255,0,255);k=r.key(f)
for n,(y0,y1) in {'oro':(60,268),'verde':(276,480),'bordo':(490,694)}.items():
    c=k[y0:y1];a=c[...,3]>128;ys=np.where(a.sum(1)>400)[0];xs=np.where(a.sum(0)>80)[0];c=c[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1];print(n,c.shape);cv2.imwrite(O+f'cartel-{n}.webp',c,[cv2.IMWRITE_WEBP_QUALITY,86])
