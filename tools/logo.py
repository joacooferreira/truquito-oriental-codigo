import sys;sys.argv=['x'];exec(open('./tools/recorte.py').read().split("W,H=336,378")[0])
P='./public/'
L,R=cv2.imread(S+'logo-L.png'),cv2.imread(S+'logo-R.png');f=np.full((756,1344,3),(255,0,255),np.uint8);f[:,:672]=L[:756,:672];f[:,672:1340]=R[:756,:668];k=key(f)
ys,xs=np.where(k[...,3]>60);k=k[ys.min()-2:ys.max()+3,xs.min()-2:xs.max()+3];h,w=k.shape[:2]
CW,CH=w+30,h+36;out=np.zeros((CH,CW,4),np.float32)
def over(img):
    global out
    a=img[...,3:]/255.;out[...,:3]=out[...,:3]*(1-a)+img[...,:3]*a;out[...,3:]=np.maximum(out[...,3:],img[...,3:])
def card(n,ang,cx,cy,cw=190):
    c=cv2.imread(P+f'cartas/{n}.webp');ch=int(cw*1.54);c=cv2.resize(c,(cw*2,ch*2),interpolation=cv2.INTER_CUBIC)
    m=np.zeros(c.shape[:2],np.uint8);r=20;cv2.rectangle(m,(r,0),(cw*2-r,ch*2),255,-1);cv2.rectangle(m,(0,r),(cw*2,ch*2-r),255,-1)
    for x,y in[(r,r),(cw*2-r-1,r),(r,ch*2-r-1),(cw*2-r-1,ch*2-r-1)]:cv2.circle(m,(x,y),r,255,-1)
    warm=np.clip(c*np.array([.80,.92,1.0]),0,255).astype(np.uint8);c=np.dstack([warm,m])
    M=cv2.getRotationMatrix2D((cw,ch),ang,.5);M[0,2]+=cx-cw;M[1,2]+=cy-ch
    im=cv2.warpAffine(c,M,(CW,CH),flags=cv2.INTER_AREA)
    sh=im.copy();sh[...,:3]=0;sh[...,3]=cv2.GaussianBlur(im[...,3],(0,0),5)*.45;over(np.roll(sh,(5,3),(0,1)));over(im)
card('b1',15,CW*.27,176,176);card('e1',-15,CW*.735,150,176)
g=np.zeros((CH,CW,4),np.uint8);g[CH-h-6:CH-6,15:15+w]=k
sh=g.copy();sh[...,:3]=0;sh[...,3]=(cv2.GaussianBlur(g[...,3],(0,0),6)*.55).astype(np.uint8);over(np.roll(sh,6,0));over(g)
o=np.clip(out,0,255).astype(np.uint8);cv2.imwrite(P+'logo.webp',o,[cv2.IMWRITE_WEBP_QUALITY,86]);print(o.shape,os.path.getsize(P+'logo.webp')//1024,'KB')
