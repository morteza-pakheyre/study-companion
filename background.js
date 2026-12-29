importScripts('jozve-bg.js');
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.type === 'open') deliver(msg);
  if (msg.type === 'take') {
    chrome.storage.local.get('job').then(({ job }) => {
      const mine = job && job.tabId === sender.tab.id && Date.now() - job.at < 120000;
      if (mine) chrome.storage.local.remove('job');
      reply(mine ? job : null);
    });
    return true;
  }
});

const AI = {
  chatgpt: 'https://chatgpt.com/', gemini: 'https://gemini.google.com/app', claude: 'https://claude.ai/new',
  deepseek: 'https://chat.deepseek.com/', grok: 'https://grok.com/', perplexity: 'https://www.perplexity.ai/'
};
async function openAI(name) {
  const url = AI[name] || AI.claude;
  const [old] = await chrome.tabs.query({ url: new URL(url).origin + '/*' });
  if (!old) return chrome.tabs.create({ url });
  await chrome.windows.update(old.windowId, { focused: true });
  return chrome.tabs.update(old.id, { url, active: true });
}


async function deliver({ ai, job, keep }) {
  const put = tab => chrome.storage.local.set({ job: { ...job, tabId: tab.id, at: Date.now() } });
  if (!keep) return put(await openAI(ai));
  const { course } = await chrome.storage.local.get('course');
  if (course?.ai !== ai) {
    const tab = await openAI(ai);
    await chrome.storage.local.set({ course: { ai, tabId: tab.id } });
    return put(tab);
  }
  const origin = new URL(AI[ai]).origin;
  const tab = await chrome.tabs.get(course.tabId).catch(() => null);
  if (tab?.url?.startsWith(origin)) {
    await chrome.tabs.update(tab.id, { active: true });
    await chrome.windows.update(tab.windowId, { focused: true });
    // same chat: hand the data to the page without reloading it
    return chrome.tabs.sendMessage(tab.id, { type: 'insert', job }).catch(async () => {
      await put(tab);
      chrome.tabs.reload(tab.id);
    });
  }
  const fresh = await chrome.tabs.create({ url: course.url || AI[ai] });
  await chrome.storage.local.set({ course: { ...course, tabId: fresh.id } });
  return put(fresh);
}
// remember the chat's address once the AI site gives it one
chrome.tabs.onUpdated.addListener(async (id, change) => {
  if (!change.url) return;
  const { course } = await chrome.storage.local.get('course');
  if (course?.tabId === id && change.url.startsWith(new URL(AI[course.ai]).origin)) {
    chrome.storage.local.set({ course: { ...course, url: change.url } });
  }
});

// iOS Style theme
// برای خواندن CSS و تصاویر دامنه‌های دیگر (CORS) که موتور تم برای تحلیل رنگ لازم دارد
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === "fetch") {
    fetch(msg.url, { credentials: "include" })
      .then(async (r) => {
        const buf = new Uint8Array(await r.arrayBuffer());
        let bin = "";
        for (let i = 0; i < buf.length; i += 0x8000) {
          bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
        }
        sendResponse({ ok: r.ok, status: r.status, type: r.headers.get("content-type") || "", b64: btoa(bin) });
      })
      .catch((e) => sendResponse({ ok: false, status: 0, error: String(e) }));
    return true; // پاسخ async
  }
});

// Self-contained: runs in the page and relies on nothing that an older version may have left behind
function showCard(url, page) {
  const old = document.querySelector('vsc-card');
  const same = old?.dataset.page === page && old.dataset.live === '1';
  old?.remove();
  if (same) return;
  const host = document.createElement('vsc-card');
  host.dataset.page = page;
  host.dataset.live = '1';
  host.style.setProperty('display', 'block', 'important');
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = '<style>iframe{position:fixed;top:12px;right:12px;width:270px;height:360px;max-height:calc(100vh - 24px);border:0;border-radius:26px;z-index:2147483647;color-scheme:normal;background:linear-gradient(145deg,rgba(255,255,255,.22),rgba(255,255,255,.06) 42%,rgba(255,255,255,.03) 62%,rgba(255,255,255,.12)),rgba(22,22,28,.32);backdrop-filter:blur(22px) saturate(210%) brightness(1.08);box-shadow:0 18px 50px rgba(0,0,0,.32),inset 1px 1px 1px rgba(255,255,255,.38),inset -1px -1px 1px rgba(255,255,255,.14)}</style><iframe></iframe>';
  const frame = root.querySelector('iframe');
  frame.src = url;
  const close = () => host.remove();
  addEventListener('message', e => {
    if (!host.isConnected || e.source !== frame.contentWindow) return;
    if (e.data?.vscHeight) frame.style.height = Math.max(300, e.data.vscHeight) + 'px';
    if (e.data?.vscClose) close();
  });
  addEventListener('pointerdown', e => e.target !== host && close(), true);
  addEventListener('keydown', e => e.key === 'Escape' && close(), true);
  document.documentElement.appendChild(host);
}

const openCard = (tabId, page) => chrome.scripting.executeScript({
  target: { tabId }, func: showCard, args: [chrome.runtime.getURL(page), page]
});
chrome.runtime.onMessage.addListener((msg, sender) => { if (msg.type === 'card') openCard(sender.tab.id, msg.page); });

chrome.action.onClicked.addListener(async tab => {
  const target = { tabId: tab.id };
  chrome.action.setBadgeText({ ...target, text: '' });
  try {
    await openCard(tab.id, 'popup.html');
  } catch (e) {
    console.error('card failed on', tab.url, e.message);
    chrome.action.setBadgeText({ ...target, text: '!' });
    chrome.action.setTitle({ ...target, title: 'Cannot open here: ' + e.message });
  }
});
chrome.runtime.onInstalled.addListener(() => chrome.storage.local.set({ lang: 'en' }));
