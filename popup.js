const $ = id => document.getElementById(id);
let tab;
chrome.tabs.query({ active: true, currentWindow: true }).then(t => tab = t[0]);
chrome.storage.local.get('lang').then(d => $('lang').value = d.lang || 'en');
$('lang').onchange = () => chrome.storage.local.set({ lang: $('lang').value });
$('video').onclick = () => chrome.tabs.sendMessage(tab.id, { type: 'panel' }, { frameId: 0 })
  .then(ok => ok ? parent.postMessage({ vscClose: true }, '*') : Promise.reject())
  .catch(() => $('status').textContent = VSC.lang === 'en' ? 'Play a video first (or refresh the page).' : 'اول یه ویدیو پخش کن (یا صفحه رو رفرش کن).');
$('pdf').onclick = () => {
  const src = /\.pdf($|[?#])/i.test(tab.url || '') ? '?src=' + encodeURIComponent(tab.url) : '';
  location.href = 'pdf.html' + src;
};
// Speech to Text tab
$('stt').onclick = async () => {
  const r = await chrome.runtime.sendMessage({ to: 'bg', cmd: 'card', tab: tab.id }).catch(() => null);
  if (r?.ok) parent.postMessage({ vscClose: true }, '*');
  else $('status').textContent = VSC.lang === 'en' ? 'Cannot run on this page (try refreshing it).' : 'روی این صفحه اجرا نمی‌شه (صفحه رو رفرش کن).';
};
// Starlight new tab: its own setting, independent of the theme switches
chrome.storage.local.get({ newtab: true }).then(d => $('newtab').checked = d.newtab);
$('newtab').onchange = () => chrome.storage.local.set({ newtab: $('newtab').checked });
// iOS Style tab
$('iosTab').onclick = () => $('iosPanel').hidden = !$('iosPanel').hidden;
const themeDefaults = { ios: false, font: true, dark: true, disabledHosts: [] };
chrome.storage.sync.get(themeDefaults).then(async s => {
  for (const k of ['ios', 'font', 'dark']) {
    $(k).checked = s[k];
    $(k).onchange = () => chrome.storage.sync.set({ [k]: $(k).checked });
  }
  const [t] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!t?.url?.startsWith('http')) return $('site').hidden = true;
  const host = new URL(t.url).hostname;
  let list = s.disabledHosts;
  const label = () => $('site').textContent = VSC.tr(list.includes(host) ? 'فعال‌سازی برای این سایت' : 'غیرفعال برای این سایت');
  label();
  $('site').onclick = () => {
    list = list.includes(host) ? list.filter(h => h !== host) : [...list, host];
    chrome.storage.sync.set({ disabledHosts: list });
    label();
  };
});

chrome.storage.local.get('answer').then(d => $('answer').value = d.answer || 'fa');
$('answer').onchange = () => chrome.storage.local.set({ answer: $('answer').value });
