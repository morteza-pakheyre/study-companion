(() => {
if (window.__vsc) return; window.__vsc = true;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const $ = (s, root = document) => root.querySelector(s);
const SEG = 'transcript-segment-view-model, ytd-transcript-segment-renderer';
const isYT = location.hostname === 'www.youtube.com';
let videoEl, host, box, status, toggle, ytButton;

// Button inside YouTube's own player bar
function addYtButton() {
  const bar = $('#movie_player .ytp-right-controls');
  if (!bar || ytButton?.isConnected) return;
  ytButton = document.createElement('button');
  ytButton.className = 'ytp-button';
  ytButton.title = 'Video Study Companion';
  ytButton.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;vertical-align:top';
  const img = document.createElement('img');
  img.src = chrome.runtime.getURL('icon128.png'); img.alt = '';
  img.style.cssText = 'width:24px;height:24px';
  ytButton.appendChild(img);
  ytButton.onclick = () => { videoEl = $('video.html5-main-video'); if (!host) build(); update(); toggle(); };
  bar.prepend(ytButton);
}
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.type !== 'panel' || window !== top) return;
  videoEl ||= $('video');
  if (videoEl) { if (!host) build(); update(); toggle(); }
  reply(!!videoEl);
});

if (document.contentType === 'application/pdf') {
  if (window !== top) return;
  const root = document.createElement('div').attachShadow({ mode: 'closed' });
  root.innerHTML = `<style>img{position:fixed;width:40px;height:40px;opacity:.5;cursor:grab;z-index:2147483646;touch-action:none}img:hover{opacity:1}</style>
  <img alt="PDF" draggable="false" src="${chrome.runtime.getURL('icon128.png')}">`;
  const dot = root.querySelector('img');
  let x = 16, y = innerHeight - 60, down, moved;
  const place = () => {
    x = Math.max(4, Math.min(x, innerWidth - 44)); y = Math.max(4, Math.min(y, innerHeight - 44));
    dot.style.left = x + 'px'; dot.style.top = y + 'px';
  };
  dot.onpointerdown = e => { dot.setPointerCapture(e.pointerId); down = [e.clientX, e.clientY, e.clientX - x, e.clientY - y]; moved = false; };
  dot.onpointermove = e => {
    if (!down) return;
    if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) moved = true;
    if (moved) { x = e.clientX - down[2]; y = e.clientY - down[3]; place(); }
  };
  dot.onpointerup = () => { down = null; if (!moved) chrome.runtime.sendMessage({ type: 'card', page: 'pdf.html?src=' + encodeURIComponent(location.href) }); };
  addEventListener('resize', place);
  place();
  document.documentElement.appendChild(root.host);
  return;
}

