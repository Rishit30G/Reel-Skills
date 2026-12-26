"""Voice-first mix: the last sound step for every video where someone talks. Rules in CLAUDE.md, "Sound".

    sys.path.insert(0, f'{ROOT}/audio'); import voice_mix
    voice_mix.finish(voice, sfx, 'work/mix.wav')      # two float arrays (samples, 2) at 48 kHz, BEFORE they are added together

or from the shell:  python audio/voice_mix.py voice.wav sfx.wav mix.wav

1. cleans the voice (rumble, light hiss, harsh S, uneven words)   2. sets -14 LUFS on the voice ALONE
3. holds the summed effects under it   4. checks the result and stops the render if the effects are still too loud.
Also saves <out>_voice.wav and <out>_sfx.wav, the two stems at their final level.
"""
import json, os, re, subprocess, sys, tempfile
import numpy as np

GAP = 14      # dB the loudest effects stay under the normal speaking level. Effects still too loud? Raise this.
MIN_GAP = 12  # the check fails below this
LUFS, PEAK = -14.0, -1.5
SR, HOP, WIN = 48000, 480, 2400    # levels are read in 50 ms windows, every 10 ms
CLEAN = ('highpass=f=80,afftdn=nr=12:nf=-50:tn=1,'                                             # rumble, light hiss
         'acompressor=threshold=-26dB:ratio=2.5:attack=8:release=140:knee=6,'                  # quiet words come up
         'equalizer=f=3000:t=q:w=1:g=1.5,deesser=i=0.25')                                      # a little clarity, softer S

def _ff(a, stdin=None):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *a], input=stdin, capture_output=True)
    if r.returncode: raise SystemExit(r.stderr.decode()[-1500:])
    return r
RAW = ['-f', 'f32le', '-ac', '2', '-ar', str(SR)]
def load(f): return np.frombuffer(_ff(['-v', 'error', '-i', f, *RAW, '-']).stdout, np.float32).reshape(-1, 2).copy()
def fx(x, chain):
    y = np.frombuffer(_ff(['-v', 'error', *RAW, '-i', '-', '-af', chain, *RAW, '-'], x.astype(np.float32).tobytes()).stdout, np.float32).reshape(-1, 2)
    return np.pad(y, ((0, max(0, len(x) - len(y))), (0, 0)))[:len(x)].copy()
def save(f, x): _ff(['-y', '-v', 'error', *RAW, '-i', '-', '-c:a', 'pcm_s24le', f], x.astype(np.float32).tobytes())
def loudness(x):
    e = _ff([*RAW, '-i', '-', '-af', 'ebur128=peak=true', '-f', 'null', '-'], x.astype(np.float32).tobytes()).stderr.decode().split('Summary:')[-1]
    return float(re.search(r'I:\s+(-?[\d.]+) LUFS', e)[1]), float(re.search(r'Peak:\s+(-?[\d.]+|-inf)', e)[1])

def align(ref, y):
    """the filters delay the voice by some ms: find it and take it back out, or the lips drift"""
    m = 2 ** int(np.ceil(np.log2(2 * len(ref)))); k = int(np.fft.irfft(np.fft.rfft(y[:, 0], m) * np.conj(np.fft.rfft(ref[:, 0], m)), m).argmax())
    k -= m if k > m // 2 else 0
    if abs(k) > SR // 5: raise SystemExit(f'VOICE MIX FAILED: cleaned voice is {k / 48:.0f} ms off the original')
    return np.pad(y, ((max(0, -k), max(0, k)), (0, 0)))[max(0, k):][:len(ref)]

