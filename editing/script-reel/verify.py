# final mp4 vs the converted camera files: picture sync, sound sync, colour drift (measured inside the inset card)
import subprocess, numpy as np, wave, cv2, json, timeline as TL
from multiprocessing import Pool
F=f'{TL.ROOT}/out/eyes-on-camera-reel.mp4'; K=952/1080
def fr(path,t,vf):
    r=subprocess.run(['ffmpeg','-v','error','-ss',f'{t:.4f}','-i',path,'-frames:v','1','-vf',vf+'scale=in_color_matrix=bt709:in_range=tv:out_range=full:flags=accurate_rnd+full_chroma_int,format=rgb24','-f','rawvideo','-'],capture_output=True).stdout
    return np.frombuffer(r,np.uint8).reshape(1920,1080,3).astype(np.float32)
CY={'hook':976,'show':1000}
def job(s):
    sec,clip,src,n,f0=s; j=3; i=TL.SEGS.index(s); z=1.04 if sec=='show' else 1
    z*=1+.035*j/max(90,n); z*=1.05 if i and TL.SEGS[i-1][0]==sec else 1
    k=K*z; hh=640/k; y=min(1920-hh,max(hh,CY.get(sec,836))); M=np.float32([[k,0,540-540*k],[0,k,940-y*k]]); A=fr(F,(f0+j)/30+.002,'')[480:1000,120:960]; best=[]
    for d in range(-3,4):
        B=cv2.warpAffine(fr(TL.SRC(clip),src+(j+d)/30+.002,''),M,(1080,1920),flags=cv2.INTER_AREA)[480:1000,120:960]; best.append((float(np.abs(A-B).mean()),d,(A-B).mean((0,1)).round(2).tolist()))
    return sec,round(f0/30,2),min(best)
if __name__=='__main__':
    with Pool(6) as p:
        for r in p.imap(job,[s for s in TL.SEGS if s[0]!='pics']): print(*r)
    subprocess.run(['ffmpeg','-v','error','-y','-i',F,'-ac','1','-ar','16000','work/final.wav'],check=True)
    rd=lambda f:np.frombuffer(wave.open(f).readframes(10**9),np.int16).astype(float); fin=rd('work/final.wav'); raw={c:rd(f'work/{c}.wav') for c in ('0401','0408')}; o=[]
    for sec,c,a,n,f0 in TL.SEGS:
        L=int(n/30*16000)-1600; x=fin[int(f0/30*16000)+800:][:L]; y=raw[c][int(a*16000)+800-1600:][:L+3200]; m=2**int(np.ceil(np.log2(len(y)+len(x)))); cc=np.fft.irfft(np.fft.rfft(y,m)*np.conj(np.fft.rfft(x,m)),m); o.append(round((np.argmax(cc[:3200])-1600)/16,1))
    print('audio offset per cut (ms):',o)
