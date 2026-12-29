(() => {
  const root = document.documentElement;
  const DR = window.DarkReader;

  // ظاهر تم: مشکی عمیق + متن سفیدِ گرم‌تر (شبیه رنگ‌های iOS)
  const THEME = {
    mode: 1,
    brightness: 100,
    contrast: 100,
    sepia: 0,
    grayscale: 0,
    darkSchemeBackgroundColor: "#000000",
    darkSchemeTextColor: "#f2f2f7",
    styleSystemControls: true,
    scrollbarColor: "auto",
    selectionColor: "#48484a", // رنگ سلکت: خاکستریِ iOS به‌جای آبی
    useFont: false,
    textStroke: 0,
  };


  // اصلاحات: زمینه‌ی مشکی خالص + دیده شدن لوگوها روی زمینه‌ی تیره
  const FIXES = {
    invert: [],
    ignoreInlineStyle: [],
    ignoreImageAnalysis: [],
    disableStyleSheetsProxy: true, // به‌جای آن proxy-main.js در world اصلی اجرا می‌شود
    disableCustomElementRegistryProxy: true,
    css: `
      html, body { background-color: #000000 !important; }
      /* رنگ سلکت هم‌رنگ تم (به‌جای آبی) */
      ::selection { background-color: #48484a !important; color: #ffffff !important; }
      ::target-text { background-color: #48484a !important; color: #ffffff !important; }
      ::-moz-selection { background-color: #48484a !important; color: #ffffff !important; }
      /* لوگوهای کم‌رنگ‌شده: روشن‌تر شوند */
      img[alt*="logo" i], img[src*="logo" i],
      [class*="logo" i] img, [class*="logo" i] svg,
      [id*="logo" i] img, [id*="logo" i] svg {
        filter: brightness(1.8) contrast(1.05) !important;
      }
      /* لوگوی گوگل: سفید کامل */
      img[alt="Google"], svg[aria-label="Google"], a[aria-label="Go to Google Home"] img,
      a[aria-label="Go to Google Home"] svg, #logo img, #logo svg, .logo img, .logo svg {
        filter: brightness(0) invert(1) !important;
      }
    `,
  };

  if (DR && DR.setFetchMethod) {
    DR.setFetchMethod(
      (url) =>
        new Promise((resolve, reject) => {
          chrome.runtime.sendMessage({ type: "fetch", url }, (res) => {
            if (!res || !res.ok) return reject(new Error("fetch failed: " + url));
            const bin = atob(res.b64);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            resolve(new Response(bytes, { status: res.status, headers: { "Content-Type": res.type } }));
          });
        })
    );
  }

  const defaults = { ios: false, font: true, dark: true, disabledHosts: [] };
  let darkOn = false;

  const apply = (s) => {
    const off = !s.ios || s.disabledHosts.includes(location.hostname);
    root.classList.toggle("ios-font-on", s.font && !off);
    const wantDark = s.dark && !off;
    if (!DR) return;
    if (wantDark && !darkOn) { DR.enable(THEME, FIXES); darkOn = true; }
    else if (!wantDark && darkOn) { DR.disable(); darkOn = false; }
  };

  const load = () => chrome.storage.sync.get(defaults, apply);

  // پیش‌فرض فوری (بدون پرش سفید)، بعد تنظیمات واقعی
  apply(defaults);
  try {
    load();
    chrome.storage.onChanged.addListener(load);
  } catch (e) {}
})();
