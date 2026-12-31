# Cuatro temas de jazz tranquilo, sin batería ni escobillas. Instrumentos: FluidR3 GM (CC BY 3.0).
import re,base64,subprocess,sys,wave,numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
SR=44100;N='C Db D Eb E F Gb G Ab A Bb B'.split();bank={};cache={}
def smp(i,m):
    if (i,m) in cache:return cache[i,m]
    if i not in bank:bank[i]=dict(re.findall(r'"([A-G]b?\d)": ?"data:audio/mp3;base64,([^"]+)"',open(f'./taller/sf/{i}-mp3.js').read()))
    raw=base64.b64decode(bank[i][f'{N[m%12]}{m//12-1}'])
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','-','-f','f32le','-ac','1','-ar',str(SR),'-'],input=raw,stdout=subprocess.PIPE).stdout,np.float32)
    k=np.argmax(np.abs(a)>.004);cache[i,m]=a[max(0,k-40):];return cache[i,m]
Q={'maj7':([4,7,11,14],[0,2,4,7,9]),'6':([4,7,9,14],[0,2,4,7,9]),'m7':([3,7,10,14],[0,3,5,7,10]),'m9':([3,10,14,19],[0,2,3,7,10]),'7':([4,10,14,21],[0,2,4,7,9]),'7b9':([4,10,13,19],[0,1,4,7,10]),'m7b5':([3,6,10,17],[0,3,5,6,10]),'m6':([3,7,9,14],[0,2,3,7,9])}
def parse(x):
    m=re.match(r'([A-G]b?)(.*)',x);return N.index(m[1]),Q[m[2]]
