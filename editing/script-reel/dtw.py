# word times per cut with whisper's DTW alignment -> work/words_dtw.json
import json,os,subprocess,sys,timeline as TL
from multiprocessing import Pool
def go(s):
    sec,clip,a,n,f0=s; b=f'work/dtw/{f0:04d}'
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(a),'-t',str(n/30),'-i',f'work/{clip}.wav','-af','apad=pad_dur=0.6',b+'.wav'],check=True)
    subprocess.run(['whisper-cli','-m',os.path.expanduser('~/.cache/whisper/ggml-small.en.bin'),'-f',b+'.wav','-ojf','-of',b,'-ml','1','-sow','-t','3','-dtw','small.en','-nfa'],capture_output=True)
    o=[]
    for x in json.load(open(b+'.json'))['transcription']:
        w=x['text'].strip(); tk=[t for t in x['tokens'] if t.get('t_dtw',-1)>=0 and not t['text'].startswith('[')]
        if w and tk: o.append([round(f0/30+tk[0]['t_dtw']/100,2),w])
    return o
if __name__=='__main__':
    with Pool(3) as p: r=sum(p.map(go,TL.SEGS),[])
    json.dump(r,open('work/words_dtw.json','w')); print(' '.join(f'{w}@{t}' for t,w in r))
