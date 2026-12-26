# The cut of IMG_0401 + IMG_0408 ("how do my eyes stay locked into the camera?"). Everything downstream is a pure function of the output frame index (30 fps).
import os
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
HERE = os.path.dirname(os.path.abspath(__file__))
def SRC(clip): return f'{HERE}/work/src/{clip}.mov'       # Apple's own HDR->SDR export (avconvert), no other colour work
def RAW(clip): return os.path.expanduser(f'~/Downloads/IMG_{clip}.MOV')
FPS, OW, OH = 30, 1080, 1920
CUTS = [
    ('hook',   '0401', 0.25, 5.52),    # A lot of people ask me how do my eyes stay locked into the camera when I'm talking about something in my field.
    ('show',   '0401', 5.82, 8.42),    # Let me show you exactly how I do it with the help of AI.
    ('claude', '0408', 2.00, 6.62),    # I'm in my Claude, and I'm currently using Opus 5.6 model, like medium.
    ('script', '0408', 6.92, 10.68),   # And usually what we do is ask Claude to generate a script for us.
    ('script', '0408', 11.12, 14.56),  # And this is a script that is generated, it looks good to me.
    ('ask',    '0408', 14.56, 15.64),  # And what I do after this
    ('ask',    '0408', 15.88, 21.54),  # is that I tell Claude, can you turn my script into a presentation that helps me memorize it.
    ('rules',  '0408', 22.04, 24.45),  # I asked it to create a white background,
    ('rules',  '0408', 24.70, 25.18),  # black text,
    ('rules',  '0408', 25.42, 26.32),  # put colourful images.
    ('deck',   '0408', 26.95, 31.00),  # And what it does for me is that it creates a presentation something
    ('deck',   '0408', 31.42, 31.70),  # like this.
    ('pics',   '0408', 32.16, 34.54),  # And this is very helpful for me because
    ('pics',   '0408', 34.74, 37.30),  # I believe that pictures speak louder than words.
    ('see',    '0408', 39.62, 43.32),  # I can basically just see the pictures and start speaking about it.
    ('present','0408', 43.74, 46.20),  # So what I do next is that I click on present
    ('present','0408', 46.60, 47.74),  # from current slide.
    ('cam',    '0408', 52.93, 58.64),  # And this is where I put my camera, and just behind this, you'll see the whole presentation.
    ('next',   '0408', 59.33, 60.78),  # So I can click on next,
    ('next',   '0408', 61.03, 64.26),  # you'll see that the own computer in cloud shows
    ('next',   '0408', 64.68, 66.94),  # something visually that's present here.
    ('goes',   '0408', 69.47, 73.08),  # So this is where the camera goes, and this is where
    ('goes',   '0408', 73.50, 75.14),  # I can see and speak.
    ('lots',   '0408', 75.80, 77.92),  # So there are a lot of slides,
    ('lots',   '0408', 78.12, 80.84),  # and it's very easy to speak on it.
    ('cta',    '0408', 81.40, 87.80),  # So let me know in the comments below, what do you think of this idea? Do you use something else, or is this much better?
]
SEGS, _f = [], 0
for sec, clip, a, b in CUTS:
    n = round((b - a) * FPS); SEGS.append((sec, clip, a, n, _f)); _f += n
N = _f; DUR = N / FPS
if __name__ == '__main__':
    for s in SEGS: print(s[0], s[1], f'{s[2]:.2f}', s[3], f'out {s[4]/FPS:.2f}')
    print('N', N, 'DUR', round(DUR, 2))