EP,PN,VB,BS='electric_piano_1','acoustic_grand_piano','vibraphone','acoustic_bass'
T={
'jazz1':dict(seed=11,bpm=82,swing=.64,comp=EP,lead=[VB,PN],bass='walk',form=['Fmaj7|Dm7|Gm9|C7|Am7|D7b9|Gm9|C7|Fmaj7|F7|Bbmaj7|Eb7|Am7|D7b9|Gm9 C7|F6']*1+['Em7b5|A7b9|Dm9|G7|Gm9|C7|Bbm6|C7']+['Fmaj7|Dm7|Gm9|C7|Fmaj7|D7b9|Gm9 C7|F6']),
'jazz2':dict(seed=23,bpm=66,swing=.62,comp=EP,lead=[PN,PN],bass='dos',form=['Ebmaj7|Cm9|Fm9|Bb7|Gm7|C7b9|Fm9|Bb7','Abmaj7|Abm6|Gm7|C7b9|Fm9|Bb7|Ebmaj7|Bb7','Ebmaj7|Cm9|Fm9|Bb7|Gm7 C7b9|Fm9 Bb7|Eb6|Bb7']),
'jazz3':dict(seed=37,bpm=92,swing=.5,comp=PN,lead=[EP,VB],bass='bossa',form=['Am9|D7|Gmaj7|Cmaj7|Gbm7b5|B7b9|Em9|E7b9']*2+['Am9|D7|Gmaj7|Em9|Am9|D7|Gmaj7|G6','Cm9|F7|Bbmaj7|Ebmaj7|Am7b5|D7b9|Gmaj7|E7b9']),
'jazz4':dict(seed=52,bpm=74,swing=.65,comp=PN,lead=[VB,EP],bass='walk',form=['Dm9|G7|Cmaj7|A7b9|Dm9|G7|Em7|A7b9','Fmaj7|Fm6|Em7|A7b9|D7|D7|Dm9|G7','Dm9|G7|Cmaj7|A7b9|Dm9|G7|C6|C6']),
}
def tema(nom,c):
    rng=np.random.default_rng(c['seed']);form='|'.join(c['form']).split('|');BARS=len(form);B=60/c['bpm'];tail=5*SR;L=int(BARS*4*B*SR)+tail
    mix={k:np.zeros((L,2),np.float32) for k in('bass','comp','lead')}
    sw=lambda b:b//1+(c['swing'] if abs(b%1-.5)<.01 else b%1)
    def note(tr,i,m,beat,dur,g,pan=0.):
        x=smp(i,int(m));n=min(len(x),int(dur*B*SR)+5000);x=x[:n].copy();f=min(5000,n);x[-f:]*=np.linspace(1,0,f);s=max(0,int((beat*B+rng.normal(0,.007)+.03)*SR));x=x[:max(0,L-s)]*g*(1+rng.normal(0,.08))
        mix[tr][s:s+len(x),0]+=x*np.cos((pan+1)*np.pi/4);mix[tr][s:s+len(x),1]+=x*np.sin((pan+1)*np.pi/4)
    seq=[]
    for i,b in enumerate(form):
        h=b.split()
        for j,x in enumerate(h):seq.append((i*4+j*4/len(h),4/len(h),*parse(x)))
    low=lambda r:36+(r-36)%12 if (r-36)%12<9 else 24+(r-36)%12+0 if 24+(r-36)%12>=33 else 36+(r-36)%12
    prev=None
    for k,(b,d,r,(v,sc)) in enumerate(seq):
        R=low(r);nx=low(seq[(k+1)%len(seq)][2]);third=R+(3 if 3 in sc else 4);fifth=R+(6 if 6 in sc else 7);ult=k==len(seq)-1
        if ult:note('bass',BS,R,b,4,.85)
        elif c['bass']=='walk':
            ap=nx+(1 if rng.random()<.5 else -1);line=[R,third if rng.random()<.6 else fifth,fifth if rng.random()<.65 else R+12 if R<43 else third,ap] if d==4 else [R,ap]
            for j,m in enumerate(line):note('bass',BS,m,b+j,.95,.9 if j%2==0 else .74)
        elif c['bass']=='dos':
            note('bass',BS,R,b,1.9,.9);note('bass',BS,fifth if d==4 else nx+1,b+d/2,d/2-.1,.72)
        else:
            note('bass',BS,R,b,1.4,.88);note('bass',BS,fifth,b+1.5,.5,.6);note('bass',BS,fifth,b+2,1.3,.76);note('bass',BS,R if rng.random()<.7 else nx+1,b+3.5,.5,.6)
        # acordes: voces cercanas a las del acorde anterior
        ns=[];
        for q in v:
            m=r+q;m=min((m+12*o for o in range(3,8)),key=lambda z:abs(z-(prev[len(ns)] if prev else 60+3*len(ns))));m=m if m<76 else m-12;m=m if m>50 else m+12;ns.append(m)
        ns=sorted(set(ns));prev=(ns+[ns[-1]]*4)[:4]
        P=[[(0,4)]] if ult else [[(0,1.4),(1.5,1.4),(3,.8)],[(0,.6),(1.5,1.3),(3.5,.4)]] if c['bass']=='bossa' and d==4 else [[(0,3.4)],[(0,1.5),(2.5,1.3)],[(.5,2.6)],[(0,2.4)],[(1.5,2.2)]] if d==4 else [[(0,1.7)]]
        for o,l in P[rng.integers(len(P))]:
            for q,m in enumerate(ns):note('comp',c['comp'],m,sw(b+o)+q*.014,l,(.30 if c['comp']==EP else .34)*(.86 if o%1 else 1),-.32+.12*q)
    # melodía: motivos que se repiten y varían, con bastante aire
    M=[[(0,.5),(.5,.5),(1,1.8)],[(.5,.5),(1,.5),(1.5,2.2)],[(0,1.5),(1.5,.5),(2,1.8)],[(1,.5),(1.5,.5),(2,.5),(2.5,1.4)],[(0,2.6)],[(1.5,.5),(2,1.9)],[(0,.5),(1,.5),(1.5,.5),(2.5,1.4)]]
    last=74;mot=M[rng.integers(len(M))]
    for k,(b,d,r,(v,sc)) in enumerate(seq):
        bar=int(b//4);ult=k==len(seq)-1
        if bar%2==0:mot=M[rng.integers(len(M))]
        if d<4 or (bar%4==3 and not ult) or bar<2 or (bar%2 and rng.random()<.42):continue
        ins=c['lead'][(bar//8)%2];lo,hi=(67,84) if ins!=PN else (69,86);tn=[m for m in range(lo,hi) if (m-r)%12 in sc];g={VB:.95,PN:1.35,EP:.42}[ins]
        for o,l in ([(0,4)] if ult else mot):
            if ins==c['comp']==PN:g=1.1
            cand=[m for m in sorted(tn,key=lambda m:abs(m-last)+rng.random()*4.2)[:4] if m!=last];last=int(rng.choice(cand));note('lead',ins,last,sw(b+o),l+.35,g*(1 if o%1==0 else .84),.22)
    def rms(x):return np.sqrt((x**2).mean())+1e-9
    for k,w in dict(bass=.075,comp=.05,lead=.058).items():mix[k]*=w/rms(mix[k])
    dry=mix['bass']+mix['comp']+mix['lead'];sn=.55*mix['comp']+1.1*mix['lead']+.06*mix['bass'];wet=np.zeros_like(dry);nn=int(1.9*SR)
    for q in(0,1):
        ir=rng.standard_normal(nn)*np.exp(-np.linspace(0,7.5,nn));ir=sosfilt(butter(2,[250,3200],'bp',fs=SR,output='sos'),ir);ir/=np.sqrt((ir**2).sum());wet[:,q]=fftconvolve(sn[:,q],ir)[:len(dry)]
    y=dry+wet*.24;y=sosfilt(butter(2,6500,'lp',fs=SR,output='sos'),y,axis=0);y=sosfilt(butter(2,38,'hp',fs=SR,output='sos'),y,axis=0)
    y=np.tanh(y/np.percentile(np.abs(y),99.95)*.7);y*=.1/rms(y);y*=min(1,.9/np.abs(y).max());y[-tail:]*=np.linspace(1,0,tail)[:,None]**1.5
    w=wave.open(f'./taller/{nom}.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype('<i2').tobytes());w.close()
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'./taller/{nom}.wav','-c:a','libmp3lame','-b:a','96k',f'./public/audio/{nom}.mp3'])
    F=np.abs(np.fft.rfft(y[:,0]))**2;fr=np.fft.rfftfreq(len(y),1/SR);print(nom,round(len(y)/SR,1),'s  rms',round(20*np.log10(rms(y)),1),'dB  agudos >5k',round(100*F[fr>5000].sum()/F.sum(),4),'%')
for n in sys.argv[1:] or T:tema(n,T[n])
