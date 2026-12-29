// Starlight switch (iOS Style tab). Off = hand the tab back to Chrome's own new tab page.
document.documentElement.style.opacity = 0; // opacity keeps the search box focusable
chrome.storage.local.get({ newtab: true }).then(({ newtab }) => {
  if (newtab) document.documentElement.style.opacity = '';
  else chrome.tabs.update({ url: 'chrome://new-tab-page' });
}, () => document.documentElement.style.opacity = '');