def levels(x):
    """level in dB, roughly as the ear weighs it (less bass, more presence), one value per 10 ms"""
    f = np.fft.rfftfreq(len(x), 1 / SR); a, b = (f / 60) ** 2, (f / 1500) ** 2; w = a / (1 + a) * 10 ** (.2 * b / (1 + b))
    p = sum(np.fft.irfft(np.fft.rfft(x[:, c]) * w, len(x)) ** 2 for c in (0, 1)) / 2
    c = np.concatenate([[0], np.cumsum(np.pad(p, (WIN // 2, WIN)))]); i = np.arange(0, len(x), HOP)
    return 10 * np.log10(np.maximum(c[i + WIN] - c[i], 0) / WIN + 1e-10)
def speaking(lv): return float(np.median(lv[lv > np.percentile(lv, 99) - 25]))                 # normal speaking level, pauses ignored

def quiet_pauses(raw, v):
    """between words the room sinks by up to 14 dB, judged on the untouched recording against its own speaking level"""
    l = levels(raw); d = speaking(l) - l; g = -np.clip((d - 20) * 1.4, 0, 14)
    k = 8; p = np.pad(g, k, mode='edge'); g = np.max([p[i:i + len(g)] for i in range(2 * k + 1)], 0)   # opens 80 ms before a word, closes 80 ms after
    p = np.pad(g, k, mode='edge'); g = np.convolve(p, np.ones(2 * k + 1) / (2 * k + 1), 'valid')
    return v * 10 ** (np.interp(np.arange(len(v)), np.arange(len(g)) * HOP, g) / 20)[:, None]

def hold_under(voice, sfx):
    lv, ls = levels(voice), levels(sfx); ref = speaking(lv); on = ls > ref - 45
    if not on.any(): return sfx
    g = np.minimum(0, ref - GAP - ls)                                                          # how far each moment must come down
    k = 12; p = np.pad(g, k, mode='edge'); g = np.min([p[i:i + len(g)] for i in range(2 * k + 1)], 0)   # held 120 ms either side ...
    p = np.pad(g, k // 2, mode='edge'); g = np.convolve(p, np.ones(k + 1) / (k + 1), 'valid')           # ... and eased, so nothing clicks
    return sfx * 10 ** (np.interp(np.arange(len(sfx)), np.arange(len(g)) * HOP, g) / 20)[:, None]

def report(voice, sfx):
    lv, ls = levels(voice), levels(sfx); d = ls - speaking(lv); i = int(d.argmax())
    return {'gap_db': round(float(-d.max()), 1), 'worst_at_s': round(i * HOP / SR, 2)}

def finish(voice, sfx, out):
    n = max(len(voice), len(sfx)); voice, sfx = (np.pad(x, ((0, n - len(x)), (0, 0))) for x in (voice, sfx))
    before = report(voice, sfx)
    v = fx(voice * 10 ** ((-20 - loudness(voice)[0]) / 20), CLEAN)
    v = quiet_pauses(voice, align(voice, v))
    lim = f'aresample=192000,alimiter=limit={10 ** ((PEAK - .3) / 20):.4f}:level=0:attack=3:release=60:latency=1,aresample={SR}'
    for _ in range(3): v = fx(v * 10 ** ((LUFS - loudness(v)[0]) / 20), lim)                   # -14 LUFS on the voice alone
    v = align(voice, v)
    s = hold_under(v, sfx * 10 ** ((speaking(levels(v)) - speaking(levels(voice))) / 20))      # keeps the balance set by hand, minus the excess
    mix = fx(v + s, lim); I, tp = loudness(mix); after = report(v, s)
    save(out, mix); base = os.path.splitext(out)[0]; save(base + '_voice.wav', v); save(base + '_sfx.wav', s)
    r = {'voice_lufs': loudness(v)[0], 'mix_lufs': I, 'true_peak': tp, 'effects_under_voice_before': before, 'effects_under_voice': after}
    print('voice mix', json.dumps(r))
    bad = [m for ok, m in ((after['gap_db'] >= MIN_GAP, f'effects only {after["gap_db"]} dB under the voice at {after["worst_at_s"]} s (need {MIN_GAP})'),
                           (abs(I - LUFS) <= .7, f'loudness {I} LUFS'), (tp <= -1, f'true peak {tp} dBFS')) if not ok]
    if bad: raise SystemExit('VOICE MIX FAILED: ' + '; '.join(bad))
    return r

if __name__ == '__main__': finish(load(sys.argv[1]), load(sys.argv[2]), sys.argv[3])
