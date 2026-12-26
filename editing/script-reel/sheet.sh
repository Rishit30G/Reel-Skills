#!/bin/zsh
# ./sheet.sh t1,t2,... [cols] [width] -> work/sheet.jpg
cd "$(dirname "$0")/../.."; O=editing/script-reel/work/probe; mkdir -p $O; rm -f $O/probe-*.png(N)
node render.mjs --film editing/script-reel/film --size 1080x1920 --fps 30 --dur 75.93 --no-audio --out-dir $O --at $1 | grep -v wrote
.venv-edit/bin/python - $O ${2:-8} ${3:-300} <<'P'
import cv2,sys,glob,numpy as np
f=sorted(glob.glob(sys.argv[1]+'/probe-*.png'),key=lambda s:float(s.split('probe-')[1][:-4])); c=int(sys.argv[2]); w=int(sys.argv[3]); t=[]
for x in f:
    a=cv2.resize(cv2.imread(x),(w,w*16//9),interpolation=cv2.INTER_AREA); cv2.putText(a,x.split('probe-')[1][:-4],(4,w*16//9-8),0,.5,(0,0,200),1); t.append(cv2.copyMakeBorder(a,2,2,2,2,0,value=(90,90,90)))
while len(t)%c: t.append(t[0]*0)
cv2.imwrite('editing/script-reel/work/sheet.jpg',np.vstack([np.hstack(t[i:i+c]) for i in range(0,len(t),c)]))
P
