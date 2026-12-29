// offscreen documents only have chrome.runtime: route the two other calls app.js makes
chrome.tabCapture={getMediaStreamId:async()=>window.streamId};
chrome.scripting={executeScript:async()=>[{result:await chrome.runtime.sendMessage({to:'bg',cmd:'pagetext',tab:tabId})||''}]};
