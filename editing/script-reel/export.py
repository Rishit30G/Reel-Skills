# captions (hand-corrected text, DTW times), smoothed tracks and the face path -> film/data.json
import json,re,numpy as np,timeline as TL
W=json.load(open('work/words_dtw.json')); W=[[t,w] for t,w in W if 'BLANK' not in w]
CAP="""A lot of people|ask me|how do my eyes|stay locked|in into the camera|when I'm talking about|something in my field.
Let me show you|exactly how I do it|with the help of AI.
~So currently|I'm in my Claude,|and I'm currently using|Opus 5.6 model,|like medium.
And usually what we do|is ask Claude to|generate a script for us.|And this is a script|that is generated,|it looks good to me.
And what I do|after this is that|I tell Claude,|that can you turn|my script into|a presentation|that helps me|memorize it.
I asked it to create|a white background,|black text,|colorful images.
And what it does for me|is that it creates|a presentation,|something like this.
And this is very|helpful for me because|I believe that|pictures speak|louder than words.
I can basically just|see the pictures|and start speaking|about it.
So what I do next|is that I click on|present from|current slide.
And this is where|I put my camera|and just behind this,|you'll see the whole|presentation.
So I can click on|Next.|You'll see that the|own computer and cloud|shows something|visually that's|present here, right?
So, this is where|the camera goes|and this is where|You know, I can|see I'm speaking.
So there are a lot|of slides and|It's very easy|to speak on it.
So let me know in|the comments below,|what do you think|of this idea?|Do you use|something else|or this is|much better?"""
FIX={'So currently':'Currently','in into the camera':'into the camera','colorful images.':'put colorful images.','and cloud':'in the cloud','own computer and cloud':'own computer in cloud','You know, I can':'I can see','see I\'m speaking.':'and speak.','present here, right?':'present here.','Next.':'next,','You\'ll see that the':'you\'ll see that the','and this is where':'and this is where','It\'s very easy':'it\'s very easy','So, this is where':'So this is where','of slides and':'of slides, and','I tell Claude,':'I tell Claude','that can you turn':'"can you turn','memorize it.':'memorize it."','or this is':'or is this','present from':'"present from','current slide.':'current slide."'}
norm=lambda s:re.sub(r'[^a-z0-9.]','',s.lower()).strip('.')
for x in W:
    if x[1]=='presentation.': x[0]=51.62
k=0; cap=[]
for L in CAP.split('\n'):
    for g in L.split('|'):
        g=g.lstrip('~'); ws=g.split(); t=[]
        for w in ws:
            assert norm(w)==norm(W[k][1]) or norm(W[k][1])=='cloud',(w,W[k],g); t.append(max(0,W[k][0]-.14)); k+=1
        txt=FIX.get(g,g).split()
        while len(t)<len(txt): t.insert(0,t[0])
        cap.append([t[:len(txt)],txt])
assert k==len(W),(k,len(W))
st=[s[4]/30 for s in TL.SEGS]; C=[]
for i,(t,w) in enumerate(cap):
    a=t[0]; b=cap[i+1][0][0] if i+1<len(cap) else TL.DUR
    C.append([round(a,3),round(min(b,t[-1]+1.1),3),[round(x,3) for x in t],w])
def smooth(a,s):
    r=int(3*s); k=np.exp(-.5*(np.arange(-r,r+1)/s)**2); k/=k.sum(); p=np.pad(a,((r,r),(0,0)),mode='edge'); return np.stack([np.convolve(p[:,j],k,'valid') for j in range(a.shape[1])],1)
Q={'label':{'m':[[346,900],[776,920],[774,974],[344,954]]},
   'prompt':{'turn':[[38,580],[830,575],[830,632],[38,637]],'help':[[834,575],[1058,573],[1058,630],[834,632]],'memo':[[42,640],[324,638],[324,692],[42,694]],'white':[[240,720],[594,722],[594,778],[240,776]],'black':[[678,722],[858,724],[858,780],[678,778]],'img':[[194,777],[474,779],[474,832],[194,830]]},
   'slide':{'a':[[560,404]]},'tripod':{'a':[[372,1052]]}}
T=json.load(open('work/track.json')); tr={}
for k,q in Q.items():
    F=sorted(map(int,T[k])); 
    for n,p in q.items():
        a=np.array([[((v:=np.array(T[k][str(f)])@np.array([x,y,1.]))[:2]/v[2]) for x,y in p] for f in F]).reshape(len(F),-1)
        cuts=[s[4] for s in TL.SEGS if F[0]<s[4]<=F[-1]]; parts=np.split(a,[c-F[0] for c in cuts]); a=np.concatenate([smooth(x,1.3) for x in parts])
        tr[n if k=='prompt' else k]={'f0':F[0],'p':a.round(1).tolist()}
G=[list(map(float,l.split())) for l in open('work/gaze.txt') if 'none' not in l]; G=[g for g in G if g[0]<158 and not 40<g[0]<62]
f=np.arange(158); ey=np.stack([np.interp(f,[g[0] for g in G],[(g[5]+g[7]/2)*1080 for g in G]),np.interp(f,[g[0] for g in G],[(1-g[6]-g[8]*.72)*1920 for g in G])],1)
for c in C: c[3]=[re.sub('^"','“',w).replace('"','”').replace("'",'’') for w in c[3]]
json.dump({'N':TL.N,'segs':[[s[0],s[4],s[3]] for s in TL.SEGS],'cap':C,'tr':tr,'eye':smooth(ey,2.5).round(1).tolist()},open('film/data.json','w'))
pass; [print(c[0],' '.join(c[3])) for c in C]
