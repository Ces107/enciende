"""python voice.py: the sentences of say.json (Kokoro em_alex), what a listener machine understands, soft notes for the lights -> work/sound.wav, work/times.json. On GitHub: bash github.sh"""
import json,os,numpy as np,soundfile as sf,scipy.signal as sg,pyloudnorm
from kokoro_onnx import Kokoro
from faster_whisper import WhisperModel
R=48000; M=os.environ["MODELS"]; SAY=[b["say"] for b in json.load(open("say.json",encoding="utf8"))["beats"]]; K=Kokoro(M+"/kokoro-v1.0.onnx",M+"/voices-v1.0.bin"); X=[]
lufs=lambda x:pyloudnorm.Meter(R).integrated_loudness(x)
def limit(x,top):
    from scipy.ndimage import maximum_filter1d,gaussian_filter1d
    p=maximum_filter1d(np.abs(x).max(1),481); g=np.minimum(1,top/np.maximum(p,1e-9)); g=-maximum_filter1d(-g,481); return x*gaussian_filter1d(g,120)[:,None]
W=WhisperModel("small",device="cpu",compute_type="int8")
for s in SAY:
    x,sr=K.create(K.tokenizer.phonemize(s,"es"),voice="em_alex",speed=.98,lang="es",is_phonemes=True); x=sg.resample_poly(np.asarray(x,np.float32),R//sr,1); e=np.convolve(np.abs(x),np.ones(480)/480,"same"); i=np.where(e>.006)[0]; x=x[max(0,i[0]-960):i[-1]+2400].copy(); x[:240]*=np.linspace(0,1,240); x[-960:]*=np.linspace(1,0,960); X.append(x)
    print(s,"| heard:"," ".join(q.text.strip() for q in W.transcribe(sg.resample_poly(x,1,3).astype(np.float32),language="es",beam_size=5)[0]),flush=True)
d=[len(x)/R for x in X]; N0=len(json.load(open("data.json",encoding="utf8"))["places"])
RUN=min(10.5,max(6.5,.19*N0)); r0=.5; a=[.15]; a.append(a[0]+d[0]+.55); r1=max(r0+RUN,a[1]+d[1]+.35); a.append(r1+.75); z1=max(a[2]+d[2]+.5,r1+3.9); a.append(z1+.35); end=max(a[3]+d[3]+2.6,z1+.6+4.2)
T=dict(say=[[round(p,3),round(p+q,3)] for p,q in zip(a,d)],run=[r0,round(r1,3)],near=[round(r1,3),round(z1,3)],end=round(end,3)); json.dump(T,open("work/times.json","w")); print(T)
n=int(end*R); v=np.zeros(n); y=np.zeros(n); r=np.random.default_rng(5)
for x,p in zip(X,a): i=int(p*R); v[i:i+len(x)]+=x[:n-i]
N=[392,440,523.25,587.33,659.25,784,880]; at=[r0+(r1-.5-r0)*(i+.5)/N0 for i in range(N0)]+[r1+1.5]   # one soft note for each village, the same moments as film.html
for q0 in at:
    m=int(.7*R); q=np.arange(m)/R; f=N[r.integers(len(N))]; k=(np.sin(2*np.pi*f*q)+.25*np.sin(4*np.pi*f*q))*np.exp(-q*8)*np.minimum(1,q*300); i=int(q0*R); e=min(n,i+m); y[i:e]+=k[:e-i]
w=np.stack([v,v],1); w*=10**((-15-lufs(w))/20); y=np.stack([y,y],1); y*=10**(-33/20)/np.sqrt((y**2).mean()); w=w+y
for _ in range(4): w*=10**((-15-lufs(w))/20); w=limit(w,10**(-2.2/20))
k=int(.4*R); w[-k:]*=np.linspace(1,0,k)[:,None]; sf.write("work/sound.wav",w,R,subtype="PCM_24"); print("words",sum(len(s.split()) for s in SAY),"LUFS",round(lufs(w),1))