function build() {
  host = document.createElement('div');
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `<style>
  :host{all:initial}
  #dot{position:fixed;width:38px;height:38px;border-radius:50%;opacity:.45;cursor:grab;z-index:2147483647;touch-action:none;transition:opacity .2s}
  #dot:hover{opacity:1}
  #box{position:fixed;z-index:2147483647;width:270px;max-height:80vh;overflow:auto;box-sizing:border-box;padding:8px 16px 16px;border-radius:26px;color:#fff;font:16px/1.6 ${VSC.font};${VSC.glass}opacity:0;transform:translateY(8px) scale(.96);visibility:hidden;transition:opacity .25s,transform .25s cubic-bezier(.2,.8,.2,1),visibility .25s}
  #box.open{opacity:1;transform:none;visibility:visible}
  ${VSC.controls}
  </style>
  <img id="dot" tabindex="0" role="button" alt="باز کردن پنل ویدیو" draggable="false" src="${chrome.runtime.getURL('icon128.png')}">
  <div id="box" data-dir dir="rtl">
  <label>کدوم AI؟<select id="yc-ai"><option value="chatgpt">ChatGPT</option><option value="gemini">Gemini</option><option value="claude">Claude</option><option value="deepseek">DeepSeek</option><option value="grok">Grok</option><option value="perplexity">Perplexity</option></select></label>
  <label>چیکار کنم؟<select id="yc-mode"><option value="auto">خودت تشخیص بده</option><option value="study">درس و امتحان</option><option value="learn">یاد گرفتن آزاد</option><option value="fun">سرگرمی</option><option value="do">قدم‌به‌قدم انجامش بدیم</option><option value="worth">می‌ارزه ببینمش؟</option></select></label>
  <label><input type="checkbox" id="yc-frames" checked> تصویرا هم</label>
  <label><input type="checkbox" id="yc-comments" checked> کامنتا هم (یوتیوب)</label>
  <button id="yc-go">جمعش کن</button><button id="yc-send" hidden>بفرست</button>
  <div id="yc-status" role="status"></div></div>`;
  box = $('#box', root);
  status = t => $('#yc-status', box).textContent = VSC.tr(t);
  VSC.watch(root);
  const dot = $('#dot', root), ai = $('#yc-ai', box);
  let pos = { x: 16, y: innerHeight - 70 }, start, moved;
  const place = () => {
    if (isYT) {
      const r = ytButton?.getBoundingClientRect();
      dot.style.display = 'none';
      box.style.left = Math.max(8, Math.min((r?.right ?? innerWidth) - 270, innerWidth - 280)) + 'px';
      box.style.top = Math.max(8, (r?.top ?? innerHeight) - box.offsetHeight - 14) + 'px';
      return;
    }
    pos.x = Math.max(4, Math.min(pos.x, innerWidth - 44));
    pos.y = Math.max(4, Math.min(pos.y, innerHeight - 44));
    dot.style.left = pos.x + 'px'; dot.style.top = pos.y + 'px';
    const left = pos.x + 300 < innerWidth ? pos.x + 48 : Math.max(4, pos.x - 258);
    box.style.left = left + 'px';
    box.style.top = Math.max(4, Math.min(pos.y - 120, innerHeight - box.offsetHeight - 8)) + 'px';
    box.style.transformOrigin = left > pos.x ? 'left center' : 'right center';
  };
  chrome.storage.local.get(['pos', 'ai']).then(d => { if (d.pos) pos = d.pos; if (d.ai) ai.value = d.ai; place(); });
  ai.onchange = () => chrome.storage.local.set({ ai: ai.value });
  dot.onpointerdown = e => { dot.setPointerCapture(e.pointerId); start = { x: e.clientX - pos.x, y: e.clientY - pos.y, cx: e.clientX, cy: e.clientY }; moved = false; };
  dot.onpointermove = e => {
    if (!start) return;
    if (Math.hypot(e.clientX - start.cx, e.clientY - start.cy) > 5) moved = true;
    if (moved) { pos = { x: e.clientX - start.x, y: e.clientY - start.y }; place(); }
  };
  toggle = () => { place(); box.classList.toggle('open'); };
  dot.onpointerup = () => { start = null; moved ? chrome.storage.local.set({ pos }) : toggle(); };
  dot.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } };
  addEventListener('resize', place);
  $('#yc-go', box).onclick = collect;
  $('#yc-send', box).onclick = () => {
    if (!job || job.url !== location.href) return status('ویدیو عوض شده، دوباره «جمعش کن» رو بزن.');
    const mode = $('#yc-mode', box).value;
    job.prompt = buildPrompt(mode, 'video') + (VSC.answer === 'en' ? '\n\nIMPORTANT: write your whole answer in English.' : '');
    chrome.runtime.sendMessage({ type: 'open', ai: ai.value, job });
    status('اونجا یه نگاه بنداز و Enter بزن.');
  };
  document.documentElement.appendChild(host);
}

// Show the icon only for a real video (not tiny previews or muted looping backgrounds)
const real = v => v.offsetWidth > 240 && v.offsetHeight > 130 && !(v.muted && (v.loop || v.duration < 30));
function update() {
  if (ytButton) ytButton.style.display = document.fullscreenElement ? 'none' : 'inline-flex';
  if (!videoEl?.isConnected) videoEl = null;
  if (host) host.style.display = videoEl && !document.fullscreenElement ? '' : 'none';
}
function found(v) {
  if (!real(v)) return;
  videoEl = v;
  if (!host && !isYT) build();
  update();
}
document.addEventListener('playing', e => e.target instanceof HTMLVideoElement && found(e.target), true);
document.addEventListener('fullscreenchange', update);
document.querySelectorAll('video').forEach(v => !v.paused && found(v));
setInterval(() => { if (isYT && location.pathname === '/watch') addYtButton(); if (isYT && location.pathname !== '/watch') box?.classList.remove('open'); if (host) update(); }, 1000);

