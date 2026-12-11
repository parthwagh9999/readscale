// ReadScale Popup Controller
const $ = (id) => document.getElementById(id);

let currentHost = "";
let currentTabId = null;
let toastTimer = null;

const DEF = {
  enabled: true,
  font: "sans",
  sizePct: 115,
  lineHeight: 1.65,
  letterPx: 0,
  maxWidthPx: 0,
  contrastBoost: false,
  warmTint: false
};

function toast(m) {
  const t = $("toast");
  t.textContent = m;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 1700);
}

function getWebHost(url = "") {
  try {
    const u = new URL(url);
    if (!/^https?:$/i.test(u.protocol)) return "";
    return u.hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

async function ensureEngineInjected(tabId) {
  if (!tabId) return;
  try {
    await chrome.tabs.sendMessage(tabId, { type: "PING" });
  } catch {
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ["content/type_engine.js"]
      });
    } catch {}
  }
}

function setSiteControlsEnabled(enabled) {
  $("internalBanner").classList.toggle("hidden", enabled);
  $("siteToggle").disabled = !enabled;
  $("controlsCard").classList.toggle("is-disabled", !enabled);
  $("reliefCard").classList.toggle("is-disabled", !enabled);
  $("saveGlobalBtn").disabled = !enabled;
  document.querySelectorAll("#controlsCard input, #controlsCard button, #reliefCard input, #reliefCard button").forEach((el) => {
    el.disabled = !enabled;
  });
}

async function loadRule() {
  const { rsSites = {}, rsGlobal = null } = await chrome.storage.local.get(["rsSites", "rsGlobal"]);
  $("savedCount").textContent = `${Object.keys(rsSites).length} site(s) styled`;
  const siteRule = currentHost ? rsSites[currentHost] : null;
  if (siteRule) {
    return { ...DEF, ...siteRule };
  }
  if (rsGlobal?.applyGlobally) {
    return { ...DEF, ...rsGlobal, enabled: true };
  }
  return { ...DEF, enabled: false };
}

let saveQueue = Promise.resolve();
let engineChecked = false;
function savePatch(patch) {
  if (!currentHost) {
    toast("Unavailable on Chrome internal pages");
    return Promise.resolve();
  }
  saveQueue = saveQueue.then(async () => {
    if (!engineChecked) {
      engineChecked = true;
      await ensureEngineInjected(currentTabId);
    }
    const { rsSites = {} } = await chrome.storage.local.get("rsSites");
    const next = { ...DEF, ...(rsSites[currentHost] || {}), ...patch };
    rsSites[currentHost] = next;
    await chrome.storage.local.set({ rsSites });
    render();
  });
  return saveQueue;
}

async function render() {
  const { rsSites = {}, rsGlobal = {} } = await chrome.storage.local.get(["rsSites", "rsGlobal"]);
  const r = await loadRule();

  setSiteControlsEnabled(Boolean(currentHost));
  $("globalToggle").checked = Boolean(rsGlobal.applyGlobally);

  $("siteToggle").checked = Boolean(r.enabled);
  $("sizeRange").value = r.sizePct;
  $("sizeVal").textContent = `${r.sizePct}%`;
  $("lhRange").value = r.lineHeight;
  $("lhVal").textContent = Number(r.lineHeight).toFixed(2);
  $("letterRange").value = r.letterPx || 0;
  $("letterVal").textContent = `${Number(r.letterPx || 0).toFixed(1)}px`;
  const widthVal = Number(r.maxWidthPx) >= 500 ? Number(r.maxWidthPx) : 480;
  $("widthRange").value = widthVal;
  $("widthVal").textContent = widthVal >= 500 ? `${widthVal}px` : "Auto";

  $("contrastToggle").checked = Boolean(r.contrastBoost);
  $("warmToggle").checked = Boolean(r.warmTint);
  document.querySelectorAll("#fontGrid .font-tile").forEach((b) => b.classList.toggle("active", b.dataset.f === r.font));

  const sc = $("siteChips");
  sc.textContent = "";
  const domains = Object.keys(rsSites);
  if (!domains.length) {
    const sp = document.createElement("span");
    sp.className = "sub";
    sp.textContent = "No sites saved yet.";
    sc.appendChild(sp);
  } else {
    domains.forEach((dom) => {
      const p = document.createElement("span");
      p.className = "pill muted";
      p.style.cursor = "pointer";
      p.textContent = `${dom} ×`;
      p.title = `Remove ${dom}`;
      p.addEventListener("click", async () => {
        const { rsSites: latest = {} } = await chrome.storage.local.get("rsSites");
        delete latest[dom];
        await chrome.storage.local.set({ rsSites: latest });
        toast(`Removed ${dom}`);
        render();
      });
      sc.appendChild(p);
    });
  }
}

