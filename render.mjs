// node render.mjs              full render -> out/claude-motion-reel.mp4 (H.264 yuv420p CRF 16 + score)
// node render.mjs --contact    one frame per beat -> out/contact.png
// node render.mjs --at 1.2,3.4 single frames -> out/probe-<t>.png
// Per-film options (defaults keep the root film unchanged):
//   --film <dir>  --size 1080x1920  --dur 30  --query f=v  --out-dir films/x/out
//   --audio <wav>  use this mastered track, skip the root score pipeline
//   --fps 30  frame rate (default 60)   --pipe  encode while rendering, no PNGs on disk
//   --grid <beats.json>  beat grid for --contact / --beats (default: root beats.json)   --cols 10
import http from 'node:http';
import { readFile, mkdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync, spawnSync, spawn } from 'node:child_process';
import { extname, join } from 'node:path';
import os from 'node:os';
import puppeteer from 'puppeteer-core';

const ROOT = new URL('.', import.meta.url).pathname;
const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const opt = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : null; };
const FPS = Number(opt('--fps') ?? 60), DUR = Number(opt('--dur') ?? 15);
const [W, H] = (opt('--size') ?? '1920x1080').split('x').map(Number);
const AUDIO = opt('--audio') ? join(process.cwd(), opt('--audio')) : null;

// 1. score -> -14 LUFS master -> measured beat grid
if (!flag('--no-audio') && !AUDIO) {
  for (const s of ['audio/score.mjs', 'audio/master.mjs', 'audio/beats.mjs']) {
    const r = spawnSync(process.execPath, [join(ROOT, s)], { stdio: 'inherit' });
    if (r.status) process.exit(r.status);
  }
}

