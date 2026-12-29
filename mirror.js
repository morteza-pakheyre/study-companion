// publish the engine state to the on-page panel and run its commands
let version=1;
const EN=[['کلید را وارد کنید و دکمه‌ی شروع را بزنید.','Enter your key and press Start.'],['اول کلید API را وارد کنید.','Enter your API key first.'],['در حال اتصال…','Connecting…'],['در حال نوشتن…','Transcribing…'],['دوباره وصل می‌شوم…','Reconnecting…'],['اتصال برقرار نشد','Could not connect'],['متوقف شد. تا تمام شدن بازبینی پنجره را نبندید.','Stopped. Review may still be running.'],['صدای تب قطع شد.','Tab audio ended.'],['گرفتن صدا شروع نشد: ','Audio capture failed: '],['صدای تب گرفته نشد','Could not capture tab audio'],['پیدا کردن جاافتادگی‌ها…','Looking for gaps…'],['تکه در صف بازبینی','Part queued for review'],['✔ تکه بازبینی شد','✔ Part reviewed'],['در حال بازبینی…','Reviewing…'],[' تکه در صف',' queued'],['اصلاح شد','corrected'],['بدون تغییر','unchanged'],['خطای بازبینی: ','Review error: '],['پاسخ مدل دیر شد','the model took too long'],['پاسخ مدل ناقص بود','incomplete model answer'],[' — با مدل دیگر دوباره تلاش می‌کنم.',' — retrying with another model.'],['ضبط این تکه: ','Recording part: '],[' ثانیه از حدود ۱۲۰',' s of about 120'],['در صف بازبینی: ','review queue: '],['در صف: ','queue: '],['آخرین تکه: ','Last part: '],[' بازه‌ی نوشته‌نشده پیدا شد.',' gaps found.'],['جای خالی‌های این تکه مشخص نشد: ','Gap detection failed: '],['اصطلاحات یادگرفته‌شده: ','Learned terms: '],['هنوز صدای کافی ضبط نشده؛ چند ثانیه بعد بزنید.','Not enough audio yet.'],['اول دکمه‌ی شروع را بزنید.','Press Start first.'],['تکه بریده شد، چند ثانیه صبر کنید…','Part cut, please wait…'],['خطای رونویسی: ','Transcription error: '],['خواندن تصویر صفحه ناموفق بود: ','Screen reading failed: ']];
const tr=s=>$('lang').value==='en-US'?EN.reduce((t,[a,b])=>t.split(a).join(b),s):s;
$('scan').checked=$('feed').checked=true; // always on
new MutationObserver(()=>version++).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true});
function blocks(){
  const out=[];
  for(const n of $('final').children){
    if(n.tagName==='SPAN')out.push({text:n.textContent});
    else if(out.length){const b=out[out.length-1];if(n.tagName==='AUDIO')b.audio=!n.paused?'on':'off';else b.live=n.classList.contains('live')}
  }
  return out;
}
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if(m.to!=='off')return;
  if(m.mask!==undefined)window.mask=m.mask;
  if(m.cmd==='start'&&!on){window.streamId=m.streamId;tabId=m.tab;$('toggle').onclick()}
  if(m.cmd==='click'&&['toggle','now','clear','forget'].includes(m.id))$(m.id).click();
  if(m.cmd==='set'){const e=$(m.id);if(e.type==='checkbox')e.checked=m.value;else e.value=m.value;if(m.id==='key')put('gm-key',m.value.trim());e.onchange&&e.onchange()}
  if(m.cmd==='part'){
    const span=[...$('final').children].filter(n=>n.tagName==='SPAN')[m.i];let n=span&&span.nextElementSibling;
    for(;n&&n.tagName!=='SPAN';n=n.nextElementSibling){
      if(m.what==='cmp'&&n.tagName==='BUTTON')n.click();
      if(m.what==='audio'&&n.tagName==='AUDIO'){n.paused?n.play():n.pause();n.onpause=n.onplay=()=>version++}
    }
    version++;
  }
  reply(m.v===version?{v:version}:{v:version,on,blocks:blocks(),temp:$('temp').textContent,status:tr($('status').textContent),info:tr([$('count').textContent,$('fix').textContent,$('holes').textContent].filter(Boolean).join(' · ')),words:tr($('words').textContent),key:!!$('key').value,base:$('base').value,model:$('model').value,lang:$('lang').value,scan:$('scan').checked,feed:$('feed').checked});
});
