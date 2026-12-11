# ReadScale — Per-Site Typography & Zoom Memory

> Dial in font family, text size, line spacing, and contrast per website—injected at document_start with zero flash.

**Manifest V3 (`v1.0.0`)** · Local-First · Zero Login · Zero Tracking

![ReadScale Preview](docs/preview.png)

## Overview
Customize font, size, line spacing, reading width, and warm eye-relief per website and remember it forever. Built using `Toolbar Action Popup, Content Script Page Integration, Background Service Worker` with `chrome.storage.local` persistence and zero external dependencies.

## Features
- Per-domain font presets (Site Default, Clean Sans, Book Serif, Mono, High-Legibility)
- Live sliders for Text Size, Line Spacing, Letter Spacing, and Reading Width
- Theme-safe Contrast Deepener + Warm Paper Eye-Relief preset (safe on dark-mode sites)
- Global Defaults toggle for unstyled websites + Reset Site & Clear All Saved Sites
- Protects icon fonts and code blocks cleanly from font overrides
- Zero-FOUC `document_start` CSS injection with automatic backfill on open tabs

## Reset & Data Controls
Dedicated recovery and reset actions are built into the UI so you can clear state cleanly at any point:

- `Clear`
- `Reset Site`
- `Use Current as Default`
- `Clear All`

## Permissions & Privacy
**Permissions declared in `manifest.json`:** `storage, activeTab, tabs, scripting`

- **`storage`**: Persists user preferences, rules, and local data inside `chrome.storage` without external servers.
- **`activeTab`**: Grants temporary access to the currently active tab solely upon explicit toolbar or shortcut invocation.
- **`tabs`**: Reads/manages open browser tabs, URLs, or titles only when performing user-initiated tab actions.
- **`scripting`**: Injects local styles or reader/helper scripts into pages when requested.

- **Host access (`<all_urls>`)**: Used solely for local DOM integration without sending page data off-device.

All data stays inside your browser profile. See [PRIVACY.md](PRIVACY.md).

## Install Locally (Developer Mode)
1. Clone or download this repository:
   ```bash
   git clone https://github.com/parthwagh9999/readscale.git
   ```
2. Open Chrome and go to `chrome://extensions`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the cloned `readscale` folder.

## Project Structure
```text
readscale/
.gitignore
LICENSE.md
PRIVACY.md
README.md
background.js
manifest.json
content/
  type_engine.js
docs/
  preview.png
icons/
  icon128.png
  icon16.png
  icon48.png
popup/
  popup.css
  popup.html
  popup.js
```

## License
Source-Available for **Personal, Non-Commercial Use Only**. See [LICENSE.md](LICENSE.md).
