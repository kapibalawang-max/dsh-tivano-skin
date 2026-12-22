window.__ModuleLoader__.load({
  id: 'dsh-tivano-skin',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const ATTR = 'data-tivano-skin'
    const STORE_KEY = 'dsh-tivano-skin:settings'
    const DEFAULTS = { transparency: 0, appearance: 'system', accent: 'system', wallpaper: '', weather: true, nav: true, width: 'default', motion: 'on' }
    const ACCENTS = [
      { id: 'system', name: '系统强调色', light: 'rgb(135 181 89)', dark: 'rgb(135 181 89)' },
      { id: 'breeze', name: '牛油果', light: 'rgb(123 165 143)', dark: 'rgb(123 165 143)' },
      { id: 'everforest', name: '抹茶绿', light: 'rgb(141 161 1)', dark: 'rgb(167 192 128)' },
      { id: 'matrix', name: '翡翠绿', light: 'rgb(0 161 82)', dark: 'rgb(0 230 118)' },
      { id: 'nord', name: '冰川蓝', light: 'rgb(94 129 172)', dark: 'rgb(136 192 208)' },
      { id: 'github', name: '海蓝', light: 'rgb(9 105 218)', dark: 'rgb(68 147 248)' },
      { id: 'nightOwl', name: '天空蓝', light: 'rgb(72 118 214)', dark: 'rgb(130 170 255)' },
      { id: 'catppuccin', name: '薰衣草紫', light: 'rgb(136 57 239)', dark: 'rgb(203 166 247)' },
      { id: 'rosePine', name: '玫瑰粉', light: 'rgb(180 99 122)', dark: 'rgb(235 111 146)' },
      { id: 'monokai', name: '覆盆子红', light: 'rgb(211 23 95)', dark: 'rgb(249 38 114)' },
      { id: 'claude', name: '珊瑚红', light: 'rgb(181 101 74)', dark: 'rgb(206 126 100)' },
      { id: 'ayu', name: '蜂蜜黄', light: 'rgb(201 138 18)', dark: 'rgb(230 180 80)' },
    ]
    let settings = loadSettings()
    let weatherEl = null
    let weatherTimer = null

    function prefetchAsset(url) {
      try {
        if (typeof fetch !== 'function') return
        const init = { credentials: 'same-origin', cache: 'force-cache' }
        if (typeof AbortController === 'function') init.signal = new AbortController().signal
        fetch(url, init).then(res => {
          if (res.body && typeof res.body.cancel === 'function') res.body.cancel()
        }).catch(() => {})
      } catch {}
    }

    function loadSettings() {
      try {
        const raw = localStorage.getItem(STORE_KEY)
        if (!raw) return { ...DEFAULTS }
        const parsed = JSON.parse(raw)
        const merged = { ...DEFAULTS, ...(parsed && typeof parsed === 'object' ? parsed : {}) }
        if (merged.accent === 'green' || merged.accent === 'blue' || merged.accent === 'purple' || merged.accent === 'orange' || merged.accent === 'pink' || merged.accent === 'teal') merged.accent = 'system'
        if (!ACCENTS.some(item => item.id === merged.accent)) merged.accent = 'system'
        if (merged.width !== 'default' && merged.width !== 'full') merged.width = 'default'
        if (merged.nav !== false) merged.nav = true
        return merged
      } catch {
        return { ...DEFAULTS }
      }
    }

    const CSS = `
/* ---------- Tivano skin: tokens ---------- */
body[data-tivano-skin] {
  /* light: matched to Tivano's solid light look (transparency 0) */
  --tv-canvas: rgb(255 255 255);
  --tv-window-canvas: color-mix(in srgb, var(--tv-canvas) calc(var(--tv-window-alpha, 1) * 100%), transparent);
  --tv-card: rgb(253 253 253);
  --tv-card-edge: rgb(15 23 42 / 0.05);
  --tv-card-shadow: 0 4px 14px rgb(0 0 0 / 0.08);
  --tv-input: rgb(255 255 255);
  --tv-layer-1: rgb(250 250 250);
  --tv-layer-2: rgb(242 242 242);
  --tv-layer-3: rgb(232 232 232);
  --tv-bubble: color-mix(in srgb, var(--tv-accent) 16%, rgb(232 232 232));
  --tv-ink: rgb(28 28 30);
  --tv-ink-2: rgb(107 107 109);
  --tv-ink-3: rgb(112 112 114);
  --tv-hover: rgb(0 0 0 / 0.055);
  --tv-active: rgb(0 0 0 / 0.115);
  --tv-border: rgb(0 0 0 / 0.08);
  --tv-border-strong: rgb(0 0 0 / 0.14);
  --tv-accent: rgb(106 170 82);
  --tv-accent-soft: color-mix(in srgb, var(--tv-accent) 14%, transparent);
  --tv-link: color-mix(in srgb, var(--tv-accent) 65%, rgb(15 15 15));
  --tv-selection: color-mix(in srgb, var(--tv-accent) 26%, transparent);
  --tv-glass: rgb(0 0 0 / 0.045);
  --tv-glass-hover: rgb(0 0 0 / 0.08);
  --tv-glass-composer-bg: rgb(255 255 255 / 0.35);
  --tv-glass-rim-top: rgb(15 23 42 / 0.16);
  --tv-glass-rim-mid: rgb(15 23 42 / 0.16);
  --tv-glass-rim-bottom: rgb(15 23 42 / 0.16);
  --tv-glass-composer-shadow: 0 1px 2px rgb(0 0 0 / 0.04), 0 12px 30px rgb(0 0 0 / 0.07);
}

body[data-tivano-skin][data-tivano-appearance="dark"] {
  /* dark: sampled from Tivano (canvas #040404, card #171717, input #1d1d1d, green #85b258) */
  --tv-canvas: rgb(4 4 4);
  --tv-card: rgb(23 23 23);
  --tv-card-edge: rgb(255 255 255 / 0.10);
  --tv-card-shadow: 0 4px 14px rgb(0 0 0 / 0.30);
  --tv-input: rgb(29 29 29);
  --tv-layer-1: rgb(20 20 20);
  --tv-layer-2: rgb(29 29 29);
  --tv-layer-3: rgb(38 38 38);
  --tv-bubble: color-mix(in srgb, var(--tv-accent) 15%, rgb(30 30 32));
  --tv-ink: rgb(217 217 217);
  --tv-ink-2: rgb(148 148 148);
  --tv-ink-3: rgb(136 136 139);
  --tv-hover: rgb(255 255 255 / 0.065);
  --tv-active: rgb(255 255 255 / 0.11);
  --tv-border: rgb(255 255 255 / 0.08);
  --tv-border-strong: rgb(255 255 255 / 0.14);
  --tv-accent: rgb(135 181 89);
  --tv-accent-soft: color-mix(in srgb, var(--tv-accent) 16%, transparent);
  --tv-link: var(--tv-accent);
  --tv-selection: color-mix(in srgb, var(--tv-accent) 34%, transparent);
  --tv-glass: rgb(255 255 255 / 0.06);
  --tv-glass-hover: rgb(255 255 255 / 0.1);
  --tv-glass-composer-bg: rgb(120 130 140 / 0.22);
  --tv-glass-rim-top: rgb(190 206 222 / 0.28);
  --tv-glass-rim-mid: rgb(171 190 209 / 0.10);
  --tv-glass-rim-bottom: rgb(190 206 222 / 0.24);
  --tv-glass-composer-shadow: 0 16px 40px rgb(0 0 0 / 0.4);
}

body[data-tivano-skin][data-tivano-accent="breeze"] { --tv-accent: rgb(123 165 143); }
body[data-tivano-skin][data-tivano-accent="everforest"] { --tv-accent: rgb(141 161 1); }
body[data-tivano-skin][data-tivano-accent="matrix"] { --tv-accent: rgb(0 161 82); }
body[data-tivano-skin][data-tivano-accent="nord"] { --tv-accent: rgb(94 129 172); }
body[data-tivano-skin][data-tivano-accent="github"] { --tv-accent: rgb(9 105 218); }
body[data-tivano-skin][data-tivano-accent="nightOwl"] { --tv-accent: rgb(72 118 214); }
body[data-tivano-skin][data-tivano-accent="catppuccin"] { --tv-accent: rgb(136 57 239); }
body[data-tivano-skin][data-tivano-accent="rosePine"] { --tv-accent: rgb(180 99 122); }
body[data-tivano-skin][data-tivano-accent="monokai"] { --tv-accent: rgb(211 23 95); }
body[data-tivano-skin][data-tivano-accent="claude"] { --tv-accent: rgb(181 101 74); }
body[data-tivano-skin][data-tivano-accent="ayu"] { --tv-accent: rgb(201 138 18); }
body[data-tivano-skin][data-tivano-appearance="dark"][data-tivano-accent="breeze"] { --tv-accent: rgb(123 165 143); }
body[data-tivano-skin][data-tivano-appearance="dark"][data-tivano-accent="everforest"] { --tv-accent: rgb(167 192 128); }
body[data-tivano-skin][data-tivano-appearance="dark"][data-tivano-accent="matrix"] { --tv-accent: rgb(0 230 118); }
body[data-tivano-skin][data-tivano-appearance="dark"][data-tivano-accent="nord"] { --tv-accent: rgb(136 192 208); }
body[data-tivano-skin][data-tivano-appearance="dark"][data-tivano-accent="github"] { --tv-accent: rgb(68 147 248); }
body[data-tivano-skin][data-tivano-appearance="dark"][data-tivano-accent="nightOwl"] { --tv-accent: rgb(130 170 255); }
body[data-tivano-skin][data-tivano-appearance="dark"][data-tivano-accent="catppuccin"] { --tv-accent: rgb(203 166 247); }
body[data-tivano-skin][data-tivano-appearance="dark"][data-tivano-accent="rosePine"] { --tv-accent: rgb(235 111 146); }
body[data-tivano-skin][data-tivano-appearance="dark"][data-tivano-accent="monokai"] { --tv-accent: rgb(249 38 114); }
body[data-tivano-skin][data-tivano-appearance="dark"][data-tivano-accent="claude"] { --tv-accent: rgb(206 126 100); }
body[data-tivano-skin][data-tivano-appearance="dark"][data-tivano-accent="ayu"] { --tv-accent: rgb(230 180 80); }

body[data-tivano-skin] {
  color-scheme: light;
}

body[data-tivano-skin][data-tivano-appearance="dark"] {
  color-scheme: dark;
}

body[data-tivano-skin] {
  --dsw-alias-bg-base: var(--tv-canvas) !important;
  --dsw-alias-bg-layer-1: var(--tv-layer-1) !important;
  --dsw-alias-bg-layer-2: var(--tv-layer-2) !important;
  --dsw-alias-bg-layer-3: var(--tv-layer-3) !important;
  --dsw-specific-sidebar-fill: var(--tv-card) !important;
  --dsw-specific-input-major: var(--tv-input) !important;
  --dsw-specific-bubble: var(--tv-bubble) !important;
  --dsw-specific-sidebar-nav-item-active: var(--tv-active) !important;
  --dsw-specific-sidebar-nav-item-active-accent: var(--tv-active) !important;
  --dsw-specific-sidebar-glass-fill: var(--tv-glass) !important;
  --dsw-specific-sidebar-glass-collapsed-fill: var(--tv-glass) !important;
  --dsw-specific-sidebar-glass-hover: var(--tv-glass-hover) !important;
  --dsw-specific-sidebar-glass-collapsed-hover: var(--tv-glass-hover) !important;
  --dsw-alias-label-primary: var(--tv-ink) !important;
  --dsw-alias-label-secondary: var(--tv-ink-2) !important;
  --dsw-alias-label-tertiary: var(--tv-ink-3) !important;
  --dsw-alias-label-caption: var(--tv-ink-3) !important;
  --dsw-alias-border-l1: var(--tv-border) !important;
  --dsw-alias-border-l2: var(--tv-border) !important;
  --dsw-alias-border-l3: var(--tv-border) !important;
  --dsw-alias-border-l4: var(--tv-border-strong) !important;
  --dsw-alias-interactive-bg-hover: var(--tv-hover) !important;
  --dsw-alias-interactive-bg-active: var(--tv-active) !important;
  --dsw-alias-interactive-bg-hover-solid: var(--tv-layer-2) !important;
  --dsw-alias-brand-primary-new-colorprimary-new-color: var(--tv-accent) !important;
  --dsw-alias-state-business-primary: var(--tv-accent) !important;
  --dsw-alias-state-business-tertiary: var(--tv-accent-soft) !important;
  --dsw-alias-link: var(--tv-link) !important;
  --dsw-alias-trajectory-accent: var(--tv-accent) !important;
  --dsw-alias-label-deep-diving: color-mix(in srgb, var(--tv-accent) 70%, var(--tv-ink)) !important;
  --dsw-alias-label-deep-diving-shimmer: color-mix(in srgb, var(--tv-accent) 35%, var(--tv-ink)) !important;
  --dsw-alias-button-info-fill: var(--tv-accent) !important;
  --dsw-alias-button-info-hover: color-mix(in srgb, var(--tv-accent) 86%, white) !important;
  --dsw-alias-interactive-bg-hover-accent: var(--tv-accent-soft) !important;
  --dsw-focus-ring-color: var(--tv-accent) !important;
  background-color: var(--tv-canvas) !important;
  background-image: var(--tv-wallpaper, none) !important;
  background-position: center !important;
  background-size: cover !important;
  background-repeat: no-repeat !important;
  background-attachment: fixed !important;
}

html:has(body[data-tivano-skin]) {
  background: transparent !important;
}

html[data-platform="darwin"] body[data-tivano-skin],
body[data-tivano-skin][data-tivano-wallpaper="on"] {
  background-color: transparent !important;
}

body[data-tivano-skin] > #root {
  background-color: transparent !important;
}

/* ---------- frame: one canvas behind sidebar, content and right sidebar ---------- */
body[data-tivano-skin][data-tivano-wallpaper="on"] {
  --tv-window-canvas: color-mix(in srgb, var(--tv-canvas) calc(var(--tv-window-alpha, 1) * 65%), transparent);
}

body[data-tivano-skin] [class*="_frame"]:has(> [data-rightbar-col]) {
  background: var(--tv-window-canvas) !important;
  background-image: none !important;
}

/* ---------- left sidebar: rounded card ---------- */
body[data-tivano-skin] [class*="_frame"] > [class*="_sidebarCol"] {
  background: transparent !important;
  background-image: none !important;
  border-right: 0 !important;
  padding: 8px 0 8px 8px !important;
  box-sizing: border-box !important;
}

body[data-tivano-skin] [class*="_frame"][data-sidebar-collapsed] > [class*="_sidebarCol"] {
  padding: 0 !important;
}
body[data-tivano-skin] [class*="_frame"]:not([data-sidebar-collapsed]):not([data-sidebar-drawer]):not([data-animating]) > [class*="_sidebarCol"] {
  overflow: visible !important;
  position: relative !important;
  z-index: 5;
}


body[data-tivano-skin] [class*="_sidebarCol"] [class*="_root"]:has(> [class*="_logoRow"]) {
  width: 100% !important;
  max-width: 100% !important;
  height: 100% !important;
  box-sizing: border-box !important;
  background: rgb(252 252 252 / 0.78) !important;
  border: 0.5px solid var(--tv-card-edge) !important;
  border-radius: 20px !important;
  box-shadow: var(--tv-card-shadow) !important;
  overflow: hidden !important;
  --dsw-specific-sidebar-fill: rgb(252 252 252 / 0.78) !important;
}


body[data-tivano-skin][data-tivano-appearance="dark"] [class*="_sidebarCol"] [class*="_root"]:has(> [class*="_logoRow"]) {
  background: rgb(255 255 255 / 0.075) !important;
  --dsw-specific-sidebar-fill: rgb(255 255 255 / 0.075) !important;
}

/* ---------- content area: same ground as around the card ---------- */
body[data-tivano-skin] [class*="_frame"] > [class*="_centerCol"] {
  background: transparent !important;
  border-left: 0 !important;
  border-right: 0 !important;
  --dsw-alias-bg-base: transparent !important;
}

/* ---------- right sidebar: same ground as around the card ---------- */
body[data-tivano-skin] [class*="_frame"] > [data-rightbar-col] {
  background: transparent !important;
  --dsw-alias-bg-base: transparent !important;
}

body[data-tivano-skin] [class*="_frame"][data-rightbar-fullscreen] > [data-rightbar-col] {
  background: transparent !important;
}

body[data-tivano-skin] [class*="_frame"] > [data-shell-bottom] {
  background: transparent !important;
}

body[data-tivano-skin] ::selection {
  background: var(--tv-selection);
  color: var(--tv-ink);
}

/* ---------- conversation header: larger title, no rule below ---------- */
body[data-tivano-skin] [class*="_centerCol"] header[class*="_header"] {
  border-bottom: 0 !important;
}

body[data-tivano-skin] [class*="_centerCol"] header[class*="_header"] [class*="_crumbCurrent"],
body[data-tivano-skin] [class*="_centerCol"] header[class*="_header"] button[class*="_crumb"] {
  font-size: 16px !important;
  line-height: 24px !important;
}

/* ---------- composer: transparent glass card ---------- */
body[data-tivano-skin] [data-composer-seat] {
  background: transparent !important;
  background-image: none !important;
}

body[data-tivano-skin] [data-composer-card] {
  position: relative !important;
  background: var(--tv-glass-composer-bg) !important;
  -webkit-backdrop-filter: blur(10px) saturate(1.45) brightness(1.04) !important;
  backdrop-filter: blur(10px) saturate(1.45) brightness(1.04) !important;
  border: 0 !important;
  border-radius: 26px !important;
  box-shadow: var(--tv-glass-composer-shadow) !important;
}

@supports ((backdrop-filter: url(#tv-liquid-glass)) or (-webkit-backdrop-filter: url(#tv-liquid-glass))) {
  body[data-tivano-skin] [data-composer-card] {
    -webkit-backdrop-filter: url(#tv-liquid-glass) blur(8px) saturate(1.45) brightness(1.04) !important;
    backdrop-filter: url(#tv-liquid-glass) blur(8px) saturate(1.45) brightness(1.04) !important;
  }
}

/* ---------- composer input line: slightly tighter ---------- */
body[data-tivano-skin] [data-composer-card] {
  gap: 10px !important;
  line-height: calc(22px + var(--dsh-content-font-delta, 0px)) !important;
}

body[data-tivano-skin] [data-composer-card] [data-composer-input] {
  min-height: 32px !important;
  padding-top: 2px !important;
}

body[data-tivano-skin] [class*="_hero"] [data-composer-card] [data-composer-input] {
  min-height: 46px !important;
}

body[data-tivano-skin] [data-composer-card] [class*="_placeholder"] {
  inset: 2px 8px auto 14px !important;
}

/* ---------- composer bottom row: compact controls ---------- */
body[data-tivano-skin] [data-composer-card]::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 2;
  padding: 0.5px;
  border-radius: inherit;
  background: linear-gradient(180deg, var(--tv-glass-rim-top), var(--tv-glass-rim-mid) 38%, var(--tv-glass-rim-bottom));
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  pointer-events: none;
}

body[data-tivano-skin] [data-composer-card]::after {
  display: none !important;
}

body[data-tivano-skin] [data-composer-card] > [class*="_row"] {
  gap: 8px !important;
  padding: 2px 8px 6px !important;
}

body[data-tivano-skin] [data-composer-card] > [class*="_row"] [class*="_tools"],
body[data-tivano-skin] [data-composer-card] > [class*="_row"] [class*="_modes"],
body[data-tivano-skin] [data-composer-card] > [class*="_row"] [class*="_trailing"] {
  gap: 6px !important;
}

body[data-tivano-skin] [data-composer-card] button[class$="_add"] {
  width: 26px !important;
  height: 26px !important;
  border-radius: 8px !important;
  background: transparent !important;
}

body[data-tivano-skin] [data-composer-card] button[class$="_add"]:hover:not(:disabled) {
  background: var(--tv-hover) !important;
}

body[data-tivano-skin] [data-composer-card] button[class$="_add"] svg {
  width: 13px !important;
  height: 13px !important;
}

body[data-tivano-skin] [data-composer-card] button[class$="_primary"] {
  width: 26px !important;
  height: 26px !important;
  border-radius: 999px !important;
}

body[data-tivano-skin] [data-composer-card] button[class$="_primary"] svg {
  width: 14px !important;
  height: 14px !important;
}

body[data-tivano-skin] [data-composer-card] button[class$="_trigger"],
body[data-tivano-skin] [data-composer-card] button[class$="_seat"] {
  height: 24px !important;
  padding: 0 4px 0 8px !important;
  gap: 2px !important;
  border-radius: 6px !important;
  font-size: 12px !important;
  line-height: 18px !important;
}

body[data-tivano-skin] [data-composer-card] button[class$="_trigger"] > span[class$="_triggerIcon"] {
  display: none !important;
}

body[data-tivano-skin] [data-composer-card] button[class$="_trigger"] svg[class$="_triggerIcon"] {
  width: 14px !important;
  height: 14px !important;
}

/* ---------- workspace folder icon: Tivano-style filled folder ---------- */
body[data-tivano-skin] [data-row-key^="workspace:"] [class*="_folder"] svg {
  display: none !important;
}

body[data-tivano-skin] [data-row-key^="workspace:"] [class*="_folder"]::before {
  content: '';
  display: block;
  width: 16px;
  height: 16px;
  background: linear-gradient(180deg, color-mix(in srgb, currentColor 55%, transparent), currentColor);
  -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M1.5 4.2c0-1 .8-1.8 1.8-1.8h2.8c.5 0 .9.2 1.2.5l1 1h4.4c1 0 1.8.8 1.8 1.8v6.5c0 1-.8 1.8-1.8 1.8H3.3c-1 0-1.8-.8-1.8-1.8V4.2Z'/%3E%3C/svg%3E") center / contain no-repeat;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M1.5 4.2c0-1 .8-1.8 1.8-1.8h2.8c.5 0 .9.2 1.2.5l1 1h4.4c1 0 1.8.8 1.8 1.8v6.5c0 1-.8 1.8-1.8 1.8H3.3c-1 0-1.8-.8-1.8-1.8V4.2Z'/%3E%3C/svg%3E") center / contain no-repeat;
  transition: transform 150ms ease-out;
}

body[data-tivano-skin] [data-row-key^="workspace:"][aria-expanded="true"] [class*="_folder"]::before {
  transform: translateY(-1px);
  -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M1.5 4.2c0-1 .8-1.8 1.8-1.8h2.8c.5 0 .9.2 1.2.5l1 1h3.9c1 0 1.8.8 1.8 1.8v1.2H1.5V4.2Z'/%3E%3Cpath d='M2.1 5.4h12.3c1 0 1.7.9 1.5 1.8l-1.1 4.5c-.2.8-.9 1.3-1.7 1.3H2.8c-1 0-1.7-.9-1.5-1.8l1.1-4.5c.2-.8.9-1.3 1.7-1.3Z'/%3E%3C/svg%3E") center / contain no-repeat;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M1.5 4.2c0-1 .8-1.8 1.8-1.8h2.8c.5 0 .9.2 1.2.5l1 1h3.9c1 0 1.8.8 1.8 1.8v1.2H1.5V4.2Z'/%3E%3Cpath d='M2.1 5.4h12.3c1 0 1.7.9 1.5 1.8l-1.1 4.5c-.2.8-.9 1.3-1.7 1.3H2.8c-1 0-1.7-.9-1.5-1.8l1.1-4.5c.2-.8.9-1.3 1.7-1.3Z'/%3E%3C/svg%3E") center / contain no-repeat;
}

/* ---------- icon buttons: circular hover and selected surfaces ---------- */
body[data-tivano-skin] [class*="_iconButton"],
body[data-tivano-skin] [class*="_panelEntry"],
body[data-tivano-skin] [class*="_moreAnchor"],
body[data-tivano-skin] [class*="_panelRow"],
body[data-tivano-skin] [class*="_panelUnpin"],
body[data-tivano-skin] [data-conversation-content] button[class$="_action"],
body[data-tivano-skin] [class*="_rowActions"] button,
body[data-tivano-skin] button[data-sidebar-right-expand],
body[data-tivano-skin] [class*="_addTab"],
body[data-tivano-skin] [class*="_tabClose"],
body[data-tivano-skin] [class*="_sessionOverflowButton"] {
  border-radius: 8px !important;
}

/* ---------- message text: default weight 500, bold and links keep their own ---------- */
body[data-tivano-skin] [data-conversation-content] [class*="_markdown"] {
  font-weight: 500 !important;
}

body[data-tivano-skin] [data-conversation-content] [data-message-bubble] {
  font-weight: 500 !important;
}

/* ---------- turn process summary row: one size smaller ---------- */
body[data-tivano-skin] button[data-turn-process] {
  font-size: calc(var(--dsh-content-font-size, 14px) - 1px) !important;
}

body[data-tivano-skin] button[data-turn-process] > span:first-child {
  line-height: calc(22px + var(--dsh-content-font-delta, 0px)) !important;
}

/* ---------- conversation area: nav toggle, full width, hidden scrollbar ---------- */
body[data-tivano-skin][data-tivano-nav="off"] [data-conversation-content] nav[class*="_frame"] {
  display: none !important;
}

body[data-tivano-skin][data-tivano-width="full"] [data-conversation-content]:not([data-conversation-variant="embedded"]) {
  --dsh-chat-user-width: max(320px, calc(var(--dsh-conversation-column-width) - 40px)) !important;
  --dsh-composer-card-max-width: max(320px, calc(var(--dsh-conversation-column-width) - 40px)) !important;
}

body[data-tivano-skin][data-tivano-width="full"] [class*="_widthHandle"] {
  display: none !important;
}

body[data-tivano-skin] [data-conversation-scroll] {
  scrollbar-width: none !important;
  scrollbar-gutter: auto !important;
  -ms-overflow-style: none !important;
}

body[data-tivano-skin] [data-conversation-scroll]::-webkit-scrollbar {
  width: 0 !important;
  height: 0 !important;
  display: none !important;
}

/* ---------- composer stats: between permission and model, centered inside the card ---------- */
body[data-tivano-skin] [class*="_root"]:has(> [data-composer-card]) {
  position: relative !important;
  padding-bottom: 8px !important;
}

body[data-tivano-skin] [class*="_root"]:has(> [data-composer-card]) > [data-composer-dock] {
  position: absolute !important;
  left: var(--tv-stats-left, 0px) !important;
  width: var(--tv-stats-width, 100%) !important;
  right: auto !important;
  bottom: 27px !important;
  transform: translateY(50%) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 4px !important;
  min-height: 0 !important;
  height: auto !important;
  margin: 0 !important;
  padding: 0 !important;
  z-index: 5;
  pointer-events: none !important;
}

body[data-tivano-skin] [data-composer-dock]:empty {
  display: none !important;
}

body[data-tivano-skin] [data-composer-dock] > * {
  pointer-events: auto !important;
}

body[data-tivano-skin] [data-composer-dock] [class$="_pill"],
body[data-tivano-skin] [data-composer-dock] [class$="_trigger"] {
  padding: 1px 6px !important;
}

/* ---------- sidebar weather window ---------- */
body[data-tivano-skin] .tv-weather {
  position: relative;
  flex: none;
  height: 64px;
  margin: 0 2px 4px;
  border-radius: 12px;
  overflow: hidden;
  background-color: transparent;
  background-position: center;
  background-size: 100% 100%;
  background-repeat: no-repeat;
  pointer-events: none;
}

body[data-tivano-skin] .tv-weather video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: fill;
  display: block;
  border: 0;
  background: transparent;
  pointer-events: none;
  opacity: 0;
  transition: opacity 600ms ease-in-out;
  will-change: opacity;
}

body[data-tivano-skin] [class*="_sidebarCol"] [class*="_scrollRegion"] {
  margin-top: 0 !important;
}

/* Tivano's tray hides the built-in brand row; the weather window takes its place. */
html[data-platform="darwin"] body[data-tivano-skin] [class*="_sidebarCol"] [class*="_logoRow"] {
  display: none !important;
}

body[data-tivano-skin] [class*="_sidebarCol"] [class*="_newSessionRow"] {
  display: none !important;
}

/* ---------- global panel list: one compact icon row under the weather window ---------- */
body[data-tivano-skin] [class*="_sidebarCol"] [class*="_root"]:not([class*="_collapsed"]) [class*="_panelList"] {
  flex-direction: row !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 4px !important;
  margin: 0 0 8px !important;
  padding: 0 0 8px !important;
  border-bottom: 0.5px solid var(--tv-border) !important;
  overflow: visible !important;
}

body[data-tivano-skin] [class*="_sidebarCol"] [class*="_panelList"] > [class*="_panelEntry"],
body[data-tivano-skin] [class*="_sidebarCol"] [class*="_panelList"] > [class*="_moreAnchor"] {
  flex: none !important;
  display: flex !important;
  flex-direction: row !important;
  align-items: center !important;
  width: 32px !important;
  height: 32px !important;
  border-inline: 0 !important;
  border-radius: 8px !important;
  background: transparent !important;
}

body[data-tivano-skin] [class*="_sidebarCol"] [class*="_panelList"] > [class*="_panelEntry"]:hover,
body[data-tivano-skin] [class*="_sidebarCol"] [class*="_panelList"] > [class*="_panelEntry"][class*="_panelEntryActive"],
body[data-tivano-skin] [class*="_sidebarCol"] [class*="_panelList"] > [class*="_moreAnchor"]:hover {
  background: var(--tv-hover) !important;
}

body[data-tivano-skin] [class*="_sidebarCol"] [class*="_panelList"] [class*="_panelRow"] {
  width: 32px !important;
  height: 32px !important;
  min-height: 32px !important;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  border-radius: 8px !important;
  justify-content: center !important;
  gap: 0 !important;
  background: transparent !important;
}

body[data-tivano-skin] [class*="_sidebarCol"] [class*="_panelList"] [class*="_panelTitle"],
body[data-tivano-skin] [class*="_sidebarCol"] [class*="_panelList"] [class*="_panelTrailing"] {
  display: none !important;
}

body[data-tivano-skin] [class*="_sidebarCol"] [class*="_panelList"] > [class*="_panelEntry"] {
  position: relative !important;
}

body[data-tivano-skin] [class*="_sidebarCol"] [class*="_panelList"] [class*="_panelUnpin"] {
  display: none !important;
}

@media (hover: none) {
  body[data-tivano-skin] [class*="_sidebarCol"] [class*="_panelList"] [class*="_panelUnpin"] {
    display: inline-flex !important;
    position: absolute !important;
    top: -3px !important;
    right: -3px !important;
    width: 15px !important;
    height: 15px !important;
    padding: 2px !important;
    align-items: center !important;
    justify-content: center !important;
    border: 0.5px solid var(--tv-border-strong) !important;
    border-radius: 50% !important;
    background: var(--tv-card) !important;
    color: var(--dsw-alias-label-secondary) !important;
    opacity: 1 !important;
    z-index: 2;
  }
  body[data-tivano-skin] [class*="_sidebarCol"] [class*="_panelList"] [class*="_panelUnpin"] svg {
    width: 9px !important;
    height: 9px !important;
  }
}

/* ---------- panel unpin context menu ---------- */
body[data-tivano-skin] .tv-ctx {
  position: fixed;
  z-index: 2147483000;
  min-width: 132px;
  padding: 4px;
  border: 0.5px solid var(--tv-border-strong);
  border-radius: 10px;
  background: var(--tv-card);
  box-shadow: var(--tv-card-shadow);
  color: var(--tv-ink);
  font-size: 13px;
  line-height: 18px;
}

body[data-tivano-skin] .tv-ctx button {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

body[data-tivano-skin] .tv-ctx button:hover,
body[data-tivano-skin] .tv-ctx button:focus-visible {
  background: var(--tv-hover);
  outline: none;
}
/* ---------- settings page ---------- */
body[data-tivano-skin] .tvp {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-width: 680px;
  padding: 4px 16px 40px;
  box-sizing: border-box;
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  line-height: 20px;
}

body[data-tivano-skin] .tvp-title {
  margin: 0 4px 2px;
  font-size: 20px;
  font-weight: 600;
  line-height: 28px;
  letter-spacing: -0.01em;
}

body[data-tivano-skin] .tvp-error {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 12px;
  background: color-mix(in srgb, rgb(229 72 77) 12%, var(--tv-card));
  border: 0.5px solid color-mix(in srgb, rgb(229 72 77) 35%, transparent);
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  line-height: 18px;
}

body[data-tivano-skin] .tvp-card {
  padding: 4px 16px;
  border: 0.5px solid var(--tv-border);
  border-radius: 16px;
  background: var(--tv-card);
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.03);
}

body[data-tivano-skin][data-tivano-appearance="dark"] .tvp-card {
  background: var(--tv-layer-1);
  box-shadow: none;
}

body[data-tivano-skin] .tvp-section-title {
  margin: 0;
  padding: 14px 0 4px;
  font-size: 12px;
  font-weight: 600;
  line-height: 18px;
  letter-spacing: 0.02em;
  color: var(--dsw-alias-label-tertiary);
}

body[data-tivano-skin] .tvp-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 52px;
  padding: 10px 0;
  box-sizing: border-box;
}

body[data-tivano-skin] .tvp-row + .tvp-row {
  border-top: 0.5px solid var(--tv-border);
}

body[data-tivano-skin] .tvp-row:last-child {
  padding-bottom: 14px;
}

body[data-tivano-skin] .tvp-row-stack {
  flex-direction: column;
  align-items: stretch;
  gap: 12px;
}

body[data-tivano-skin] .tvp-label {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

body[data-tivano-skin] .tvp-name { color: var(--dsw-alias-label-primary); font-weight: 500; }
body[data-tivano-skin] .tvp-desc { font-size: 12px; line-height: 17px; color: var(--dsw-alias-label-tertiary); }

/* range: thin track, accent fill, soft thumb */
body[data-tivano-skin] .tvp-range-wrap { display: flex; align-items: center; gap: 12px; flex: none; }
body[data-tivano-skin] .tvp-range {
  -webkit-appearance: none;
  appearance: none;
  width: 200px;
  height: 20px;
  margin: 0;
  padding: 0;
  background: transparent;
  cursor: pointer;
  --tvp-fill: var(--tv-accent);
}
body[data-tivano-skin] .tvp-range::-webkit-slider-runnable-track {
  height: 4px;
  border-radius: 999px;
  background: linear-gradient(to right, var(--tv-accent) var(--tvp-pct, 0%), var(--tv-layer-3) var(--tvp-pct, 0%));
}
body[data-tivano-skin] .tvp-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 16px;
  height: 16px;
  margin-top: -6px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 0 0 0.5px rgb(0 0 0 / 0.14), 0 1px 3px rgb(0 0 0 / 0.18);
  transition: transform 150ms ease-out;
}
body[data-tivano-skin] .tvp-range:active::-webkit-slider-thumb { transform: scale(1.12); }
body[data-tivano-skin] .tvp-range::-moz-range-track {
  height: 4px;
  border-radius: 999px;
  background: linear-gradient(to right, var(--tv-accent) var(--tvp-pct, 0%), var(--tv-layer-3) var(--tvp-pct, 0%));
}
body[data-tivano-skin] .tvp-range::-moz-range-thumb {
  width: 16px;
  height: 16px;
  border: 0;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 0 0 0.5px rgb(0 0 0 / 0.14), 0 1px 3px rgb(0 0 0 / 0.18);
}
body[data-tivano-skin] .tvp-value {
  min-width: 40px;
  text-align: right;
  font-size: 12px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-secondary);
}

/* segmented control */
body[data-tivano-skin] .tvp-seg {
  display: inline-flex;
  gap: 2px;
  padding: 3px;
  border-radius: 10px;
  background: var(--tv-layer-2);
  flex: none;
}
body[data-tivano-skin] .tvp-seg button {
  min-width: 56px;
  height: 26px;
  padding: 0 12px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
  transition: background-color 150ms ease-out, color 150ms ease-out;
}
body[data-tivano-skin] .tvp-seg button:hover { color: var(--dsw-alias-label-primary); }
body[data-tivano-skin] .tvp-seg button[aria-pressed="true"] {
  background: var(--tv-card);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 0 0 0.5px var(--tv-border), 0 1px 2px rgb(0 0 0 / 0.08);
}

/* accent swatches */
body[data-tivano-skin] .tvp-swatches {
  display: grid;
  grid-template-columns: repeat(6, 34px);
  gap: 10px;
  justify-content: start;
}
body[data-tivano-skin] .tvp-swatch {
  position: relative;
  width: 34px;
  height: 34px;
  padding: 0;
  border: 0;
  border-radius: 10px;
  cursor: pointer;
  box-shadow: inset 0 0 0 0.5px rgb(0 0 0 / 0.12);
  transition: transform 150ms ease-out;
}
body[data-tivano-skin] .tvp-swatch:hover { transform: scale(1.06); }
body[data-tivano-skin] .tvp-swatch svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  color: #fff;
  opacity: 0;
}
body[data-tivano-skin] .tvp-swatch[aria-checked="true"] {
  box-shadow: inset 0 0 0 0.5px rgb(0 0 0 / 0.12), 0 0 0 2px var(--tv-card), 0 0 0 3.5px var(--tv-accent);
}
body[data-tivano-skin] .tvp-swatch[aria-checked="true"] svg { opacity: 1; }

/* wallpaper */
body[data-tivano-skin] .tvp-wall { display: flex; align-items: center; gap: 14px; }
body[data-tivano-skin] .tvp-wall-preview {
  width: 120px;
  height: 72px;
  flex: none;
  border-radius: 10px;
  border: 0.5px dashed var(--tv-border-strong);
  background: var(--tv-layer-2) center / cover no-repeat;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
}
body[data-tivano-skin] .tvp-wall-preview[data-has="1"] {
  border-style: solid;
  border-color: var(--tv-border);
  box-shadow: 0 2px 8px rgb(0 0 0 / 0.10);
}
body[data-tivano-skin] .tvp-wall-actions { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }

body[data-tivano-skin] .tvp-btn {
  height: 28px;
  padding: 0 12px;
  border: 0.5px solid var(--tv-border-strong);
  border-radius: 8px;
  background: var(--tv-card);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 150ms ease-out;
}
body[data-tivano-skin] .tvp-btn:hover { background: var(--tv-hover); }
body[data-tivano-skin] .tvp-btn-quiet { border-color: transparent; color: var(--dsw-alias-label-secondary); background: transparent; }
body[data-tivano-skin] .tvp-btn-quiet:hover { background: var(--tv-hover); color: var(--dsw-alias-label-primary); }

body[data-tivano-skin] .tvp .tvp-btn:focus-visible,
body[data-tivano-skin] .tvp .tvp-swatch:focus-visible,
body[data-tivano-skin] .tvp .tvp-seg button:focus-visible,
body[data-tivano-skin] .tvp .tvp-range:focus-visible {
  outline: 2px solid var(--tv-accent);
  outline-offset: 2px;
}


/* ---------- motion: springs, magnetic pull, page enter and details ---------- */
@media (prefers-reduced-motion: no-preference) {
  .tv-motion-tab-ink {
    position: absolute;
    bottom: 0;
    left: 0;
    height: 2px;
    border-radius: 999px;
    pointer-events: none;
    background: var(--tv-accent);
    box-shadow: 0 0 10px color-mix(in srgb, var(--tv-accent) 55%, transparent);
    transform-origin: left center;
    will-change: transform;
  }
  .tv-motion-pill {
    position: absolute;
    left: 2px;
    width: 3px;
    border-radius: 999px;
    pointer-events: none;
    background: var(--tv-accent);
    box-shadow: 0 0 10px color-mix(in srgb, var(--tv-accent) 60%, transparent);
    transform-origin: center top;
    will-change: transform;
  }
  body[data-tivano-skin][data-tivano-motion="on"] .tv-motion-tab-ink { display: block; }
  body[data-tivano-skin][data-tivano-motion="off"] .tv-motion-tab-ink,
  body[data-tivano-skin][data-tivano-motion="off"] .tv-motion-pill { display: none !important; }
  body[data-tivano-skin][data-tivano-motion="on"] [data-conversation-tabs] [role="tab"]::after {
    opacity: 0 !important;
    transform: none !important;
    transition: none !important;
  }
  body[data-tivano-skin][data-tivano-motion="on"] [role="treeitem"][data-row-key^="session:"][aria-selected="true"] {
    background-color: var(--tv-active) !important;
    box-shadow: 0 0 14px -8px color-mix(in srgb, var(--tv-accent) 68%, transparent) !important;
  }
  body[data-tivano-skin][data-tivano-motion="on"] button[class*="_newSession"],
  body[data-tivano-skin][data-tivano-motion="on"] [data-composer-card] button[class*="_primary"] {
    transform: translate3d(var(--tv-mag-x, 0px), var(--tv-mag-y, 0px), 0) !important;
  }
  @media (hover: hover) and (pointer: fine) {
    body[data-tivano-skin][data-tivano-motion="on"] [role="treeitem"][data-row-key],
    body[data-tivano-skin][data-tivano-motion="on"] button[class*="_panelRow"] {
      transition: background-color 200ms ease-out, translate 240ms cubic-bezier(0.22, 1.28, 0.36, 1), box-shadow 240ms ease-out;
    }
    body[data-tivano-skin][data-tivano-motion="on"] [role="treeitem"][data-row-key]:hover,
    body[data-tivano-skin][data-tivano-motion="on"] button[class*="_panelRow"]:hover {
      translate: 2px 0;
    }
  }
  body[data-tivano-skin][data-tivano-motion="on"] pre {
    transition: transform 240ms ease-out, box-shadow 240ms ease-out;
  }
  body[data-tivano-skin][data-tivano-motion="on"] pre:hover {
    transform: translateY(-1px);
    box-shadow: 0 10px 26px -18px color-mix(in srgb, var(--tv-accent) 45%, transparent);
  }
  @keyframes tv-copy-flash {
    0% { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--tv-accent) 85%, #fff), 0 0 22px -4px color-mix(in srgb, var(--tv-accent) 70%, transparent); }
    100% { box-shadow: inset 0 0 0 1px transparent, 0 0 0 0 transparent; }
  }
  body[data-tivano-skin][data-tivano-motion="on"] .tv-copy-flash {
    animation: tv-copy-flash 460ms cubic-bezier(0.16, 1, 0.3, 1);
  }
  body[data-tivano-skin][data-tivano-motion="on"] details {
    interpolate-size: allow-keywords;
  }
  body[data-tivano-skin][data-tivano-motion="on"] details::details-content {
    block-size: 0;
    opacity: 0;
    overflow: clip;
    transition: block-size 460ms cubic-bezier(0.22, 1.28, 0.36, 1), opacity 300ms ease, content-visibility 460ms allow-discrete;
  }
  body[data-tivano-skin][data-tivano-motion="on"] details[open]::details-content {
    block-size: auto;
    opacity: 1;
  }
  body[data-tivano-skin][data-tivano-motion="on"] details > summary {
    cursor: pointer;
  }
  body[data-tivano-skin][data-tivano-motion="on"] details > summary svg {
    transition: rotate 460ms cubic-bezier(0.34, 1.56, 0.64, 1), scale 460ms cubic-bezier(0.34, 1.56, 0.64, 1), color 180ms ease;
  }
  @media (hover: hover) and (pointer: fine) {
    body[data-tivano-skin][data-tivano-motion="on"] details > summary:hover {
      color: var(--tv-accent);
    }
    body[data-tivano-skin][data-tivano-motion="on"] details > summary:hover svg {
      scale: 1.12;
    }
  }
  @keyframes tv-dialog-in {
    from { opacity: 0; translate: 0 8px; scale: 0.965; }
    to { opacity: 1; translate: 0 0; scale: 1; }
  }
  body[data-tivano-skin][data-tivano-motion="on"] [role="dialog"],
  body[data-tivano-skin][data-tivano-motion="on"] [aria-modal="true"],
  body[data-tivano-skin][data-tivano-motion="on"] dialog[open] {
    animation: tv-dialog-in 320ms cubic-bezier(0.22, 1.28, 0.36, 1) backwards;
  }
  body[data-tivano-skin][data-tivano-motion="on"] :where(button[class*="_iconButton"], [role="tab"], [class*="_addTab"], [class*="_tabClose"]):not(:disabled):active {
    scale: 0.96;
  }
  body[data-tivano-skin][data-tivano-motion="on"] [role="switch"]:not(:disabled):active,
  body[data-tivano-skin][data-tivano-motion="on"] input[type="checkbox"]:not(:disabled):active {
    scale: 0.94;
  }
}
@media (prefers-reduced-motion: reduce) {
  body[data-tivano-skin] .tv-motion-tab-ink,
  body[data-tivano-skin] .tv-motion-pill { display: none !important; }
  body[data-tivano-skin] [data-conversation-tabs] [role="tab"]::after { opacity: 1 !important; }
}

@media (prefers-reduced-motion: reduce) {
  body[data-tivano-skin] .tvp-swatch,
  body[data-tivano-skin] .tvp-seg button,
  body[data-tivano-skin] .tvp-btn,
  body[data-tivano-skin] .tvp-range::-webkit-slider-thumb { transition: none; }
}
`

    const FILTER_MARKUP = '<svg data-tivano-skin-filter width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none" aria-hidden="true"><filter id="tv-liquid-glass" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage href="data:image/png;base64,__B64__" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale="30" xChannelSelector="R" yChannelSelector="G"/></filter></svg>'.replace('__B64__', 'iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAABV0lEQVR4nO3dy2oCURAA0UroD8/3RhQGJWAQJniZfZa1mDrg2ksXzsNNf+z71/4NXIEbsAF34AH8AE/gF3gBO/nPfnxex9yexxwfx1y3Y87veV+A4T39aGaliGbW7yGaWRelaGbdGaKZdXuOZtYzUjSzHlSjmfW2EM2sV7Zopv8XXJ/y959eAWQFkBVAVgBZAWQFkBVAVgBZAWQFkBVAVgBZAWQFkBVAVgBZAWQFkBVAVgBZAWQFkBVAVgBZAWQFkBVAVgBZAWQFkBVAVgBZAWQFkBVAVgBZAWQFkBVAVgBZAWQFkBVAVgBZAWQFkBVAVgBZAWQFkBVAVgBZAWQFkBVAVgBZAWQFkBVAVgBZAWQFkBVAVgBZAWQFkBVAVgBZAWQFkBVA1iI3WQFk7ZKUtU1V1j5hWRu1Ze2Ulw13+wjnNmz2Ec5tuNlHOLfhah/h3IaLfQRO7Q+UkDBvWsaQTAAAAABJRU5ErkJggg==')

    function resolveAppearance() {
      if (settings.appearance === 'light' || settings.appearance === 'dark') return settings.appearance
      try {
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
      } catch {
        return 'light'
      }
    }

    const weatherSessions = new Map()
    let weatherPosterMode = ''

    function weatherPeriod(now) {
      const hour = (now || new Date()).getHours()
      if (hour >= 5 && hour < 8) return 'dawn'
      if (hour >= 8 && hour < 17) return 'day'
      if (hour >= 17 && hour < 20) return 'dusk'
      return 'night'
    }

    function weatherPosterUrl(state, period, mode) {
      return '/plugins/dsh-tivano-skin/assets/weather/' + state + '-' + period + '-' + mode + '.webp?v=1'
    }

    function weatherAnimUrl(state, period, mode) {
      return '/plugins/dsh-tivano-skin/assets/weather/' + state + '-' + period + '-' + mode + '.anim.png?v=5'
    }

    let weatherVideo = null
    let weatherIncoming = null
    let weatherAnimPending = new Set()
    let weatherUrlCache = Object.create(null)
    let weatherPendingState = null
    let weatherFrame = 0
    let weatherAnimKey = ''
    let weatherAnimSeq = 0
    let weatherReduceMotion = false

    function weatherReducedMotion() {
      try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false }
    }

    function fetchWeatherAnimation(key, mode, period, state) {
      if (document.hidden || weatherUrlCache[key] || weatherAnimPending.has(key)) return
      weatherAnimPending.add(key)
      weatherUrlCache[key] = weatherAnimUrl(state, period, mode)
      prefetchAsset(weatherUrlCache[key])
      weatherAnimPending.delete(key)
    }

    function prefetchWeatherAnimations(period, mode, except) {
      // Keep the current sky period ready so state switches are instant.
      for (const other of ['idle', 'awaiting', 'done', 'failed']) {
        if (other !== except) fetchWeatherAnimation(other + '/' + period + '/' + mode, mode, period, other)
      }
    }

    function turnWeather(reason) {
      if (reason === 'completed') return 'done'
      if (['error', 'interrupted', 'max-tokens', 'blocked'].includes(reason)) return 'failed'
      return 'idle'
    }

    function WeatherStatus({ sessionId, useChat, useSessionStatus }) {
      const turn = useChat(s => s.timeline.turnOrder.at(-1))
      const turnEnd = useChat(s => s.timeline.turns.get(s.timeline.turnOrder.at(-1))?.end)
      const reason = turnEnd?.data.reason.kind
      const awaiting = useSessionStatus(s => !!s.get(sessionId)?.pendingInteraction)
      const previous = React.useRef(null)
      React.useEffect(() => {
        const last = previous.current
        // A history load or a session switch is not a new completion.
        const sameTurn = last && last.sessionId === sessionId && last.turn === turn
        const until = sameTurn && reason && !awaiting
          ? (last.reason === reason ? last.until : Date.now() + 8000) : 0
        const entry = { sessionId, turn, reason, awaiting, until }
        previous.current = entry
        weatherSessions.set(sessionId, entry)
        // Batch synchronous store updates into one weather recalculation per frame.
        if (!weatherFrame) {
          weatherFrame = window.requestAnimationFrame(() => {
            weatherFrame = 0
            updateWeather()
          })
        }
        return () => {
          if (weatherSessions.get(sessionId) === entry) weatherSessions.delete(sessionId)
        }
      }, [sessionId, turn, reason, awaiting])
      return null
    }

    function cleanupWeatherVideo(video) {
      if (!video) return
      try {
        video.oncanplay = null
        video.onerror = null
        video.pause()
      } catch {}
      try {
        video.removeAttribute('src')
        video.load()
      } catch {}
      try { video.remove() } catch {}
    }

    function stopWeatherVideos() {
      if (!weatherEl) return
      for (const video of Array.from(weatherEl.querySelectorAll('video'))) cleanupWeatherVideo(video)
      weatherVideo = null
      weatherIncoming = null
    }

    function transitionWeatherAnimation(url, poster, seq) {
      if (!weatherEl || seq !== weatherAnimSeq) return
      if (weatherIncoming) {
        cleanupWeatherVideo(weatherIncoming)
        weatherIncoming = null
      }
      if (weatherVideo && weatherVideo.src === url && !weatherVideo.paused) {
        weatherEl.style.backgroundImage = 'none'
        weatherIncoming = null
        return
      }
      const incoming = document.createElement('video')
      incoming.className = 'tv-weather-video'
      incoming.muted = true
      incoming.loop = true
      incoming.playsInline = true
      incoming.autoplay = true
      incoming.preload = 'auto'
      incoming.setAttribute('aria-hidden', 'true')
      incoming.setAttribute('playsinline', '')
      incoming.setAttribute('muted', '')
      incoming.style.opacity = '0'
      incoming.src = url
      incoming.poster = poster
      weatherEl.appendChild(incoming)
      weatherIncoming = incoming
      let started = false
      const start = () => {
        if (seq !== weatherAnimSeq || !weatherEl || weatherIncoming !== incoming) return
        if (started) return
        started = true
        try {
          const played = incoming.play()
          if (played && played.catch) played.catch(() => {})
        } catch {}
        window.requestAnimationFrame(() => {
          if (seq !== weatherAnimSeq || weatherIncoming !== incoming) return
          incoming.style.opacity = '1'
          weatherEl.style.backgroundImage = 'none'
          const outgoing = weatherVideo
          weatherVideo = incoming
          weatherIncoming = null
          if (outgoing) {
            window.setTimeout(() => cleanupWeatherVideo(outgoing), 640)
          }
        })
      }
      incoming.oncanplay = start
      incoming.onerror = () => {
        if (weatherIncoming === incoming) weatherIncoming = null
        cleanupWeatherVideo(incoming)
        if (weatherEl && seq === weatherAnimSeq) {
          stopWeatherVideos()
          weatherEl.style.backgroundImage = 'url("' + poster + '")'
        }
      }
      try { if (incoming.readyState >= 2) start() } catch {}
    }

    function applyWeatherVisual(state, period, mode) {
      if (!weatherEl) return
      const key = state + '/' + period + '/' + mode
      const reduce = weatherReducedMotion()
      if (document.hidden) {
        // Remember the latest wanted state and apply it when the window comes back.
        if (!weatherPendingState || weatherPendingState.state !== state || weatherPendingState.period !== period || weatherPendingState.mode !== mode) {
          weatherPendingState = { state, period, mode }
        }
        return
      }
      if (key === weatherAnimKey && reduce === weatherReduceMotion && !weatherPendingState) return
      weatherAnimKey = key
      weatherReduceMotion = reduce
      weatherPendingState = null
      const poster = weatherPosterUrl(state, period, mode)
      const seq = ++weatherAnimSeq
      weatherEl.setAttribute('data-tv-weather', state)
      if (reduce) {
        stopWeatherVideos()
        weatherEl.style.backgroundImage = 'url("' + poster + '")'
        return
      }
      if (!weatherVideo && !weatherIncoming) {
        weatherEl.style.backgroundImage = 'url("' + poster + '")'
      }
      transitionWeatherAnimation(weatherAnimUrl(state, period, mode), poster, seq)
      prefetchWeatherAnimations(period, mode, state)
    }

    function preloadWeather(period, mode) {
      const key = mode + '/' + period
      if (weatherPosterMode === key) return
      weatherPosterMode = key
      for (const state of ['idle', 'awaiting', 'done', 'failed']) {
        try {
          const img = new Image()
          img.decoding = 'async'
          img.src = weatherPosterUrl(state, period, mode)
        } catch {}
      }
    }

    function positionComposerStats() {
      const card = document.querySelector('[data-composer-card]')
      const root = card && card.parentElement
      const dock = document.querySelector('[data-composer-dock]')
      if (!card || !root || !dock || dock.childElementCount === 0) return
      const row = card.querySelector(':scope > [class*="_row"]')
      if (!row) return
      const tools = row.querySelector(':scope > [class*="_tools"]')
      const trailing = row.querySelector(':scope > [class*="_trailing"]')
      const rootRect = root.getBoundingClientRect()
      const rowRect = row.getBoundingClientRect()
      if (rootRect.width <= 0 || rowRect.width <= 0) return
      const leftBound = tools ? Math.max(tools.getBoundingClientRect().right, rowRect.left) : rowRect.left
      const rightBound = trailing ? Math.min(trailing.getBoundingClientRect().left, rowRect.right) : rowRect.right
      const pad = 8
      const left = Math.max(0, leftBound - rootRect.left + pad)
      const right = Math.max(left, rightBound - rootRect.left - pad)
      const leftPx = left + 'px'
      const widthPx = (right - left) + 'px'
      if (root.style.getPropertyValue('--tv-stats-left') !== leftPx) root.style.setProperty('--tv-stats-left', leftPx)
      if (root.style.getPropertyValue('--tv-stats-width') !== widthPx) root.style.setProperty('--tv-stats-width', widthPx)
    }

    function clearComposerStats() {
      const card = document.querySelector('[data-composer-card]')
      const root = card && card.parentElement
      if (!root) return
      root.style.removeProperty('--tv-stats-left')
      root.style.removeProperty('--tv-stats-width')
    }

    function syncPanelTabs() {
      const list = document.querySelector('[class*="_sidebarCol"] [class*="_panelList"]')
      if (!list) return
      for (const btn of list.querySelectorAll('button[class*="_panelRow"], button[class*="_panelUnpin"]')) {
        const label = btn.getAttribute('aria-label')
        if (label && btn.getAttribute('title') !== label) btn.setAttribute('title', label)
      }
    }

    let panelMenu = null
    let panelMenuCleanup = null

    function hidePanelMenu() {
      if (panelMenu) {
        panelMenu.remove()
        panelMenu = null
      }
      if (panelMenuCleanup) {
        panelMenuCleanup()
        panelMenuCleanup = null
      }
    }

    function showPanelMenu(entry, x, y) {
      const unpin = entry.querySelector('button[class*="_panelUnpin"]')
      if (!unpin) return
      hidePanelMenu()
      const menu = document.createElement('div')
      menu.className = 'tv-ctx'
      menu.setAttribute('role', 'menu')
      const item = document.createElement('button')
      item.type = 'button'
      item.setAttribute('role', 'menuitem')
      item.textContent = unpin.getAttribute('aria-label') || '取消固定'
      item.addEventListener('click', () => {
        hidePanelMenu()
        unpin.click()
      })
      menu.appendChild(item)
      document.body.appendChild(menu)
      const rect = menu.getBoundingClientRect()
      menu.style.left = Math.max(4, Math.min(x, window.innerWidth - rect.width - 4)) + 'px'
      menu.style.top = Math.max(4, Math.min(y, window.innerHeight - rect.height - 4)) + 'px'
      panelMenu = menu
      item.focus()
      const onDown = event => {
        if (!menu.contains(event.target)) hidePanelMenu()
      }
      const onKey = event => {
        if (event.key === 'Escape') hidePanelMenu()
      }
      const onDismiss = () => hidePanelMenu()
      document.addEventListener('pointerdown', onDown, true)
      document.addEventListener('keydown', onKey, true)
      window.addEventListener('blur', onDismiss)
      window.addEventListener('scroll', onDismiss, true)
      window.addEventListener('resize', onDismiss)
      panelMenuCleanup = () => {
        document.removeEventListener('pointerdown', onDown, true)
        document.removeEventListener('keydown', onKey, true)
        window.removeEventListener('blur', onDismiss)
        window.removeEventListener('scroll', onDismiss, true)
        window.removeEventListener('resize', onDismiss)
      }
    }

    /* ---------- motion: shared-element springs, magnetic pull, copy flash, page enter ---------- */
    const mpState = {
      listeners: null, raf: 0, pageAnimation: null, beforePage: null, navTimer: 0, navPending: 0, observer: null,
      bars: new Set(), magSeen: new WeakSet(), tabDone: new WeakSet(), pillDone: new WeakSet(),
    }

    function motionOn() { return settings.motion !== 'off' }

    function motionReduced() {
      try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false }
    }

    function relativeRect(host, item) {
      const hr = host.getBoundingClientRect()
      const ir = item.getBoundingClientRect()
      return { left: ir.left - hr.left + (host.scrollLeft || 0), top: ir.top - hr.top + (host.scrollTop || 0), width: ir.width, height: ir.height }
    }

    function morphBar(bar, from, to, axis) {
      if (axis === 'x') {
        bar.style.left = to.left + 'px'
        bar.style.width = to.width + 'px'
      } else {
        bar.style.top = to.top + 'px'
        bar.style.height = to.height + 'px'
      }
      if (motionReduced() || !from || typeof bar.animate !== 'function') return
      if (axis === 'x') {
        const dx = from.left - to.left
        const sx = to.width > 0 ? Math.max(0.2, from.width / to.width) : 1
        if (Math.abs(dx) < 0.5 && Math.abs(sx - 1) < 0.02) return
        bar.animate([
          { transform: 'translate3d(' + dx.toFixed(2) + 'px, 0, 0) scaleX(' + sx.toFixed(3) + ')' },
          { transform: 'translate3d(' + (dx * 0.14).toFixed(2) + 'px, 0, 0) scaleX(' + (1 + Math.min(0.14, Math.abs(dx) / 900)).toFixed(3) + ')', offset: 0.58 },
          { transform: 'translate3d(0, 0, 0) scaleX(1)' },
        ], { duration: 340, easing: 'cubic-bezier(0.22, 1.28, 0.36, 1)' })
      } else {
        const dy = from.top - to.top
        const sy = to.height > 0 ? Math.max(0.2, from.height / to.height) : 1
        if (Math.abs(dy) < 0.5 && Math.abs(sy - 1) < 0.02) return
        bar.animate([
          { transform: 'translate3d(0, ' + dy.toFixed(2) + 'px, 0) scaleY(' + sy.toFixed(3) + ')' },
          { transform: 'translate3d(0, ' + (dy * 0.14).toFixed(2) + 'px, 0) scaleY(' + (1 + Math.min(0.18, Math.abs(dy) / 600)).toFixed(3) + ')', offset: 0.58 },
          { transform: 'translate3d(0, 0, 0) scaleY(1)' },
        ], { duration: 340, easing: 'cubic-bezier(0.22, 1.28, 0.36, 1)' })
      }
    }

    function ensureRelative(host, doneSet) {
      if (getComputedStyle(host).position === 'static') {
        host.style.position = 'relative'
        doneSet.add(host)
      }
    }

    function syncTabInk(tablist) {
      if (!tablist || !tablist.isConnected) return
      let bar = tablist.querySelector('.tv-motion-tab-ink')
      const active = motionOn() && !motionReduced()
      const selected = tablist.querySelector('[role="tab"][aria-selected="true"]')
      if (!active || !(selected instanceof HTMLElement)) {
        if (bar) { bar.remove(); mpState.bars.delete(bar) }
        tablist._tvInk = null
        return
      }
      ensureRelative(tablist, mpState.tabDone)
      if (!bar) {
        bar = document.createElement('span')
        bar.className = 'tv-motion-tab-ink'
        bar.setAttribute('aria-hidden', 'true')
        tablist.appendChild(bar)
        mpState.bars.add(bar)
      }
      const r = relativeRect(tablist, selected)
      const to = { left: r.left, width: r.width }
      morphBar(bar, tablist._tvInk || null, to, 'x')
      tablist._tvInk = to
    }

    function syncSidebarPill(host) {
      if (!host || !host.isConnected) return
      let bar = host.querySelector('.tv-motion-pill')
      const active = motionOn() && !motionReduced()
      const selected = host.querySelector('[role="treeitem"][data-row-key^="session:"][aria-selected="true"]')
      if (!active || !(selected instanceof HTMLElement)) {
        if (bar) { bar.remove(); mpState.bars.delete(bar) }
        host._tvPill = null
        return
      }
      ensureRelative(host, mpState.pillDone)
      if (!bar) {
        bar = document.createElement('span')
        bar.className = 'tv-motion-pill'
        bar.setAttribute('aria-hidden', 'true')
        host.appendChild(bar)
        mpState.bars.add(bar)
      }
      const r = relativeRect(host, selected)
      const to = { top: r.top + 6, height: Math.max(12, r.height - 12) }
      morphBar(bar, host._tvPill || null, to, 'y')
      host._tvPill = to
    }

    const MAG_SELECTOR = '[data-composer-card] button[class*="_primary"], button[class*="_newSession"]'

    function magneticFor(mag) {
      if (!mag._tvPx && mag._tvPx !== 0) return
      const r = mag.getBoundingClientRect()
      if (r.width <= 0 || r.height <= 0) return
      const max = mag.matches('[data-composer-card] button[class*="_primary"]') ? 3 : 2.5
      const w = r.width
      const h = r.height
      const nx = Math.max(-1, Math.min(1, (mag._tvPx - (r.left + w / 2)) / (w / 2 + 8)))
      const ny = Math.max(-1, Math.min(1, (mag._tvPy - (r.top + h / 2)) / (h / 2 + 6)))
      mag.style.setProperty('--tv-mag-x', (nx * max).toFixed(2) + 'px')
      mag.style.setProperty('--tv-mag-y', (ny * max).toFixed(2) + 'px')
    }

    function resetMagnetics() {
      for (const mag of document.querySelectorAll(MAG_SELECTOR)) {
        mag.style.removeProperty('--tv-mag-x')
        mag.style.removeProperty('--tv-mag-y')
        mag._tvPx = undefined
        mag._tvPy = undefined
      }
    }

    function copyFlashFor(event) {
      const t = event.target instanceof Element ? event.target : null
      if (!t) return
      const btn = t.closest('button')
      if (!btn) return
      const meta = (btn.getAttribute('aria-label') || '') + ' ' + (btn.getAttribute('title') || '') + ' ' + (btn.className || '')
      const label = (btn.textContent || '').trim()
      if (!/copy|复制/i.test(meta) && !/^(copy|copied|复制|已复制)$/i.test(label)) return
      const surface = btn.closest('pre') || btn
      surface.classList.remove('tv-copy-flash')
      void surface.offsetWidth
      surface.classList.add('tv-copy-flash')
      window.setTimeout(() => surface.classList.remove('tv-copy-flash'), 520)
    }

    function pageSnapshot() {
      const panel = document.querySelector('[class*="_mainPanel"]')
      if (!(panel instanceof HTMLElement)) return null
      const visible = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 }
      const detail = [...panel.querySelectorAll('[data-plugin-detail]')].find(visible)
      if (detail) {
        const tab = detail.querySelector('[role="tab"][aria-selected="true"]')
        const head = detail.querySelector('[data-plugin-header-part="title"], h1, h2')
        return { panel, signature: 'detail:' + (detail.getAttribute('data-plugin-detail') || '') + ':' + (tab?.textContent || '').trim() + ':' + (head?.textContent || '').trim().slice(0, 60) }
      }
      const plugin = [...panel.querySelectorAll('[data-plugin-panel]')].find(visible)
      if (plugin) {
        const title = plugin.querySelector('[data-plugin-header-part="title"], h1')
        return { panel, signature: 'plugin:' + (title?.textContent || '').trim() + ':' + (plugin.querySelector('[role="tab"][aria-selected="true"]')?.textContent || '').trim() }
      }
      const conv = [...panel.querySelectorAll('[data-conversation-content]')].find(visible)
      if (conv) {
        const host = conv.hasAttribute('data-conversation-session') ? conv : conv.closest('[data-conversation-session]')
        const root = conv.closest('[data-phase]')
        const title = (root || panel).querySelector('[class*="_titleRow"]')
        return { panel, signature: 'conversation:' + (host?.getAttribute('data-conversation-session') || '') + ':' + (title?.textContent || '').trim().slice(0, 60) }
      }
      const heads = [...panel.querySelectorAll('h1, h2, h3')].filter(h => h.getBoundingClientRect().height > 0).slice(0, 3).map(h => (h.textContent || '').trim().slice(0, 60)).join('|')
      return { panel, signature: 'other:' + heads + ':' + (panel.textContent || '').trim().slice(0, 60) }
    }

    function disarmPageEnter() {
      if (mpState.observer) mpState.observer.disconnect()
      mpState.beforePage = null
      if (mpState.navPending) { window.cancelAnimationFrame(mpState.navPending); mpState.navPending = 0 }
      window.clearTimeout(mpState.navTimer)
    }

    function armPageEnter() {
      if (!motionOn() || motionReduced()) return
      const snap = pageSnapshot()
      disarmPageEnter()
      if (!snap) return
      mpState.beforePage = snap
      if (mpState.observer) {
        mpState.observer.observe(document.body, {
          childList: true, subtree: true, attributes: true,
          attributeFilter: ['hidden', 'style', 'class', 'aria-hidden', 'aria-selected', 'data-phase', 'data-plugin-detail', 'data-conversation-session', 'data-global-panel'],
        })
      }
      mpState.navTimer = window.setTimeout(disarmPageEnter, 700)
    }

    function checkPageEnter() {
      mpState.navPending = 0
      const before = mpState.beforePage
      if (!before) return
      const after = pageSnapshot()
      if (!after || after.signature === before.signature) return
      disarmPageEnter()
      const panel = after.panel
      if (typeof panel.animate !== 'function') return
      if (mpState.pageAnimation) { try { mpState.pageAnimation.cancel() } catch {} }
      const anim = panel.animate([
        { opacity: 0, transform: 'translate3d(0, 10px, 0) scale(0.985)', filter: 'blur(6px)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)', filter: 'blur(0)' },
      ], { duration: 420, easing: 'cubic-bezier(0.18, 1.16, 0.3, 1)' })
      mpState.pageAnimation = anim
      anim.finished.catch(() => {}).then(() => { if (mpState.pageAnimation === anim) mpState.pageAnimation = null })
    }

    function watchNavigation(event) {
      if (!motionOn() || motionReduced()) return
      const t = event.target instanceof Element ? event.target : null
      if (!t) return
      if (event.type === 'click' && t.closest('[data-conversation-tabs] [role="tab"]')) {
        const tablist = t.closest('[data-conversation-tabs]')
        window.requestAnimationFrame(() => syncTabInk(tablist))
      } else if (event.type === 'click' && t.closest('[role="treeitem"][data-row-key^="session:"]')) {
        const row = t.closest('[role="treeitem"][data-row-key^="session:"]')
        if (row.parentElement) window.requestAnimationFrame(() => syncSidebarPill(row.parentElement))
      }
    }

    function refreshMotionIndicators() {
      for (const tablist of document.querySelectorAll('[data-conversation-tabs]')) syncTabInk(tablist)
      for (const row of document.querySelectorAll('[role="treeitem"][data-row-key^="session:"]')) {
        const host = row.parentElement
        if (host && host.querySelector('[role="treeitem"][data-row-key^="session:"]')) syncSidebarPill(host)
      }
    }

    function settleMotion() {
      for (const bar of mpState.bars) {
        try { bar.getAnimations()?.forEach(a => a.cancel()) } catch {}
      }
      resetMagnetics()
    }

    function paintMotion() {
      mpState.raf = 0
      if (!motionOn() || motionReduced()) { resetMagnetics(); return }
      for (const mag of document.querySelectorAll(MAG_SELECTOR)) magneticFor(mag)
    }

    function installMotion() {
      mpState.observer = new MutationObserver(() => {
        if (!mpState.beforePage || mpState.navPending) return
        mpState.navPending = window.requestAnimationFrame(checkPageEnter)
      })
      const L = mpState.listeners
      if (!L) {
        mpState.listeners = {
          move: e => {
            if (!motionOn() || motionReduced()) return
            const t = e.target instanceof Element ? e.target : null
            const mag = t ? t.closest(MAG_SELECTOR) : null
            if (!mag) { resetMagnetics(); return }
            mag._tvPx = e.clientX
            mag._tvPy = e.clientY
            magneticFor(mag)
            if (!mpState.raf) mpState.raf = window.requestAnimationFrame(paintMotion)
          },
          out: e => {
            if (e.target === document.documentElement || e.target === document.body) resetMagnetics()
            else if (e.target instanceof Element && e.target.closest(MAG_SELECTOR)) resetMagnetics()
          },
          scroll: () => resetMagnetics(),
          click: e => {
            if (!motionOn()) return
            watchNavigation(e)
            copyFlashFor(e)
            armPageEnter()
          },
          keydown: e => {
            if (['Enter', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Escape'].includes(e.key)) armPageEnter()
            watchNavigation(e)
          },
          reduced: () => { if (motionReduced()) settleMotion() },
        }
        window.addEventListener('pointermove', mpState.listeners.move, { passive: true })
        window.addEventListener('pointerout', mpState.listeners.out, { passive: true })
        window.addEventListener('blur', resetMagnetics)
        window.addEventListener('scroll', mpState.listeners.scroll, { capture: true, passive: true })
        window.addEventListener('click', mpState.listeners.click, true)
        window.addEventListener('keydown', mpState.listeners.keydown, true)
        mpState.reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
        try { mpState.reduced.addEventListener('change', mpState.listeners.reduced) } catch {}
      }
      refreshMotionIndicators()
    }

    function uninstallMotion() {
      disarmPageEnter()
      if (mpState.observer) { mpState.observer.disconnect(); mpState.observer = null }
      const L = mpState.listeners
      if (L) {
        window.removeEventListener('pointermove', L.move)
        window.removeEventListener('pointerout', L.out)
        window.removeEventListener('blur', resetMagnetics)
        window.removeEventListener('scroll', L.scroll, { capture: true })
        window.removeEventListener('click', L.click, true)
        window.removeEventListener('keydown', L.keydown, true)
        try { mpState.reduced?.removeEventListener('change', L.reduced) } catch {}
        mpState.listeners = null
      }
      if (mpState.raf) { window.cancelAnimationFrame(mpState.raf); mpState.raf = 0 }
      if (mpState.pageAnimation) { try { mpState.pageAnimation.cancel() } catch {} mpState.pageAnimation = null }
      for (const bar of mpState.bars) { try { bar.remove() } catch {} }
      mpState.bars.clear()
      resetMagnetics()
      for (const el of document.querySelectorAll('[data-conversation-tabs]')) {
        try { el._tvInk = null; if (mpState.tabDone.has(el)) { el.style.removeProperty('position'); mpState.tabDone.delete(el) } } catch {}
      }
      for (const el of document.querySelectorAll('[role="treeitem"][data-row-key^="session:"]')) {
        const host = el.parentElement
        if (!host) continue
        try { host._tvPill = null; if (mpState.pillDone.has(host)) { host.style.removeProperty('position'); mpState.pillDone.delete(host) } } catch {}
      }
    }

    function ensureWeather() {
      if (!settings.weather && !weatherEl) return
      const root = document.querySelector('[class*="_sidebarCol"] [class*="_root"]:has(> [class*="_logoRow"])')
      if (!settings.weather || !root) {
        if (weatherEl) {
          stopWeatherVideos()
          weatherEl.remove()
          weatherEl = null
          weatherVideo = null
          weatherAnimKey = ''
          ++weatherAnimSeq
          window.clearTimeout(weatherTimer)
        }
        return
      }
      if (!weatherEl) {
        weatherEl = document.createElement('div')
        weatherEl.className = 'tv-weather'
        weatherEl.setAttribute('data-tv-weather', 'idle')
        weatherEl.setAttribute('aria-hidden', 'true')
        weatherVideo = null
        weatherIncoming = null
      }
      const anchor = root.querySelector(':scope > [class*="_newSessionRow"]') || root.querySelector(':scope > [class*="_scrollRegion"]')
      if (!weatherEl.isConnected || weatherEl.parentElement !== root || (anchor && weatherEl.nextElementSibling !== anchor)) {
        if (anchor) root.insertBefore(weatherEl, anchor)
        else root.appendChild(weatherEl)
      }
      updateWeather()
    }

    function updateWeather() {
      if (!weatherEl) return
      if (document.hidden) return
      const now = Date.now()
      const view = document.querySelector('[data-conversation-content]:not([data-conversation-variant="embedded"])')
      const entry = weatherSessions.get(view?.getAttribute('data-conversation-session'))
      const holding = entry && entry.until > now
      const state = entry?.awaiting ? 'awaiting' : holding ? turnWeather(entry.reason) : 'idle'
      const next = new Date(now)
      next.setHours([5, 8, 17, 20, 29].find(hour => hour > next.getHours()), 0, 0, 0)
      const wakeAt = Math.min(next.getTime(), holding ? entry.until : Infinity)
      window.clearTimeout(weatherTimer)
      weatherTimer = window.setTimeout(updateWeather, Math.max(0, wakeAt - now))
      const mode = (document.body && document.body.getAttribute('data-tivano-appearance') === 'dark') ? 'dark' : 'light'
      const period = weatherPeriod()
      preloadWeather(period, mode)
      applyWeatherVisual(state, period, mode)
    }

    function applyBody() {
      const body = document.body
      if (!body) return
      const setAttr = (name, value) => {
        if (body.getAttribute(name) !== value) body.setAttribute(name, value)
      }
      setAttr(ATTR, '')
      setAttr('data-tivano-appearance', resolveAppearance())
      setAttr('data-tivano-accent', settings.accent || 'system')
      setAttr('data-tivano-nav', settings.nav === false ? 'off' : 'on')
      setAttr('data-tivano-width', settings.width === 'full' ? 'full' : 'default')
      setAttr('data-tivano-motion', settings.motion === 'off' ? 'off' : 'on')
      const transparency = Math.max(0, Math.min(100, Number(settings.transparency) || 0))
      const alpha = String(1 - transparency / 100)
      if (body.style.getPropertyValue('--tv-window-alpha') !== alpha) body.style.setProperty('--tv-window-alpha', alpha)
      if (settings.wallpaper) {
        setAttr('data-tivano-wallpaper', 'on')
        const wp = 'url("' + settings.wallpaper + '")'
        if (body.style.getPropertyValue('--tv-wallpaper') !== wp) body.style.setProperty('--tv-wallpaper', wp)
      } else {
        body.style.removeProperty('--tv-wallpaper')
        body.removeAttribute('data-tivano-wallpaper')
      }
      if (weatherEl) updateWeather()
      else ensureWeather()
      if (mpState.listeners) refreshMotionIndicators()
    }

    let applyAllFrame = 0
    function applyAll() {
      if (applyAllFrame) return
      applyAllFrame = window.requestAnimationFrame(() => {
        applyAllFrame = 0
        applyBody()
      })
    }

    function compressWallpaper(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(file)
      }).then(dataUrl => new Promise((resolve, reject) => {
        const img = new Image()
        img.onload = () => {
          try {
            const maxW = 1920
            const maxH = 1200
            const scale = Math.min(1, maxW / (img.width || 1), maxH / (img.height || 1))
            const canvas = document.createElement('canvas')
            canvas.width = Math.max(1, Math.round((img.width || 1) * scale))
            canvas.height = Math.max(1, Math.round((img.height || 1) * scale))
            const ctx = canvas.getContext('2d')
            if (!ctx) throw new Error('canvas unavailable')
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
            const data = canvas.toDataURL('image/jpeg', 0.82)
            if (data === 'data:,') throw new Error('empty wallpaper')
            resolve(data)
          } catch (error) {
            reject(error)
          }
        }
        img.onerror = () => reject(new Error('image load failed'))
        img.src = dataUrl
      }))
    }

    function TivanoSettingsPage() {
      const [state, setState] = React.useState(() => ({ ...settings }))
      const [error, setError] = React.useState('')
      const fileRef = React.useRef(null)
      const patch = next => {
        const candidate = { ...settings, ...next }
        try {
          localStorage.setItem(STORE_KEY, JSON.stringify(candidate))
        } catch (err) {
          setError(err?.name === 'QuotaExceededError'
            ? '存储空间不足，未保存。请换一张较小的图片或清理空间后重试。'
            : '无法保存设置，已保留原设置。请检查本地存储权限。')
          return
        }
        setError('')
        settings = candidate
        setState(settings)
        if ('appearance' in next || 'accent' in next || 'transparency' in next || 'nav' in next || 'width' in next || 'wallpaper' in next || 'motion' in next) applyAll()
      }
      const onPickFile = async event => {
        const input = event.target
        const file = input.files && input.files[0]
        input.value = ''
        if (!file) return
        let data
        try {
          data = await compressWallpaper(file)
        } catch {
          setError('无法读取这张图片，已保留原壁纸。请换一张图片。')
          return
        }
        patch({ wallpaper: data })
      }
      const transparency = Math.max(0, Math.min(100, Number(state.transparency) || 0))
      const check = h('svg', { viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M4.5 10.5l3.6 3.6 7.4-8', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }))
      const seg = (label, options, value, onPick) => h('div', { className: 'tvp-seg', role: 'group', 'aria-label': label },
        options.map(([id, text]) => h('button', {
          key: id, type: 'button',
          'aria-pressed': value === id ? 'true' : 'false',
          onClick: () => onPick(id),
        }, text)))
      return h('div', { className: 'tvp' },
        h('h2', { className: 'tvp-title' }, 'Tivano'),
        error && h('div', { className: 'tvp-error', role: 'alert' }, error),
        h('section', { className: 'tvp-card' },
          h('h3', { className: 'tvp-section-title' }, '窗口'),
          h('div', { className: 'tvp-row' },
            h('div', { className: 'tvp-label' },
              h('span', { className: 'tvp-name' }, '透明度'),
              h('span', { className: 'tvp-desc' }, '窗口透出桌面的程度')),
            h('div', { className: 'tvp-range-wrap' },
              h('input', {
                type: 'range', min: 0, max: 100, step: 1, value: transparency,
                className: 'tvp-range', 'aria-label': '透明度',
                style: { '--tvp-pct': transparency + '%' },
                onChange: event => patch({ transparency: Number(event.target.value) }),
              }),
              h('span', { className: 'tvp-value' }, transparency + '%')))),
        h('section', { className: 'tvp-card' },
          h('h3', { className: 'tvp-section-title' }, '对话区'),
          h('div', { className: 'tvp-row' },
            h('div', { className: 'tvp-label' },
              h('span', { className: 'tvp-name' }, '会话导航条'),
              h('span', { className: 'tvp-desc' }, '对话旁的轮次导航')),
            seg('会话导航条', [['on', '显示'], ['off', '隐藏']], state.nav !== false ? 'on' : 'off', id => patch({ nav: id === 'on' }))),
          h('div', { className: 'tvp-row' },
            h('div', { className: 'tvp-label' },
              h('span', { className: 'tvp-name' }, '对话区宽度'),
              h('span', { className: 'tvp-desc' }, '全宽时左右各留 20 像素')),
            seg('对话区宽度', [['default', '默认'], ['full', '全宽']], state.width === 'full' ? 'full' : 'default', id => patch({ width: id })))),
        h('section', { className: 'tvp-card' },
          h('h3', { className: 'tvp-section-title' }, '外观与强调色'),
          h('div', { className: 'tvp-row' },
            h('div', { className: 'tvp-label' }, h('span', { className: 'tvp-name' }, '外观')),
            seg('外观', [['system', '跟随系统'], ['light', '浅色'], ['dark', '深色']], state.appearance, id => patch({ appearance: id }))),
          h('div', { className: 'tvp-row tvp-row-stack' },
            h('div', { className: 'tvp-label' },
              h('span', { className: 'tvp-name' }, '强调色'),
              h('span', { className: 'tvp-desc' }, (ACCENTS.find(item => item.id === state.accent) || ACCENTS[0]).name)),
            h('div', { className: 'tvp-swatches', role: 'radiogroup', 'aria-label': '强调色' },
              ACCENTS.map(accent => h('button', {
                key: accent.id, type: 'button', role: 'radio',
                'aria-checked': state.accent === accent.id ? 'true' : 'false',
                'aria-label': accent.name, title: accent.name,
                className: 'tvp-swatch',
                style: { background: (document.body && document.body.getAttribute('data-tivano-appearance') === 'dark') ? accent.dark : accent.light },
                onClick: () => patch({ accent: accent.id }),
              }, check))))),
        h('section', { className: 'tvp-card' },
          h('h3', { className: 'tvp-section-title' }, '壁纸'),
          h('div', { className: 'tvp-row tvp-row-stack' },
            h('div', { className: 'tvp-wall' },
              h('div', {
                className: 'tvp-wall-preview',
                'data-has': state.wallpaper ? '1' : '0',
                style: state.wallpaper ? { backgroundImage: 'url("' + state.wallpaper + '")' } : undefined,
              }, state.wallpaper ? null : '未设置壁纸'),
              h('div', { className: 'tvp-wall-actions' },
                h('button', {
                  type: 'button', className: 'tvp-btn',
                  onClick: () => fileRef.current && fileRef.current.click(),
                }, state.wallpaper ? '更换图片' : '选择图片'),
                state.wallpaper
                  ? h('button', { type: 'button', className: 'tvp-btn tvp-btn-quiet', onClick: () => patch({ wallpaper: '' }) }, '移除壁纸')
                  : null,
                h('input', {
                  ref: fileRef, type: 'file', accept: 'image/*',
                  style: { display: 'none' }, onChange: onPickFile,
                }))))),
        h('section', { className: 'tvp-card' },
          h('h3', { className: 'tvp-section-title' }, '动效'),
          h('div', { className: 'tvp-row' },
            h('div', { className: 'tvp-label' },
              h('span', { className: 'tvp-name' }, '界面动效'),
              h('span', { className: 'tvp-desc' }, '下划线滑动、按钮磁吸、代码复制闪光与折叠展开')),
            seg('界面动效', [['on', '开启'], ['off', '关闭']], state.motion === 'off' ? 'off' : 'on', id => patch({ motion: id === 'on' })))),
        h('section', { className: 'tvp-card' },
          h('h3', { className: 'tvp-section-title' }, '天气窗'),
          h('div', { className: 'tvp-row' },
            h('div', { className: 'tvp-label' },
              h('span', { className: 'tvp-name' }, '侧栏天气窗'),
              h('span', { className: 'tvp-desc' }, '等你回复时起风，完成时放晴，失败时下雨')),
            seg('天气窗', [['on', '舷窗'], ['off', '关闭']], state.weather ? 'on' : 'off', id => patch({ weather: id === 'on' })))))
    }

    function mount() {
      if (typeof document === 'undefined' || document.head === null) return () => {}
      const style = document.createElement('style')
      style.setAttribute('data-tivano-skin-style', '')
      style.textContent = CSS
      document.head.appendChild(style)
      const holder = document.createElement('div')
      holder.setAttribute('data-tivano-skin-filter-host', '')
      holder.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none'
      holder.innerHTML = FILTER_MARKUP
      document.body?.appendChild(holder)
      const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null
      const onMq = () => { if (settings.appearance === 'system') { weatherPosterMode = ''; applyAll() } }
      try { mq?.addEventListener('change', onMq) } catch {}
      applyBody()
      installMotion()
      const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
      motion.addEventListener('change', updateWeather)
      const onVisibility = () => {
        if (document.hidden) {
          try { weatherVideo?.pause() } catch {}
        } else {
          if (weatherPendingState) {
            weatherAnimKey = ''
            weatherPendingState = null
          }
          try { if (weatherVideo && weatherVideo.paused && weatherEl) { const p = weatherVideo.play(); if (p && p.catch) p.catch(() => {}) } } catch {}
          updateWeather()
        }
      }
      document.addEventListener('visibilitychange', onVisibility)
      const sizes = new ResizeObserver(positionComposerStats)
      const watchComposer = () => {
        sizes.disconnect()
        const card = document.querySelector('[data-composer-card]')
        if (!card) return
        sizes.observe(card)
        for (const part of card.querySelectorAll(':scope > [class*="_row"] > :is([class*="_tools"], [class*="_trailing"])')) sizes.observe(part)
        positionComposerStats()
      }
      syncPanelTabs()
      watchComposer()
      const onPanelContextMenu = event => {
        const entry = event.target.closest?.('[class*="_sidebarCol"] [class*="_panelList"] > [class*="_panelEntry"]')
        if (!entry || !entry.querySelector('button[class*="_panelUnpin"]')) return
        event.preventDefault()
        showPanelMenu(entry, event.clientX, event.clientY)
      }
      document.addEventListener('contextmenu', onPanelContextMenu)
      const sidebar = '[class*="_sidebarCol"], [class*="_logoRow"], [class*="_newSessionRow"], [class*="_scrollRegion"], [data-conversation-content]'
      const composer = '[data-composer-card], [data-composer-dock]'
      const panels = '[class*="_panelList"]'
      let layoutFrame = 0
      let layoutDirty = 0
      const runLayout = () => {
        layoutFrame = 0
        const flags = layoutDirty
        layoutDirty = 0
        if (flags & 1) ensureWeather()
        if (flags & 2) syncPanelTabs()
        if (flags & 4) watchComposer()
      }
      const layout = new MutationObserver(records => {
        for (const record of records) {
          if (record.type === 'attributes') {
            if (record.attributeName === 'data-conversation-session') layoutDirty |= 1
            else if (record.target.closest(panels)) layoutDirty |= 2
            continue
          }
          if (!record.addedNodes.length && !record.removedNodes.length) continue
          if (record.target.closest('[data-composer-dock]') || record.target.matches('[data-composer-card], [data-composer-card] > [class*="_row"]')) layoutDirty |= 4
          if (record.target.closest(panels)) layoutDirty |= 2
          for (const node of [...record.addedNodes, ...record.removedNodes]) {
            if (node.nodeType !== 1) continue
            const affects = selector => node.matches(selector) || node.querySelector(selector)
            const inSidebar = node.closest?.('[class*="_sidebarCol"]')
            if (inSidebar && !node.matches(sidebar) && !node.querySelector(sidebar)) {
              if (node.matches(panels) || node.closest(panels)) layoutDirty |= 2
              continue
            }
            if (affects(sidebar)) layoutDirty |= 1
            if (affects(panels)) layoutDirty |= 2
            if (affects(composer)) layoutDirty |= 4
          }
        }
        if (layoutDirty && !layoutFrame) layoutFrame = window.requestAnimationFrame(runLayout)
      })
      layout.observe(document.body, { subtree: true, childList: true, attributeFilter: ['data-conversation-session', 'aria-label'] })
      return () => {
        layout.disconnect()
        document.removeEventListener('contextmenu', onPanelContextMenu)
        hidePanelMenu()
        if (layoutFrame) window.cancelAnimationFrame(layoutFrame)
        uninstallMotion()
        if (applyAllFrame) window.cancelAnimationFrame(applyAllFrame)
        if (weatherFrame) window.cancelAnimationFrame(weatherFrame)
        sizes.disconnect()
        motion.removeEventListener('change', updateWeather)
        document.removeEventListener('visibilitychange', onVisibility)
        window.clearTimeout(weatherTimer)
        ++weatherAnimSeq
        weatherSessions.clear()
        clearComposerStats()
        try { mq?.removeEventListener('change', onMq) } catch {}
        stopWeatherVideos()
        weatherEl?.remove()
        weatherEl = null
        weatherVideo = null
        weatherIncoming = null
        weatherAnimPending = new Set()
        weatherUrlCache = Object.create(null)
        weatherPendingState = null
        weatherPosterMode = ''
        weatherAnimKey = ''
        const body = document.body
        if (body) {
          body.removeAttribute(ATTR)
          body.removeAttribute('data-tivano-appearance')
          body.removeAttribute('data-tivano-accent')
          body.removeAttribute('data-tivano-nav')
          body.removeAttribute('data-tivano-width')
          body.removeAttribute('data-tivano-wallpaper')
          body.style.removeProperty('--tv-window-alpha')
          body.style.removeProperty('--tv-wallpaper')
        }
        for (const btn of document.querySelectorAll('[class*="_sidebarCol"] [class*="_panelList"] button[class*="_panelRow"], [class*="_sidebarCol"] [class*="_panelList"] button[class*="_panelUnpin"]')) {
          if (btn.getAttribute('title') && btn.getAttribute('title') === btn.getAttribute('aria-label')) btn.removeAttribute('title')
        }
        holder.remove()
        style.remove()
      }
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.effect(mount)
        if (ctx.slots?.inject) {
          ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
            name: 'conversation.composer.dock', id: 'dsh-tivano-weather', order: 18,
          }, WeatherStatus))
          ctx.slots.inject('settings.section', () => ctx.slots.register({
            name: 'settings.section',
            id: 'dsh-tivano-skin',
            order: 18,
            label: () => 'Tivano',
          }, TivanoSettingsPage))
        }
      },
    }
  },
})
