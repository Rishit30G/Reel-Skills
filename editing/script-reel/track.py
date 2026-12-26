# Planar tracking: every frame of a range -> homography from one reference frame (SIFT + RANSAC on the monitor), points smoothed over time.
import cv2,numpy as np,json,sys
from multiprocessing import Pool
cv2.setNumThreads(1)
S=.6
def g(i): return cv2.resize(cv2.imread(f'work/plate/p{i:04d}.jpg',0),None,fx=S,fy=S,interpolation=cv2.INTER_AREA)
sift=cv2.SIFT_create(5000,contrastThreshold=.015)
def feat(i,m=None): k,d=sift.detectAndCompute(g(i),m); return np.float32([p.pt for p in k])/S,d
def mask(b): m=np.zeros((1152,648),np.uint8); x0,y0,x1,y1=[int(v*S) for v in b]; m[y0:y1,x0:x1]=255; return m
JOBS={'label':(320,302,350,(0,100,1080,1010)),'prompt':(760,640,906,(0,150,1080,1320)),'slide':(1550,1520,1574,(0,380,1080,1290)),'tripod':(1445,1418,1464,(0,330,600,1500))}
def one(a):
    k,i=a; ref,_,_,b=JOBS[k]; p0,d0=feat(ref,mask(b)); p1,d1=feat(i)
    m=[x for x,y in cv2.BFMatcher().knnMatch(d0,d1,k=2) if x.distance<.72*y.distance]
    if len(m)<12: return k,i,None,0
    A,B=p0[[x.queryIdx for x in m]],p1[[x.trainIdx for x in m]]
    if k=='tripod': H,inl=cv2.estimateAffinePartial2D(A,B,ransacReprojThreshold=4); H=None if H is None else np.vstack([H,[0,0,1]])
    else: H,inl=cv2.findHomography(A,B,cv2.RANSAC,3)
    return k,i,None if H is None else H.tolist(),int(inl.sum()) if inl is not None else 0
if __name__=='__main__':
    with Pool(8) as p: R=p.map(one,[(k,i) for k,j in JOBS.items() for i in range(j[1],j[2])],chunksize=4)
    out={k:{} for k in JOBS}; low={k:[] for k in JOBS}
    for k,i,H,n in R:
        if H and n>=(10 if k=='tripod' else 25): out[k][i]=H
        else: low[k].append((i,n))
    for k in JOBS: ns=[n for a,i,H,n in R if a==k]; print(k,'inliers min/med',min(ns),int(np.median(ns)),'weak',low[k][:30])
    json.dump(out,open('work/track.json','w'))