// Non-YouTube sites: use the video's own subtitle track if it has one
async function trackLines() {
  const track = [...videoEl.textTracks].find(t => ['subtitles', 'captions'].includes(t.kind));
  if (!track) return [];
  const mode = track.mode;
  if (mode === 'disabled') { track.mode = 'hidden'; await sleep(2000); }
  const lines = [...(track.cues || [])].map(c => ({ t: c.startTime, time: stamp(c.startTime), text: (c.text || '').replace(/<[^>]+>/g, '') }));
  track.mode = mode;
  return lines;
}

async function collect(e) {
  const btn = e.target, send = $('#yc-send', box);
  btn.disabled = true; send.hidden = true; job = null;
  try {
    if (isYT && $('.ad-showing')) return status('بذار تبلیغ تموم شه، بعد دوباره بزن.');
    const url = location.href;
    const title = (isYT && $('ytd-watch-metadata h1')?.innerText) || document.title;
    status('دارم زیرنویس رو می‌خونم…');
    const lines = isYT ? await getTranscript() : await trackLines();
    const duration = videoEl.duration || 0;
    const description = isYT ? $('#description-inline-expander')?.innerText.slice(0, 8000) || '' : document.body.innerText.slice(0, 6000);
    const date = isYT ? $('ytd-watch-info-text')?.innerText || '' : '';
    const frames = $('#yc-frames', box).checked && isFinite(duration) ? await getFrames(lines) : { sheets: [], count: 0 };
    let comments = '';
    if (isYT && $('#yc-comments', box).checked) { status('دارم کامنتا رو می‌خونم…'); comments = await getComments(); }
    if (location.href !== url) return status('ویدیو عوض شد، دوباره بزن.');
    const last = lines.at(-1)?.t || 0;
    const report = [
      lines.length ? `زیرنویس: تا ${stamp(last)} از ${stamp(duration)}` : '⚠️ زیرنویس پیدا نکردم',
      lines.length && last < duration * 0.85 ? '⚠️ شاید زیرنویس کامل نباشه' : '',
      frames.count ? `تصویر: ${frames.count} تا` : '⚠️ تصویر ندارم',
      `کامنت: ${comments ? comments.split('\n- ').length : 0} تا`
    ].filter(Boolean).join('\n');
    const data = `<video_data>\nTitle: ${title}\nURL: ${url}\nPublished: ${date}\n${report}\n\n## Page description\n${description}\n\n## Transcript\n${lines.map(l => `[${l.time}] ${l.text}`).join('\n') || '(not available)'}\n\n## Comments\n${comments}\n</video_data>`;
    job = { data, frames: frames.sheets, url };
    status(report);
    send.hidden = false;
  } catch (err) {
    status('یه خطایی شد: ' + err.message + '\nصفحه رو رفرش کن و دوباره بزن.');
  } finally {
    btn.disabled = false;
  }
}

async function getTranscript() {
  $('ytd-text-inline-expander #expand')?.click();
  await sleep(600);
  if (!$(SEG)) $('ytd-video-description-transcript-section-renderer button')?.click();
  for (let i = 0; i < 30 && !$(SEG); i++) await sleep(500);
  await sleep(800);
  const seen = new Map();
  const read = () => document.querySelectorAll(SEG).forEach(el => {
    const time = el.innerText.match(/\d+(:\d\d)+/)?.[0];
    if (!time) return;
    let text = $('.segment-text, span.yt-core-attributed-string, span[role="text"]', el)?.innerText;
    if (!text) text = el.innerText.replace(time, '').replace(/\n+/g, ' ');
    seen.set(`${time}|${text.trim()}`, { t: secs(time), time, text: text.trim() });
  });
  // scroll the list until nothing new appears, so lazily rendered lines are kept
  let scroller = $(SEG)?.parentElement;
  while (scroller && scroller.scrollHeight <= scroller.clientHeight + 5) scroller = scroller.parentElement;
  read();
  if (scroller && scroller !== document.documentElement && scroller !== document.body) {
    scroller.scrollTop = 0;
    for (let i = 0, still = 0; i < 600 && still < 4; i++) {
      const size = seen.size, top = scroller.scrollTop;
      scroller.scrollTop += scroller.clientHeight * 0.8;
      await sleep(250);
      read();
      still = seen.size === size && scroller.scrollTop === top ? still + 1 : 0;
    }
  }
  return [...seen.values()].sort((a, b) => a.t - b.t);
}

