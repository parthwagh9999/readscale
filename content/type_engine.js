// ReadScale — Zero-FOUC Per-Site Typography Engine
(() => {
  if (window.__rsTypeEngine) return;
  window.__rsTypeEngine = true;

  const HOST = location.hostname.replace(/^www\./, "").toLowerCase();
  const STYLE_ID = "readscale-injected-style";
  const FONTS = {
    default: "",
    sans: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    serif: 'Georgia, "Iowan Old Style", "Times New Roman", serif',
    mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
    legible: 'Verdana, Tahoma, "Segoe UI", sans-serif'
  };

  const ICON_EXCLUDE = ':not([class*="icon"]):not([class*="fa-"]):not(.material-icons):not(.material-symbols-outlined):not(svg):not(code):not(pre):not(kbd)';

  function parseRgbLuminance(colorStr = "") {
    const m = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/i);
    if (!m) return null;
    const alpha = m[4] !== undefined ? Number(m[4]) : 1;
    if (alpha === 0) return null;
    const [r, g, b] = [Number(m[1]), Number(m[2]), Number(m[3])].map((v) => v / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function isDarkPage() {
    const targets = [document.body, document.documentElement].filter(Boolean);
    for (const el of targets) {
      const lum = parseRgbLuminance(getComputedStyle(el).backgroundColor);
      if (lum !== null) return lum < 0.4;
    }
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches &&
      getComputedStyle(document.documentElement).colorScheme === "dark";
  }

  let currentRule = null;

  function applyRule(rule) {
    currentRule = rule || null;
    let el = document.getElementById(STYLE_ID);
    if (!rule || !rule.enabled) {
      el?.remove();
      return;
    }
    if (!el) {
      el = document.createElement("style");
      el.id = STYLE_ID;
      (document.head || document.documentElement).appendChild(el);
    }

    const darkBg = isDarkPage();
    const fontCss = FONTS[rule.font] ? `font-family: ${FONTS[rule.font]} !important;` : "";
    const scale = Math.max(0.7, Math.min(2.0, (Number(rule.sizePct) || 100) / 100));
    const lh = Math.max(1.1, Math.min(2.6, Number(rule.lineHeight) || 1.6));
    const letterPx = Number(rule.letterPx) || 0;
    const letter = letterPx !== 0 ? `letter-spacing: ${letterPx}px !important;` : "";
    const maxWidthPx = Number(rule.maxWidthPx) || 0;

    // Theme-safe contrast boost: darken text on light backgrounds, crisp light text on dark backgrounds
    const contrast = rule.contrastBoost
      ? `color: ${darkBg && !rule.warmTint ? "#F3F4F6" : "#111827"} !important;`
      : "";

    // Expand warmTint safely to main content wrappers when page is not already dark
    const warmCss = rule.warmTint && !darkBg
      ? `html, body, article, main, .markdown-body, .prose { background-color: #FAF6EE !important; color: #1F2937 !important; }`
      : "";

    const widthCss = maxWidthPx >= 480
      ? `article, main, .markdown-body, .prose { max-width: ${maxWidthPx}px !important; margin-left: auto !important; margin-right: auto !important; }`
      : "";

    const bodySelectors = [
      `article p${ICON_EXCLUDE}`,
      `main p${ICON_EXCLUDE}`,
      `.markdown-body p${ICON_EXCLUDE}`,
      `.prose p${ICON_EXCLUDE}`,
      `p${ICON_EXCLUDE}`,
      `li${ICON_EXCLUDE}`,
      `dd${ICON_EXCLUDE}`,
      `td${ICON_EXCLUDE}`,
      `th${ICON_EXCLUDE}`,
      `blockquote${ICON_EXCLUDE}`
    ].join(", ");

    const headingSelectors = [1, 2, 3, 4, 5, 6]
      .map((n) => `h${n}${ICON_EXCLUDE}`)
      .join(", ");

    el.textContent = `
      ${warmCss}
      ${widthCss}
      ${bodySelectors} {
        ${fontCss}
        font-size: calc(1em * ${scale}) !important;
        line-height: ${lh} !important;
        ${letter}
        ${contrast}
      }
      ${headingSelectors} {
        ${fontCss}
        ${letter}
        ${contrast}
        line-height: ${Math.max(1.15, Number((lh * 0.82).toFixed(2)))} !important;
      }
    `;
  }

  function resolveAndApply(rsSites = {}, rsGlobal = null) {
    const siteRule = rsSites[HOST];
    if (siteRule) {
      applyRule(siteRule);
    } else if (rsGlobal && rsGlobal.applyGlobally) {
      applyRule({ ...rsGlobal, enabled: true });
    } else {
      applyRule(null);
    }
  }

  chrome.storage.local.get(["rsSites", "rsGlobal"], ({ rsSites = {}, rsGlobal = null }) => {
    resolveAndApply(rsSites, rsGlobal);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      if (currentRule) applyRule(currentRule);
    }, { once: true });
  }

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") return;
    if (changes.rsSites || changes.rsGlobal) {
      chrome.storage.local.get(["rsSites", "rsGlobal"], ({ rsSites = {}, rsGlobal = null }) => {
        resolveAndApply(rsSites, rsGlobal);
      });
    }
  });

  chrome.runtime.onMessage.addListener((msg, _s, sendResponse) => {
    if (msg.type === "PING") sendResponse({ ok: true });
  });
})();
