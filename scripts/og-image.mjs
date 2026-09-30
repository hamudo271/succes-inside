/**
 * 사이트 공통 공유 이미지(public/og.jpg, 1200×630)를 만든다.
 * 홈·인터뷰·교육과정·칼럼 목록·소개·신청이 같이 쓴다. 칼럼 글은 따로 자동 생성된다.
 *
 *   node scripts/og-image.mjs
 *
 * 숫자는 app/interviews/data.ts의 CHANNEL에서 읽는다. 숫자가 바뀌면 다시 돌리고,
 * lib/seo.ts의 OG_IMAGE 버전(?v=)을 올린다 — 카카오톡·페이스북이 옛 그림을 붙들고 있지 않게.
 *
 * 로컬 Chrome을 띄워 HTML을 찍는다. 경로가 다르면 CHROME 환경변수로 준다.
 */
import { spawn } from 'node:child_process';
import { readFile, writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { CHANNEL, interviews } from '../app/interviews/data.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const W = 1200, H = 630;

/** 헤드라인 — 줄마다 한 요소. 강조는 { o: '…' } */
const HEADLINE = [
  ['전국의 사장님들의 노하우를'],
  [{ o: '성공인사이드' }, '에서'],
  ['확인 가능합니다.'],
];
const SUB = '성공한 결과가 아니라 결정의 이유를 남기는 인터뷰 미디어.';
const STATS = [
  { k: '인터뷰', v: String(CHANNEL.interviews) },
  { k: '총 조회수 · 숏폼 포함', v: CHANNEL.channelViewsText },
  { k: '구독자', v: CHANNEL.subscribers },
];

/** 오른쪽 배경 — 조회수 순 12편의 실제 썸네일. 기록이 쌓여 있다는 걸 증거로 깐다. */
const THUMBS = [...interviews].sort((a, b) => b.views - a.views).slice(0, 12).map(i => i.id);

const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const line = parts => parts.map(p => (typeof p === 'string' ? esc(p) : `<em>${esc(p.o)}</em>`)).join('');

const logo = (await readFile(join(ROOT, 'public', 'logo.svg'), 'utf8')).replace(/<\?xml[^>]*>/, '');

const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:${W}px;height:${H}px;overflow:hidden;background:#0f0f0e}
  body{font-family:'Pretendard Variable',Pretendard,sans-serif;color:#f2f0ed;position:relative;-webkit-font-smoothing:antialiased}
  .wall{position:absolute;left:500px;top:-170px;width:960px;display:grid;grid-template-columns:repeat(3,1fr);gap:18px;
        transform:rotate(-9deg);transform-origin:top left}
  .wall div{aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#1a1918}
  .wall img{width:100%;height:100%;object-fit:cover;display:block;filter:brightness(.42) saturate(.7)}
  /* 글이 올라가는 왼쪽은 거의 검게, 오른쪽으로 갈수록 썸네일이 비친다 */
  .scrim{position:absolute;inset:0;background:
    linear-gradient(90deg,#0f0f0e 0%,#0f0f0e 48%,rgba(15,15,14,.9) 58%,rgba(15,15,14,.55) 76%,rgba(15,15,14,.38) 100%),
    linear-gradient(0deg,rgba(15,15,14,.7) 0%,rgba(15,15,14,0) 30%)}
  .in{position:absolute;inset:0;padding:58px 70px 54px;display:flex;flex-direction:column}
  .logo{width:96px;height:auto;display:block}
  h1{margin-top:44px;font-size:54px;font-weight:800;line-height:1.3;letter-spacing:-1.9px;word-break:keep-all}
  h1 span{display:table;white-space:nowrap}
  h1 em{font-style:normal;color:#ff6b2c}
  p{margin-top:22px;font-size:20px;font-weight:500;line-height:1.6;color:#c9c5bf;letter-spacing:-.3px}
  dl{margin-top:auto;display:flex;gap:46px}
  dl div{display:flex;flex-direction:column-reverse;gap:6px}
  dt{font-size:15px;font-weight:500;color:#918d86}
  dd{font-size:34px;font-weight:800;letter-spacing:-1px;font-variant-numeric:tabular-nums}
  .url{position:absolute;right:70px;bottom:58px;font-size:19px;font-weight:700;color:#ff9560;letter-spacing:-.2px}
</style></head><body>
  <div class="wall">${THUMBS.map(id => `<div><img src="https://i.ytimg.com/vi/${id}/hq720.jpg" onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${id}/hqdefault.jpg'"></div>`).join('')}</div>
  <div class="scrim"></div>
  <div class="in">
    <div class="logo">${logo.replace('<svg', '<svg class="logo"')}</div>
    <h1>${HEADLINE.map(l => `<span>${line(l)}</span>`).join('')}</h1>
    <p>${esc(SUB)}</p>
    <dl>${STATS.map(s => `<div><dt>${esc(s.k)}</dt><dd>${esc(s.v)}</dd></div>`).join('')}</dl>
  </div>
  <div class="url">successinside.kr</div>
</body></html>`;

/* ── 찍기 ── */
const dir = await mkdtemp(join(tmpdir(), 'og-'));
const page = join(dir, 'og.html');
await writeFile(page, html);

const sleep = ms => new Promise(r => setTimeout(r, ms));
const port = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, '--no-first-run',
  '--hide-scrollbars', `--user-data-dir=${join(dir, 'profile')}`, `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
try {
  let ws;
  for (let i = 0; i < 80 && !ws; i++) {
    try { ws = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page')?.webSocketDebuggerUrl; } catch {}
    if (!ws) await sleep(250);
  }
  if (!ws) throw new Error('Chrome에 붙지 못했습니다 — CHROME 경로를 확인하세요.');
  const sock = new WebSocket(ws);
  await new Promise(r => sock.addEventListener('open', r));
  let id = 0; const pend = new Map();
  sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result ?? {}); pend.delete(m.id); } });
  const send = (method, params = {}) => new Promise(r => { const n = ++id; pend.set(n, r); sock.send(JSON.stringify({ id: n, method, params })); });
  const ev = async x => (await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result?.value;

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: false });
  await send('Page.navigate', { url: `file://${page}` });
  // 글꼴과 썸네일이 다 들어올 때까지
  const ready = await ev(`(async () => {
    for (let i = 0; i < 100; i++) {
      await document.fonts.ready;
      const imgs = [...document.images];
      if (imgs.length && imgs.every(im => im.complete && im.naturalWidth > 0)) break;
      await new Promise(r => setTimeout(r, 150));
    }
    const h1 = document.querySelector('h1').getBoundingClientRect();
    return JSON.stringify({
      imgs: [...document.images].filter(im => im.naturalWidth > 0).length,
      font: document.fonts.check('800 54px "Pretendard Variable"'),
      headlineRight: Math.round(Math.max(...[...document.querySelectorAll('h1 span')].map(s => s.getBoundingClientRect().right))),
      headlineBottom: Math.round(h1.bottom),
    });
  })()`);
  await sleep(300);
  const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: W, height: H, scale: 1 } });
  sock.close();

  const out = join(ROOT, 'public', 'og.jpg');
  const buf = await sharp(Buffer.from(shot.data, 'base64')).resize(W, H).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  await writeFile(out, buf);
  console.log(`og.jpg ${W}×${H} ${(buf.length / 1024).toFixed(0)}KB`, ready);
} finally {
  chrome.kill();
}
