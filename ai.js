const sleep = ms => new Promise(r => setTimeout(r, ms));
async function insert(job) {
  document.getElementById('vsc-bar')?.remove();
  const full = job.prompt + '\n\n' + job.data;
  // Fallback bar: always available, in case a site ignores the automatic paste
  const bar = document.createElement('div');
  bar.id = 'vsc-bar';
  bar.style.cssText = 'position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:2147483647;display:flex;gap:8px;direction:rtl';
  const button = (text, run) => {
    const b = document.createElement('button');
    b.textContent = VSC.tr(text);
    b.style.cssText = `padding:8px 16px;border:0;border-radius:999px;color:#fff;cursor:pointer;font:16px ${VSC.font};${VSC.glass}`;
    b.onclick = () => run(b);
    bar.appendChild(b);
  };
  button('اگه چیزی نیومد: کپی متن', b => navigator.clipboard.writeText(full).then(() => b.textContent = VSC.tr('کپی شد، Ctrl+V بزن')));
  if (job.frames.length) button('دانلود تصویرا', () => job.frames.forEach((u, i) =>
    Object.assign(document.createElement('a'), { href: u, download: `frames-${i + 1}.jpg` }).click()));
  button('بستن', () => bar.remove());
  document.body.appendChild(bar);

  const visible = () => [...document.querySelectorAll('#prompt-textarea, div.ProseMirror[contenteditable="true"], rich-textarea [contenteditable="true"], textarea, [contenteditable="true"]')].find(e => e.offsetHeight > 0);
  let editor;
  for (let i = 0; i < 60 && !editor; i++) { await sleep(500); editor = visible(); }
  if (!editor) return warn();
  await sleep(1500); // let the site finish wiring up its handlers
  editor = visible() || editor;

  // A paste event being accepted does not prove the file arrived, so look for it on the page
  const shown = name => document.body.innerText.includes(name) ||
    !!document.querySelector(`[title*="${name}"],[aria-label*="${name}"],[alt*="${name}"],[data-testid*="${name}"]`);
  const attach = async list => {
    const dt = new DataTransfer();
    list.forEach(f => dt.items.add(f));
    const wait = async () => { for (let i = 0; i < 12; i++) { if (shown(list[0].name.split('.')[0])) return true; await sleep(500); } return false; };
    editor.focus();
    const taken = !editor.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    if (await wait()) return true;
    if (taken) return false;
    const input = document.querySelector('input[type="file"]');
    if (!input) return false;
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return wait();
  };
  const stamp = Date.now() % 100000;
  const textOk = await attach([new File([job.data], `study-data-${stamp}.txt`, { type: 'text/plain' })]);
  const images = [];
  for (const [i, url] of job.frames.entries()) {
    images.push(new File([await (await fetch(url)).blob()], `frames-${stamp}-${i + 1}.jpg`, { type: 'image/jpeg' }));
  }
  const imagesOk = !images.length || await attach(images);

  // If the text file is not confirmed, the data goes into the message itself
  const text = textOk ? job.prompt : full;
  editor.focus();
  if (editor.tagName === 'TEXTAREA') {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(editor, text);
    editor.dispatchEvent(new Event('input', { bubbles: true }));
  } else {
    document.execCommand('insertText', false, text);
  }
  if (!imagesOk) warn('⚠️ رسیدن تصویرا تأیید نشد؛ قبل از Enter چک کن');
  function warn(msg = '⚠️ جای تایپ پیدا نشد') { button(msg, () => {}); }
}
chrome.runtime.onMessage.addListener(msg => { if (msg.type === 'insert') insert(msg.job); });
sleep(1500).then(() => chrome.runtime.sendMessage({ type: 'take' })).then(job => job && insert(job));
