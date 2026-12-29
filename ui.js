(() => {
if (window.VSC) return;
const glass = 'background:linear-gradient(145deg,rgba(255,255,255,.22),rgba(255,255,255,.06) 42%,rgba(255,255,255,.03) 62%,rgba(255,255,255,.12)),rgba(22,22,28,.32);backdrop-filter:blur(22px) saturate(210%) brightness(1.08);-webkit-backdrop-filter:blur(22px) saturate(210%) brightness(1.08);box-shadow:0 18px 50px rgba(0,0,0,.32),inset 1px 1px 1px rgba(255,255,255,.38),inset -1px -1px 1px rgba(255,255,255,.14),inset 0 0 22px rgba(255,255,255,.07);text-shadow:0 1px 2px rgba(0,0,0,.45);';
const font = "VSCNazanin,'B Nazanin','BNazanin',-apple-system,'SF Pro Text',VSCVazir,Tahoma,sans-serif";
// Shared look for the video panel, PDF panel and popup
const controls = `
*{text-align:center}
select,select::picker(select){appearance:base-select}
select{position:relative}
select::picker-icon{position:absolute;inset-inline-end:16px;margin:0;font-size:10px;opacity:.7}
select selectedcontent{width:100%;text-align:center}
select:not([type]),button,.file,input:not([type=checkbox]){border-radius:999px!important;background-image:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,.03));box-shadow:inset 0 1px 1px rgba(255,255,255,.32),inset 0 -1px 1px rgba(255,255,255,.1),0 3px 10px rgba(0,0,0,.18)}
select{display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px}
select::picker(select){margin-block:6px;padding:6px;border:0;border-radius:20px;width:anchor-size(width);color:#fff;font:inherit;${glass}background:rgba(44,44,52,.72);opacity:0;transform:translateY(-6px);transition:opacity .2s,transform .2s,display .2s allow-discrete,overlay .2s allow-discrete}
select:open::picker(select){opacity:1;transform:none}
@starting-style{select:open::picker(select){opacity:0;transform:translateY(-6px)}}
select option{display:flex;justify-content:center;padding:8px 10px;border-radius:13px;background:transparent;color:#fff;cursor:pointer;outline:0}
select option::checkmark{display:none}
select option:hover,select option:focus-visible{background:rgba(255,255,255,.14)}
select option:checked{background:rgba(123,30,58,.85)}
.file{display:block;padding:9px;border-radius:14px;background:rgba(255,255,255,.1);cursor:pointer;margin-top:4px}
.file:hover{background:rgba(255,255,255,.18)}
label{display:block;margin-top:10px;opacity:.92}
select,input:not([type=checkbox]),button{width:100%;box-sizing:border-box;margin-top:4px;padding:9px 12px;border:0;border-radius:14px;font:inherit;color:#fff;background:rgba(255,255,255,.1);outline:0;transition:background .2s,transform .12s}
button{cursor:pointer;margin-top:10px}button:hover{background:rgba(255,255,255,.18)}button:active{transform:scale(.97)}
#yc-go,#go,#yc-send,#send,.primary{background:rgba(123,30,58,.92);font-weight:bold}
:focus-visible{outline:2px solid #d9688a}
input[type=checkbox]{accent-color:#9b2c4e}[hidden]{display:none!important}
#yc-status,#status{white-space:pre-line;margin-top:8px}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}`;
const EN = [
  ['کدوم AI؟', 'Which AI?'], ['چیکار کنم؟', 'What should I do?'], ['خودت تشخیص بده', 'Auto detect'], ['درس و امتحان', 'Study for an exam'],
  ['یاد گرفتن آزاد', 'Learn for myself'], ['سرگرمی', 'Entertainment'], ['قدم‌به‌قدم انجامش بدیم', 'Do it step by step'], ['می‌ارزه ببینمش؟', 'Worth watching?'],
  ['خلاصه', 'Summary'], ['ازم امتحان بگیر', 'Quiz me'], ['تصویرا هم', 'Include frames'], ['کامنتا هم (یوتیوب)', 'Include comments (YouTube)'],
  ['جمعش کن', 'Collect'], ['بفرست', 'Send'], ['درس از PDF', 'Study a PDF'], ['فایل', 'File'], ['انتخاب فایل PDF', 'Choose a PDF'], ['صفحه‌ها (خالی = همه، مثلاً 10-25)', 'Pages (empty = all, e.g. 10-25)'],
  ['امتحان چندفایلی (همه تو یه چت)', 'Multi-file exam (one chat)'], ['این آخرین فایل امتحانه', 'This is the last exam file'], ['شروع امتحان جدید', 'Start a new exam'], ['بخونش', 'Read it'],
  ['ویدیو', 'Video'], ['‹ برگشت', '‹ Back'], ['روشن / خاموش', 'On / Off'], ['فونت iOS', 'iOS font'], ['تم تیره', 'Dark theme'], ['غیرفعال برای این سایت', 'Disable on this site'], ['فعال‌سازی برای این سایت', 'Enable on this site'], ['زبان', 'Language'], ['یه فایل', 'One file'], ['امتحان چندفایلی', 'Multi-file exam'], ['صفحه‌ها', 'Pages'], ['زبان جواب AI', 'AI answer language'], ['اول یه ویدیو پخش کن', 'Play a video first'],
  ['دارم زیرنویس رو می‌خونم…', 'Reading subtitles…'], ['دارم کامنتا رو می‌خونم…', 'Reading comments…'], ['بذار تبلیغ تموم شه، بعد دوباره بزن.', 'Wait for the ad to end, then try again.'],
  ['ویدیو عوض شد، دوباره بزن.', 'The video changed, try again.'], ['ویدیو عوض شده، دوباره «جمعش کن» رو بزن.', 'The video changed, press Collect again.'],
  ['اونجا یه نگاه بنداز و Enter بزن.', 'Check it there and press Enter.'], ['تو صفحه‌ی AI یه نگاه بنداز و Enter بزن.', 'Check the AI page and press Enter.'],
  ['⚠️ زیرنویس پیدا نکردم', '⚠️ No subtitles found'], ['⚠️ شاید زیرنویس کامل نباشه', '⚠️ Subtitles may be incomplete'], ['⚠️ تصویر ندارم', '⚠️ No frames'],
  ['زیرنویس: تا', 'Subtitles up to'], ['گرفتن تصویر', 'Capturing frame'], ['تصویر:', 'Frames:'], ['کامنت:', 'Comments:'], [' از ', ' of '],
  ['اگه چیزی نیومد: کپی متن', 'Copy text'], ['دانلود تصویرا', 'Download images'], ['بستن', 'Close'], ['کپی شد، Ctrl+V بزن', 'Copied, press Ctrl+V']
].sort((a, b) => b[0].length - a[0].length);
const VSC = window.VSC = { glass, font, controls, lang: 'en', answer: 'fa' };
chrome.storage.local.get('answer').then(d => VSC.answer = d.answer || 'fa');
chrome.storage.onChanged.addListener(c => { if (c.answer) VSC.answer = c.answer.newValue; });
VSC.tr = s => VSC.lang === 'en' ? EN.reduce((t, [f, e]) => t.split(f).join(e), s).replace(/(\d+) تا/g, '$1') : s;
VSC.translate = root => {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    if (n.parentElement?.closest('style,script,#yc-status,#status')) continue;
    n._fa ??= n.nodeValue;
    n.nodeValue = VSC.tr(n._fa);
  }
  const host = root.querySelector?.('[data-dir]');
  if (host) {
    host.dir = VSC.lang === 'en' ? 'ltr' : 'rtl';
    host.style.fontFamily = VSC.lang === 'en' ? "-apple-system,'Segoe UI',sans-serif" : ''; // Latin digits in English
  }
};
const roots = new Set();
VSC.watch = root => { roots.add(root); VSC.translate(root); };
chrome.storage.local.get('lang').then(d => { VSC.lang = d.lang || 'en'; roots.forEach(VSC.translate); });
chrome.storage.onChanged.addListener(c => { if (c.lang) { VSC.lang = c.lang.newValue; roots.forEach(VSC.translate); } });
// Loaded as bytes so that a site's font rules cannot block it
for (const [name, file] of [['VSCNazanin', 'lib/BNazanin.ttf'], ['VSCVazir', 'lib/Vazirmatn-Regular.woff2']]) {
  fetch(chrome.runtime.getURL(file)).then(r => r.arrayBuffer())
    .then(buf => new FontFace(name, buf).load()).then(f => document.fonts.add(f)).catch(() => {});
}
// Our own pages (popup, PDF panel)
if (location.protocol === 'chrome-extension:') {
  const framed = window !== top;
  const style = document.createElement('style');
  style.textContent = `html{background:${framed ? 'transparent' : 'radial-gradient(circle at 20% 0,#33395a,#121216 70%)'};min-height:100%}
  body{margin:0;padding:14px 18px;color:#fff;font:16px/1.6 ${font};text-shadow:0 1px 2px rgba(0,0,0,.45)}h2{margin:4px 0;font-size:20px}` + controls;
  document.head.appendChild(style);
  addEventListener('DOMContentLoaded', () => {
    VSC.watch(document.body);
    if (framed) new ResizeObserver(() => parent.postMessage({ vscHeight: document.body.offsetHeight }, '*')).observe(document.body);
  });
}
})();
