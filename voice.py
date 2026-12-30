"""python voice.py (on GitHub): the sentences in English (Kokoro), the times of the film, soft notes that go up with each light -> work/sound.wav, work/times.json"""
import json,os,numpy as np,soundfile as sf,scipy.signal as sg,pyloudnorm
from kokoro_onnx import Kokoro
from faster_whisper import WhisperModel
R=48000; M=os.environ["MODELS"]; SAY=["Name a town. Any town.","Hallstatt, in Austria, house by house. Tap a house, and its light goes on.","The United States.","Brazil.","Japan.","Kenya.","New Zealand.","Now yours."]; K=Kokoro(M+"/kokoro-v1.0.onnx",M+"/voices-v1.0.bin"); X=[]
lufs=lambda x:pyloudnorm.Meter(R).integrated_loudness(x)
def limit(x,top):
    from scipy.ndimage import maximum_filter1d,gaussian_filter1d
    p=maximum_filter1d(np.abs(x).max(1),481); g=np.minimum(1,top/np.maximum(p,1e-9)); g=-maximum_filter1d(-g,481); return x*gaussian_filter1d(g,120)[:,None]
W=WhisperModel("small",device="cpu",compute_type="int8")
for s in SAY:
    f=K.tokenizer.phonemize(s,"en-us"); f=" ".join(["hˈɑːlʃtɑːt,"]+f.split()[1:]) if s.startswith("Hallstatt") else f; print(f); x,sr=K.create(f,voice="am_michael",speed=.96,lang="en-us",is_phonemes=True); x=sg.resample_poly(np.asarray(x,np.float32),R//sr,1); e=np.convolve(np.abs(x),np.ones(480)/480,"same"); i=np.where(e>.006)[0]; x=x[max(0,i[0]-960):i[-1]+2400].copy(); x[:240]*=np.linspace(0,1,240); x[-960:]*=np.linspace(1,0,960); X.append(x)
    print(s,"| heard:"," ".join(q.text.strip() for q in W.transcribe(sg.resample_poly(np.concatenate([np.zeros(R//4,np.float32),x,np.zeros(R//4,np.float32)]),1,3).astype(np.float32),language="en",beam_size=5)[0]),round(len(x)/R,2),flush=True)
d=[len(x)/R for x in X]; t=max(2.3,.15+d[0]+.35); a=[.15,t+.75]; end1=a[1]+d[1]; T=[dict(on=t,light=end1-.55,off=end1+.75)]   # the first town: its light comes with the last words
for i,l in enumerate([2.6,2.1,1.75,1.5,1.4]):
    on=T[-1]["off"]; l=max(l,d[2+i]+.45); T.append(dict(on=on,light=on+l*.52,off=on+l)); a.append(on+.12)
e=T[-1]["off"]; a.append(e+.55); end=max(a[-1]+d[-1]+2.0,e+3.6); times=dict(say=[[round(p,3),round(p+q,3)] for p,q in zip(a,d)],towns=[{k:round(v,3) for k,v in q.items()} for q in T],end=round(end,3)); json.dump(times,open("work/times.json","w")); print(times)
n=int(end*R); v=np.zeros(n); y=np.zeros(n); r=np.random.default_rng(4)
for x,p in zip(X,a): i=int(p*R); v[i:i+len(x)]+=x[:n-i]
def note(at,f,h,l=1.5,fall=3.6):
    m=int(l*R); q=np.arange(m)/R; k=h*(np.sin(2*np.pi*f*q)+.25*np.sin(4*np.pi*f*q)+.08*np.sin(6*np.pi*f*q))*np.exp(-q*fall)*np.minimum(1,q*300); i=int(at*R); e=min(n,i+m); y[i:e]+=k[:e-i]
for q,f in zip(T,[392,440,523.25,587.33,659.25,783.99]): note(q["light"],f,1.); note(q["light"]+.09,f*1.5,.4)   # each light a step higher
for f,w in ((523.25,0),(659.25,.1),(783.99,.2),(1046.5,.32)): note(e+.45+w,f,.6,2.2,2.2)
NAMES=["Hallstatt","Marfa","Paraty","Shirakawa-go","Lamu","Queenstown"]
for i,(q,s) in enumerate(zip(T,NAMES)):   # the keys, as in film.html: it starts at on-.55 (the first) or on-.1
    s0,l=(q["on"]-.55,.7) if i==0 else (q["on"]-.1,.42 if i<3 else .32)
    for k in range(len(s)): j=int((s0+l*k/len(s))*R); m=int(.018*R); y[j:j+m]+=.5*sg.lfilter([1,-.6],[1],r.standard_normal(m))*np.exp(-np.arange(m)/R*320)
w=np.stack([v,v],1); w*=10**((-15-lufs(w))/20); y=np.stack([y,y],1); y*=10**(-31/20)/np.sqrt((y**2).mean()); w=w+y
for _ in range(4): w*=10**((-15-lufs(w))/20); w=limit(w,10**(-2.2/20))
k=int(.5*R); w[-k:]*=np.linspace(1,0,k)[:,None]; sf.write("work/sound.wav",w,R,subtype="PCM_16"); print("LUFS",round(lufs(w),1),"end",end)
