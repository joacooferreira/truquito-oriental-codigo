# Recorta las hojas 4x2 con fondo magenta y arma una tira de 8 expresiones con transparencia.
import cv2,numpy as np,sys,os
S='./taller/arte/src/';O='./public/pjs/';os.makedirs(O,exist_ok=True)
def key(bgr):
    f=bgr.astype(np.float32);b,g,r=f[...,0],f[...,1],f[...,2]
    m=np.clip((np.minimum(r,b)-g)/255,0,1)            # cuánto magenta hay
    pure=np.clip(np.minimum(r,b)/255,0,1)
    a=1-np.clip((m-.30)/.55,0,1)
    # quitar el tinte del borde
    ex=np.maximum(0,np.minimum(r,b)-np.maximum(g,0)-6)
    spill=np.where(m>.16,ex,0)*np.clip((m-.16)/.2,0,1)
    r2=r-spill*.95;b2=b-spill*.95
    # franja del borde: sin nada de magenta y apenas más oscura, para que no brille sobre fondos oscuros
    near=cv2.dilate((a<.97).astype(np.uint8),np.ones((5,5),np.uint8))>0
    e2=np.where(near,np.maximum(0,np.minimum(r2,b2)-g),0);r2=r2-e2;b2=b2-e2
    # abajo, donde la pintura se deshilacha, el magenta se mete más adentro
    H2=a.shape[0]//2;baj=np.zeros(a.shape,bool);baj[int(H2*.78):H2]=1;baj[H2+int(H2*.78):]=1
    lejos=(cv2.dilate((a<.97).astype(np.uint8),np.ones((23,23),np.uint8))>0)&baj;e3=np.where(lejos,np.maximum(0,np.minimum(r2,b2)-g),0);r2=r2-e3;b2=b2-e3*.8
    a=np.clip((a-.12)/.88,0,1)
    return np.dstack([np.clip(b2,0,255),g,np.clip(r2,0,255),a*255]).astype(np.uint8)
W,H=336,378
for n in sys.argv[1:]:
    L,R=cv2.imread(S+n+'-L.png'),cv2.imread(S+n+'-R.png')
    full=np.zeros((756,1344,3),np.uint8);full[:,:]=(255,0,255);full[:,:672]=L[:756,:672];rr=R[:756,:672];full[:,672:672+rr.shape[1]]=rr
    # el borde derecho de la captura puede traer un par de píxeles de la página
    full[:,1339:]=(255,0,255)
    k=key(full)
    # sacar manchas sueltas muy chicas salvo lágrimas
    cells=[]
    lab_n,lab,st,ce=cv2.connectedComponentsWithStats((k[...,3]>40).astype(np.uint8),connectivity=8)
    main=[(st[i],ce[i],i) for i in range(1,lab_n) if st[i][4]>12000]
    assert len(main)==8,(n,len(main),[m[0].tolist() for m in main])
    main.sort(key=lambda m:(m[1][1]>378,m[1][0]))
    # ancla común: base del busto y centro del cuerpo (mitad inferior)
    for s,c,i in main:
        x,y,w,h,_=s;own=np.zeros(lab.shape,bool)
        for j in range(1,lab_n):
            cx,cy=ce[j]
            if j==i or (st[j][4]>=6 and st[j][4]<=12000 and x-25<cx<x+w+25 and y-10<cy<y+h*.75):own|=lab==j
        cell=k.copy();cell[~own]=0
        body=cell[y+int(h*.80):y+h,:,3]>40;xs=np.where(body.any(0))[0];bx=(xs[0]+xs[-1])/2;base=y+h
        out=np.zeros((H,W,4),np.uint8);dx=int(round(W/2-bx));dy=H-4-base
        M=np.float32([[1,0,dx],[0,1,dy]]);out=cv2.warpAffine(cell,M,(W,H),flags=cv2.INTER_NEAREST);cells.append(out)
    # orden de la hoja: neutro,habla,feliz,risa / enojo,triste,lucite,piensa
    if n=='pirata':cells[0]=cells[2].copy()   # la primera salió sin parche
    strip=np.hstack(cells);cv2.imwrite(f'./taller/arte/{n}.png',strip)
    prev=np.full(strip.shape[:2]+(3,),(60,80,40),np.uint8);al=strip[...,3:]/255.;prev=(prev*(1-al)+strip[...,:3]*al).astype(np.uint8);cv2.imwrite(f'./taller/arte/{n}-prev.png',prev)
    cv2.imwrite(O+n+'.webp',cv2.resize(strip,(W*8*3//4,H*3//4),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,84]);print(n,os.path.getsize(O+n+'.webp')//1024,'KB')
