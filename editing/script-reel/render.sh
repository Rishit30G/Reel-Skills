#!/bin/zsh
# "Eyes locked on the camera" reel, whole pipeline. Usage: ./render.sh   (delete work/plate after any timeline edit)
set -e; cd "$(dirname "$0")"; PY=../../.venv-edit/bin/python; mkdir -p work/src
for f in 0401 0408; do
  [ -f work/src/$f.mov ] || avconvert -s ~/Downloads/IMG_$f.MOV -p PresetHighestQuality -o work/src/$f.mov --replace      # Apple's HDR->SDR, the only colour step
  [ -f work/$f.wav ] || ffmpeg -v error -y -i ~/Downloads/IMG_$f.MOV -map 0:a:0 -ac 1 -ar 16000 work/$f.wav
done
$PY extract.py
[ -f work/words_dtw.json ] || $PY dtw.py
[ -x work/gaze_bin ] || swiftc -O -o work/gaze_bin gaze.swift
[ -s work/gaze.txt ] || work/gaze_bin work/plate 0 236 1 > work/gaze.txt
[ -f work/track.json ] || $PY track.py
$PY export.py > /dev/null; $PY voice.py; $PY mix.py
cd ../..; node render.mjs --film editing/script-reel/film --size 1080x1920 --fps 30 --dur $(cd editing/script-reel && python3 -c "import timeline as T;print(T.DUR)") --pipe --audio editing/script-reel/work/mix.wav --out-dir editing/script-reel/work/out --out film.mp4
mkdir -p out; cp editing/script-reel/work/out/film.mp4 out/eyes-on-camera-reel.mp4
