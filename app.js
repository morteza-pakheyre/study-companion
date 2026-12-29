const $=id=>document.getElementById(id);
const get=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}};
const put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
let tabId=Number(new URLSearchParams(location.search).get('tab'));
const RATE=16000,say=m=>$('status').textContent=m,info=m=>$('fix').textContent=m;
let player,cap,proc,timer,stream,ws,pending,on=false,tries=0,since=0;
let mute=0,holes=false,part,voiced=0,fresh=false,buf=[],len=0,quiet=0,queue=[],busy=false,model='',tail=[];
$('key').value=get('gm-key');$('final').textContent=get('sx-text');
const save=()=>put('sx-text',$('final').textContent);
const newPart=()=>{part=document.createElement('span');$('final').appendChild(part)};
newPart();
function add(t){part.textContent+=t;save();$('box').scrollTop=$('box').scrollHeight}
const bare=w=>w.replace(/[.,،؛:!?؟()"«»\u200c]/g,'').replace(/ي/g,'ی').replace(/ك/g,'ک').toLowerCase();
// true only when the newer word clearly still contains the older one
function same(o,n){
  if(n===o||(o.length>2&&n.startsWith(o)))return true;
  if(o.length<5||Math.abs(o.length-n.length)>1)return false;
  let i=0;while(i<o.length&&o[i]===n[i])i++;
  const k=o.length>n.length?[1,0]:o.length<n.length?[0,1]:[1,1];
  return o.slice(i+k[0])===n.slice(i+k[1]);
}
const joinMi=t=>t.replace(/(^|\s)(ن?می)\s+/g,'$1$2\u200c');
// returns {text, rest}: rest = words the newer text has not reached yet (not a correction)
function align(old,neu){
  const a=joinMi(old).split(/\s+/).filter(Boolean),b=joinMi(neu).split(/\s+/).filter(Boolean),x=a.map(bare),y=b.map(bare);
  const L=Array.from({length:a.length+1},()=>new Array(b.length+1).fill(0));
  for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)L[i][j]=x[i]===y[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  if(!L[0][0]&&a.length>3)return {text:b.join(' '),rest:a.join(' '),before:true};
  let li=0,lj=0;
  for(let i=0,j=0;i<a.length&&j<b.length;){
    if(x[i]===y[j]){i++;j++;li=i;lj=j}else if(L[i+1][j]>=L[i][j+1])i++;else j++;
  }
  let end=a.length;
  if(a.length-li>b.length-lj+1)end=li+(b.length-lj);
  const out=[];let i=0,j=0,held=[];
  const flush=()=>{out.push(...held);held=[]};
  while(i<end||j<b.length){
    if(i<end&&j<b.length&&x[i]===y[j]){flush();out.push(b[j]);i++;j++}
    else if(j<b.length&&(i>=end||L[i][j+1]>=L[i+1][j]))out.push(b[j++]);
    else{
      const w=x[i],raw=a[i++].replace(/\.{4}/g,'');
      const near=y.slice(Math.max(0,j-6),j+6);
      if(w&&!near.some(n=>same(w,n))&&!(w.length>2&&near.join('').includes(w)))held.push('....'+raw+'....');
    }
  }
  flush();
  return {text:out.join(' ').replace(/\.{4} \.{4}/g,' '),rest:a.slice(end).join(' ')};
}
const merge=(old,neu)=>{const r=align(old,neu);return (r.before?[r.rest,r.text]:[r.text,r.rest]).filter(Boolean).join(' ')};
function end(s){
  if(!s)return;
  if(s.readyState===1){s.send(JSON.stringify({realtimeInput:{audioStreamEnd:true}}));setTimeout(()=>s.close(),4000)}else s.close();
}
function connect(){
  if(alt()){tries=0;say('در حال نوشتن…');return}
  if(pending&&pending.readyState<2)return;
  const sock=new WebSocket('wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key='+encodeURIComponent($('key').value.trim()));
  pending=sock;sock.draft='';
  sock.onopen=()=>sock.send(JSON.stringify({setup:{model:'models/gemini-3.5-transcribe-live',generationConfig:{responseModalities:['TEXT']},inputAudioTranscription:{languageCodes:$('lang').value.split(','),...($('feed').checked&&terms.length&&{customVocabulary:terms.slice(-100)})}}}));
  sock.onmessage=async e=>{
    const r=JSON.parse(typeof e.data==='string'?e.data:await e.data.text());
    if(r.setupComplete){
      if(!on)return sock.close();
      const old=ws;ws=sock;pending=null;tries=0;since=Date.now();end(old);say('در حال نوشتن…');
      clearTimeout(timer);timer=setTimeout(rotate,8*60*1000);return;
    }
    if(r.goAway&&sock===ws){connect();return}
    const c=r.serverContent;if(!c)return;
    if(sock.committed){
      for(const k of ['interimInputTranscription','inputTranscription'])if(c[k])c[k].text=after(sock.committed,c[k].text);
      if(c.inputTranscription)sock.committed='';
    }
    if(c.interimInputTranscription){if(c.interimInputTranscription.text!==sock.last){sock.last=c.interimInputTranscription.text;mute=0}sock.draft=merge(sock.draft,c.interimInputTranscription.text);if(sock===ws)$('temp').textContent=sock.draft}
    if(c.inputTranscription){mute=0;const r=align(sock.draft,c.inputTranscription.text);if(r.before){add(r.rest+' ');r.rest=''}add(finish(r.text,c.inputTranscription.text)+' ');sock.draft=r.rest;if(sock===ws)$('temp').textContent=r.rest}
  };
  sock.onclose=e=>{
    if(sock.draft){add(sock.draft+' ');sock.draft='';if(sock===ws)$('temp').textContent=''}
    if(!on||(ws&&sock!==ws&&ws.readyState===1))return;
    if(sock===ws)ws=null;
    if(++tries>5){stop('اتصال برقرار نشد ('+e.code+' '+e.reason+').');return}
    say('دوباره وصل می‌شوم…');clearTimeout(timer);timer=setTimeout(connect,2000*tries);
  };
}
function rotate(){
  if(!on)return;
  if(!(ws&&ws.draft)||Date.now()-since>9.5*60*1000){fresh=false;return connect()}
  timer=setTimeout(rotate,500);
}
const b64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(s)};
async function capture(){
  const ctx=cap=new AudioContext({sampleRate:RATE});
  await ctx.audioWorklet.addModule('worklet.js');
  if(cap!==ctx)return; // stopped while loading
  proc=new AudioWorkletNode(ctx,'tap',{channelCount:1,channelCountMode:'explicit'});
  proc.port.onmessage=e=>{
    const f=e.data,p=new Int16Array(f.length);let energy=0;
    for(let i=0;i<f.length;i++){p[i]=Math.max(-1,Math.min(1,f[i]))*32767;energy+=f[i]*f[i]}
    const level=Math.sqrt(energy/f.length);if(level>0.015){voiced+=p.length/RATE;mute+=p.length/RATE;if(mute>3){holes=true;mute=0}}
    buf.push(p);len+=p.length;if(alt())altFeed(p,level);quiet=level<0.01?quiet+p.length/RATE:0;
    if((len>RATE*110&&quiet>0.4)||len>RATE*130)cut();
    if(ws&&ws.readyState===1)ws.send(JSON.stringify({realtimeInput:{audio:{data:b64(new Uint8Array(p.buffer)),mimeType:'audio/pcm;rate=16000'}}}));
  };
  cap.createMediaStreamSource(stream).connect(proc);proc.connect(cap.destination);
}
function stop(msg){
  if(on&&alt())altFlush();
    if(on)cut();on=false;$('lang').disabled=false;clearTimeout(timer);clearTimeout(scanT);video=null;
  proc&&proc.disconnect();cap&&cap.close();player&&player.close();proc=cap=player=null;
  stream&&stream.getTracks().forEach(t=>t.stop());
  end(ws);ws=null;pending&&pending.close();pending=null;
  $('toggle').textContent='شروع';$('toggle').classList.remove('on');say(msg||'متوقف شد. تا تمام شدن بازبینی پنجره را نبندید.');
}
$('toggle').onclick=async()=>{
  if(on)return stop();
  if(!$('key').value.trim())return say('اول کلید API را وارد کنید.');
  put('gm-key',$('key').value.trim());
  try{
    const id=await chrome.tabCapture.getMediaStreamId({targetTabId:tabId});
    stream=await navigator.mediaDevices.getUserMedia({audio:{mandatory:{chromeMediaSource:'tab',chromeMediaSourceId:id}},video:{mandatory:{chromeMediaSource:'tab',chromeMediaSourceId:id,maxWidth:1920,maxHeight:1080,maxFrameRate:2}}});
  }catch(e){return say('صدای تب گرفته نشد. پنجره را ببندید و دوباره روی تب کلاس آیکون را بزنید.')}
  player=new AudioContext();player.createMediaStreamSource(new MediaStream(stream.getAudioTracks())).connect(player.destination);
  on=true;tries=0;$('lang').disabled=true;buf=[];len=0;tail=[];
  stream.getTracks().forEach(t=>t.onended=()=>stop('صدای تب قطع شد.'));
  $('toggle').textContent='توقف';$('toggle').classList.add('on');say('در حال اتصال…');capture().catch(e=>stop('گرفتن صدا شروع نشد: '+e.message));connect();scan();
};
$('save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+$('final').textContent],{type:'text/plain;charset=utf-8'}));a.download='jozve.txt';a.click()};
$('copy').onclick=()=>navigator.clipboard.writeText($('final').textContent).then(()=>say('کپی شد.'),()=>say('کپی نشد.'));
let armed=false;
$('clear').onclick=()=>{const b=$('clear');if(!armed){armed=true;b.textContent='مطمئنید؟ دوباره بزنید';setTimeout(()=>{armed=false;b.textContent='پاک کردن'},3000);return}armed=false;b.textContent='پاک کردن';$('final').textContent='';$('temp').textContent='';queue=[];newPart();save()};

let tiers=[[],[],[]],terms=[];
try{const s=JSON.parse(get('gm-tiers2'));if(s&&s.length===3)tiers=s}catch(e){}
const LIMIT=[20,40,40];
function rebuild(){terms=tiers.flat();put('gm-tiers2',JSON.stringify(tiers))}
rebuild();
const showTerms=()=>$('words').textContent=terms.length?'اصطلاحات یادگرفته‌شده: '+terms.slice(-10).join(', '):'';
const common=new Set('the and for are with this that from you your have not but can all was will what when how about into more one use okay yes well just like then than also very here there they them some'.split(' '));
function learn(text,tier=1){
  for(const m of text.match(/[A-Za-z][A-Za-z0-9+#\-]*(?: [A-Za-z][A-Za-z0-9+#\-]*){0,2}/g)||[]){
    const k=m.toLowerCase();
    if(m.length<4||common.has(k))continue;
    const at=tiers.findIndex(t=>t.some(x=>x.toLowerCase()===k)),to=Math.max(at,tier);
    if(at<0)fresh=true;else tiers[at]=tiers[at].filter(x=>x.toLowerCase()!==k);
    tiers[to].push(m);tiers[to]=tiers[to].slice(-LIMIT[to]);
  }
  rebuild();showTerms();
}
// consonant skeletons, so Persian spelling and English spelling of one sound can be compared
const fa={ب:'b',پ:'p',ت:'t',ط:'t',ث:'s',س:'s',ص:'s',ج:'j',چ:'C',ح:'',ه:'',خ:'k',ک:'k',ق:'k',گ:'g',غ:'g',د:'d',ذ:'z',ز:'z',ض:'z',ظ:'z',ر:'r',ژ:'j',ش:'S',ف:'f',ل:'l',م:'m',ن:'n'};
const skelFa=w=>[...w].map(c=>fa[c]||'').join('').replace(/(.)\1+/g,'$1');
const skelEn=w=>w.toLowerCase().replace(/tion/g,'Sn').replace(/sh/g,'S').replace(/ch/g,'C').replace(/ph/g,'f').replace(/th/g,'t').replace(/ck/g,'k').replace(/c(?=[eiy])/g,'s').replace(/[cq]/g,'k').replace(/x/g,'ks').replace(/v/g,'').replace(/[aeiouywh\s\-+#0-9]/g,'').replace(/(.)\1+/g,'$1');
function hint(text){
  const w=text.split(' '),known=terms.map(t=>[t,skelEn(t)]).filter(x=>x[1].length>=3).sort((a,b)=>b[1].length-a[1].length);
  const out=[];
  for(let i=0;i<w.length;){
    let found=null;
    for(const exact of [true,false])for(let n=3;n>0&&!found;n--){
      const g=w.slice(i,i+n).join(' ');
      if(i+n>w.length||!/[\u0600-\u06FF]/.test(g))continue;
      const k=skelFa(g),hit=exact?known.find(x=>x[1]===k):(k.length>=6&&!/ (و|را|به|از|که)$/.test(g)&&known.find(x=>same(k,x[1])&&Math.abs(k.length-x[1].length)<2));
      if(hit)found={g,n,t:hit[0]};
    }
    if(found){out.push(found.g+' ('+found.t+'؟)');i+=found.n}else out.push(w[i++]);
  }
  return out.join(' ');
}
function finish(shown,final){
  
  voiced=0;learn(final);
  return hint(shown);
}
// reconnect between sentences so the model gets newly learned terms
setInterval(()=>{if(on&&$('feed').checked&&fresh&&ws&&!ws.draft&&Date.now()-since>120000){fresh=false;connect()}},1000);
$('forget').onclick=()=>{tiers=[[],[],[]];rebuild();showTerms()};
showTerms();

const API='https://generativelanguage.googleapis.com/v1beta/';
function wav(chunks,n){
  const v=new DataView(new ArrayBuffer(44+n*2));
  const str=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
  str(0,'RIFF');v.setUint32(4,36+n*2,true);str(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,RATE,true);v.setUint32(28,RATE*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,n*2,true);
  let o=44;for(const c of chunks)for(const x of c){v.setInt16(o,x,true);o+=2}
  return new Uint8Array(v.buffer);
}
function cut(){
  if(len<RATE*3){buf=[];len=0;return}
  const lead=tail.reduce((s,c)=>s+c.length,0)/RATE,all=[...tail,...buf],audio=wav(all,all.reduce((s,c)=>s+c.length,0));
  tail=[];for(let i=buf.length-1,n=0;i>=0&&n<RATE*3;i--){tail.unshift(buf[i]);n+=buf[i].length}
  buf=[];len=0;quiet=0;
  setTimeout(()=>{
    if(ws&&ws.draft){add(ws.draft+' ');ws.committed=((ws.committed||'')+' '+ws.draft).trim();ws.draft='';$('temp').textContent=''}
    const span=part;newPart();
    const player2=document.createElement('audio');player2.controls=true;player2.src=URL.createObjectURL(new Blob([audio],{type:'audio/wav'}));span.after(player2);
    queue.push({span,audio,fails:0,pcm:new Int16Array(audio.buffer,44),lead});info('تکه در صف بازبینی ('+queue.length+')');work()},4000);
}
// ask the API which models this key has, so no model name is guessed
async function pickModel(key){
  const res=await fetch(API+'models?pageSize=200',{headers:{'x-goog-api-key':key}});
  if(!res.ok)throw new Error('فهرست مدل‌ها '+res.status);
  const names=(await res.json()).models.filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')).map(m=>m.name.replace('models/',''));
  // fixed order, strongest first; only those this key actually lists
  const flash=['gemini-3.8-flash','gemini-3.6-flash','gemini-3.5-flash-lite','gemini-3.1-flash-lite'].filter(n=>names.includes(n));
  if(!flash.length)throw new Error('هیچ مدل بازبینی مناسبی برای این کلید پیدا نشد');
  return flash;
}
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function apply(text,fixes){
  let n=0;const used=[];
  for(const f of fixes){
    if(!f||typeof f.right!=='string')continue;
    const words=String(f.wrong||'').trim().split(/[\s\u200c]+/).filter(Boolean);
    if(!words.length)continue;
    const re=new RegExp(words.map(esc).join('[\\s\\u200c]*'));
    if(re.test(text)){text=text.replace(re,()=>f.right);n++;used.push(f.right)}
  }
  return {text,n,used};
}
let models=[];
async function work(){
  if(alt()){queue.length=0;return} // the second-pass review needs a Google key
  if(busy||!queue.length)return;
  busy=true;const job=queue[0],key=$('key').value.trim();let wait=13000;
  info('در حال بازبینی… ('+queue.length+' تکه در صف)');
  try{
    if(!models.length||!job.fails)models=await pickModel(key);
    model=models[0];
    await addHoles(job,key);const draft=job.span.textContent;
    const prompt='صدای بخشی از یک کلاس و پیش‌نویس رونویسی آن را داری. استاد فارسی و انگلیسی را ترکیب می‌کند. فقط کلمه‌های غلط یا جاافتاده را اصلاح کن و جمله‌ها را بازنویسی نکن. لحن محاوره‌ای استاد را عیناً نگه دار و رسمی نکن (می‌شه را می‌شود ننویس). هیچ جمله‌ای را دو بار ننویس. اصطلاح انگلیسی با حروف انگلیسی باشد. متن داخل چهار نقطه، مثل ....کلمه....، حدس حذف‌شده است: با شنیدن صدا آن را بپذیر یا حذف کن. عبارت داخل پرانتز با علامت سؤال، مثل (utility base؟)، حدس شباهت تلفظ است: اگر صدا تأییدش کرد، عبارت فارسی و پرانتز را با آن اصطلاح جایگزین کن، وگرنه فقط پرانتز را حذف کن. چند ثانیه‌ی اول صدا تکرار پایان تکه‌ی قبل است و فقط برای زمینه است؛ متن آن را دوباره اضافه نکن. جای غیرقابل تشخیص ...... بگذار. خروجی فقط متن کامل همین تکه پس از اصلاح باشد، بدون هیچ توضیح. هر کلمه‌ای که درست است عیناً بماند و چیزی خلاصه یا حذف نشود. پنج نقطه یعنی صحبتی شنیده شده ولی نوشته نشده: آن را از روی صدا پیدا و سر جایش بنویس. اگر پیش‌نویس خالی است، خودت صدا را رونویسی کن. به عبارت‌های چندکلمه‌ای انگلیسی مثل set of actions خوب گوش کن، چون گاهی کامل جا افتاده‌اند. انگلیسی‌هایی را که با حروف فارسی نوشته شده‌اند به حروف انگلیسی برگردان.'+(terms.length?'\nاصطلاحات دیده‌شده در درس: '+terms.slice(-60).join(', '):'')+(job.holes&&job.holes.length?'\nصحبت در این بازه‌ها (ثانیه) نوشته نشده و جایشان با ..... مشخص است، با دقت خاص به کلمه‌های انگلیسی گوش کن: '+job.holes.map(h=>h[0].toFixed(1)+'-'+h[1].toFixed(1)).join('، ')+'. اگر نتوانستی تشخیص دهی، ..... را نگه دار.':'')+'\n\nپیش‌نویس:\n'+draft;
    const ask=$('lang').value==='en-US'?'You get the audio of part of an English class and a draft transcript. Fix only wrong or missing words, never rephrase or summarise. ..... marks speech that was not written: fill it from the audio, or keep it if unclear. ....word.... is a doubtful guess: keep or remove it based on the audio. The first seconds repeat the previous part; do not add them again. Return only the full corrected text of this part.\n\nDraft:\n'+draft:prompt;
    const res=await fetch(API+'models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{parts:[{text:ask},{inlineData:{mimeType:'audio/wav',data:b64(job.audio)}}]}],generationConfig:{temperature:0}}),signal:AbortSignal.timeout(240000)});
    if(!res.ok){
      const why=((await res.json().catch(()=>({}))).error||{}).message||'';
      throw new Error(res.status+' '+why.slice(0,150));
    }
    const out=((await res.json()).candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join('').replace(/```/g,'').trim();
    const now=job.span.textContent;
    // refuse an answer that lost a large part of the text
    if(!out||out.length<now.trim().length*0.7)throw new Error('پاسخ مدل ناقص بود');
    let earlier='';for(const s of $('final').querySelectorAll('span')){if(s===job.span)break;earlier+=s.textContent}
    const clean=tidy(dedupe(out,earlier))+'\n';
    const before=new Set(latin(now));job.span.textContent=clean;compareButton(job.span,now,clean);
    for(const t of latin(out))if(!before.has(t))learn(t,2);
    const changed=out!==now.trim();save();queue.shift();info('✔ تکه بازبینی شد ('+(changed?'اصلاح شد':'بدون تغییر')+'، '+model+'). در صف: '+queue.length);
  }catch(e){
    job.fails++;
    // try another model next time, and never throw a part away
    if(models.length>1){if(/^404/.test(e.message))models.shift();else models.push(models.shift())}
    wait=job.fails<4?20000:120000;
    if(job.fails>=4)queue.push(queue.shift());
    info('خطای بازبینی: '+(e.name==='TimeoutError'?'پاسخ مدل دیر شد':e.message)+' — با مدل دیگر دوباره تلاش می‌کنم.');
  }
  setTimeout(()=>{busy=false;work()},wait);
}
$('now').onclick=()=>cut();
let scanT,video,worker,prev=new Set();
async function scan(){
  if(!on||!$('scan').checked){if(on)scanT=setTimeout(scan,30000);return}
  let text='';
  try{
    const r=await chrome.scripting.executeScript({target:{tabId,allFrames:true},func:()=>document.body?document.body.innerText.slice(0,5000):''});
    text=r.map(x=>x.result).join('\n');
  }catch(e){}
  try{
    if(!video){video=document.createElement('video');video.muted=true;video.srcObject=new MediaStream(stream.getVideoTracks());await video.play()}
    const c=document.createElement('canvas');c.width=video.videoWidth;c.height=video.videoHeight;const g=c.getContext('2d');g.drawImage(video,0,0);const m=window.mask;if(m)g.fillRect(m[0]*c.width,m[1]*c.height,m[2]*c.width,m[3]*c.height);
    worker=worker||await Tesseract.createWorker('eng',1,{workerPath:chrome.runtime.getURL('lib/worker.min.js'),corePath:chrome.runtime.getURL('lib/core'),langPath:chrome.runtime.getURL('lib/lang'),workerBlobURL:false});
    const {data}=await worker.recognize(c);
    text+='\n'+data.lines.map(l=>l.words.filter(w=>w.confidence>80).map(w=>w.text).join(' ')).join('\n');
  }catch(e){console.error(e);$('words').textContent='خواندن تصویر صفحه ناموفق بود: '+e.message}
  if(!on)return;
  const found=[...new Set(text.match(/[A-Za-z][A-Za-z0-9+#\-]{3,}/g)||[])].filter(w=>!common.has(w.toLowerCase()));
  // only words that stayed on screen for two scans
  const stable=found.filter(w=>prev.has(w.toLowerCase())&&!terms.some(t=>t.toLowerCase()===w.toLowerCase()));
  prev=new Set(found.map(w=>w.toLowerCase()));
  if(stable.length)learn(stable.slice(0,20).join('\n'),0);
  scanT=setTimeout(scan,30000);
}
$('lang').value=get('gm-lang')||'fa-IR,en-US';$('lang').onchange=()=>put('gm-lang',$('lang').value);
const latin=t=>t.match(/[A-Za-z][A-Za-z0-9+#\-]+/g)||[];
$('now').onclick=()=>{if(len<RATE*3)return info(on?'هنوز صدای کافی ضبط نشده؛ چند ثانیه بعد بزنید.':'اول دکمه‌ی شروع را بزنید.');cut();info('تکه بریده شد، چند ثانیه صبر کنید…')};
setInterval(()=>{$('count').textContent=on?'ضبط این تکه: '+Math.round(len/RATE)+' ثانیه از حدود ۱۲۰ · در صف بازبینی: '+queue.length:''},1000);

function compareButton(span,live,fixed){
  const b=document.createElement('button');b.className='cmp';
  b.onclick=()=>{const showLive=!b.classList.contains('live');b.classList.toggle('live');span.textContent=showLive?live:fixed;save()};
  span.after(b);
}

let vad;
async function addHoles(job,key){
  if(job.holes)return;
  try{
    info('پیدا کردن جاافتادگی‌ها…');
    if(!vad){ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=chrome.runtime.getURL('lib/vad/');vad=await ort.InferenceSession.create(chrome.runtime.getURL('lib/vad/silero_vad_legacy.onnx'))}
    const res=await fetch(API+'models/gemini-3.5-transcribe:generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{parts:[{inlineData:{mimeType:'audio/wav',data:b64(job.audio)}}]}],generationConfig:{audioTranscriptionConfig:{wordTimestamp:true,languageCodes:$('lang').value.split(',')}}}),signal:AbortSignal.timeout(180000)});
    if(!res.ok)throw new Error(res.status+' '+(((await res.json().catch(()=>({}))).error||{}).message||'').slice(0,120));
    const words=((await res.json()).candidates?.[0]?.content?.parts||[]).flatMap(p=>p.audioTranscription?.words||[]).map(w=>({word:w.word||'',start:parseFloat(w.startOffset)||0,end:parseFloat(w.endOffset)||0}));
    if(!words.length)throw new Error('زمان کلمه‌ها برنگشت');
    job.holes=findHoles(await speechSpans(ort,vad,job.pcm),words,job.lead);
    const marked=markHoles(job.span.textContent,words,job.holes);
    job.span.textContent=marked+'\n';save();
    $('holes').textContent='آخرین تکه: '+job.holes.length+' بازه‌ی نوشته‌نشده پیدا شد.';
  }catch(e){
    job.holes=[];
    $('holes').textContent='جای خالی‌های این تکه مشخص نشد: '+e.message;
  }
}

// what is left of a transcript after the words already written
function after(done,text){
  const x=done.split(/\s+/).map(bare).filter(Boolean),b=text.split(/\s+/).filter(Boolean),y=b.map(bare);
  const L=Array.from({length:x.length+1},()=>new Array(y.length+1).fill(0));
  for(let i=x.length-1;i>=0;i--)for(let j=y.length-1;j>=0;j--)L[i][j]=x[i]===y[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  if(L[0][0]<x.length*0.5)return text;
  let end=0;
  for(let i=0,j=0;i<x.length&&j<y.length;){if(x[i]===y[j]){i++;j++;end=j}else if(L[i+1][j]>=L[i][j+1])i++;else j++}
  return b.slice(end).join(' ');
}

// Other providers: any speech-to-text model behind an OpenAI-style /audio/transcriptions endpoint.
// Google stays the default, so Google keys behave exactly as before.
function alt(){
  const key=$('key').value.trim(),base=$('base').value.trim().replace(/\/+$/,''),model=$('model').value.trim();
  if(/^(AIza|AQ\.)/.test(key))return null;
  if(base)return {key,base,model};
  if(key.startsWith('gsk_'))return {key,base:'https://api.groq.com/openai/v1',model:model||'whisper-large-v3'};
  if(key.startsWith('sk-')&&!key.startsWith('sk-or-'))return {key,base:'https://api.openai.com/v1',model:model||'gpt-4o-transcribe'};
  return null;
}
let altBuf=[],altLen=0,altVoice=0,altChain=Promise.resolve();
function altFeed(p,level){
  altBuf.push(p);altLen+=p.length;if(level>0.015)altVoice+=p.length;
  if((altLen>RATE*8&&level<0.01)||altLen>RATE*20)altFlush();
}
function altFlush(){
  const chunks=altBuf,n=altLen,voice=altVoice,cfg=alt();altBuf=[];altLen=altVoice=0;
  if(!cfg||voice<RATE*0.5)return; // silence makes some models invent text
  const audio=wav(chunks,n),lang=$('lang').value==='en-US'?'en':'fa';
  altChain=altChain.then(async()=>{
    for(let go=0;go<2;go++){
      try{
        const f=new FormData();f.append('file',new Blob([audio],{type:'audio/wav'}),'a.wav');f.append('model',cfg.model);f.append('language',lang);
        const res=await fetch(cfg.base+'/audio/transcriptions',{method:'POST',headers:{Authorization:'Bearer '+cfg.key},body:f,signal:AbortSignal.timeout(60000)});
        if(!res.ok)throw new Error(res.status+' '+(await res.text()).slice(0,120));
        const t=(await res.json()).text||'';if(t.trim()){add(t.trim()+' ');learn(t)}
        info('');return;
      }catch(e){info('خطای رونویسی: '+e.message);if(go)add('..... ')}
    }
  });
}
for(const id of ['base','model']){$(id).value=get('gm-'+id);$(id).onchange=()=>put('gm-'+id,$(id).value.trim())}
