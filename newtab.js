/* ================= settings you can edit ================= */
const STROKE = 'fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
const DOCK = [
  { name: "Google",  url: "https://www.google.com",
    icon: `<svg viewBox="0 0 24 24" ${STROKE}><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>` },
  { name: "YouTube", url: "https://www.youtube.com",
    icon: `<svg viewBox="0 0 24 24" ${STROKE}><rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.4v5.2l4.5-2.6z" fill="#fff"/></svg>` },
  { name: "Gmail",   url: "https://mail.google.com",
    icon: `<svg viewBox="0 0 24 24" ${STROKE}><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.8 7.5l8.2 6 8.2-6"/></svg>` },
  { name: "GitHub",  url: "https://github.com",
    icon: `<svg viewBox="0 0 24 24" ${STROKE}><path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12"/></svg>` }
];
/* ========================================================= */

const $ = (id) => document.getElementById(id);
const body = document.body;

/* ---------- clock ---------- */
function tick() {
  const d = new Date();
  $("clock").textContent = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  $("date").textContent = d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
}
tick();
setInterval(tick, 15000);

/* ---------- dock ---------- */
DOCK.forEach((a) => {
  const el = document.createElement("a");
  el.className = "app"; el.href = a.url; el.title = a.name;
  el.innerHTML = a.icon;
  $("dock").appendChild(el);
});

/* ---------- background: pick or drop an image, saved in IndexedDB ---------- */
const bg = $("starImg");
let bgUrl = null;

function showBg(blob) {
  if (bgUrl) URL.revokeObjectURL(bgUrl);
  bgUrl = blob ? URL.createObjectURL(blob) : null;
  bg.hidden = false;
  bg.src = bgUrl || "bg.png";
  $("bgReset").hidden = !blob;
}
bg.addEventListener("error", () => { if (bgUrl) showBg(null); else bg.hidden = true; });

function bgStore(mode, action) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("starlight", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("bg");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("bg", mode);
      const req = action(tx.objectStore("bg"));
      tx.oncomplete = () => { db.close(); resolve(req.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

async function setBg(file) {
  if (!file || !file.type.startsWith("image/")) return;
  try {
    const test = new Image(), url = URL.createObjectURL(file);
    test.src = url;
    try { await test.decode(); } finally { URL.revokeObjectURL(url); }
    showBg(file);
    await bgStore("readwrite", (s) => s.put(file, "current"));
  } catch (e) { alert("این عکس باز یا ذخیره نشد. یک عکس دیگر امتحان کنید."); }
}

bgStore("readonly", (s) => s.get("current")).then(showBg, () => showBg(null));

$("bgPick").addEventListener("click", () => $("bgFile").click());
$("bgFile").addEventListener("change", (e) => { setBg(e.target.files[0]); e.target.value = ""; });
$("bgReset").addEventListener("click", async () => {
  await bgStore("readwrite", (s) => s.delete("current"));
  showBg(null);
});
addEventListener("dragover", (e) => { if (e.dataTransfer.types.includes("Files")) e.preventDefault(); });
addEventListener("drop", (e) => {
  if (!e.dataTransfer.files.length) return;
  e.preventDefault();
  setBg(e.dataTransfer.files[0]);
});

/* ---------- search + suggestions ---------- */
const form = $("form"), input = $("q"), list = $("sugs"), clear = $("clear");
const MAGNIFIER = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
let items = [], active = -1, timer, typed = "";

const go = (text) => { location.href = "https://www.google.com/search?q=" + encodeURIComponent(text); };

function render() {
  list.innerHTML = ""; active = -1;
  if (!items.length) { list.style.display = "none"; return; }
  items.forEach((text) => {
    const row = document.createElement("div");
    row.innerHTML = MAGNIFIER;
    row.appendChild(document.createTextNode(text));
    row.addEventListener("mousedown", (e) => { e.preventDefault(); go(text); });
    list.appendChild(row);
  });
  list.style.display = "block";
}

function highlight() {
  [...list.children].forEach((el, i) => el.classList.toggle("active", i === active));
  input.value = active >= 0 ? items[active] : typed;
}

async function fetchSuggestions(q) {
  try {
    const res = await fetch("https://suggestqueries.google.com/complete/search?client=chrome&q=" + encodeURIComponent(q));
    const data = await res.json();
    if (typed === q) { items = (data[1] || []).slice(0, 5); render(); }
  } catch (e) { items = []; render(); }
}

input.addEventListener("input", () => {
  clearTimeout(timer);
  typed = input.value.trim();
  clear.classList.toggle("show", input.value.length > 0);
  if (!typed) { items = []; render(); return; }
  timer = setTimeout(() => fetchSuggestions(typed), 120);
});

input.addEventListener("keydown", (e) => {
  if (!items.length) return;
  if (e.key === "ArrowDown") { e.preventDefault(); active = active + 1 >= items.length ? -1 : active + 1; highlight(); }
  else if (e.key === "ArrowUp") { e.preventDefault(); active = active - 1 < -1 ? items.length - 1 : active - 1; highlight(); }
  else if (e.key === "Escape") { items = []; render(); }
});

input.addEventListener("focus", () => body.classList.add("searching"));
input.addEventListener("blur", () => { body.classList.remove("searching"); items = []; render(); });

clear.addEventListener("mousedown", (e) => {
  e.preventDefault();
  input.value = ""; typed = ""; clear.classList.remove("show"); items = []; render(); input.focus();
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = input.value.trim();
  if (q) go(q);
});

addEventListener("keydown", (e) => {
  if (e.key === "/" && document.activeElement !== input) { e.preventDefault(); input.focus(); }
});