(async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  currentTabId = tab?.id || null;
  currentHost = getWebHost(tab?.url);
  $("domainLbl").textContent = currentHost || "Internal Chrome page";
  if (currentHost && currentTabId) {
    await ensureEngineInjected(currentTabId);
  }
  await render();
})();

$("siteToggle").addEventListener("change", (e) => savePatch({ enabled: e.target.checked }));
$("sizeRange").addEventListener("input", (e) => savePatch({ enabled: true, sizePct: Number(e.target.value) }));
$("lhRange").addEventListener("input", (e) => savePatch({ enabled: true, lineHeight: Number(e.target.value) }));
$("letterRange").addEventListener("input", (e) => savePatch({ enabled: true, letterPx: Number(e.target.value) }));
$("widthRange").addEventListener("input", (e) => {
  const raw = Number(e.target.value);
  savePatch({ enabled: true, maxWidthPx: raw >= 500 ? raw : 0 });
});
$("contrastToggle").addEventListener("change", (e) => savePatch({ enabled: true, contrastBoost: e.target.checked }));
$("warmToggle").addEventListener("change", (e) => savePatch({ enabled: true, warmTint: e.target.checked }));
document.querySelectorAll("#fontGrid .font-tile").forEach((b) =>
  b.addEventListener("click", () => savePatch({ enabled: true, font: b.dataset.f }))
);

$("eyePresetBtn").addEventListener("click", () => {
  if (!currentHost) return;
  savePatch({
    enabled: true,
    font: "serif",
    sizePct: 118,
    lineHeight: 1.72,
    letterPx: 0.2,
    maxWidthPx: 720,
    contrastBoost: true,
    warmTint: true
  });
  toast("Eye-Relief applied!");
});

$("resetBtn").addEventListener("click", async () => {
  if (!currentHost) return;
  const { rsSites = {} } = await chrome.storage.local.get("rsSites");
  delete rsSites[currentHost];
  await chrome.storage.local.set({ rsSites });
  toast("Site reset to default");
  render();
});

$("globalToggle").addEventListener("change", async (e) => {
  const { rsGlobal = {} } = await chrome.storage.local.get("rsGlobal");
  await chrome.storage.local.set({ rsGlobal: { ...DEF, ...rsGlobal, applyGlobally: e.target.checked } });
  if (currentHost && currentTabId) await ensureEngineInjected(currentTabId);
  toast(e.target.checked ? "Global defaults enabled" : "Global defaults disabled");
  render();
});

$("saveGlobalBtn").addEventListener("click", async () => {
  if (!currentHost) return;
  const current = await loadRule();
  await chrome.storage.local.set({ rsGlobal: { ...current, applyGlobally: true } });
  toast("Saved as global default");
  render();
});

$("clearAllSitesBtn").addEventListener("click", () => $("clearSitesConfirm").classList.remove("hidden"));
$("cancelClearSitesBtn").addEventListener("click", () => $("clearSitesConfirm").classList.add("hidden"));
$("confirmClearSitesBtn").addEventListener("click", async () => {
  $("clearSitesConfirm").classList.add("hidden");
  await chrome.storage.local.set({ rsSites: {} });
  toast("Cleared all saved sites");
  render();
});
