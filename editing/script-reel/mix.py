# Stage 4: voice + real SFX on the on-screen beats, no music bed, no whoosh. -14 LUFS.
import os, sys, json, re, subprocess, wave
import numpy as np, timeline as TL
W = f'{TL.HERE}/work'; SFX = f'{TL.ROOT}/audio/sfx'; SR = 48000
S = {}
for s in TL.SEGS: S.setdefault(s[0], s[4] / TL.FPS)
LEAD = {'pop.mp3': .032, 'click.mp3': .011, 'mouse-click.mp3': .282, 'kick.mp3': .134, 'camera-shutter.mp3': .058, 'camera-flash.mp3': .178, 'reveal.mp3': .085, 'gear-click.mp3': .061,
        'riser.mp3': 2.541, 'metallic-riser.mp3': 1.773, 'popular-riser.mp3': 2.978}      # onsets; risers are placed by their peak
# (file, second on the timeline, dB). every one sits on something that moves on screen
ev = [('pop.mp3', .1, -20), ('camera-shutter.mp3', 2.04, -14), ('click.mp3', 3.55, -20), ('pop.mp3', S['show'] + .05, -20), ('pop.mp3', S['claude'] + .05, -21), ('click.mp3', 10.64, -14)]
ev += [('gear-click.mp3', S['script'] + .05, -20), ('pop.mp3', 14.52, -17), ('pop.mp3', 18.32, -17), ('click.mp3', 18.45, -16), ('gear-click.mp3', S['ask'] + .05, -20), ('click.mp3', 23.47, -15), ('click.mp3', 25.02, -15), ('click.mp3', 25.87, -15), ('click.mp3', 27.27, -14), ('click.mp3', 28.37, -14), ('click.mp3', 29.42, -14)]
ev += [('riser.mp3', 32.92, -21), ('camera-flash.mp3', 32.95, -16), ('pop.mp3', 33.2, -20), ('camera-shutter.mp3', S['pics'] + .05, -20)] + [('click.mp3', 35.52 + i * .3, -18) for i in range(5)]
ev += [('metallic-riser.mp3', 38.1, -22), ('reveal.mp3', 38.14, -20)] + [('pop.mp3', t, -17) for t in (38.16, 38.3, 38.44, 38.62, 38.78)] + [('camera-shutter.mp3', S['see'], -20)]
ev += [('gear-click.mp3', S['present'] + .05, -20), ('mouse-click.mp3', 45.45, -12), ('gear-click.mp3', S['cam'] + .05, -20), ('pop.mp3', 47.97, -16), ('pop.mp3', 50.72, -16), ('mouse-click.mp3', 53.5, -12)]
ev += [('camera-flash.mp3', 55.25, -16), ('pop.mp3', 55.5, -20), ('camera-shutter.mp3', S['goes'], -21), ('camera-shutter.mp3', 60.75, -19), ('pop.mp3', 60.97, -17), ('pop.mp3', 61.32, -18), ('pop.mp3', 62.02, -17), ('right.mp3', 62.88, -25)]
ev += [('camera-shutter.mp3', S['lots'], -20), ('gear-click.mp3', S['lots'] + .2, -17), ('pop.mp3', S['cta'] + .05, -20), ('pop.mp3', 70.37, -17), ('pop.mp3', 73.07, -16), ('pop.mp3', 74.92, -16), ('mouse-click.mp3', 75.27, -13)]
TICKS = [(56.0, 13, 13), (39.0, 5, 13), (70.8, 21, 17)]            # typing: (start, chars, chars/s) as in film.js
def load(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).reshape(-1, 2).copy()
def ff(a):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *a], capture_output=True, text=True)
    if r.returncode: raise SystemExit(r.stderr[-1500:])
    return r.stderr
v = load(f'{W}/voice_raw.wav'); n = round(TL.DUR * SR); v = np.pad(v, ((0, max(0, n - len(v))), (0, 0)))[:n]
for sec, clip, a, k, f0 in TL.SEGS:                                                    # even the takes out: gentle per-cut level match
    x = v[round(f0 / 30 * SR):round((f0 + k) / 30 * SR)]; m = np.abs(x[:, 0]) > .02; 
    if m.sum() > 500: x *= np.clip(.12 / np.sqrt((x[m] ** 2).mean()), .6, 1.7)
s = np.zeros_like(v); cache = {}
for f, t, db in ev:
    x = cache.setdefault(f, load(f'{SFX}/{f}')) * 10 ** (db / 20) * 1.6; i = round((t - LEAD.get(f, 0)) * SR)
    if f == 'gear-click.mp3': x = x[:int(.62 * SR)] * np.linspace(1, 0, int(.62 * SR))[:len(x), None] ** .5
    if f == 'reveal.mp3': L = int(1.4 * SR); x = x[:L] * np.linspace(1, 0, L)[:len(x), None]
    if i < 0: x = x[-i:]; i = 0
    e = min(n, i + len(x)); s[i:e] += x[:e - i]
rng = np.random.default_rng(11); L = int(.018 * SR)
for t0, c, cps in TICKS:
    for k in range(c):
        i = int((t0 + k / cps) * SR); x = np.diff(rng.standard_normal(L), prepend=0) * np.exp(-np.arange(L) / SR * 260); s[i:i + L] += (x * .03 * (.8 + .4 * rng.random()))[:, None]
s[-int(.12 * SR):] *= np.linspace(1, 0, int(.12 * SR))[:, None]
w = wave.open(f'{W}/mix_raw.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip((v + s) * .8, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
T = 'I=-14:TP=-1.5:LRA=11'; m = json.loads(re.search(r'\{[\s\S]*?\}', ff(['-i', f'{W}/mix_raw.wav', '-af', f'loudnorm={T}:print_format=json', '-f', 'null', '-'])).group(0))
ff(['-y', '-i', f'{W}/mix_raw.wav', '-af', f'loudnorm={T}:measured_I={m["input_i"]}:measured_TP={m["input_tp"]}:measured_LRA={m["input_lra"]}:measured_thresh={m["input_thresh"]}:offset={m["target_offset"]}:linear=true,aresample=48000', '-c:a', 'pcm_s24le', f'{W}/mix.wav'])
print(ff(['-i', f'{W}/mix.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'])[-420:])
act = np.abs(v[:, 0]) > .02; print('voice rms', 20 * np.log10(np.sqrt((v[act] ** 2).mean())))
for a, b in ((1.9, 2.3), (32, 33.2), (38, 39), (62.8, 63.4)): q = slice(int(a * SR), int(b * SR)); print(a, 'voice', round(20 * np.log10(np.sqrt((v[q] ** 2).mean()) + 1e-6), 1), 'sfx', round(20 * np.log10(np.sqrt((s[q] ** 2).mean()) + 1e-6), 1))
