// Speech to Text (Jozve). The icon click that opens the popup also grants tab audio.
(()=>{
async function ensure(){
  if(!await chrome.offscreen.hasDocument())await chrome.offscreen.createDocument({url:'offscreen.html',reasons:['USER_MEDIA','WORKERS','BLOBS'],justification:'Transcribe tab audio'}).catch(()=>{});
}
// tab audio is only granted after the toolbar icon (or its shortcut) is used on that tab
// reuse the open tab of that assistant (and its chat); open one only when there is none
const AI={
  claude:{url:'https://claude.ai/*',home:'https://claude.ai/new',chat:'/chat/',input:'[data-testid="chat-input"],div[contenteditable="true"]',send:'button[aria-label="Send message"],button[aria-label="Send Message"]'},
  chatgpt:{url:'https://chatgpt.com/*',home:'https://chatgpt.com/',chat:'/c/',input:'#prompt-textarea',send:'[data-testid="send-button"],#composer-submit-button,button[aria-label="Send prompt"]'}
};
// runs inside the assistant's page
async function typeAndSend(text,input,button){
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const find=()=>[...document.querySelectorAll(input+',div.ProseMirror[contenteditable="true"]')].find(e=>e.offsetParent!==null||e.getClientRects().length);
  const probe=text.slice(0,20),has=b=>(b.value??b.textContent).includes(probe);
  let box,typed=false;
  // the page may replace its input while it is still starting, so check the text really stayed
  for(let i=0;i<50&&!typed;i++){
    await wait(300);box=find();if(!box)continue;
    box.focus();
    if(!has(box)){
      if(box.tagName==='TEXTAREA'){Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(box,text);box.dispatchEvent(new Event('input',{bubbles:true}))}
      else if(!document.execCommand('insertText',false,text)||!has(box)){
        const data=new DataTransfer();data.setData('text/plain',text);
        box.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));
      }
    }
    await wait(500);box=find();typed=!!box&&has(box);
  }
  if(!typed)return 'could not type into the message box';
  for(let i=0;i<20;i++){
    const send=document.querySelector(button);
    if(send&&!send.disabled){send.click();return ''}
    await wait(200);
  }
  box.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',keyCode:13,bubbles:true,cancelable:true}));
  await wait(600);return find()&&has(find())?'the text is in the box, press send':'';
}
async function askAI(name,text){
  const ai=AI[name];
  const tabs=await chrome.tabs.query({url:ai.url}),saved=(await chrome.storage.session.get(name))[name];
  let tab=tabs.find(t=>t.id===saved)||tabs.find(t=>t.url.includes(ai.chat))||tabs[0];
  if(!tab)tab=await chrome.tabs.create({url:ai.home});
  await chrome.storage.session.set({[name]:tab.id});
  await chrome.tabs.update(tab.id,{active:true});await chrome.windows.update(tab.windowId,{focused:true});
  // a new tab has to finish loading before there is anything to type into
  for(let i=0;i<60&&(await chrome.tabs.get(tab.id)).status!=='complete';i++)await new Promise(r=>setTimeout(r,250));
  const [r]=await chrome.scripting.executeScript({target:{tabId:tab.id},args:[text,ai.input,ai.send],func:typeAndSend});
  if(r.result)throw new Error(r.result);
}
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if(m.to!=='bg')return;
  (async()=>{
    if(m.cmd==='card'){
      // tabs opened before the extension was (re)loaded do not have the content script yet
      const show=()=>chrome.tabs.sendMessage(m.tab,{cmd:'stt'},{frameId:0});
      try{await show()}catch(e){await chrome.scripting.executeScript({target:{tabId:m.tab},files:['jozve-content.js']});await show()}
      return {ok:true};
    }
    if(m.cmd==='ensure'){await ensure();return true}
    if(m.cmd==='pagetext'){const r=await chrome.scripting.executeScript({target:{tabId:m.tab,allFrames:true},func:()=>document.body?document.body.innerText.slice(0,5000):''});return r.map(x=>x.result).join('\n')}
    if(m.cmd==='ask'){await askAI(m.ai,m.text);return {ok:true}}
    if(m.cmd==='start'){
      await ensure();const id=m.tab||sender.tab.id;
      if(m.lang)await chrome.runtime.sendMessage({to:'off',cmd:'set',id:'lang',value:m.lang});
      const streamId=await chrome.tabCapture.getMediaStreamId({targetTabId:id});
      await chrome.runtime.sendMessage({to:'off',cmd:'start',streamId,tab:id});return {ok:true};
    }
  })().then(reply,e=>reply({error:e.message}));
  return true;
});
})();
