import * as pdfjs from './lib/pdf.min.mjs';
pdfjs.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.mjs';
const $ = id => document.getElementById(id);
const status = t => $('status').textContent = VSC.tr(t);
const src = new URLSearchParams(location.search).get('src');
if (src) { $('name').textContent = decodeURIComponent(src.split('/').pop()); $('pick').hidden = true; }
chrome.storage.local.get('ai').then(d => { if (d.ai) $('ai').value = d.ai; });
$('ai').onchange = () => chrome.storage.local.set({ ai: $('ai').value });

let job;
async function load() {
  const file = $('file').files[0];
  if (file) return { data: await file.arrayBuffer(), name: file.name };
  if (!src) throw new Error('اول یه فایل PDF انتخاب کن.');
  const res = await fetch(src, { credentials: 'include' }).catch(() => null);
  if (!res || (!res.ok && res.status !== 0)) throw new Error('نتونستم فایل رو بگیرم. از دکمه‌ی «فایل» انتخابش کن.');
  return { data: await res.arrayBuffer(), name: decodeURIComponent(src.split('/').pop()) };
}

$('go').onclick = async () => {
  $('go').disabled = true; $('send').hidden = true;
  try {
    const { data, name } = await load();
    const doc = await pdfjs.getDocument({ data, cMapUrl: 'lib/cmaps/', cMapPacked: true, standardFontDataUrl: 'lib/standard_fonts/' }).promise;
    const m = $('range').value.match(/(\d+)\D+(\d+)|(\d+)/);
    const from = Math.max(1, m ? +(m[1] || m[3]) : 1), to = Math.min(doc.numPages, m ? +(m[2] || m[3]) : doc.numPages);
    if (from > to) throw new Error(`بازه‌ی صفحه درست نیست. فایل ${doc.numPages} صفحه داره.`);
    let text = '', empty = 0; const visual = [];
    const { OPS } = pdfjs;
    for (let n = from; n <= to; n++) {
      status(`دارم صفحه‌ی ${n} از ${to} رو می‌خونم…`);
      const page = await doc.getPage(n);
      const items = (await page.getTextContent()).items;
      const t = items.map(i => i.str + (i.hasEOL ? '\n' : '')).join('').trim();
      text += `\n\n--- page ${n} ---\n${t}`;
      const ops = (await page.getOperatorList()).fnArray;
      const images = ops.filter(o => o === OPS.paintImageXObject || o === OPS.paintInlineImageXObject).length;
      const drawings = ops.filter(o => o === OPS.constructPath).length;
      if (t.length < 80) empty++;
      if (images || drawings > 25 || t.length < 80) visual.push(n);
    }
    const chosen = visual.slice(0, 18), sheets = [];
    for (let i = 0; i < chosen.length; i += 2) {
      const sheet = Object.assign(document.createElement('canvas'), { width: 1800, height: 1270 });
      const ctx = sheet.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 1800, 1270);
      for (const [k, n] of chosen.slice(i, i + 2).entries()) {
        const page = await doc.getPage(n), base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(900 / base.width, 1230 / base.height) });
        const c = Object.assign(document.createElement('canvas'), { width: viewport.width, height: viewport.height });
        await page.render({ canvasContext: c.getContext('2d'), viewport }).promise;
        ctx.drawImage(c, k * 900, 40);
        ctx.fillStyle = '#000'; ctx.font = '28px sans-serif'; ctx.fillText('page ' + n, k * 900 + 10, 30);
      }
      sheets.push(sheet.toDataURL('image/jpeg', 0.8));
    }
    const report = [
      `صفحه‌ها: ${from} تا ${to} از ${doc.numPages}`,
      `صفحه‌ی شکل‌دار یا اسکن‌شده: ${visual.length}، تصویر گرفته شده: ${chosen.length}`,
      empty ? `⚠️ ${empty} صفحه تقریباً متن نداره (احتمالاً اسکنه)` : '',
      visual.length > chosen.length ? `⚠️ تصویر صفحه‌های ${visual.slice(18).join('، ')} جا موند؛ بازه رو کوچیک‌تر کن` : ''
    ].filter(Boolean).join('\n');
    job = { data: `<pdf_data>\nFile: ${name}\n${report}\n${text}\n</pdf_data>`, frames: sheets, info: { name, from, to, total: doc.numPages } };
    status(report);
    $('send').hidden = false;
  } catch (e) {
    status(e.message);
  } finally {
    $('go').disabled = false;
  }
};
$('range').oninput = () => { job = null; $('send').hidden = true; };
$('file').onchange = () => { job = null; $('send').hidden = true; $('name').textContent = $('file').files[0]?.name || ''; $('pick').hidden = !!$('file').files[0]; };
$('send').onclick = () => {
  const exam = $('exam').checked;
  job.prompt = exam ? examPrompt({ ...job.info, last: $('last').checked }) : buildPrompt($('mode').value, 'pdf');
  if (VSC.answer === 'en') job.prompt += '\n\nIMPORTANT: write your whole answer in English.';
  chrome.runtime.sendMessage({ type: 'open', ai: $('ai').value, job, keep: exam });
  status('تو صفحه‌ی AI یه نگاه بنداز و Enter بزن.');
};

function setExam(on) {
  $('exam').checked = on;
  $('examBox').hidden = !on;
  $('modeBox').hidden = on;
  chrome.storage.local.set({ exam: on });
}
chrome.storage.local.get('exam').then(d => setExam(!!d.exam));
$('exam').onchange = () => setExam($('exam').checked);
$('reset').onclick = () => chrome.storage.local.remove('course').then(() => status('از ارسال بعدی، چت تازه باز می‌شه.'));
$('back').onclick = () => location.href = 'popup.html';
