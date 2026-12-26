# voice track of the cut (48k stereo, raw level) -> work/voice_raw.wav. Sound comes from the original camera files.
import os, sys, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import timeline as TL
W = f'{HERE}/work'
inputs, parts, labels, idx = [], [], [], {}
for s in TL.SEGS:
    if s[1] not in idx: idx[s[1]] = len(idx); inputs += ['-i', TL.RAW(s[1])]
for k, (sec, clip, a, n, f0) in enumerate(TL.SEGS):
    d = n / TL.FPS
    parts.append(f'[{idx[clip]}:a]atrim={a:.4f}:{a + d:.4f},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=stereo,afade=t=in:d=0.012,afade=t=out:st={d - 0.025:.4f}:d=0.025[v{k}]')
    labels.append(f'[v{k}]')
parts.append(f'{"".join(labels)}concat=n={len(labels)}:v=0:a=1,highpass=f=75[voice]')
subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', ';'.join(parts), '-map', '[voice]', '-ar', '48000', '-c:a', 'pcm_s24le', f'{W}/voice_raw.wav'], check=True)