// 2. static server (fetch() needs http, not file://)
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.otf': 'font/otf', '.css': 'text/css', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png' };
const server = http.createServer(async (req, res) => {
  try {
    const p = join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(ROOT)) throw new Error('outside root');
    res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' });
    res.end(await readFile(p));
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
// --film <dir> renders <dir>/index.html instead of the root film
const FILM = opt('--film');
const URL_ = `http://127.0.0.1:${server.address().port}/${FILM ? FILM.replace(/\/$/, '') + '/' : ''}index.html?render=1${opt('--query') ? '&' + opt('--query') : ''}`;

const CHROME = process.env.CHROME || join(os.homedir(),
  '.cache/puppeteer/chrome-headless-shell/mac_arm-138.0.7204.92/chrome-headless-shell-mac-arm64/chrome-headless-shell');
const browser = await puppeteer.launch({
  executablePath: CHROME, headless: 'shell', protocolTimeout: 60000,
  args: ['--force-color-profile=srgb', '--hide-scrollbars', '--font-render-hinting=none', '--disable-lcd-text', '--autoplay-policy=no-user-gesture-required'],
});
async function newPage() {
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => { console.error('page error:', e.message); process.exitCode = 1; });
  await page.goto(URL_, { waitUntil: 'load' });
  if (process.env.DEBUG) console.log('page loaded');
  await page.evaluate(() => window.ready);
  if (process.env.DEBUG) console.log('page ready');
  return page;
}
async function shoot(page, t, path) {
  await page.evaluate((t) => window.seek(t), t);
  await page.screenshot({ path, type: 'png', clip: { x: 0, y: 0, width: W, height: H }, optimizeForSpeed: true });
}
async function renderTimes(times, pathFor, workers = Math.min(6, Math.max(1, os.cpus().length - 2))) {
  // pages are brought up one at a time: background tabs can stall font loading
  const pages = [];
  for (let i = 0; i < Math.min(workers, times.length); i++) pages.push(await newPage());
  let next = 0, done = 0;
  const t0 = Date.now();
  await Promise.all(pages.map(async (page) => {
    while (next < times.length) {
      const i = next++;
      await shoot(page, times[i], pathFor(i));
      if (++done % 60 === 0) process.stdout.write(`\r  ${done}/${times.length} frames  ${((Date.now() - t0) / done).toFixed(0)} ms/frame`);
    }
  }));
  if (times.length >= 60) process.stdout.write('\n');
}

const OUT = opt('--out-dir') ? join(process.cwd(), opt('--out-dir')) : join(ROOT, 'out');
await mkdir(OUT, { recursive: true });
const beats = JSON.parse(await readFile(opt('--grid') ? join(process.cwd(), opt('--grid')) : join(ROOT, 'beats.json'), 'utf8'));
// contact/sheet thumbnails keep the film's aspect: 480 on the long side
const TW = W >= H ? 480 : Math.round(480 * W / H / 2) * 2, TH = W >= H ? Math.round(480 * H / W / 2) * 2 : 480;

if (flag('--contact')) {
  // one frame per beat, caught just after the hit so each move reads
  const dir = join(OUT, 'contact'); await rm(dir, { recursive: true, force: true }); await mkdir(dir);
  const off = Number(opt('--offset') ?? 0.35);
  const times = beats.beats.map((b) => Math.min(DUR - 1 / FPS, Math.max(0, b + beats.period * off)));
  const CC = Number(opt('--cols') ?? 8);
  await renderTimes(times, (i) => join(dir, `b${String(i).padStart(2, '0')}.png`));
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', '1', '-i', join(dir, 'b%02d.png'),
    '-vf', `scale=${TW}:${TH}:flags=lanczos,pad=${TW + 8}:${TH + 8}:4:4:color=0x777777,tile=${CC}x${Math.ceil(times.length / CC)}`, '-frames:v', '1', join(OUT, 'contact.png')]);
  console.log(`wrote ${join(OUT, 'contact.png')} (${CC} cols, ${times.length} beats, +${off} beat)`);
} else if (opt('--beats')) {
  // arbitrary beat positions (e.g. mid-transition) tiled into out/sheet.png
  const bs = opt('--beats').split(',').map(Number), cols = Number(opt('--cols') ?? 6);
  const dir = join(OUT, 'sheet'); await rm(dir, { recursive: true, force: true }); await mkdir(dir);
  const times = bs.map((b) => Math.min(DUR - 1 / FPS, Math.max(0, beats.beats[0] + b * beats.period)));
  await renderTimes(times, (i) => join(dir, `s${String(i).padStart(2, '0')}.png`));
  const rows = Math.ceil(bs.length / cols);
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', '1', '-i', join(dir, 's%02d.png'),
    '-vf', `scale=${TW * 4 / 3}:${TH * 4 / 3}:flags=lanczos,pad=${TW * 4 / 3 + 8}:${TH * 4 / 3 + 8}:4:4:color=0x777777,tile=${cols}x${rows}`, '-frames:v', '1', join(OUT, 'sheet.png')]);
  console.log(`wrote ${join(OUT, 'sheet.png')} (${bs.join(', ')})`);
} else if (opt('--at')) {
  const times = opt('--at').split(',').map(Number);
  await renderTimes(times, (i) => join(OUT, `probe-${times[i].toFixed(3)}.png`));
  console.log('wrote', times.map((t) => join(OUT, `probe-${t.toFixed(3)}.png`)).join(' '));
} else if (flag('--pipe')) {
  // each worker renders one contiguous range straight into its own x264 segment, then the segments are joined losslessly
  const N = Math.round(DUR * FPS), K = Math.min(6, Math.max(1, os.cpus().length - 2)), t0 = Date.now(); let done = 0;
  const dir = join(OUT, 'segments'); await rm(dir, { recursive: true, force: true }); await mkdir(dir, { recursive: true });
  const pages = []; for (let k = 0; k < K; k++) pages.push(await newPage());
  const segs = await Promise.all(pages.map(async (page, k) => {
    const a = Math.round(N * k / K), b = Math.round(N * (k + 1) / K), f = join(dir, `s${k}.mp4`);
    const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', 'png', '-framerate', String(FPS), '-i', '-',
      '-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int+bicubic,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-threads', '3',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', f], { stdio: ['pipe', 'inherit', 'inherit'] });
    const closed = new Promise((r, j) => ff.on('close', (c) => (c ? j(new Error('ffmpeg ' + c)) : r())));
    for (let i = a; i < b; i++) {
      await page.evaluate((t) => window.seek(t), i / FPS);
      const buf = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: W, height: H }, optimizeForSpeed: true });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if (++done % 300 === 0) console.log(`  ${done}/${N}  ${((Date.now() - t0) / done).toFixed(0)} ms/frame`);
    }
    ff.stdin.end(); await closed; return f;
  }));
  await writeFile(join(dir, 'list.txt'), segs.map((f) => `file '${f}'`).join('\n'));
  const dst = join(OUT, opt('--out') || 'film.mp4');
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', join(dir, 'list.txt'), ...(AUDIO ? ['-i', AUDIO, '-c:a', 'aac', '-b:a', '256k', '-ar', '48000'] : []),
    '-c:v', 'copy', '-t', String(DUR), '-movflags', '+faststart', dst], { stdio: 'inherit' });
  await rm(dir, { recursive: true, force: true }); console.log('wrote', dst);
} else {
  const dir = join(OUT, 'frames'); await rm(dir, { recursive: true, force: true }); await mkdir(dir);
  const N = Math.round(DUR * FPS);
  const times = [...Array(N)].map((_, i) => i / FPS);
  console.log(`rendering ${N} frames @ ${FPS}fps`);
  await renderTimes(times, (i) => join(dir, `f${String(i).padStart(4, '0')}.png`));
  const dst = join(OUT, opt('--out') || 'claude-motion-reel.mp4');
  const silent = flag('--no-audio');
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y',
    '-framerate', String(FPS), '-i', join(dir, 'f%04d.png'), ...(silent ? [] : ['-i', AUDIO || join(ROOT, 'audio/score.wav')]),
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    ...(silent ? ['-an'] : ['-c:a', 'aac', '-b:a', '320k', '-ar', '48000']), '-t', String(DUR), '-movflags', '+faststart', dst], { stdio: 'inherit' });
  console.log('wrote', dst);
}
await browser.close();
server.close();