const secs = s => s.split(':').reduce((a, n) => a * 60 + +n, 0);

async function getComments() {
  const y = scrollY;
  const sel = 'ytd-comment-thread-renderer #content-text';
  for (let i = 0; i < 12 && document.querySelectorAll(sel).length < 40; i++) {
    const area = $('ytd-comments');
    area?.scrollIntoView(false);
    window.scrollBy(0, 800);
    await sleep(700);
  }
  const list = [...document.querySelectorAll(sel)].slice(0, 40).map(e => '- ' + e.innerText.trim());
  window.scrollTo(0, y);
  return list.join('\n');
}

const stamp = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// Which moments need a picture: phrases pointing at the screen, silent gaps, plus even coverage.
const CUE = /\b(here|this|click|see|look|select|type|screen|button|menu|shown|chart|code)\b|اینجا|کلیک|ببین|می‌بین|صفحه|دکمه|منو|انتخاب|نمودار|کد/i;
function pickTimes(lines, duration) {
  const cues = [];
  lines.forEach((l, i) => {
    if (CUE.test(l.text)) cues.push(l.t + 2);
    const next = lines[i + 1];
    if (next && next.t - l.t > 12) cues.push((l.t + next.t) / 2);
  });
  const picked = [];
  const add = t => { if (t < duration && picked.every(p => Math.abs(p - t) > 8)) picked.push(t); };
  for (let i = 0; i < (lines.length ? 8 : 24); i++) add(duration * (i + 0.5) / (lines.length ? 8 : 24));
  const spaced = cues.filter((t, i) => !i || t - cues[i - 1] > 8);
  const step = Math.max(1, spaced.length / 24);
  for (let i = 0; i < spaced.length; i += step) add(spaced[Math.floor(i)]);
  return picked.sort((a, b) => a - b);
}

async function getFrames(lines) {
  const v = videoEl;
  if (!v || !isFinite(v.duration) || $('.ad-showing')) return { sheets: [], count: 0, height: 0 };
  const before = v.currentTime, wasPaused = v.paused, sheets = [];
  v.pause();
  const low = Math.min(v.videoWidth, v.videoHeight) < 720;
  if (low && isYT) { window.postMessage({ ycQuality: 'raise' }, location.origin); await sleep(2500); }
  const times = pickTimes(lines, v.duration);
  const W = 768, H = Math.round(W * v.videoHeight / v.videoWidth) || 432;
  let canvas, ctx, height = 0;
  for (let i = 0; i < times.length; i++) {
    if (i % 4 === 0) {
      canvas = Object.assign(document.createElement('canvas'), { width: W * 2, height: H * 2 });
      ctx = canvas.getContext('2d');
    }
    status(`گرفتن تصویر ${i + 1} از ${times.length}`);
    await new Promise(done => {
      v.addEventListener('seeked', done, { once: true });
      setTimeout(done, 6000);
      v.currentTime = times[i];
    });
    await sleep(600);
    height = Math.min(v.videoWidth, v.videoHeight);
    const x = (i % 2) * W, y = Math.floor(i % 4 / 2) * H;
    ctx.drawImage(v, x, y, W, H);
    ctx.fillStyle = '#000'; ctx.fillRect(x, y, 90, 30);
    ctx.fillStyle = '#fff'; ctx.font = '22px sans-serif'; ctx.fillText(stamp(times[i]), x + 8, y + 22);
    if (i % 4 === 3 || i === times.length - 1) {
      try { sheets.push(canvas.toDataURL('image/jpeg', 0.75)); } catch { break; } // site blocks reading frames
    }
  }
  if (low && isYT) window.postMessage({ ycQuality: 'restore' }, location.origin);
  v.currentTime = before;
  if (!wasPaused) v.play();
  return { sheets, count: sheets.length ? times.length : 0, height };
}

let job;
})();
