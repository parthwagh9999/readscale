// ReadScale — MV3 Service Worker (Backfill Content Engine)
async function backfillTabs() {
  const tabs = await chrome.tabs.query({});
  for (const t of tabs) {
    if (!t.id || t.discarded || !t.url || !/^https?:/i.test(t.url)) continue;
    try {
      await chrome.scripting.executeScript({
        target: { tabId: t.id },
        files: ["content/type_engine.js"]
      });
    } catch {}
  }
}

chrome.runtime.onInstalled.addListener(() => {
  backfillTabs();
});

chrome.runtime.onStartup.addListener(() => {
  backfillTabs();
});
