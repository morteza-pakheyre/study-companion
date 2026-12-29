(()=>{
if(window.top!==window||window.__jozve)return;window.__jozve=true;
const T={
 fa:{ask:'پاسخ از Claude',panel:'پاسخ از ChatGPT',hide:'پنهان کردن',none:'هنوز متنی نیست.',title:'جزوه‌نویس',start:'شروع',stop:'توقف',review:'بازبینی',copy:'کپی',save:'ذخیره',settings:'تنظیمات',ui:'زبان برنامه',cls:'زبان کلاس',both:'فارسی و انگلیسی',fa:'فارسی',en:'انگلیسی',scan:'اسکن صفحه',feed:'دادن اصطلاحات به مدل',center:'متن وسط‌چین',forget:'فراموشی اصطلاحات',clear:'پاک کردن',sure:'دوباره بزنید',empty:'متن کلاس اینجا نوشته می‌شود',icon:'برای گرفتن صدا، یک بار روی آیکون افزونه در نوار Chrome بزنید.',play:'پخش صدا',pause:'مکث',live:'متن زنده',fixed:'متن اصلاح‌شده',key:'کلید API مدل تبدیل گفتار به متن (Speech-to-Text)',rec:'پیشنهاد: Google (Gemini)',other:'سرویس غیر از گوگل (اختیاری)',base:'آدرس API سازگار با OpenAI',model:'نام مدل',vpn:'برای کاربران ایران: ZoneBladeVPN(ex) استفاده شود'},
 en:{ask:'Ask Claude',panel:'Ask ChatGPT',hide:'Hide',none:'No text yet.',title:'Class Notes',start:'Start',stop:'Stop',review:'Review',copy:'Copy',save:'Save',settings:'Settings',ui:'App language',cls:'Class language',both:'Persian + English',fa:'Persian',en:'English',scan:'Scan the page',feed:'Send terms to model',center:'Center text',forget:'Forget terms',clear:'Clear',sure:'Tap again',empty:'The class text appears here',icon:'To capture audio, click the extension icon in the Chrome toolbar once.',play:'Play audio',pause:'Pause',live:'Live text',fixed:'Reviewed text',key:'Speech-to-Text model API key',rec:'Recommended: Google (Gemini)',other:'Non-Google service (optional)',base:'OpenAI-compatible API address',model:'Model name',vpn:'For users in Iran: use ZoneBladeVPN(ex)'}
};
const host=document.createElement('div'),root=host.attachShadow({mode:'closed'});
try{const f=new FontFace('JozveNaz','url('+chrome.runtime.getURL('nazanin.ttf')+')',{unicodeRange:'U+0600-06FF,U+200C-200F,U+FB50-FDFF,U+FE70-FEFF'});document.fonts.add(f);f.load().catch(()=>{})}catch(e){}
// HIG: glass for controls, a near-solid surface for reading; 44px targets; visible focus
root.innerHTML=`<style>
:host{all:initial}
*{box-sizing:border-box;font:inherit;color:inherit;margin:0}
.w{--ink:#14161a;--soft:#4a4f58;--glass:rgba(255,255,255,.62);--read:rgba(255,255,255,.9);--edge:rgba(255,255,255,.75);--chip:rgba(120,120,128,.16);font:17px/1.55 JozveNaz,system-ui,sans-serif;color:var(--ink)}
.w.dark{--ink:#f5f6f8;--soft:#c3c7cf;--glass:rgba(30,32,38,.62);--read:rgba(22,24,29,.9);--edge:rgba(255,255,255,.16)}
.glass{background:var(--glass);backdrop-filter:blur(28px) saturate(1.8);border:1px solid var(--edge);box-shadow:0 12px 40px rgba(0,0,0,.25)}
#rail{position:fixed;z-index:2147483647;transform:translateY(-50%);display:flex;flex-direction:column;gap:12px}
#rail button{width:48px;height:48px;min-height:0;padding:0;border-radius:50%;border:1px solid var(--edge);backdrop-filter:blur(16px) saturate(1.9);box-shadow:inset 0 1px 0 var(--edge),0 6px 18px rgba(0,0,0,.22);font:700 22px/1 system-ui,sans-serif}
#orange{background:rgba(255,138,0,.26)}
#black{background:rgba(0,0,0,.24)}
#p{position:fixed;z-index:2147483647;bottom:16px;right:16px;width:min(420px,calc(100vw - 32px));height:min(640px,calc(100vh - 32px));border-radius:28px;display:flex;flex-direction:column;gap:8px;padding:10px;text-align:center}
[hidden]{display:none!important}
header{display:flex;align-items:center;gap:8px;cursor:move;touch-action:none}
header b{flex:1;font-size:20px}
header button{width:44px;padding:0}
button,select,input[type=password],input[type=text]{width:100%;flex:none;margin-top:4px;min-height:44px;border:0;border-radius:99px;background:var(--chip);padding:0 14px;cursor:pointer;text-align:center}
button:focus-visible,select:focus-visible,input:focus-visible{outline:3px solid #0a7aff;outline-offset:2px}
option{color:#111;background:#fff}
small{font-size:13px;color:var(--soft)}
#st{font-size:15px;color:var(--soft)}
#cfg{overflow:auto;max-height:50%;display:flex;flex-direction:column;gap:6px;flex:none}
label{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:36px}
input[type=checkbox]{width:22px;height:22px;accent-color:#34c759}
#tx{flex:1;min-height:0;overflow:auto;background:var(--read);border-radius:20px;padding:14px;font-size:21px;line-height:1.95;white-space:pre-wrap}
#tx p{unicode-bidi:plaintext;margin-bottom:12px}
#tx button{min-height:32px;font-size:14px;margin-inline:3px}
#tx .t,#info,#words{color:var(--soft)}
#info,#words{font-size:13px;max-height:40px;overflow:auto;flex:none}
nav{display:flex;gap:6px}
nav button{flex:1}
#go{flex:2;font-weight:700;border:1px solid var(--edge);box-shadow:inset 0 1px 0 var(--edge)}
#card{position:fixed;z-index:2147483647;top:14px;right:14px;width:270px;border-radius:28px;padding:14px;display:flex;flex-direction:column;gap:10px;text-align:center}
#card .seg{display:flex;gap:8px}
#card .seg button{flex:1;width:auto;min-width:0}
#card button{border:1px solid var(--edge);box-shadow:inset 0 1px 0 var(--edge);font-size:18px}
#card>button{width:100%}
#card>#close{width:44px;align-self:center}
#card button[aria-pressed=true],#go.on,#card #cgo.on{background:rgba(122,28,58,.86);color:#fff;border-color:rgba(255,255,255,.3)}
@media (prefers-reduced-transparency:reduce){.glass{background:var(--read);backdrop-filter:none}}
</style>
<div class="w">
<div id="rail" dir="ltr"><button id="orange">←</button><button id="black">←</button></div>
<div id="card" class="glass" hidden><div class="seg" dir="ltr"><button id="en">English</button><button id="fa">فارسی</button></div><button id="cgo"></button><button id="notes"></button><button id="close" aria-label="close">✕</button></div>
<section id="p" class="glass" style="visibility:hidden">
<header><button id="set"></button><b></b><button id="x" aria-label="close">✕</button></header>
<div id="st" role="status"></div>
<div id="cfg" hidden>
<input type="password" id="key">
<small data-t="rec"></small>
<details><summary data-t="other"></summary><input type="text" id="base" dir="ltr"><input type="text" id="model" dir="ltr"></details>
<label><span data-t="center"></span><input type="checkbox" id="center"></label>
<nav><button id="forget" data-t="forget"></button><button id="clear" data-t="clear"></button></nav>
<div id="words" dir="auto"></div>
<small data-t="vpn"></small>
</div>
<div id="tx"></div>
<div id="info"></div>
<nav><button id="go"></button><button id="now" data-t="review"></button><button id="copy" data-t="copy"></button><button id="save" data-t="save"></button></nav>
</section></div>`;
document.documentElement.append(host);
const $=id=>root.getElementById(id),w=root.querySelector('.w'),panel=$('p'),rail=$('rail');
let lang='fa',state={blocks:[],temp:''},v=0,tick=0,open=false;
const send=m=>chrome.runtime.sendMessage(m).catch(()=>null);
const off=m=>send({to:'off',v:-1,...m}).then(apply);
function labels(){
  const t=T[lang];
  $('en').setAttribute('aria-pressed',lang==='en');$('fa').setAttribute('aria-pressed',lang==='fa');
  $('notes').textContent=lang==='fa'?'باز کردن جزوه':'Open notes';panel.dir=lang==='fa'?'rtl':'ltr';
  root.querySelectorAll('[data-t]').forEach(e=>e.textContent=t[e.dataset.t]);
  for(const [id,k] of [['orange','ask'],['black','panel']]){$(id).title=t[k];$(id).setAttribute('aria-label',t[k])}
  $('set').textContent='⚙';$('set').setAttribute('aria-label',t.settings);for(const id of ['key','base','model'])$(id).placeholder=t[id];draw();
}
const make=(tag,text,fn)=>{const e=document.createElement(tag);e.textContent=text;if(fn)e.onclick=fn;return e};
function draw(){
  const t=T[lang],tx=$('tx'),bottom=tx.scrollHeight-tx.scrollTop-tx.clientHeight<60;
  $('go').textContent=state.on?t.stop:t.start;$('go').classList.toggle('on',!!state.on);
  $('cgo').textContent=$('go').textContent;$('cgo').classList.toggle('on',!!state.on);
  tx.textContent='';
  state.blocks.forEach((b,i)=>{
    if(!b.text&&!b.audio)return;
    const p=make('p',b.text);
    if(b.audio)p.append(make('button',b.audio==='on'?t.pause:t.play,()=>off({cmd:'part',what:'audio',i})));
    if(b.live!==undefined)p.append(make('button',b.live?t.fixed:t.live,()=>off({cmd:'part',what:'cmp',i})));
    tx.append(p);
  });
  if(state.temp){const p=make('p',state.temp);p.className='t';tx.append(p)}
  if(!tx.textContent.trim())tx.textContent=t.empty;
  if(bottom)tx.scrollTop=tx.scrollHeight;
}
function apply(s){
  if(!s)return;
  if(s.v===v)return;
  v=s.v;if(!s.blocks)return;
  state=s;$('st').textContent=s.status;$('info').textContent=s.info;$('words').textContent=s.words;
  if(!s.key)$('cfg').hidden=false;$('base').value=s.base||'';$('model').value=s.model||'';
  draw();
}
function theme(){
  let c=[255,255,255];
  for(const el of [document.body,document.documentElement]){const m=el&&getComputedStyle(el).backgroundColor.match(/[\d.]+/g);if(m&&m[3]!=='0'){c=m.map(Number);break}}
  w.classList.toggle('dark',.2126*c[0]+.7152*c[1]+.0722*c[2]<128);
}
const mask=()=>{if(!open)return null;const r=panel.getBoundingClientRect();return [r.x/innerWidth,r.y/innerHeight,r.width/innerWidth,r.height/innerHeight]};
async function show(yes){
  open=yes;panel.style.visibility=yes?'visible':'hidden';
  if(yes){theme();await send({to:'bg',cmd:'ensure'});v=0;off({cmd:'get',mask:mask()})}
  else send({to:'off',v,mask:null});
}
// one light poll; only changed state is transferred and drawn
setInterval(()=>{if(document.hidden)return;tick++;if(open)send({to:'off',v,mask:mask()}).then(apply);else if(tick%5===0)send({to:'off',v}).then(apply)},600);
// keep the two circles beside the open rectangle
function dock(){
  const el=!$('card').hidden?$('card'):open?panel:null,r=el&&el.getBoundingClientRect();
  rail.style.display=el?'':'none'; // the circles exist only beside an open speech-to-text box
  let x=r?r.left-58:innerWidth-62;
  if(r&&x<4)x=Math.min(r.right+10,innerWidth-52);
  rail.style.left=x+'px';rail.style.top=r?r.top+r.height/2+'px':'50%';
}
for(const el of [panel,$('card')])new MutationObserver(dock).observe(el,{attributes:true,attributeFilter:['style','hidden']});
addEventListener('resize',dock);
dock();
// drag the panel by its header
root.querySelector('header').onpointerdown=e=>{
  if(e.target.closest('button'))return;
  const h=e.currentTarget,r=panel.getBoundingClientRect(),dx=e.clientX-r.x,dy=e.clientY-r.y;h.setPointerCapture(e.pointerId);
  h.onpointermove=m=>{panel.style.left=Math.max(0,Math.min(m.clientX-dx,innerWidth-r.width))+'px';panel.style.top=Math.max(0,Math.min(m.clientY-dy,innerHeight-r.height))+'px';panel.style.right=panel.style.bottom='auto'};
  h.onpointerup=()=>h.onpointermove=h.onpointerup=null;
};
// the last 10 lines exactly as they wrap in the panel, including the grey live text
function lastLines(n){
  const lines=[],range=document.createRange(),walk=document.createTreeWalker($('tx'),NodeFilter.SHOW_TEXT);let node,top=null;
  while(node=walk.nextNode()){
    if(node.parentElement.closest('button'))continue;
    for(const m of node.data.matchAll(/\S+/g)){
      range.setStart(node,m.index);range.setEnd(node,m.index+m[0].length);
      const y=range.getBoundingClientRect().top;
      if(top===null||Math.abs(y-top)>8){lines.push([]);top=y}
      lines[lines.length-1].push(m[0]);
    }
  }
  return lines.slice(-n).map(l=>l.join(' ')).join('\n');
}
async function ask(ai,name){
  await send({to:'bg',cmd:'ensure'});await off({cmd:'get'});
  const lines=state.blocks.length||state.temp?lastLines(10):'';
  if(!lines){show(true);$('st').textContent=T[lang].none;return}
  const head=lang==='fa'?'۱۰ سطر آخر کلاس من در پایین است. به سوال استاد جواب بده. فقط خود جواب را بنویس: بدون مقدمه، توضیح، تکرار سوال، تعارف یا جمع‌بندی. تا حد ممکن کوتاه و سریع.':'Below are the last 10 lines of my class. Answer the teacher\'s question. Output only the answer: no intro, explanation, restating, pleasantries or summary. As short and fast as possible.';
  const r=await send({to:'bg',cmd:'ask',ai,text:head+'\n\n'+lines});
  if(!r||r.error){show(true);$('st').textContent=name+': '+(r?r.error:'?')}
}
$('orange').onclick=()=>ask('claude','Claude');
$('black').onclick=()=>ask('chatgpt','ChatGPT');
$('x').onclick=()=>show(false);
$('set').onclick=()=>$('cfg').hidden=!$('cfg').hidden;
$('go').onclick=async()=>{
  if(state.on)return off({cmd:'click',id:'toggle'});
  const r=await send({to:'bg',cmd:'start'});v=0;
  if(!r||r.error)$('st').textContent=T[lang].icon+(r?' ('+r.error+')':'');
};
$('now').onclick=()=>off({cmd:'click',id:'now'});
$('forget').onclick=()=>off({cmd:'click',id:'forget'});
let armed=false;
$('clear').onclick=()=>{if(!armed){armed=true;$('clear').textContent=T[lang].sure;setTimeout(()=>{armed=false;labels()},3000);return}armed=false;off({cmd:'click',id:'clear'}).then(()=>off({cmd:'click',id:'clear'}));labels()};
const text=()=>state.blocks.map(b=>b.text).join('');
$('copy').onclick=()=>navigator.clipboard.writeText(text());
$('save').onclick=()=>{const a=make('a','');a.href=URL.createObjectURL(new Blob(['\ufeff'+text()],{type:'text/plain;charset=utf-8'}));a.download='jozve.txt';a.click()};
for(const id of ['key','base','model'])$(id).onchange=()=>off({cmd:'set',id,value:$(id).type==='checkbox'?$(id).checked:$(id).value});
chrome.storage.onChanged.addListener(c=>{if(c.ui){lang=c.ui.newValue;labels();v=0}});
$('center').onchange=()=>{$('tx').style.textAlign=$('center').checked?'center':'start';chrome.storage.local.set({center:$('center').checked})};
for(const n of ['keydown','keyup','keypress'])panel.addEventListener(n,e=>e.stopPropagation());
document.addEventListener('fullscreenchange',()=>(document.fullscreenElement||document.documentElement).append(host));
const card=$('card');
const pick=l=>{lang=l;chrome.storage.local.set({ui:l});labels()};
$('en').onclick=()=>pick('en');$('fa').onclick=()=>pick('fa');
$('close').onclick=()=>card.hidden=true;
$('notes').onclick=()=>{card.hidden=true;show(true)};
$('cgo').onclick=async()=>{
  if(state.on)return off({cmd:'click',id:'toggle'});
  const r=await send({to:'bg',cmd:'start',lang:lang==='en'?'en-US':'fa-IR,en-US'});v=0;
  card.hidden=true;show(true);
  if(!r||r.error)$('st').textContent=T[lang].icon+(r?' ('+r.error+')':'');
};
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if(m.cmd==='open')show(true);
  if(m.cmd==='stt'){theme();card.hidden=false;reply(true);send({to:'bg',cmd:'ensure'}).then(()=>{v=0;off({cmd:'get'})})}
});
chrome.storage.local.get(['ui','center','dot']).then(s=>{
  lang=s.ui||'fa';dock();$('center').checked=s.center!==false;$('tx').style.textAlign=s.center!==false?'center':'start';labels();
});
})();
