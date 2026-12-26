# Stage 1: footage plates, one exact decode per segment (JPEG = bt601 full range; colour converted once, never graded).
import subprocess, os, sys
from multiprocessing import Pool
import timeline as TL
P = f'{TL.HERE}/work/plate'; os.makedirs(P, exist_ok=True)
CS = 'in_color_matrix=bt709:in_range=tv:out_color_matrix=bt601:out_range=full:flags=accurate_rnd+full_chroma_int,format=yuvj444p'
def seg(s):
    sec, clip, a, n, f0 = s
    if all(os.path.exists(f'{P}/p{f0 + k:04d}.jpg') for k in range(n)): return
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a:.4f}', '-i', TL.SRC(clip), '-frames:v', str(n),
                    '-vf', f'fps={TL.FPS},scale={TL.OW}:{TL.OH}:flags=lanczos:{CS}', '-q:v', '2', '-start_number', str(f0), f'{P}/p%04d.jpg'], check=True)
if __name__ == '__main__':
    with Pool(5) as p: p.map(seg, TL.SEGS)
