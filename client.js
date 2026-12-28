window.__ModuleLoader__.load({
  id: 'dsh-tivano-skin',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const ATTR = 'data-tivano-skin'
    const STORE_KEY = 'dsh-tivano-skin:settings'
    const WALLPAPER_KEY = 'dsh-tivano-skin:wallpaper'
    const DEFAULTS = { transparency: 0, appearance: 'system', accent: 'system', wallpaper: '', weather: true, idleDot: true, dirColors: {}, nav: true, width: 'default', motion: 'on', fontSize: 14, caret: 'default' }
    const ACCENTS = [
      { id: 'system', name: '默认绿', light: 'rgb(106 170 82)', dark: 'rgb(135 181 89)' },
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
    const DIR_PRESET_COLORS = ['#e5484d', '#f76b15', '#e5a000', '#46a758', '#12a594', '#0091ff', '#3e63dd', '#8e4ec6', '#d6409f', '#8d6e63']
    let settings = loadSettings()
    let weatherEl = null
    let weatherTimer = null
    let skinMounted = false
    let wallpaperAttempt = 0
    let caretMode = 'default'
    let caretResync = null
    let workspacesService = null
    let sessionsService = null
    let flatBadgeUnsub = null
    let flatBadgeFrame = 0
    // Shell anchors every view shares, checked live when the settings page renders.
    // Composer anchors are view-specific (absent on panel pages and during startup),
    // so probing them once at mount produced false "host updated" warnings.
    const COMPAT_ANCHORS = ['[class*="_frame"]', '[class*="_sidebarCol"]']

    function clampFontSize(value) {
      const raw = typeof value === 'string' ? value.trim() : value
      if (raw === '' || raw === null || raw === undefined) return 14
      const px = Math.round(Number(raw))
      if (!Number.isFinite(px)) return 14
      return Math.min(18, Math.max(12, px))
    }

    function loadSettings() {
      try {
        const raw = localStorage.getItem(STORE_KEY)
        if (!raw) return { ...DEFAULTS }
        const parsed = JSON.parse(raw)
        const merged = { ...DEFAULTS, ...(parsed && typeof parsed === 'object' ? parsed : {}) }
        const savedWallpaper = localStorage.getItem(WALLPAPER_KEY)
        merged.wallpaper = savedWallpaper ?? merged.wallpaper
        if (savedWallpaper !== null && 'wallpaper' in parsed) {
          // Keep the original settings until the asset store is confirmed writable.
          const { wallpaper: legacy, ...rest } = parsed
          merged.legacyWallpaper = legacy
        }
        if (merged.accent === 'green' || merged.accent === 'blue' || merged.accent === 'purple' || merged.accent === 'orange' || merged.accent === 'pink' || merged.accent === 'teal') merged.accent = 'system'
        if (!ACCENTS.some(item => item.id === merged.accent)) merged.accent = 'system'
        if (merged.width !== 'default' && merged.width !== 'full') merged.width = 'default'
        if (merged.nav !== false) merged.nav = true
        if (merged.idleDot !== false) merged.idleDot = true
        const rawDirColors = merged.dirColors && typeof merged.dirColors === 'object' && !Array.isArray(merged.dirColors) ? merged.dirColors : {}
        merged.dirColors = {}
        for (const key of Object.keys(rawDirColors)) {
          const raw = rawDirColors[key]
          if (typeof raw !== 'string') continue
          const legacy = ACCENTS.find(item => item.id === raw)
          const hex = normalizeHexColor(raw) || (legacy ? rgbStringToHex(legacy.light) : '')
          if (hex) merged.dirColors[key] = hex
        }
        // Older settings stored the motion switch as a boolean.
        merged.motion = merged.motion === false || merged.motion === 'off' ? 'off' : 'on'
        merged.fontSize = clampFontSize(merged.fontSize)
        if (!['default', 'move', 'typing'].includes(merged.caret)) merged.caret = 'default'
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
  --tv-accent: ${ACCENTS[0].light};
  --tv-accent-soft: color-mix(in srgb, var(--tv-accent) 14%, transparent);
  --tv-link: color-mix(in srgb, var(--tv-accent) 50%, rgb(28 28 30));
  --tv-accent-ink: var(--tv-link);
  --tv-accent-on: rgb(22 24 28);
  --tv-accent-fill: var(--tv-accent);
  --tv-accent-hover: color-mix(in srgb, var(--tv-accent) 88%, white);
  --tv-selection: color-mix(in srgb, var(--tv-accent) 26%, transparent);
  --tv-glass: rgb(0 0 0 / 0.045);
  --tv-glass-hover: rgb(0 0 0 / 0.08);
  --tv-glass-composer-bg: var(--tv-input);
  --tv-glass-rim-top: rgb(255 255 255 / 0.85);
  --tv-glass-rim-mid: rgb(15 23 42 / 0.08);
  --tv-glass-rim-bottom: rgb(15 23 42 / 0.12);
  --tv-glass-composer-shadow: inset 0 1px 0 rgb(255 255 255 / 0.7), 0 1px 2px rgb(0 0 0 / 0.05), 0 12px 30px rgb(0 0 0 / 0.08);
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
  --tv-accent: ${ACCENTS[0].dark};
  --tv-accent-soft: color-mix(in srgb, var(--tv-accent) 16%, transparent);
  --tv-link: var(--tv-accent);
  --tv-accent-ink: var(--tv-accent);
  --tv-accent-on: rgb(22 24 28);
  --tv-accent-fill: var(--tv-accent);
  --tv-accent-hover: color-mix(in srgb, var(--tv-accent) 88%, white);
  --tv-selection: color-mix(in srgb, var(--tv-accent) 34%, transparent);
  --tv-glass: rgb(255 255 255 / 0.06);
  --tv-glass-hover: rgb(255 255 255 / 0.1);
  --tv-glass-composer-bg: var(--tv-input);
  --tv-glass-rim-top: rgb(255 255 255 / 0.24);
  --tv-glass-rim-mid: rgb(255 255 255 / 0.08);
  --tv-glass-rim-bottom: rgb(255 255 255 / 0.07);
  --tv-glass-composer-shadow: inset 0 1px 0 rgb(255 255 255 / 0.18), 0 16px 40px rgb(0 0 0 / 0.4);
}

${ACCENTS.map(({ id, light, dark }) => {
  const onColors = hex => {
    const m = hex.match(/\d+/g).map(Number)
    const lum = c => {
      const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }
      return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2])
    }
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
    const ink = [22, 24, 28], white = [255, 255, 255]
    const darkText = ratio(ink, m) >= ratio(white, m)
    const on = darkText ? ink : white
    const away = darkText ? white : [0, 0, 0]
    const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t))
    const fill = ratio(on, m) >= 4.5 ? m : mix(m, away, 0.12)
    const rgb = c => 'rgb(' + c.join(' ') + ')'
    return { on: rgb(on), fill: rgb(fill), hover: rgb(mix(fill, away, 0.12)) }
  }
  const l = onColors(light), d = onColors(dark)
  return `
body[data-tivano-skin][data-tivano-accent="${id}"],
body[data-tivano-skin] .tvp-swatch[data-accent="${id}"] { --tv-accent: ${light}; --tv-accent-on: ${l.on}; --tv-accent-fill: ${l.fill}; --tv-accent-hover: ${l.hover}; }
body[data-tivano-skin][data-tivano-appearance="dark"][data-tivano-accent="${id}"],
body[data-tivano-skin][data-tivano-appearance="dark"] .tvp-swatch[data-accent="${id}"] { --tv-accent: ${dark}; --tv-accent-on: ${d.on}; --tv-accent-fill: ${d.fill}; --tv-accent-hover: ${d.hover}; }
`
}).join('')}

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
  --dsw-alias-button-info-fill: var(--tv-accent-fill) !important;
  --dsw-alias-button-info-hover: var(--tv-accent-hover) !important;
  --dsw-alias-label-on-color: var(--tv-accent-on) !important;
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

/* Keep text legible over white wallpaper even at maximum transparency. */
body[data-tivano-skin][data-tivano-wallpaper="on"][data-tivano-appearance="dark"] {
  --tv-window-canvas: color-mix(in srgb, var(--tv-canvas) calc(76% + var(--tv-window-alpha, 1) * 14%), transparent);
  --tv-ink-2: rgb(184 184 184);
  --tv-ink-3: rgb(174 174 177);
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

/* Keep the native two rows in narrow conversation panes. */
body[data-tivano-skin] [data-phase]:has(> header > [data-conversation-header-leading]):has(> header [data-conversation-tabs]) {
  container: tv-conversation / inline-size;
}

@container tv-conversation (min-width: 720px) {
  header:has(> [data-conversation-header-leading]):has([data-conversation-tabs]) {
    display: flex;
    align-items: center;
    min-height: 0;
    padding-bottom: 10px;
    container-type: inline-size;

    & [class*="_titleRow"] {
      display: contents;
    }

    /* Keep the title and preset together, before the view switcher. */
    & [class*="_titleCluster"] {
      flex: 0 1 auto;
      margin-inline-start: max(-4px, calc(var(--dsh-frame-leading-clearance, 0px) - 24px));
    }

    /* The host counts visible views from the strip width: 48 + 120 per view. */
    & div:has(> [data-conversation-tabs]) {
      flex: 1 0 288px;
      width: auto;
      margin: 0 16px 0 32px;
      padding: 0;
      align-items: center;
    }

    & [data-conversation-tabs] > [role="tab"] {
      min-height: 30px;
      margin-block: 0;
      padding-block: 7px;
    }

    & button[class*="_viewsMore"] { margin-top: 0; }
    & [class*="_headerUtilities"], & [data-conversation-header-corner] {
      order: 1;
    }
  }
}

/* ---------- composer: solid card ---------- */
body[data-tivano-skin] [data-composer-seat] {
  background: transparent !important;
  background-image: none !important;
}

body[data-tivano-skin] [data-composer-card] {
  position: relative !important;
  background: var(--tv-glass-composer-bg) !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  border: 0 !important;
  border-radius: 26px !important;
  box-shadow: var(--tv-glass-composer-shadow) !important;
}

body[data-tivano-skin] [data-composer-card]:focus-within {
  border-color: transparent !important;
  box-shadow: var(--tv-glass-composer-shadow) !important;
  outline: none !important;
}

/* Over a wallpaper the composer gets a solid ground so text stays readable. */
body[data-tivano-skin][data-tivano-wallpaper="on"] [data-composer-card] {
  background: rgb(255 255 255) !important;
}
body[data-tivano-skin][data-tivano-wallpaper="on"][data-tivano-appearance="dark"] [data-composer-card] {
  background: rgb(23 23 23) !important;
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

/* ---------- new-session home: brand mark and preview badge gone, own headline instead, composer pinned to the bottom ---------- */
body[data-tivano-skin] [class*="_root"][data-phase="hero"] [class$="_fishHitbox"],
body[data-tivano-skin] [class*="_root"][data-phase="hero"] [class$="_previewBadge"],
body[data-tivano-skin] [class*="_embeddedBody"][data-content-phase="hero"] [class$="_fishHitbox"],
body[data-tivano-skin] [class*="_embeddedBody"][data-content-phase="hero"] [class$="_previewBadge"] {
  display: none !important;
}

body[data-tivano-skin] [class*="_root"][data-phase="hero"] [class$="_scrollBody"],
body[data-tivano-skin] [class*="_embeddedBody"][data-content-phase="hero"] [class$="_scrollBody"] {
  justify-content: flex-end !important;
}

body[data-tivano-skin] [class*="_root"][data-phase="hero"] [class$="_scrollBody"],
body[data-tivano-skin] [class*="_embeddedBody"][data-content-phase="hero"] [class$="_scrollBody"] {
  position: relative !important;
}

body[data-tivano-skin] [class*="_root"][data-phase="hero"] [class$="_headline"],
body[data-tivano-skin] [class*="_embeddedBody"][data-content-phase="hero"] [class$="_headline"] {
  position: absolute !important;
  inset: 0 !important;
  margin: auto !important;
  height: fit-content !important;
  pointer-events: none !important;
}

body[data-tivano-skin] [class*="_root"][data-phase="hero"] [class$="_composerHero"],
body[data-tivano-skin] [class*="_embeddedBody"][data-content-phase="hero"] [class$="_composerHero"] {
  padding-bottom: 16px !important;
}

body[data-tivano-skin] [data-composer-card] [class*="_placeholder"] {
  inset: 2px 8px auto 14px !important;
}

/* ---------- composer bottom row: compact controls ---------- */
body[data-tivano-skin] [data-composer-card]::before {
  display: none !important;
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
  padding: 0;
  border-radius: 8px !important;
  background: var(--tv-accent-fill);
  color: var(--tv-accent-on);
  box-shadow: inset 0 0 0 0.5px var(--tv-border);
  transition: none;

  & > svg {
    width: 14px !important;
    height: 14px !important;
  }

  @media (hover: hover) {
    &:enabled:hover {
      background: var(--tv-primary-hover, var(--tv-accent-hover));
      box-shadow: inset 0 0 0 0.5px var(--tv-border-strong);
    }
  }

  /* Stop can appear beside send, or in the same seat. */
  &:has(> svg > rect:only-child) {
    --tv-primary-hover: color-mix(in srgb, var(--tv-ink) 88%, var(--tv-canvas));
    background: var(--tv-ink);
    color: var(--tv-canvas);
  }

  &:disabled:not([data-sending]) {
    background: transparent;
    color: var(--tv-ink-2);
    box-shadow: none;
    opacity: 1;
    cursor: default;
  }

  &:enabled:active {
    background: var(--tv-primary-hover, var(--tv-accent-hover));
    box-shadow: inset 0 0 0 0.5px var(--tv-border-strong);
  }

  &:focus-visible {
    outline: 2px solid var(--tv-ink);
    outline-offset: 1px;
  }
}

body[data-tivano-skin] [data-composer-card] button[class$="_trigger"],
body[data-tivano-skin] [data-composer-card] button[class$="_seat"] {
  height: 24px !important;
  padding: 0 4px 0 8px !important;
  gap: 2px !important;
  border-radius: 8px !important;
  font-size: 12px !important;
  line-height: 18px !important;
}

/* Model selector: a quiet chip that matches the other composer controls.
   Same size and position; only the surface, edge and states change. */
body[data-tivano-skin] [data-composer-card] button[class$="_trigger"] {
  background: var(--tv-glass);
  color: var(--tv-ink-2);
  box-shadow: inset 0 0 0 0.5px var(--tv-border);

  &:not([class*="_teamMode"]) > svg {
    color: var(--tv-ink-3);
  }

  @media (hover: hover) {
    &:enabled:hover {
      background: var(--tv-hover);
      color: var(--tv-ink);
      box-shadow: inset 0 0 0 0.5px var(--tv-border-strong);
    }
  }

  &:enabled:active {
    background: var(--tv-active);
  }

  &:focus-visible {
    outline: 2px solid var(--tv-ink);
    outline-offset: 1px;
  }

  &:disabled {
    background: transparent;
    color: var(--tv-ink-3);
    box-shadow: none;
    cursor: default;
  }
}

body[data-tivano-skin] [data-composer-card] button[class$="_trigger"] > span[class$="_triggerIcon"] {
  display: none !important;
}

body[data-tivano-skin] [data-composer-card] button[class$="_trigger"] svg[class$="_triggerIcon"] {
  width: 14px !important;
  height: 14px !important;
}

/* ---------- workspace directories: grouped sections (目录分组) ---------- */
/* 分组之间不用任何线，只靠留白分开。 */
body[data-tivano-skin] [class*="_sidebarCol"] [class*="_groupSection"] + [class*="_groupSection"] {
  margin-top: 2px !important;
  padding-top: 2px !important;
  border-top: 0 !important;
}

body[data-tivano-skin] [class*="_sidebarCol"] [data-row-key^="workspace:"] [class*="_projectText"] {
  order: 1;
}

body[data-tivano-skin] [class*="_sidebarCol"] [data-row-key^="workspace:"] [class*="_title"] {
  font-weight: 400;
  color: var(--tv-ink);
}

body[data-tivano-skin] [class*="_sidebarCol"] [data-row-key^="workspace:"] [class*="_folder"] {
  display: inline-flex !important;
  order: 0;
  color: var(--tv-ink-2);
}

body[data-tivano-skin] [class*="_sidebarCol"] [data-row-key^="workspace:"][aria-expanded="true"] [class*="_folder"] {
  color: var(--tv-accent-ink);
}

body[data-tivano-skin] [class*="_sidebarCol"] [data-row-key^="workspace:"][aria-expanded="true"] [class*="_folder"] > .tv-kubai-folder {
  --ki-c: var(--tv-accent-ink);
  color: var(--tv-accent-ink);
}

body[data-tivano-skin] [class*="_sidebarCol"] [data-row-key^="workspace:"] [class*="_chevron"] {
  display: none !important;
}

body[data-tivano-skin] [class*="_sidebarCol"] [data-row-key^="workspace:"] [class*="_rowActions"] {
  order: 3;
}

/* 当前会话：强调色浅底，和文件夹图标同色，尺寸不变。 */
body[data-tivano-skin] [class*="_sidebarCol"] [class*="_sessionRow"][aria-selected="true"] {
  background: var(--tv-accent-soft);

  & [class*="_title"] {
    color: var(--tv-ink);
  }
}

body[data-tivano-skin] [class*="_sidebarCol"] [class*="_groupSection"] > [class*="_sessionRow"] {
  margin-left: 12px !important;
}

/* 空闲会话：标题前一个空心圆点，占用宿主保留的 16px 槽位。 */
body[data-tivano-skin] [class*="_sidebarCol"] [class*="_sessionRow"] .tv-idle-dot {
  display: block;
  box-sizing: border-box;
  width: 6px;
  height: 6px;
  border: 1px solid var(--tv-accent);
  border-radius: 50%;
  opacity: 0.85;
}

body[data-tivano-skin] [class*="_sidebarCol"] [class*="_sessionRow"] [class*="_spinner"][data-state="ongoing"] {
  color: var(--tv-accent);
}

body[data-tivano-skin][data-tivano-idle-dot="off"] [class*="_sidebarCol"] [class*="_sessionRow"] .tv-idle-dot {
  display: none;
}

/* 单列表模式：会话行最前面显示所属目录的首字徽标。 */
body[data-tivano-skin] [class*="_sidebarCol"] [class*="_flatList"] .tv-flat-badge {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 3px;
  height: 8px;
  margin-right: 7px;
  border-radius: 999px;
  background: var(--tv-badge-bg, var(--tv-accent));
}

/* ---------- workspace folder icon: line folder matching the panel icons,
   opens on expand (host arrow stays hidden, the folder itself opens) ---------- */
body[data-tivano-skin] [data-row-key^="workspace:"] [class*="_folder"] > svg:not(.tv-kubai-folder) {
  display: none !important;
}

body[data-tivano-skin] [data-row-key^="workspace:"] [class*="_folder"] > .tv-kubai-folder {
  display: block;
  width: 16px;
  height: 16px;
  flex: none;
  overflow: visible;
  --ki-c: var(--tv-ink-2);
  color: var(--tv-ink-2);
}

body[data-tivano-skin] .tv-kubai-folder {
  --tvf-lo-1: color-mix(in srgb, var(--tv-accent) 65%, white);
  --tvf-lo-2: color-mix(in srgb, var(--tv-accent) 78%, white);
  --tvf-lo-edge: color-mix(in srgb, var(--tv-accent) 90%, black);
  --tvf-lo-4: color-mix(in srgb, var(--tv-accent) 62%, white);
  --tvf-up-1: color-mix(in srgb, var(--tv-accent) 38%, white);
  --tvf-up-2: color-mix(in srgb, var(--tv-accent) 50%, white);
  --tvf-up-3: color-mix(in srgb, var(--tv-accent) 70%, white);
  --tvf-up-4: color-mix(in srgb, var(--tv-accent) 62%, white);
  --tvf-line: color-mix(in srgb, var(--tv-accent) 24%, white);
}

body[data-tivano-skin] [data-row-key^="workspace:"] .tv-kubai-folder-card,
body[data-tivano-skin] [data-row-key^="workspace:"] .tv-kubai-folder-front {
  transition: transform 250ms cubic-bezier(0.22, 1, 0.36, 1);
}

body[data-tivano-skin] [data-row-key^="workspace:"] .tv-kubai-folder-card {
  transform: translate(7px, 9px);
  transform-box: view-box;
  transform-origin: 0 0;
}

body[data-tivano-skin] [data-row-key^="workspace:"] .tv-kubai-folder-front {
  transform: translate(0px, 0px) skewX(0deg);
  transform-box: view-box;
  transform-origin: 2px 22px;
}

body[data-tivano-skin] [data-row-key^="workspace:"][aria-expanded="true"] .tv-kubai-folder-card {
  transform: translate(8px, 1px) scaleX(0.8);
}

body[data-tivano-skin] [data-row-key^="workspace:"][aria-expanded="true"] .tv-kubai-folder-front {
  transform: translate(0px, 3px) skewX(-6deg);
}

@media (prefers-reduced-motion: reduce) {
  body[data-tivano-skin] [data-row-key^="workspace:"] .tv-kubai-folder-card,
  body[data-tivano-skin] [data-row-key^="workspace:"] .tv-kubai-folder-front {
    transition: none;
  }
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

/* ---------- global panel list: wrap compact icons when the sidebar fills up ---------- */
body[data-tivano-skin] [class*="_sidebarCol"] [class*="_root"]:not([class*="_collapsed"]) [class*="_panelList"] {
  flex-direction: row !important;
  flex-wrap: wrap !important;
  align-items: center !important;
  justify-content: flex-start !important;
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
body[data-tivano-skin] [class*="_sidebarCol"] [class*="_panelList"] > [class*="_moreAnchor"]:hover {
  background: var(--tv-hover) !important;
}

/* Current panel: accent-tinted ground + accent icon, distinct from the
 * neutral hover above (shared gray made two entries look selected at once). */
body[data-tivano-skin] [class*="_sidebarCol"] [class*="_panelList"] > [class*="_panelEntry"][class*="_panelEntryActive"] {
  background: var(--tv-accent-soft) !important;
}
body[data-tivano-skin] [class*="_sidebarCol"] [class*="_panelList"] > [class*="_panelEntry"][class*="_panelEntryActive"] [class*="_panelRow"] svg {
  color: var(--tv-accent-ink) !important;
}
body[data-tivano-skin] [class*="_sidebarCol"] [class*="_panelList"] > [class*="_panelEntry"][class*="_panelEntryActive"]:hover {
  background: color-mix(in srgb, var(--tv-accent) 20%, transparent) !important;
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
  font-size: 14px;
  line-height: 20px;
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

/* ---------- sidebar panel icons: hover label ---------- */
body[data-tivano-skin] .tv-panel-tip {
  position: fixed;
  z-index: 2147483000;
  padding: 3px 8px;
  border: 0.5px solid var(--tv-border-strong);
  border-radius: 8px;
  background: var(--tv-card);
  box-shadow: var(--tv-card-shadow);
  color: var(--tv-ink);
  font-size: 13px;
  line-height: 20px;
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  transition: opacity 120ms ease-out;
}
body[data-tivano-skin] .tv-panel-tip[data-open] {
  opacity: 1;
}
/* ---------- settings page ---------- */
body[data-tivano-skin] .tvp {
  display: flex;
  flex-direction: column;
  gap: 20px;
  max-width: 640px;
  margin-inline: auto;
  padding: 4px 0 40px;
  box-sizing: border-box;
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  line-height: 20px;
}

body[data-tivano-skin] .tvp-title {
  margin: 0 2px 2px;
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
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
  padding: 2px 24px;
  box-sizing: border-box;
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
  padding: 18px 0 4px;
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
  letter-spacing: 0.01em;
  color: var(--dsw-alias-label-secondary);
}

body[data-tivano-skin] .tvp-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 248px;
  align-items: center;
  gap: 24px;
  min-height: 60px;
  padding: 14px 0;
  box-sizing: border-box;
}

body[data-tivano-skin] .tvp-row + .tvp-row {
  border-top: 0.5px solid var(--tv-border);
}

body[data-tivano-skin] .tvp-row:last-child {
  padding-bottom: 16px;
}

body[data-tivano-skin] .tvp-row-stack {
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}

body[data-tivano-skin] .tvp-label {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

body[data-tivano-skin] .tvp-name { color: var(--dsw-alias-label-primary); font-weight: 500; }
body[data-tivano-skin] .tvp-desc { font-size: 12px; line-height: 17px; color: var(--dsw-alias-label-tertiary); }

/* range: thin track, accent fill, soft thumb */
body[data-tivano-skin] .tvp-range-wrap { display: flex; align-items: center; gap: 12px; width: 248px; }
body[data-tivano-skin] .tvp-range {
  -webkit-appearance: none;
  appearance: none;
  flex: 1;
  min-width: 0;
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
body[data-tivano-skin] .tvp-range-short { width: auto; }
body[data-tivano-skin] .tvp-value {
  width: 44px;
  flex: none;
  text-align: right;
  font-size: 12px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-secondary);
}

/* segmented control */
body[data-tivano-skin] .tvp-seg {
  display: flex;
  gap: 2px;
  padding: 3px;
  border-radius: 10px;
  background: var(--tv-layer-2);
  width: 248px;
  box-sizing: border-box;
}
body[data-tivano-skin] .tvp-seg button {
  flex: 1;
  min-width: 0;
  height: 30px;
  padding: 0 6px;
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
  grid-template-columns: repeat(6, 1fr);
  gap: 8px;
  width: 100%;
  height: 72px;
  align-content: start;
}
body[data-tivano-skin] .tvp-swatch {
  position: relative;
  background: var(--tv-accent);
  width: 100%;
  height: 32px;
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
  color: var(--tv-accent-on);
  opacity: 0;
}
body[data-tivano-skin] .tvp-swatch[aria-checked="true"] {
  box-shadow: inset 0 0 0 0.5px rgb(0 0 0 / 0.12), 0 0 0 2px var(--tv-card), 0 0 0 3.5px var(--tv-accent);
}
body[data-tivano-skin] .tvp-swatch[aria-checked="true"] svg { opacity: 1; }

/* 目录右键菜单里的颜色选择 */
body[data-tivano-skin] .tv-cmenu-colors {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px 10px 10px;
  box-sizing: border-box;
}
body[data-tivano-skin] .tv-cmenu-head {
  display: flex;
  align-items: center;
  gap: 8px;
}
body[data-tivano-skin] .tv-cmenu-title {
  flex: 1;
  font-size: 12px;
  line-height: 16px;
  color: var(--dsw-alias-label-secondary);
}
body[data-tivano-skin] .tv-cmenu-picker {
  width: 30px;
  height: 22px;
  padding: 0;
  border: 0.5px solid var(--tv-border-strong);
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
}
body[data-tivano-skin] .tv-cmenu-picker::-webkit-color-swatch-wrapper { padding: 2px; }
body[data-tivano-skin] .tv-cmenu-picker::-webkit-color-swatch { border: 0; border-radius: 4px; }
body[data-tivano-skin] .tv-cmenu-auto {
  height: 22px;
  padding: 0 7px;
  border: 0.5px solid var(--tv-border-strong);
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 21px;
  cursor: pointer;
}
body[data-tivano-skin] .tv-cmenu-presets {
  display: grid;
  grid-template-columns: repeat(5, 16px);
  gap: 6px;
}
body[data-tivano-skin] .tv-cmenu-preset {
  width: 16px;
  height: 16px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  cursor: pointer;
  box-shadow: inset 0 0 0 0.5px rgb(0 0 0 / 0.12);
}
body[data-tivano-skin] .tv-cmenu-preset[aria-pressed="true"] {
  box-shadow: inset 0 0 0 0.5px rgb(0 0 0 / 0.12), 0 0 0 2px var(--tv-card), 0 0 0 3.5px var(--tv-accent);
}

/* wallpaper */
body[data-tivano-skin] .tvp-wall { display: flex; align-items: center; gap: 14px; }
body[data-tivano-skin] .tvp-wall-preview {
  width: 128px;
  height: 76px;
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


/* ---------- settings dialog: one Tivano card with a quiet rail ---------- */
body[data-tivano-skin] [class*="_overlay"]:has(> [data-shortcut-modal="settings"]) > [class*="_mask"] {
  background: rgb(0 0 0 / 0.22) !important;
  -webkit-backdrop-filter: blur(8px) !important;
  backdrop-filter: blur(8px) !important;
}
body[data-tivano-skin][data-tivano-appearance="dark"] [class*="_overlay"]:has(> [data-shortcut-modal="settings"]) > [class*="_mask"] {
  background: rgb(0 0 0 / 0.5) !important;
}

body[data-tivano-skin] [data-shortcut-modal="settings"] {
  --dsw-radius-xl: 16px;
  --dsw-alias-settings-card-fill: var(--tv-input);
  --dsw-alias-settings-card-stroke: var(--tv-border);
  --dsw-alias-bg-module-platform: var(--tv-layer-2);
  background: var(--tv-card) !important;
  border: 0.5px solid var(--tv-card-edge) !important;
  border-radius: 20px !important;
  box-shadow: 0 24px 64px rgb(0 0 0 / 0.16), var(--tv-card-shadow) !important;
}
body[data-tivano-skin][data-tivano-appearance="dark"] [data-shortcut-modal="settings"] {
  border-color: var(--tv-border) !important;
  box-shadow: 0 24px 64px rgb(0 0 0 / 0.55), var(--tv-card-shadow) !important;
}

body[data-tivano-skin] [data-shortcut-modal="settings"] > [class*="_navTitle"] {
  padding: 20px 12px 10px 20px !important;
  font-size: 16px !important;
  font-weight: 600 !important;
  letter-spacing: -0.01em;
  border-right: 0.5px solid var(--tv-border);
}
body[data-tivano-skin] [data-shortcut-modal="settings"] > nav {
  padding: 4px 12px 12px !important;
  border-right: 0.5px solid var(--tv-border);
}
body[data-tivano-skin] [data-shortcut-modal="settings"] > nav button {
  height: 36px !important;
  padding: 0 12px !important;
  gap: 10px !important;
  border-radius: 10px !important;
  color: var(--tv-ink-2) !important;
  font-weight: 500 !important;
  transition: background-color 150ms ease-out, color 150ms ease-out;
}
body[data-tivano-skin] [data-shortcut-modal="settings"] > nav button:hover {
  background: var(--tv-hover) !important;
  color: var(--tv-ink) !important;
}
body[data-tivano-skin] [data-shortcut-modal="settings"] > nav button[aria-current="true"],
body[data-tivano-skin] [data-shortcut-modal="settings"] > nav button[aria-current="true"]:hover {
  background: var(--tv-active) !important;
  color: var(--tv-ink) !important;
}
body[data-tivano-skin] [data-shortcut-modal="settings"] > nav button[aria-current="true"] [class*="_navIcon"] {
  color: var(--tv-accent-ink);
}

body[data-tivano-skin] [data-shortcut-modal="settings"] > [class*="_header"] {
  height: 56px !important;
  padding: 18px 16px 8px 12px !important;
  align-items: center !important;
}
body[data-tivano-skin] [data-shortcut-modal="settings"] > [class*="_header"] > button {
  width: 28px !important;
  height: 28px !important;
  border-radius: 8px !important;
  color: var(--tv-ink-2) !important;
  transition: background-color 150ms ease-out, color 150ms ease-out;
}
body[data-tivano-skin] [data-shortcut-modal="settings"] > [class*="_header"] > button:hover {
  background: var(--tv-hover) !important;
  color: var(--tv-ink) !important;
}
body[data-tivano-skin] [data-shortcut-modal="settings"] > nav button:focus-visible,
body[data-tivano-skin] [data-shortcut-modal="settings"] > [class*="_header"] > button:focus-visible {
  outline: 2px solid var(--tv-accent) !important;
  outline-offset: 2px;
}

body[data-tivano-skin] [data-shortcut-modal="settings"] > [class*="_options"] {
  padding: 0 24px 24px !important;
  scrollbar-width: thin;
}
body[data-tivano-skin] [data-shortcut-modal="settings"] [class*="_options"] h2 {
  font-size: 16px !important;
  line-height: 24px !important;
  font-weight: 600 !important;
  letter-spacing: -0.01em;
}
body[data-tivano-skin] [data-shortcut-modal="settings"] .tvp {
  padding: 8px 0 32px;
}
body[data-tivano-skin] [data-shortcut-modal="settings"] .tvp-title {
  margin: 0 0 6px;
}
body[data-tivano-skin] [data-shortcut-modal="settings"] .tvp-card {
  background: var(--tv-input) !important;
  border-color: var(--tv-border) !important;
  box-shadow: none !important;
}

/* ---------- plugin page (built-in plugin manager + third-party plugin pages) ----------
 * Only align design tokens and focus rings with the rest of the skin. Do not restyle
 * host buttons: the built-in page has its own split-button geometry and states. */
body[data-tivano-skin] [data-plugin-panel] {
  --dsw-radius-sm: 6px;
  --dsw-radius-md: 8px;
  --dsw-radius-lg: 12px;
  --dsw-radius-xl: 16px;
}

body[data-tivano-skin] [data-plugin-panel] button:focus-visible,
body[data-tivano-skin] [data-plugin-panel] [class*="_cardLink"]:focus-visible {
  outline: 2px solid var(--tv-accent) !important;
  outline-offset: 2px;
}

body[data-tivano-skin] [data-plugin-panel] [class*="_cardLink"] {
  border-radius: 16px !important;
}

/* third-party plugin pages mounted in the main slot (e.g. music box): match host button buttons */
body[data-tivano-skin] [data-plugin-panel] :is(.dmp-root, .dmp-modal-backdrop) button[class*="dmp-"] {
  border-radius: 8px !important;
  transition: background-color 150ms ease-out, color 150ms ease-out, border-color 150ms ease-out !important;
}

body[data-tivano-skin] [data-plugin-panel] .dmp-root button.dmp-btn:not(.dmp-ghost, .dmp-soft-danger),
body[data-tivano-skin] [data-plugin-panel] .dmp-modal-backdrop button.dmp-btn:not(.dmp-ghost, .dmp-soft-danger, .dmp-primary, .dmp-danger) {
  height: 30px !important;
  padding: 0 12px !important;
  border: 0.5px solid var(--tv-border-strong) !important;
  background: var(--tv-card) !important;
  color: var(--dsw-alias-label-primary) !important;
  font-size: 12px !important;
  line-height: 18px !important;
  font-weight: 500 !important;
  box-shadow: none !important;
}

body[data-tivano-skin] [data-plugin-panel] .dmp-root button.dmp-btn:not(.dmp-ghost, .dmp-soft-danger):hover:not(:disabled),
body[data-tivano-skin] [data-plugin-panel] .dmp-modal-backdrop button.dmp-btn:not(.dmp-ghost, .dmp-soft-danger, .dmp-primary, .dmp-danger):hover:not(:disabled) {
  background: var(--tv-hover) !important;
  border-color: var(--tv-border-strong) !important;
}

body[data-tivano-skin] [data-plugin-panel] :is(.dmp-root, .dmp-modal-backdrop) button.dmp-btn.dmp-ghost {
  height: 30px !important;
  padding: 0 10px !important;
  border: 0 !important;
  background: transparent !important;
  color: var(--dsw-alias-label-secondary) !important;
  font-size: 12px !important;
  font-weight: 500 !important;
}

body[data-tivano-skin] [data-plugin-panel] :is(.dmp-root, .dmp-modal-backdrop) button.dmp-btn.dmp-ghost:hover:not(:disabled) {
  background: var(--tv-hover) !important;
  color: var(--dsw-alias-label-primary) !important;
}

body[data-tivano-skin] [data-plugin-panel] :is(.dmp-root, .dmp-modal-backdrop) button.dmp-btn.dmp-soft-danger {
  color: var(--dsw-alias-state-error-primary) !important;
}

body[data-tivano-skin] [data-plugin-panel] :is(.dmp-root, .dmp-modal-backdrop) button.dmp-btn.dmp-primary:not(:disabled),
body[data-tivano-skin] [data-plugin-panel] :is(.dmp-root, .dmp-modal-backdrop) button.dmp-btn.dmp-danger:not(:disabled) {
  height: 30px !important;
  padding: 0 14px !important;
  border: 0.5px solid transparent !important;
  background: var(--tv-accent-fill) !important;
  color: var(--tv-accent-on) !important;
  font-size: 12px !important;
  font-weight: 500 !important;
}

body[data-tivano-skin] [data-plugin-panel] :is(.dmp-root, .dmp-modal-backdrop) button.dmp-btn.dmp-primary:hover:not(:disabled),
body[data-tivano-skin] [data-plugin-panel] :is(.dmp-root, .dmp-modal-backdrop) button.dmp-btn.dmp-danger:hover:not(:disabled) {
  background: var(--tv-accent-hover) !important;
}

body[data-tivano-skin] [data-plugin-panel] :is(.dmp-root, .dmp-modal-backdrop) .dmp-btn svg,
body[data-tivano-skin] [data-plugin-panel] .dmp-root button.dmp-icon-btn svg {
  width: 14px !important;
  height: 14px !important;
}

body[data-tivano-skin] [data-plugin-panel] .dmp-root button.dmp-icon-btn {
  width: 28px !important;
  height: 28px !important;
  padding: 0 !important;
  border: 0 !important;
  background: transparent !important;
  color: var(--dsw-alias-label-secondary) !important;
}

body[data-tivano-skin] [data-plugin-panel] .dmp-root button.dmp-icon-btn:hover:not(:disabled) {
  background: var(--tv-hover) !important;
  color: var(--dsw-alias-label-primary) !important;
}

body[data-tivano-skin] [data-plugin-panel] .dmp-root button.dmp-icon-btn.is-active {
  background: var(--tv-accent-soft) !important;
  color: var(--tv-accent-ink) !important;
}

body[data-tivano-skin] [data-plugin-panel] .dmp-root button.dmp-icon-btn.is-danger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent) !important;
  color: var(--dsw-alias-state-error-primary) !important;
}

body[data-tivano-skin] [data-plugin-panel] .dmp-root .dmp-player button.dmp-icon-btn {
  color: var(--dsw-alias-label-primary) !important;
}

body[data-tivano-skin] [data-plugin-panel] .dmp-root .dmp-player button.dmp-icon-btn.is-active {
  background: var(--tv-accent-soft) !important;
  color: var(--tv-accent-ink) !important;
}

body[data-tivano-skin] [data-plugin-panel] .dmp-root button.dmp-play-big {
  width: 36px !important;
  height: 36px !important;
  border-radius: 999px !important;
  background: var(--tv-accent-fill) !important;
  color: var(--tv-accent-on) !important;
  box-shadow: none !important;
  transition: transform 120ms ease-out, background-color 150ms ease-out !important;
}

body[data-tivano-skin] [data-plugin-panel] .dmp-root button.dmp-play-big:hover:not(:disabled) {
  background: var(--tv-accent-hover) !important;
  transform: scale(1.04) !important;
}

body[data-tivano-skin] [data-plugin-panel] .dmp-root button.dmp-play-big:disabled {
  opacity: 0.4 !important;
}

body[data-tivano-skin] [data-plugin-panel] .dmp-root button:is(.dmp-index-btn, .dmp-track-title-btn, .dmp-link-btn) {
  border-radius: 8px !important;
  color: var(--dsw-alias-link) !important;
}

body[data-tivano-skin] [data-plugin-panel] .dmp-root button:is(.dmp-index-btn, .dmp-track-title-btn, .dmp-link-btn):hover:not(:disabled) {
  background: var(--tv-hover) !important;
  color: var(--dsw-alias-label-primary) !important;
}

body[data-tivano-skin] [data-plugin-panel] :is(.dmp-root, .dmp-modal-backdrop) button:focus-visible {
  outline: 2px solid var(--tv-accent) !important;
  outline-offset: 2px !important;
}

body[data-tivano-skin] [data-plugin-panel] .dmp-root .dmp-btn:disabled,
body[data-tivano-skin] [data-plugin-panel] .dmp-modal-backdrop .dmp-btn:disabled {
  opacity: 0.45 !important;
}

/* ---------- motion: page transition ---------- */
@media (prefers-reduced-motion: reduce) {
  body[data-tivano-skin] .tvp-swatch,
  body[data-tivano-skin] .tvp-seg button,
  body[data-tivano-skin] .tvp-btn,
  body[data-tivano-skin] .tvp-range::-webkit-slider-thumb { transition: none; }
}

/* ---------- reduced transparency: solid composer, no glass ---------- */
@media (prefers-reduced-transparency: reduce) {
  body[data-tivano-skin] {
    --tv-glass-composer-bg: var(--tv-input);
  }
  body[data-tivano-skin] [data-composer-card] {
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
  }
}

/* 光标动效：隐藏系统插入符，自己画一根并滑动到新位置；颜色跟强调色。
   只有脚本真画出一根之后才写按掉标记，所以画不出来时系统光标还在。 */
body[data-tivano-skin] [data-composer-input][data-tv-caret],
body[data-tivano-skin] [data-composer-seat] textarea[data-tv-caret] {
  caret-color: transparent;
}

body[data-tivano-skin] [data-tv-caret-host] {
  position: relative;
}

body[data-tivano-skin] [data-tv-caret-layer][data-tv-caret-layer] {
  position: absolute;
  top: 0;
  left: 0;
  grid-area: auto;
  box-sizing: content-box;
  width: 2.5px;
  min-width: 0;
  max-width: none;
  min-height: 0;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  visibility: hidden;
  pointer-events: none;
  background: var(--tv-accent-fill, var(--tv-accent));
  border-radius: 999px;
  transition: transform 80ms ease;
  animation: tv-caret-blink 1s step-end infinite;
}

body[data-tivano-skin] [data-tv-caret-layer][data-tv-caret-layer][data-tv-caret-visible] {
  visibility: visible;
}

@keyframes tv-caret-blink {
  50% { opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  body[data-tivano-skin] [data-tv-caret-layer][data-tv-caret-layer] {
    transition: none;
    animation: none;
  }
}

`


    const FOLDER_ICON_MARKUP = `<defs><linearGradient id="__K__lo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--tvf-lo-1)"/><stop offset="0.943" style="stop-color:var(--tvf-lo-2)"/><stop offset="0.943" style="stop-color:var(--tvf-lo-edge)"/><stop offset="1" style="stop-color:var(--tvf-lo-4)"/></linearGradient><linearGradient id="__K__up" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--tvf-up-1)"/><stop offset="0.933" style="stop-color:var(--tvf-up-2)"/><stop offset="0.933" style="stop-color:var(--tvf-up-3)"/><stop offset="1" style="stop-color:var(--tvf-up-4)"/></linearGradient><filter id="__K__sh" x="-22" y="-22" width="66" height="66" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity="0.21" style="flood-color:var(--tv-accent)"/></filter><filter id="__K__hi" x="-22" y="-22" width="66" height="66" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="a"/><feOffset in="a" dy="0.7"/><feGaussianBlur stdDeviation="0.35"/><feComposite in2="a" operator="arithmetic" k2="-1" k3="1"/><feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.5 0" result="hl"/><feBlend in="hl" in2="SourceGraphic" mode="overlay"/></filter><mask id="__K__m0" maskUnits="userSpaceOnUse" x="-40" y="-40" width="111" height="109"><rect x="-40" y="-40" width="111" height="109" fill="#fff"/><path d="M4 4.2Q4 2 6.2 2L9.8 2Q11.2 2 12.19 2.99L13.21 4.01Q14.2 5 15.6 5L24.8 5Q27 5 27 7.2L27 20.8Q27 23 24.8 23L6.2 23Q4 23 4 20.8Z" fill="#000"/></mask><mask id="__K__m1" maskUnits="userSpaceOnUse" x="-40" y="-40" width="111" height="109"><rect x="-40" y="-40" width="111" height="109" fill="#fff"/><path d="M4 7.2Q4 5 6.2 5L24.8 5Q27 5 27 7.2L27 20.8Q27 23 24.8 23L6.2 23Q4 23 4 20.8Z" fill="#000"/></mask></defs><path d="M4 4.2Q4 2 6.2 2L9.8 2Q11.2 2 12.19 2.99L13.21 4.01Q14.2 5 15.6 5L24.8 5Q27 5 27 7.2L27 20.8Q27 23 24.8 23L6.2 23Q4 23 4 20.8Z" fill="none" stroke-width="1" stroke="url(#__K__lo)"/><g filter="url(#__K__sh)"><path fill="url(#__K__lo)" d="M4 4.2Q4 2 6.2 2L9.8 2Q11.2 2 12.19 2.99L13.21 4.01Q14.2 5 15.6 5L24.8 5Q27 5 27 7.2L27 20.8Q27 23 24.8 23L6.2 23Q4 23 4 20.8Z"/></g><path d="M4 4.2Q4 2 6.2 2L9.8 2Q11.2 2 12.19 2.99L13.21 4.01Q14.2 5 15.6 5L24.8 5Q27 5 27 7.2L27 20.8Q27 23 24.8 23L6.2 23Q4 23 4 20.8Z" mask="url(#__K__m0)" fill="none" stroke-width="2" style="stroke:var(--tv-accent)"/><g class="tv-kubai-folder-card"><path d="M0 1Q0 0 1 0L16 0Q17 0 17 1L17 8Q17 9 16 9L1 9Q0 9 0 8Z" fill="#fff"/><path d="M5.5 2.3H11.5" stroke-width="1.6" fill="none" stroke-linecap="round" style="stroke:var(--tvf-line)"/></g><g class="tv-kubai-folder-front"><path d="M4 7.2Q4 5 6.2 5L24.8 5Q27 5 27 7.2L27 20.8Q27 23 24.8 23L6.2 23Q4 23 4 20.8Z" fill="none" stroke-width="1" stroke="url(#__K__up)"/><g filter="url(#__K__hi)"><path fill="url(#__K__up)" d="M4 7.2Q4 5 6.2 5L24.8 5Q27 5 27 7.2L27 20.8Q27 23 24.8 23L6.2 23Q4 23 4 20.8Z"/></g><path d="M4 7.2Q4 5 6.2 5L24.8 5Q27 5 27 7.2L27 20.8Q27 23 24.8 23L6.2 23Q4 23 4 20.8Z" mask="url(#__K__m1)" fill="none" stroke-width="2" style="stroke:var(--tv-accent)"/></g>`

    let folderIconSeq = 0
    const workspaceRow = '[data-row-key^="workspace:"]'

    function createFolderIcon() {
      const id = 'tiv' + (++folderIconSeq).toString(36)
      const holder = document.createElement('template')
      holder.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="2 1 26 25" width="16" height="16" fill="none" aria-hidden="true" class="kubai-icon kubai-icon-folder tv-kubai-folder">' +
        FOLDER_ICON_MARKUP.replace(/__K__/g, id) + '</svg>'
      return holder.content.firstElementChild
    }

    function syncFolderIcons(rows) {
      if (!document.body || !document.body.hasAttribute(ATTR)) return
      for (const row of rows) {
        if (!row.isConnected) continue
        const folder = row.querySelector('[class*="_folder"]')
        if (!folder) continue
        if (!folder.querySelector(':scope > .tv-kubai-folder')) {
          folder.appendChild(createFolderIcon())
        }
      }
    }

    function resolveAppearance() {
      if (settings.appearance === 'light' || settings.appearance === 'dark') return settings.appearance
      try {
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
      } catch {
        return 'light'
      }
    }

    const weatherSessions = new Map()

    function weatherPeriod(now) {
      const hour = (now || new Date()).getHours()
      if (hour >= 5 && hour < 8) return 'dawn'
      if (hour >= 8 && hour < 17) return 'day'
      if (hour >= 17 && hour < 20) return 'dusk'
      return 'night'
    }

    function weatherPosterUrl(state, period, mode) {
      return '/plugins/dsh-tivano-skin/assets/weather/' + state + '-' + period + '-' + mode + '.webp?v=2'
    }

    function weatherAnimUrl(state, period, mode) {
      return '/plugins/dsh-tivano-skin/assets/weather/' + state + '-' + period + '-' + mode + '.anim.png?v=5'
    }

    let weatherVideo = null
    let weatherIncoming = null
    let weatherFrame = 0
    let weatherAnimKey = ''
    let weatherAnimSeq = 0
    let weatherReduceMotion = false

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
        if (weatherEl && !document.hidden && !weatherFrame) {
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

    function normalizeHexColor(value) {
      const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(String(value || '').trim())
      if (!m) return ''
      const hex = m[1].length === 3 ? m[1].replace(/./g, c => c + c) : m[1]
      return '#' + hex.toLowerCase()
    }

    function rgbStringToHex(rgb) {
      const nums = String(rgb).match(/\d+(?:\.\d+)?/g) || []
      const c = nums.slice(0, 3).map(v => Math.max(0, Math.min(255, Math.round(Number(v)))))
      if (c.length < 3) return '#888888'
      return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('')
    }

    function autoAccentFor(seed) {
      let hash = 0
      for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
      return ACCENTS[hash % ACCENTS.length] || ACCENTS[0]
    }

    function setWorkspaceColor(key, value) {
      const dirColors = { ...(settings.dirColors && typeof settings.dirColors === 'object' ? settings.dirColors : {}) }
      const hex = normalizeHexColor(value)
      if (hex) dirColors[key] = hex
      else delete dirColors[key]
      const candidate = { ...settings, dirColors }
      try {
        const { legacyWallpaper, ...rest } = candidate
        writeSettings(rest)
      } catch {
        return false
      }
      settings = candidate
      scheduleFlatBadges()
      return true
    }

    function WorkspaceColorMenu({ target, dismiss }) {
      const workspaceId = target && target.kind === 'workspace' && target.value ? String(target.value.workspaceId || '') : ''
      const [current, setCurrent] = React.useState(() => (settings.dirColors && workspaceId && normalizeHexColor(settings.dirColors[workspaceId])) || '')
      if (!workspaceId) return null
      const accent = autoAccentFor(workspaceId)
      const autoHex = rgbStringToHex(resolveAppearance() === 'dark' ? accent.dark : accent.light)
      const close = () => { if (typeof dismiss === 'function') dismiss() }
      const pick = value => {
        const hex = normalizeHexColor(value)
        if (!hex) return false
        if (!setWorkspaceColor(workspaceId, hex)) return false
        setCurrent(hex)
        return true
      }
      return h('div', { className: 'tv-cmenu-colors', role: 'group', 'aria-label': '目录颜色' },
        h('div', { className: 'tv-cmenu-head' },
          h('span', { className: 'tv-cmenu-title' }, '目录颜色'),
          current ? h('button', {
            type: 'button',
            className: 'tv-cmenu-auto',
            onClick: () => { if (!setWorkspaceColor(workspaceId, '')) return; setCurrent(''); close() },
          }, '自动') : null,
          h('input', {
            type: 'color',
            className: 'tv-cmenu-picker',
            'aria-label': '自定义颜色',
            value: current || autoHex,
            onInput: event => { pick(event.target.value) },
            onChange: event => { if (pick(event.target.value)) close() },
          })),
        h('div', { className: 'tv-cmenu-presets' },
          DIR_PRESET_COLORS.map(color => h('button', {
            key: color,
            type: 'button',
            className: 'tv-cmenu-preset',
            'aria-label': color,
            title: color,
            'aria-pressed': current === color ? 'true' : 'false',
            style: { background: color },
            onClick: () => { if (pick(color)) close() },
          }))))
    }

    function IdleDot() {
      const [occupied, setOccupied] = React.useState(false)
      const ref = React.useRef(null)
      React.useEffect(() => {
        const el = ref.current
        const row = el && el.closest('[data-row-key^="session:"]')
        if (!row) return
        // 同一行里已有宿主状态点或定时任务时钟时，不再显示空闲圆点。
        const measure = () => {
          setOccupied(!!row.querySelector('[data-session-schedule-mark], [data-state]'))
        }
        measure()
        const observer = new MutationObserver(measure)
        observer.observe(row, { childList: true, subtree: true })
        return () => observer.disconnect()
      }, [])
      if (occupied) return null
      return h('span', { ref, className: 'tv-idle-dot', 'aria-hidden': 'true' })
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
      if (weatherVideo && weatherVideo.getAttribute('src') === url && !weatherVideo.paused) {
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
      const reduce = motionReduced()
      if (key === weatherAnimKey && reduce === weatherReduceMotion) return
      weatherAnimKey = key
      weatherReduceMotion = reduce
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

    const panelTitles = new Map()
    const panelButtons = 'button[class*="_panelRow"], button[class*="_panelUnpin"]'

    function restorePanelTitle(btn, { original, applied }) {
      if (btn.getAttribute('title') === applied) {
        if (original === null) btn.removeAttribute('title')
        else btn.setAttribute('title', original)
      }
      panelTitles.delete(btn)
    }

    function syncPanelTabs() {
      const list = document.querySelector('[class*="_sidebarCol"] [class*="_panelList"]')
      for (const [btn, saved] of panelTitles) {
        if (!list?.contains(btn) || !btn.getAttribute('aria-label')) restorePanelTitle(btn, saved)
      }
      if (!list) return
      for (const btn of list.querySelectorAll(panelButtons)) {
        const title = btn.getAttribute('title')
        const label = btn.getAttribute('aria-label')
        if (label && title === label) {
          const saved = panelTitles.get(btn)
          restorePanelTitle(btn, saved || { original: null, applied: title })
        }
      }
      if (panelTipTarget && !list.contains(panelTipTarget)) hidePanelTip()
    }

    /* The host tooltip is disabled while the sidebar is wide, but the skin
     * hides the panel labels and shows icons only, so draw our own label. */
    let panelTip = null
    let panelTipTimer = 0
    let panelTipTarget = null

    function hidePanelTip() {
      window.clearTimeout(panelTipTimer)
      panelTipTimer = 0
      panelTipTarget = null
      if (panelTip) panelTip.removeAttribute('data-open')
    }

    function placePanelTip(btn) {
      const label = btn.getAttribute('aria-label')
      if (!label) return
      if (!panelTip) {
        panelTip = document.createElement('div')
        panelTip.className = 'tv-panel-tip'
        panelTip.setAttribute('role', 'tooltip')
        document.body.appendChild(panelTip)
      }
      panelTip.textContent = label
      const rect = btn.getBoundingClientRect()
      const tip = panelTip.getBoundingClientRect()
      let left = rect.right + 8
      if (left + tip.width > window.innerWidth - 8) left = rect.left - 8 - tip.width
      let top = rect.top + (rect.height - tip.height) / 2
      top = Math.max(8, Math.min(top, window.innerHeight - tip.height - 8))
      panelTip.style.left = Math.max(8, left) + 'px'
      panelTip.style.top = top + 'px'
      panelTip.setAttribute('data-open', '')
    }

    function showPanelTip(btn) {
      if (!btn.closest('[class*="_sidebarCol"] [class*="_panelList"]')) return
      if (btn.closest('[class*="_collapsed"]')) return
      if (!btn.getAttribute('aria-label')) return
      if (panelTipTarget === btn) return
      hidePanelTip()
      panelTipTarget = btn
      panelTipTimer = window.setTimeout(() => {
        panelTipTimer = 0
        if (panelTipTarget === btn && btn.isConnected) placePanelTip(btn)
      }, 450)
    }

    const onPanelTipOver = event => {
      const btn = event.target.closest?.(panelButtons)
      if (btn) showPanelTip(btn)
    }
    const onPanelTipOut = event => {
      const btn = event.target.closest?.(panelButtons)
      if (btn && !btn.contains(event.relatedTarget)) hidePanelTip()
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

    function showPanelMenu(entry, x, y, returnFocus) {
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
      const onDismiss = () => {
        hidePanelMenu()
        if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true })
      }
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

    /* ---------- motion: page transition ---------- */
    const mpState = {
      listeners: null, pageAnimation: null, beforePage: null, navTimer: 0, navPending: 0, observer: null, reduced: null,
    }

    function syncMotion() {
      if (settings.motion === 'on') installMotion()
      else uninstallMotion()
    }

    function motionReduced() {
      try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false }
    }

    function pageSnapshot() {
      const panel = document.querySelector('[class*="_mainPanel"]')
      if (!(panel instanceof HTMLElement)) return null
      // Titles, filter tabs and result rows can change without navigation.
      const detail = panel.querySelector('[data-plugin-detail]:not([hidden])')
      if (detail) return { panel, signature: 'detail:' + detail.getAttribute('data-plugin-detail') }
      const conv = panel.querySelector('[data-conversation-content]:not([data-conversation-variant="embedded"])')
      if (conv) {
        const host = conv.closest('[data-conversation-session]')
        return { panel, signature: 'conversation:' + (host?.getAttribute('data-conversation-session') || '') }
      }
      const current = document.querySelector('[class*="_sidebarCol"] [class*="_panelRow"][aria-current="page"]')
      return { panel, signature: 'panel:' + (panel.getAttribute('data-global-panel') || '') + ':' + (current?.getAttribute('aria-label') || '') }
    }

    function disarmPageEnter() {
      if (mpState.observer) mpState.observer.disconnect()
      mpState.beforePage = null
      if (mpState.navPending) { window.cancelAnimationFrame(mpState.navPending); mpState.navPending = 0 }
      window.clearTimeout(mpState.navTimer)
    }

    function armPageEnter() {
      if (motionReduced()) return
      const snap = pageSnapshot()
      disarmPageEnter()
      if (!snap) return
      mpState.beforePage = snap
      if (mpState.observer) {
        mpState.observer.observe(document.body, {
          childList: true, subtree: true, attributes: true,
          attributeFilter: ['hidden', 'aria-current', 'data-plugin-detail', 'data-conversation-session', 'data-global-panel'],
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
        { opacity: 0, transform: 'translate3d(0, 4px, 0)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
      ], { duration: 240, easing: 'cubic-bezier(0, 0, 0.2, 1)' })
      mpState.pageAnimation = anim
      anim.finished.catch(() => {}).then(() => { if (mpState.pageAnimation === anim) mpState.pageAnimation = null })
    }

    function installMotion() {
      if (mpState.listeners) return
      mpState.observer = new MutationObserver(() => {
        if (!mpState.beforePage || mpState.navPending) return
        mpState.navPending = window.requestAnimationFrame(checkPageEnter)
      })
      const isNavTarget = el => {
        if (!el || typeof el.closest !== 'function') return false
        // Only arm the page transition for real navigation: sidebar panel
        // entries, session rows, and rows inside the main panel. Ordinary
        // clicks (buttons, toggles, checkboxes) never arm the observer.
        if (el.closest('[class*="_sidebarCol"] [class*="_panelRow"], [class*="_sidebarCol"] [class*="_sessionRow"]')) return true
        return !!el.closest('button, a, [role="button"], [data-row-key]') && !!el.closest('[class*="_mainPanel"]')
      }
      mpState.listeners = {
        click: e => { if (isNavTarget(e.target)) armPageEnter() },
        keydown: e => {
          if (['Enter', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Escape'].includes(e.key) && isNavTarget(e.target)) armPageEnter()
        },
        reduced: () => { if (motionReduced()) disarmPageEnter() },
      }
      window.addEventListener('click', mpState.listeners.click, true)
      window.addEventListener('keydown', mpState.listeners.keydown, true)
      mpState.reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
      try { mpState.reduced.addEventListener('change', mpState.listeners.reduced) } catch {}
    }

    function uninstallMotion() {
      disarmPageEnter()
      if (mpState.observer) { mpState.observer.disconnect(); mpState.observer = null }
      const L = mpState.listeners
      if (L) {
        window.removeEventListener('click', L.click, true)
        window.removeEventListener('keydown', L.keydown, true)
        try { mpState.reduced?.removeEventListener('change', L.reduced) } catch {}
        mpState.listeners = null
      }
      if (mpState.pageAnimation) { try { mpState.pageAnimation.cancel() } catch {} mpState.pageAnimation = null }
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
      applyWeatherVisual(state, period, mode)
    }

    let appliedWallpaper = ''
    function applyBody() {
      if (!skinMounted) return
      const body = document.body
      if (!body) return
      const setAttr = (name, value) => {
        if (body.getAttribute(name) !== value) body.setAttribute(name, value)
      }
      setAttr(ATTR, '')
      const appearance = resolveAppearance()
      const appearanceChanged = body.getAttribute('data-tivano-appearance') !== appearance
      if (appearanceChanged) {
        body.setAttribute('data-tivano-appearance', appearance)
        scheduleFlatBadges()
      }
      setAttr('data-tivano-accent', settings.accent || 'system')
      setAttr('data-tivano-nav', settings.nav === false ? 'off' : 'on')
      setAttr('data-tivano-idle-dot', settings.idleDot === false ? 'off' : 'on')
      setAttr('data-tivano-width', settings.width === 'full' ? 'full' : 'default')
      setAttr('data-tivano-motion', settings.motion)
      setAttr('data-tivano-font', String(clampFontSize(settings.fontSize)))
      caretMode = ['move', 'typing'].includes(settings.caret) ? settings.caret : 'default'
      caretResync?.()
      fontFactor = clampFontSize(settings.fontSize) / 14
      if (body.style.getPropertyValue('--tv-font-factor') !== String(fontFactor)) body.style.setProperty('--tv-font-factor', String(fontFactor))
      syncFont()
      const transparency = Math.max(0, Math.min(100, Number(settings.transparency) || 0))
      const alpha = String(1 - transparency / 100)
      if (body.style.getPropertyValue('--tv-window-alpha') !== alpha) body.style.setProperty('--tv-window-alpha', alpha)
      if (settings.wallpaper !== appliedWallpaper) {
        appliedWallpaper = settings.wallpaper
        if (appliedWallpaper) {
          setAttr('data-tivano-wallpaper', 'on')
          body.style.setProperty('--tv-wallpaper', 'url("' + appliedWallpaper + '")')
        } else {
          body.style.removeProperty('--tv-wallpaper')
          body.removeAttribute('data-tivano-wallpaper')
        }
      }
      if (!weatherEl) ensureWeather()
      else if (appearanceChanged) updateWeather()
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
            img.onload = null
            img.onerror = null
            resolve(data)
          } catch (error) {
            reject(error)
          }
        }
        img.onerror = () => {
          img.onload = null
          img.onerror = null
          reject(new Error('image load failed'))
        }
        img.src = dataUrl
      }))
    }

    function writeSettings(candidate) {
      localStorage.setItem(STORE_KEY, JSON.stringify(candidate))
    }

    function saveWallpaper(value, saveSettings = true) {
      let previous = localStorage.getItem(WALLPAPER_KEY)
      let legacy = settings.legacyWallpaper
      let current = { ...settings }
      try {
        if (value) localStorage.setItem(WALLPAPER_KEY, value)
        else localStorage.removeItem(WALLPAPER_KEY)
        if (legacy !== undefined && saveSettings) {
          const { legacyWallpaper: _, ...rest } = current
          // Remove the embedded copy first: older wallpapers can fill the quota by themselves.
          writeSettings({ ...rest, wallpaper: legacy })
          writeSettings({ ...rest, wallpaper: value || '' })
          delete current.legacyWallpaper
        }
      } catch (err) {
        try {
          if (legacy !== undefined && saveSettings && (value || legacy)) writeSettings(current)
          if (previous === null) localStorage.removeItem(WALLPAPER_KEY)
          else localStorage.setItem(WALLPAPER_KEY, previous)
        } catch {}
        throw err
      }
      settings = { ...current, wallpaper: value || '' }
    }

    function TivanoSettingsPage() {
      const [state, setState] = React.useState(() => ({ ...settings }))
      const [error, setError] = React.useState('')
      const fileRef = React.useRef(null)
      const errorRef = React.useRef('')
      const selectionRef = React.useRef(0)
      React.useEffect(() => () => {
        // Invalidate selections even if the settings page closes without unloading the skin.
        selectionRef.current++
        wallpaperAttempt++
      }, [])
      const showError = message => {
        errorRef.current = message
        setError(message)
      }
      const errorMessage = err => err?.name === 'QuotaExceededError'
          ? '存储空间不足，未保存。请换一张较小的图片或清理空间后重试。'
          : err?.name === 'InvalidStateError'
            ? '无法读取这张图片，请换一张图片。'
            : '无法保存设置，已保留原设置。请检查本地存储权限。'
      const saveError = err => showError(errorMessage(err))

      const patch = (next, { preview = false } = {}) => {
        const candidate = Object.assign({}, settings, next)
        const changesWallpaper = 'wallpaper' in next
        try {
          // Write the NEW values, not the previous settings: writing the old
          // object first and only patching the wallpaper branch afterwards
          // lost every non-wallpaper change on restart. Preview writes nothing.
          if (!preview) {
            const { legacyWallpaper, ...rest } = candidate
            if (!changesWallpaper) writeSettings(rest)
          }
          if (changesWallpaper) saveWallpaper(candidate.wallpaper, !preview)
        } catch (err) {
          // Preserve the previously displayed preview if either store refuses the change.
          saveError(err)
          return
        }
        if (errorRef.current) showError('')
        settings = candidate
        if ('motion' in next) syncMotion()
        if ('weather' in next) ensureWeather()
        setState(settings)
        if ('appearance' in next || 'accent' in next || 'transparency' in next || 'nav' in next || 'idleDot' in next || 'width' in next || 'wallpaper' in next || 'motion' in next || 'fontSize' in next || 'caret' in next || preview) applyAll()
      }
      const pickWallpaper = async file => {
        const selection = ++selectionRef.current
        const valid = () => skinMounted && selection === selectionRef.current
        const attempt = ++wallpaperAttempt
        let data
        try {
          data = await compressWallpaper(file)
        } catch {
          if (!valid()) return
          showError('无法读取这张图片，已保留原壁纸。请换一张图片。')
          return
        }
        if (!valid()) return
        try {
          saveWallpaper(data)
        } catch (err) {
          if (!valid()) return
          saveError(err)
          return
        }
        if (!valid()) return
        settings = { ...settings, wallpaper: data }
        showError('')
        setState(settings)
        applyAll()
      }
      const onPickFile = async event => {
        const input = event.target
        const file = input.files && input.files[0]
        input.value = ''
        if (!file) return
        wallpaperAttempt++
        await pickWallpaper(file)
      }
      const transparency = Math.max(0, Math.min(100, Number(state.transparency) || 0))
      const fontSize = clampFontSize(state.fontSize)
      const check = h('svg', { viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M4.5 10.5l3.6 3.6 7.4-8', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }))
      const seg = (label, options, value, onPick) => h('div', { className: 'tvp-seg', role: 'group', 'aria-label': label },
        options.map(([id, text]) => h('button', {
          key: id, type: 'button',
          'aria-pressed': value === id ? 'true' : 'false',
          onClick: () => onPick(id),
        }, text)))
      const compatMissing = typeof document === 'undefined'
        ? ''
        : COMPAT_ANCHORS.find(sel => !document.querySelector(sel)) || ''
      return h('div', { className: 'tvp' },
        h('h2', { className: 'tvp-title' }, 'Tivano'),
        error && h('div', { className: 'tvp-error', role: 'alert' }, error),
        !error && compatMissing && h('div', { className: 'tvp-error', role: 'alert' },
          '未检测到当前 DSH 界面锚点（' + compatMissing + '）。DSH 更新后布局可能失效，请更新 Tivano 或在仓库反馈并附 DSH 版本。'),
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
                onInput: event => patch({ transparency: Number(event.target.value) }, { preview: true }),
                onPointerUp: event => {
                  const value = Number(event.currentTarget.value)
                  if (value !== settings.transparency) patch({ transparency: value })
                },
                onKeyUp: event => {
                  const value = Number(event.currentTarget.value)
                  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key) && value !== settings.transparency) patch({ transparency: value })
                },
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
            seg('对话区宽度', [['default', '默认'], ['full', '全宽']], state.width === 'full' ? 'full' : 'default', id => patch({ width: id }))),
          h('div', { className: 'tvp-row' },
            h('div', { className: 'tvp-label' },
              h('span', { className: 'tvp-name' }, '界面字号'),
              h('span', { className: 'tvp-desc' }, '侧栏、菜单与设置页的字号，对话正文不变')),
            h('div', { className: 'tvp-range-wrap' },
              h('input', {
                type: 'range', min: 12, max: 18, step: 1, value: fontSize,
                className: 'tvp-range tvp-range-short', 'aria-label': '界面字号',
                style: { '--tvp-pct': ((fontSize - 12) / 6 * 100) + '%' },
                onInput: event => patch({ fontSize: clampFontSize(event.target.value) }),
              }),
              h('span', { className: 'tvp-value' }, fontSize + 'px')))),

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
                'data-accent': accent.id,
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
                  ? h('button', { type: 'button', className: 'tvp-btn tvp-btn-quiet', onClick: () => { selectionRef.current++; patch({ wallpaper: '' }) } }, '移除壁纸')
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
              h('span', { className: 'tvp-desc' }, '切换页面时内容淡入')),
            seg('界面动效', [['on', '开启'], ['off', '关闭']], state.motion, id => patch({ motion: id }))),
          h('div', { className: 'tvp-row' },
            h('div', { className: 'tvp-label' },
              h('span', { className: 'tvp-name' }, '光标动效'),
              h('span', { className: 'tvp-desc' }, '输入光标滑到新位置，而不是直接跳过去')),
            seg('光标动效', [['default', '默认'], ['move', '移动时'], ['typing', '无论何时']], state.caret === 'typing' ? 'typing' : state.caret === 'move' ? 'move' : 'default', id => patch({ caret: id })))),

        h('section', { className: 'tvp-card' },
          h('h3', { className: 'tvp-section-title' }, '侧栏'),
          h('div', { className: 'tvp-row' },
            h('div', { className: 'tvp-label' },
              h('span', { className: 'tvp-name' }, '空闲圆点'),
              h('span', { className: 'tvp-desc' }, '空闲的会话前显示圆点')),
            seg('空闲圆点', [['on', '显示'], ['off', '隐藏']], state.idleDot !== false ? 'on' : 'off', id => patch({ idleDot: id === 'on' }))),
          h('div', { className: 'tvp-row' },
            h('div', { className: 'tvp-label' },
              h('span', { className: 'tvp-name' }, '侧栏天气窗'),
              h('span', { className: 'tvp-desc' }, '等你回复时起风，完成时放晴，失败时下雨')),
            seg('天气窗', [['on', '舷窗'], ['off', '关闭']], state.weather ? 'on' : 'off', id => patch({ weather: id === 'on' })))))
    }

    /** 把一条内联属性还原成元素自己的原值。 */
    function restoreProperty(el, name, origin) {
      if (origin.value === '') el.style.removeProperty(name)
      else el.style.setProperty(name, origin.value, origin.priority)
    }

    /** 按下标取当前元素的内联原值。 */
    function inlineOrigin(el, name) {
      return {
        value: el.style.getPropertyValue(name),
        priority: el.style.getPropertyPriority(name),
      }
    }

    /** 元素里有没有自己的文字（子元素里的不算）。 */
    function hasDirectText(el) {
      for (const node of el.childNodes) {
        if (node.nodeType === 3 && node.nodeValue !== null && node.nodeValue.trim() !== '') return true
      }
      return false
    }

    /** 闪烁动画名。样式表里拼 keyframes 用的是同一个名字，两处必须一字不差。 */
    const CARET_BLINK_NAME = 'tv-caret-blink'
    /** 挂在可编辑面上：有它系统插入符才被按下去。 */
    const CARET_ATTRIBUTE = 'data-tv-caret'
    /** 自绘那根上的标记，样式表按它画。 */
    const CARET_LAYER_ATTRIBUTE = 'data-tv-caret-layer'
    /** 只在真画出一根之后才写，样式表按它打开 visibility。 */
    const CARET_VISIBLE_ATTRIBUTE = 'data-tv-caret-visible'
    /** 命令 chip 被选中的标记：宿主这时把系统插入符按掉了，自绘那根也要跟着藏。 */
    const CHIP_SELECTED_ATTRIBUTE = 'data-composer-chip-selected'
    /** 挂在不是定位上下文的父元素上：样式表见到它就补一条 position: relative。 */
    const CARET_HOST_ATTRIBUTE = 'data-tv-caret-host'
    /** 聚焦之后隔多久补看一次：切会话时，聚焦与选区就绪之间隔着几帧。 */
    const CARET_FOCUS_SETTLE_MS = 120
    /** 自绘那根的基准宽度与位移时长（样式表里有同一组值，改一处就要改另一处）。 */
    const CARET_BASE_WIDTH_PX = 1.8
    const CARET_TRAVEL_MS = 80
    /** 镜像层要从 textarea 上抄的样式：影响字形宽度与折行位置的都在这里，少一条光标就会落到别的行。 */
    const CARET_MIRRORED_PROPERTIES = [
      'direction', 'font-family', 'font-size', 'font-size-adjust', 'font-stretch', 'font-style',
      'font-variant', 'font-weight', 'font-feature-settings', 'font-variation-settings', 'font-kerning',
      'letter-spacing', 'word-spacing', 'line-height', 'text-align', 'text-indent', 'text-transform',
      'tab-size', 'white-space', 'word-break', 'overflow-wrap', 'hyphens',
      'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
    ]

    /** 对齐到设备像素：只对齐 CSS 像素的话，容器落在半个像素上时 2px 的条照样糊。 */
    function snapToDevicePixel(value) {
      const ratio = window.devicePixelRatio
      if (!(ratio > 0) || !Number.isFinite(ratio)) return Math.round(value)
      return Math.round(value * ratio) / ratio
    }

    /** 一个元素是不是本模块接管的可编辑面，是哪一种（rich = 主输入框，plain = 输入区里的 textarea）。 */
    function caretSurfaceOf(element) {
      if (element.matches('[data-composer-input]')) return 'rich'
      if (!(element instanceof HTMLTextAreaElement)) return null
      if (!element.matches('[data-composer-seat] textarea')) return null
      return element.disabled || element.readOnly ? null : 'plain'
    }

    /** 一个节点在它父节点里的下标；不是亲生的给 -1。 */
    function childIndex(parent, child) {
      let index = 0
      for (let node = parent.firstChild; node !== null; node = node.nextSibling) {
        if (node === child) return index
        index += 1
      }
      return -1
    }

    /**
     * 光标贴着的那个换行符。
     * 量的是 br 元素自己，不是它所在的段落：换行符的矩形永远只有一行，高度还正好是字高。
     * 零矩形只发生在换行符旁边，找不到就等于量不出来，调用方要把系统插入符还回去。
     */
    function nearestBreak(range) {
      const container = range.startContainer
      const offset = range.startOffset
      if (container instanceof HTMLBRElement) return { lineBreak: container, before: offset === 0 }
      if (container instanceof Text) {
        const parent = container.parentNode
        if (parent === null) return null
        const index = childIndex(parent, container)
        if (index < 0) return null
        if (offset === container.data.length) {
          const next = parent.childNodes[index + 1]
          if (next instanceof HTMLBRElement) return { lineBreak: next, before: true }
        }
        if (offset === 0) {
          const previous = parent.childNodes[index - 1]
          if (previous instanceof HTMLBRElement) return { lineBreak: previous, before: false }
        }
        return null
      }
      const next = container.childNodes[offset]
      if (next instanceof HTMLBRElement) return { lineBreak: next, before: true }
      const previous = container.childNodes[offset - 1]
      if (previous instanceof HTMLBRElement) return { lineBreak: previous, before: false }
      return null
    }

    /**
     * 输入框被清到连段落都没有时（切会话之后就是这样），量一根藏在页面角落里的同款 br。
     * 临时那个 div 每帧现建现删，不碰宿主的任何容器：往输入框父级里塞节点会惊动 React。
     */
    function emptyLineBox(input) {
      const body = document.body
      if (body === null) return null
      const style = getComputedStyle(input)
      const measureBox = document.createElement('div')
      measureBox.style.cssText = 'position:fixed;top:0;left:0;visibility:hidden;pointer-events:none'
      measureBox.style.padding = style.padding
      measureBox.style.whiteSpace = 'pre-wrap'
      measureBox.style.fontFamily = style.fontFamily
      measureBox.style.fontSize = style.fontSize
      measureBox.style.fontWeight = style.fontWeight
      measureBox.style.fontStyle = style.fontStyle
      measureBox.style.lineHeight = style.lineHeight
      measureBox.appendChild(document.createElement('br'))
      body.appendChild(measureBox)
      const measureRect = measureBox.getBoundingClientRect()
      const breakElement = measureBox.firstElementChild
      const breakRect = breakElement === null ? null : breakElement.getBoundingClientRect()
      measureBox.remove()
      if (breakRect === null) return null
      const inputRect = input.getBoundingClientRect()
      return {
        left: inputRect.left + (breakRect.left - measureRect.left),
        top: inputRect.top + (breakRect.top - measureRect.top),
        height: breakRect.height,
      }
    }

    /** 富文本面上这一处折叠选区的视口矩形。量不出来给 null。 */
    function measureRich(input, range) {
      const rect = range.getBoundingClientRect()
      if (rect.height > 0) return { left: rect.left, top: rect.top, height: rect.height }
      // 零矩形：光标贴着换行符，空段落与软换行都是这条路的常客
      const anchor = nearestBreak(range)
      if (anchor === null) {
        // 连一个换行符都没有：内容盒的第一行开头就是光标的位置；里面有东西却找不到换行符，不猜
        if (input.firstChild !== null) return null
        return emptyLineBox(input)
      }
      const breakRect = anchor.lineBreak.getBoundingClientRect()
      if (anchor.before) return { left: breakRect.left, top: breakRect.top, height: breakRect.height }
      // 换行符之后是下一行的行首：横向退到段落的内容左边界，纵向走一行
      const block = anchor.lineBreak.parentElement
      if (block === null) return null
      const lineHeight = Number.parseFloat(getComputedStyle(block).lineHeight)
      return {
        left: block.getBoundingClientRect().left,
        top: breakRect.top + (Number.isFinite(lineHeight) ? lineHeight : breakRect.height),
        height: breakRect.height,
      }
    }

    /**
     * 纯文本面上插入符的视口矩形，靠一层镜像量出来：看不见的 div 挂在 body 上、量完就摘。
     * 后半截必须整段带上——软换行按整词走，只放前半截的话正在打的那个词会留在上一行。
     */
    function measurePlain(input, upstream) {
      const body = document.body
      if (body === null) return null
      const style = getComputedStyle(input)
      const mirror = document.createElement('div')
      mirror.style.cssText = 'position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;'
        + 'margin:0;border:0;box-sizing:content-box;height:auto;overflow:hidden'
      for (const name of CARET_MIRRORED_PROPERTIES) mirror.style.setProperty(name, style.getPropertyValue(name))
      const paddingX = Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight)
      mirror.style.width = String(Math.max(0, input.clientWidth - (Number.isFinite(paddingX) ? paddingX : 0))) + 'px'
      const caretAt = input.selectionEnd
      const marker = document.createElement('span')
      mirror.textContent = input.value.slice(0, caretAt)
      // 后半截为空（光标在末尾）时补一个零宽空格：末尾换行符之后的空行才有行盒可量
      marker.textContent = input.value.slice(caretAt) || '\u200b'
      mirror.appendChild(marker)
      body.appendChild(mirror)
      const mirrorRect = mirror.getBoundingClientRect()
      let markerRect = marker.getClientRects()[0]
      let caretLeft = markerRect?.left
      const before = mirror.firstChild
      if (upstream && markerRect !== undefined && before instanceof Text && caretAt > 0 && input.value[caretAt - 1] !== '\n') {
        const previous = document.createRange()
        previous.setStart(before, caretAt - 1)
        previous.setEnd(before, caretAt)
        const rects = previous.getClientRects()
        const last = rects[rects.length - 1]
        // 前一个字符落在更上面的一行，才说明这里是软换行
        if (last !== undefined && last.top < markerRect.top - 1) {
          markerRect = last
          caretLeft = last.right
        }
      }
      mirror.remove()
      if (markerRect === undefined || caretLeft === undefined) return null
      // 镜像没有边框、padding 与 textarea 一致，这两个差值就是插入符在 textarea 内边距盒里的位置；再扣掉滚走的那段
      const inputRect = input.getBoundingClientRect()
      return {
        left: inputRect.left + input.clientLeft + (caretLeft - mirrorRect.left) - input.scrollLeft,
        top: inputRect.top + input.clientTop + (markerRect.top - mirrorRect.top) - input.scrollTop,
        height: markerRect.height,
      }
    }

    /** 把一个视口矩形裁进 textarea 露出来的那一段；整个被裁掉给 null。 */
    function clipToField(input, box) {
      const inputRect = input.getBoundingClientRect()
      const clipTop = inputRect.top + input.clientTop
      const clipBottom = clipTop + input.clientHeight
      const clipLeft = inputRect.left + input.clientLeft
      const clipRight = clipLeft + input.clientWidth
      const top = Math.max(box.top, clipTop)
      const bottom = Math.min(box.top + box.height, clipBottom)
      // 横向也要裁：长文本横着滚走后量到的 x 会落到框外，这一根不能画到别处去
      const width = snapToDevicePixel(CARET_BASE_WIDTH_PX)
      const left = Math.max(box.left, clipLeft)
      const right = Math.min(box.left + width, clipRight)
      if (bottom - top < 1 || right - left < 1) return null
      return { left, top, height: bottom - top, width: right - left }
    }


    function installCaretMotion(readMode) {
      /** 每个可编辑面一份自绘状态。同屏只有一个面拿着焦点，通常只有一项。 */
      const layerMap = new Map()
      let syncQueued = false
      let frameHandle = 0
      // 卸载之后一律不做：帧回调与聚焦定时器都可能还在路上，跑完会重建出那根、重新挂上观察者，
      // 而按掉系统光标的标记已经在卸载时摘掉了，那一瞬读者没有光标
      let disposed = false
      // 这一帧里来过一次输入。move 档靠它把打字和显式移动分开
      let typedThisFrame = false
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
      // 上一次移动光标的是 End 键：软换行处的同一个偏移有两个位置，Chromium 在 End 之后画在行尾
      let endKeyed = false

      /** 排一帧同步。同一帧里来多少次触发都只跑一次。 */
      const queueSync = () => {
        if (disposed || syncQueued) return
        syncQueued = true
        frameHandle = requestAnimationFrame(() => {
          frameHandle = 0
          syncQueued = false
          if (disposed) return
          const typing = typedThisFrame
          typedThisFrame = false
          sync(typing)
        })
      }
      const markTyped = () => { typedThisFrame = true; endKeyed = false }
      const noteKey = event => {
        if (event.key === 'Shift' || event.key === 'Control' || event.key === 'Meta' || event.key === 'Alt') return
        endKeyed = event.key === 'End' && !event.shiftKey
      }
      const clearEndKey = () => { endKeyed = false }
      /** 纯文本面自己滚了一下：自绘的那根不在它里面，得重新量。scroll 不冒泡，所以是捕获阶段。 */
      const followPlainScroll = event => {
        const scrolled = event.target
        if (!(scrolled instanceof HTMLTextAreaElement) || !layerMap.has(scrolled)) return
        queueSync()
      }
      // 可编辑面的内容、可编辑性或者身份变了。selectionchange 覆盖不了这些静默变化：
      // 清空草稿如果没顺带动选区，浏览器一个事件都不发；切会话时 contenteditable 会短暂变成 false
      const contentObserver = new MutationObserver(() => {
        if (readMode() === 'default') return
        queueSync()
      })
      const observeComposer = input => {
        contentObserver.observe(input, {
          childList: true,
          subtree: true,
          characterData: true,
          attributes: true,
          attributeFilter: ['contenteditable', 'data-composer-input', CHIP_SELECTED_ATTRIBUTE],
        })
      }
      /** 焦点在这个面上、却还没有自绘的那根——切会话留下的空窗就是它。 */
      const needsTakeover = () => {
        const active = document.activeElement
        if (!(active instanceof HTMLElement) || caretSurfaceOf(active) === null) return false
        return !active.hasAttribute(CARET_ATTRIBUTE)
      }
      /** 焦点换了之后再补看一次：中间隔着几帧，浏览器迁移选区是静默的。 */
      const syncAfterFocusChange = () => {
        queueSync()
        window.setTimeout(() => {
          if (needsTakeover()) queueSync()
        }, CARET_FOCUS_SETTLE_MS)
      }
      const hide = layer => {
        layer.caret.removeAttribute(CARET_VISIBLE_ATTRIBUTE)
        layer.visible = false
      }
      /** 把一个面的自绘状态整个撤掉：那一根、按掉标记、以及替它补过的定位上下文。 */
      const release = (input, layer) => {
        window.clearTimeout(layer.willChangeTimer)
        layer.willChangeTimer = 0
        layer.caret.remove()
        input.removeAttribute(CARET_ATTRIBUTE)
        if (layer.markedHost) layer.host.removeAttribute(CARET_HOST_ATTRIBUTE)
      }
      /** 这个可编辑面上的自绘插入符；没有就建一根。 */
      const layerFor = input => {
        const host = input.parentElement
        if (host === null) return null
        const existing = layerMap.get(input)
        if (existing !== undefined && existing.host === host) {
          // React 重渲染会把挂上去的那根一起摘掉，重新挂回去，并当作刚出现重新就位
          if (existing.caret.isConnected) return existing
          host.appendChild(existing.caret)
          existing.visible = false
          return existing
        }
        if (existing !== undefined) {
          release(input, existing)
          layerMap.delete(input)
        }
        // 自绘那根按容器的内边距盒定位，容器必须是定位上下文。display: contents 的容器自己没有盒子，
        // 补了也没用：宁可不动手，让系统插入符留在原地
        const hostStyle = getComputedStyle(host)
        if (hostStyle.display === 'contents') return null
        const markedHost = hostStyle.position === 'static'
        if (markedHost) host.setAttribute(CARET_HOST_ATTRIBUTE, '')
        const caret = document.createElement('div')
        caret.setAttribute(CARET_LAYER_ATTRIBUTE, '')
        host.appendChild(caret)
        if (input.isContentEditable) observeComposer(input)
        const layer = { caret, visible: false, host, markedHost, willChangeTimer: 0 }
        layerMap.set(input, layer)
        return layer
      }
      /**
       * 只在过渡真的会跑的那一段把这一层提成合成层，过完就撤。
       * 常驻的 will-change 会让它变成常驻合成层，落在非整数偏移上时被合成器重采样，边缘反而更糊。
       */
      const armWillChange = layer => {
        window.clearTimeout(layer.willChangeTimer)
        layer.caret.style.willChange = 'transform'
        layer.willChangeTimer = window.setTimeout(() => {
          layer.willChangeTimer = 0
          layer.caret.style.willChange = ''
        }, CARET_TRAVEL_MS + 20)
      }
      /** 把自绘的光标放到这个视口矩形上。paused 为真时这一帧不播位移过渡。 */
      const draw = (layer, box, paused) => {
        const hostRect = layer.host.getBoundingClientRect()
        const left = snapToDevicePixel(box.left) - (hostRect.left + layer.host.clientLeft - layer.host.scrollLeft)
        const top = snapToDevicePixel(box.top) - (hostRect.top + layer.host.clientTop - layer.host.scrollTop)
        const width = snapToDevicePixel(box.width ?? CARET_BASE_WIDTH_PX)
        const height = snapToDevicePixel(box.height)
        const fresh = !layer.visible
        const instant = fresh || paused
        if (instant) layer.caret.style.transitionProperty = 'none'
        layer.caret.style.transform = 'translate(' + left + 'px, ' + top + 'px)'
        layer.caret.style.width = width + 'px'
        layer.caret.style.height = height + 'px'
        if (!instant && !reducedMotion.matches) armWillChange(layer)
        if (instant) {
          requestAnimationFrame(() => {
            layer.caret.style.transitionProperty = ''
          })
        }
        if (fresh) {
          layer.visible = true
          layer.caret.setAttribute(CARET_VISIBLE_ATTRIBUTE, '')
        }
        // 每移动一次都让闪烁从头开始：赶上灭的那半周期，读者会以为光标没跟上来。
        // 只认闪烁那一条——把位移过渡也拉回起点的话，连续打字会变成一格一格地卡
        for (const animation of layer.caret.getAnimations()) {
          if (animation instanceof CSSAnimation && animation.animationName === CARET_BLINK_NAME) {
            animation.currentTime = 0
          }
        }
      }
      /** 这一帧的光标归谁。typing 表示这一帧里来过一次输入。 */
      const sync = typing => {
        const mode = readMode()
        // 关是彻底的：自绘的那根和按掉标记一起撤掉，系统插入符回来
        if (mode === 'default') {
          for (const [input, layer] of layerMap) release(input, layer)
          layerMap.clear()
          return
        }
        const selection = document.getSelection()
        const active = document.activeElement
        const focused = active instanceof HTMLElement ? active : null
        const surfaceKind = focused === null ? null : caretSurfaceOf(focused)
        // 焦点落在富文本面上就先盯住它，哪怕此刻还不可编辑：contenteditable 短暂变 false 时，
        // 只有盯着属性才等得到它变回来那一下
        if (surfaceKind === 'rich' && focused !== null) observeComposer(focused)
        let caretSurface = null
        let caretRange = null
        if (surfaceKind === 'rich' && focused !== null && focused.isContentEditable
          && selection !== null && selection.isCollapsed && selection.rangeCount > 0) {
          const candidate = selection.getRangeAt(0)
          if (focused.contains(candidate.startContainer)) {
            caretSurface = focused
            caretRange = candidate
          }
        }
        if (surfaceKind === 'plain' && focused instanceof HTMLTextAreaElement
          && focused.selectionStart === focused.selectionEnd) {
          caretSurface = focused
        }
        // 命令 chip 被选中时宿主把系统插入符按掉了：那一下不是光标，自绘的那根也藏起来
        if (caretSurface !== null && caretSurface.hasAttribute(CHIP_SELECTED_ATTRIBUTE)) {
          caretSurface = null
          caretRange = null
        }
        for (const [input, layer] of layerMap) {
          // 切会话会把整个输入区换掉：跟着它走的那根一并撤掉
          if (!input.isConnected) {
            release(input, layer)
            layerMap.delete(input)
            continue
          }
          if (input === caretSurface) continue
          hide(layer)
          input.removeAttribute(CARET_ATTRIBUTE)
        }
        if (caretSurface === null) return
        const layer = layerFor(caretSurface)
        if (layer === null) return
        let measured = null
        if (caretSurface instanceof HTMLTextAreaElement) measured = measurePlain(caretSurface, endKeyed)
        else if (caretRange !== null) measured = measureRich(caretSurface, caretRange)
        // 按掉标记只在真正画出一根之后才写。画不出来时把系统插入符还回去——
        // 系统已透明、自绘没画，是这套动效唯一真正会伤到读者的失效方式
        if (measured === null) {
          caretSurface.removeAttribute(CARET_ATTRIBUTE)
          hide(layer)
          return
        }
        let caretBox = measured
        if (caretSurface instanceof HTMLTextAreaElement) caretBox = clipToField(caretSurface, measured)
        // 纯文本面内部滚走的那一截不画：这不是测量失败（系统那根这时也看不见），所以标记照写
        if (caretBox === null) hide(layer)
        else draw(layer, caretBox, mode === 'move' && typing)
        caretSurface.setAttribute(CARET_ATTRIBUTE, '')
      }

      document.addEventListener('selectionchange', queueSync)
      document.addEventListener('focusin', syncAfterFocusChange)
      document.addEventListener('focusout', syncAfterFocusChange)
      // move 档的判据：beforeinput 先于 selectionchange 到达，读它比事后从位置上猜准
      document.addEventListener('beforeinput', markTyped)
      // 软换行处偏向哪一边的判据：上一下是不是 End。捕获阶段听，免得被谁拦在半路
      document.addEventListener('keydown', noteKey, true)
      document.addEventListener('pointerdown', clearEndKey, true)
      document.addEventListener('scroll', followPlainScroll, { capture: true, passive: true })
      window.addEventListener('resize', queueSync)
      // 自带的那两份字体是后到的，折行随之变化，光标要重新量一次
      document.fonts.addEventListener('loadingdone', queueSync)

      return {
        resync: queueSync,
        dispose: () => {
          disposed = true
          if (frameHandle !== 0) cancelAnimationFrame(frameHandle)
          frameHandle = 0
          document.removeEventListener('selectionchange', queueSync)
          document.removeEventListener('focusin', syncAfterFocusChange)
          document.removeEventListener('focusout', syncAfterFocusChange)
          document.removeEventListener('beforeinput', markTyped)
          document.removeEventListener('keydown', noteKey, true)
          document.removeEventListener('pointerdown', clearEndKey, true)
          document.removeEventListener('scroll', followPlainScroll, true)
          window.removeEventListener('resize', queueSync)
          document.fonts.removeEventListener('loadingdone', queueSync)
          contentObserver.disconnect()
          for (const [input, layer] of layerMap) release(input, layer)
          layerMap.clear()
          caretResync = null
        },
      }
    }

    //#region 全局字号（脚本执行，见 CSS 第 5 段说明）
    //
    // 口径：
    //  - 界面上没有一个统一的字号变量（正文读 --dsh-content-font-size，其余全是各
    //    CSS module 里的固定 px），所以按「目标字号 ÷ 14」的比例逐个缩放，
    //    只动真有自己文字的元素：一个字都没写的容器、图标、间距都不碰；
    //  - 正文（对话内容那一列）不缩放：它是阅读区，字号该由宿主自己的
    //    「对话字号」管，跟着界面一起变会让长回答越调越挤。界面其余部分照旧缩放；
    //  - 量基准时先把祖先上我们写过的值摘掉再量，否则继承来的字号已经被乘过一次，
    //    再乘就是平方级放大（层级越深越离谱）；
    //  - 行高跟着字号同比缩放；比值超过 1.9 的行高是拿来撑控件高度的（按钮、分段控件），
    //    不动它，否则文字会从控件里顶出来；
    //  - 默认 14 时比例是 1：不装监听、不写一个内联样式，切回 14 会把写过的全部还回去。

    /** 当前缩放比例（applyPrefs 写入）。 */
    let fontFactor = 1
    /** 整段子树跳过的标签：脚本、样式与图形（它们没有文字；输入框与代码要一起缩放）。 */
    const FONT_SKIP_TAGS = new Set([
      'SCRIPT', 'STYLE', 'SVG', 'PATH',
    ])
    /** 自带字号引擎的地方整段跳过：终端、代码编辑器、画布类部件，改了会和它们自己的排版打架。 */
    const FONT_SKIP_CLASS = /_(terminal|editor|xterm|monaco)|(^|[\s-])(xterm|monaco-editor)([\s-]|$)/
    /** 正文那一列的锚点：对话消息都在它下面。
     *  注意不能拿 [data-conversation-content] 当判据——输入框、环境条也在它里面，
     *  照那个跳会把「左边输入框变大、右边界面没变」这种半套效果做出来。 */
    const FONT_BODY_ANCHOR = '[data-chat-flow]'
    /** SVG 命名空间下的节点（图标、路径）没有可缩放的文字。 */
    const SVG_NS = 'http://www.w3.org/2000/svg'
    /** 行高 / 字号超过这个比值就算「撑高度」的行高，不缩放。 */
    const FONT_LINE_RATIO = 1.9
    /** 单批最多处理多少元素，剩下的排到下一轮。 */
    const FONT_BATCH = 800
    /** 队列排空多少轮之后清一次离场元素。 */
    const FONT_SWEEP_TICKS = 40
    /** 只保留两位小数，避免内联字符串又长又抖。 */
    const FONT_PRECISION = 100
    /** 已量过的元素 → 基准字号、基准行高与它自己的内联原值。 */
    const fontData = new WeakMap()
    /** 已写过的元素（WeakMap 不能遍历，改比例时按这份清单重算）。 */
    const fontTracked = new Set()
    /** 待量队列。 */
    const fontQueue = new Set()
    let fontObserver = null
    let fontPumpQueued = false
    let fontScanned = false
    /** 队列排空后的清扫节拍：够几轮才清一次离场元素，流式输出期间不做无用功。 */
    let fontSweepTicks = 0
    /** 已应用的档位组合（比例 + 开关）：没变就不重算，改别的设置不会连带重写整棵树。 */
    let fontKey = ''

    /** 当前是否该由脚本接手字号。 */
    function fontActive() {
      const body = document.body
      if (body === null || body === undefined) return false
      return body.hasAttribute(ATTR) && Math.abs(fontFactor - 1) > 0.0001
    }

    /** 元素自己或它所在的整段是否属于跳过的范围（标签 / 类名 / SVG / 正文列）。 */
    function fontSkipped(el) {
      for (let node = el; node !== null && node !== document.body; node = node.parentElement) {
        if (FONT_SKIP_TAGS.has(node.tagName)) return true
        if (node.namespaceURI === SVG_NS) return true
        const classNames = node.className
        if (typeof classNames === 'string' && FONT_SKIP_CLASS.test(classNames)) return true
        // 同一趟往上走，顺便把正文列认掉：消息、思考过程、工具输出都在里面，
        // 它们该由宿主的「对话字号」管，不由这里缩。
        if (node.matches(FONT_BODY_ANCHOR)) return true
      }
      return false
    }

    /** 把一条内联属性还原成元素自己的原值。 */
    function restoreProperty(el, name, origin) {
      if (origin.value === '') el.style.removeProperty(name)
      else el.style.setProperty(name, origin.value, origin.priority)
    }

    /** 按下标取当前元素的内联原值。 */
    function inlineOrigin(el, name) {
      return {
        value: el.style.getPropertyValue(name),
        priority: el.style.getPropertyPriority(name),
      }
    }

    /** 基准值 × 比例，落在两位小数上。 */
    function fontScale(value) {
      return Math.round(value * fontFactor * FONT_PRECISION) / FONT_PRECISION
    }

    /** 把缩放后的字号与行高写到元素上。 */
    function fontWrite(el) {
      const data = fontData.get(el)
      if (data === undefined) return
      const size = `${fontScale(data.size)}px`
      el.style.setProperty('font-size', size, 'important')
      data.writtenSize = size
      if (data.line === null) restoreProperty(el, 'line-height', data.originLine)
      else {
        const line = `${fontScale(data.line)}px`
        el.style.setProperty('line-height', line, 'important')
        data.writtenLine = line
      }
    }

    /** 这条内联字号是否还留着我们写上去的那一条（被宿主改过就不算）。 */
    function fontIsOurs(el) {
      const data = fontData.get(el)
      return data !== undefined && data.writtenSize !== undefined
        && el.style.getPropertyValue('font-size') === data.writtenSize
        && el.style.getPropertyPriority('font-size') === 'important'
    }

    /** 行高同理：还归我们管才值得还原。 */
    function fontLineIsOurs(el) {
      const data = fontData.get(el)
      return data !== undefined && data.writtenLine !== undefined
        && el.style.getPropertyValue('line-height') === data.writtenLine
        && el.style.getPropertyPriority('line-height') === 'important'
    }

    /** 量一个元素的基准字号与基准行高。 */
    function fontMeasure(el) {
      const box = getComputedStyle(el)
      const size = Number.parseFloat(box.fontSize)
      if (!Number.isFinite(size) || size <= 0) return null
      const raw = box.lineHeight
      const line = raw === 'normal' ? Number.NaN : Number.parseFloat(raw)
      const scalable = Number.isFinite(line) && line > 0 && line / size <= FONT_LINE_RATIO
      return {
        size,
        line: scalable ? line : null,
        originSize: inlineOrigin(el, 'font-size'),
        originLine: inlineOrigin(el, 'line-height'),
      }
    }

    /**
     * 处理一批新元素：先把祖先上我们写过的值摘掉，量完基准再写回去。
     * @param els - 待处理且已过滤的元素。
     */
    function fontProcess(els) {
      if (els.length === 0) return
      const lifted = []
      const liftedSet = new Set()
      for (const el of els) {
        for (let node = el.parentElement; node !== null && node !== document.body; node = node.parentElement) {
          const data = fontData.get(node)
          if (data === undefined || liftedSet.has(node)) continue
          liftedSet.add(node)
          lifted.push(node)
          restoreProperty(node, 'font-size', data.originSize)
          restoreProperty(node, 'line-height', data.originLine)
        }
      }
      const measured = []
      for (const el of els) {
        if (!el.isConnected) continue
        const data = fontMeasure(el)
        if (data === null) continue
        fontData.set(el, data)
        fontTracked.add(el)
        measured.push(el)
      }
      for (const el of lifted) fontWrite(el)
      for (const el of measured) fontWrite(el)
    }

    /** 处理队列，一批最多 FONT_BATCH 个。 */
    function fontPump() {
      fontPumpQueued = false
      if (!fontActive()) return
      if (fontQueue.size === 0) return
      const batch = []
      for (const el of fontQueue) {
        batch.push(el)
        if (batch.length >= FONT_BATCH) break
      }
      const fresh = []
      for (const el of batch) {
        fontQueue.delete(el)
        if (!el.isConnected || fontData.has(el)) continue
        if (!hasDirectText(el) || fontSkipped(el)) continue
        fresh.push(el)
      }
      fontProcess(fresh)
      if (fontQueue.size > 0) {
        scheduleFontPump()
        return
      }
      fontSweepTicks += 1
      if (fontSweepTicks >= FONT_SWEEP_TICKS) {
        fontSweepTicks = 0
        fontSweep()
      }
    }

    /** 清掉已经离场的元素（Set 会一直攥着引用，长会话里必须定期放手）。 */
    function fontSweep() {
      for (const el of fontTracked) {
        if (!el.isConnected) restoreFont(el)
      }
    }

    /** 一轮里的多次变动合成一次处理。 */
    function scheduleFontPump() {
      if (fontPumpQueued) return
      fontPumpQueued = true
      queueMicrotask(fontPump)
    }

    /** 入队。 */
    function fontEnqueue(el) {
      if (el === null || el === document.body) return
      if (fontData.has(el) || fontQueue.has(el)) return
      fontQueue.add(el)
    }

    /** 变动回调：只读记录、只排队，不做量算。 */
    function onFontMutations(records) {
      for (const record of records) {
        const target = record.target
        if (record.type === 'childList') {
          let touched = false
          for (const node of record.addedNodes) {
            if (node.nodeType !== 1) continue
            fontEnqueue(node)
            for (const child of node.querySelectorAll('*')) fontEnqueue(child)
            touched = true
          }
          if (!touched && record.addedNodes.length > 0) fontEnqueue(target)
        } else if (record.type === 'characterData') {
          fontEnqueue(target.parentElement)
        }
      }
      if (fontQueue.size > 0) scheduleFontPump()
    }

    /** 把写过的声明全部还给宿主（停用 / 切回 14 / 卸载）。 */
    function restoreFont(el) {
      const data = fontData.get(el)
      if (data === undefined) return
      // 宿主后来自己改过的那条内联值不碰：还的只有现在仍归我们管的
      if (fontIsOurs(el)) restoreProperty(el, 'font-size', data.originSize)
      if (fontLineIsOurs(el)) restoreProperty(el, 'line-height', data.originLine)
      fontData.delete(el)
      fontTracked.delete(el)
    }

    /** 首次接管时整树收一次：只收真有自己文字的元素。 */
    function fontScanAll() {
      fontScanned = true
      for (const el of document.body.querySelectorAll('*')) {
        if (!hasDirectText(el)) continue
        fontEnqueue(el)
      }
      if (fontQueue.size > 0) scheduleFontPump()
    }

    /** 按当前比例挂上 / 摘下观察器；比例变化时把写过的元素重算一遍。 */
    function syncFont() {
      const body = document.body
      if (body === null || body === undefined) return
      const active = fontActive()
      // 比例与开关都没变就不重算：改头像、改宽度、改导航条不该重写整棵树的字号
      // （与字重那边的 weightKey 对称）。
      const key = active ? `on:${fontFactor.toFixed(4)}` : 'off'
      if (key === fontKey) return
      fontKey = key
      if (!active) {
        if (fontObserver !== null) {
          fontObserver.disconnect()
          fontObserver = null
        }
        fontQueue.clear()
        fontScanned = false
        for (const el of [...fontTracked]) restoreFont(el)
        fontTracked.clear()
        return
      }
      if (fontObserver === null) {
        fontObserver = new MutationObserver(onFontMutations)
        fontObserver.observe(body, { subtree: true, childList: true, characterData: true })
      }
      for (const el of [...fontTracked]) {
        if (!el.isConnected) {
          // 离场：把写过的内联值还回去再忘掉基准，重挂回来才会重新量
          restoreFont(el)
          continue
        }
        if (!fontIsOurs(el)) {
          // 宿主后来自己改过这条内联字号：交还字号控制权，按它现在的值重新量基准
          const data = fontData.get(el)
          if (fontLineIsOurs(el)) restoreProperty(el, 'line-height', data.originLine)
          fontData.delete(el)
          fontTracked.delete(el)
          fontEnqueue(el)
          continue
        }
        fontWrite(el)
      }
      if (fontQueue.size > 0) scheduleFontPump()
      if (!fontScanned) fontScanAll()
    }

    /** 停用 / 卸载时收摊。 */
    function clearFont() {
      if (fontObserver !== null) {
        fontObserver.disconnect()
        fontObserver = null
      }
      fontQueue.clear()
      fontPumpQueued = false
      fontScanned = false
      fontFactor = 1
      fontKey = ''
      document.body?.style.removeProperty('--tv-font-factor')
      for (const el of [...fontTracked]) restoreFont(el)
      fontTracked.clear()
    }

    function workspaceBadgeInfo(sessionId) {
      let name = ''
      let seed = ''
      try {
        const snap = workspacesService?.list?.getSnapshot?.()
        const items = snap && Array.isArray(snap.items) ? snap.items : []
        const ws = items.find(item => Array.isArray(item.sessionIds) && item.sessionIds.includes(sessionId))
        if (ws) {
          name = (ws.title || '').trim() || String(ws.path || '')
          seed = String(ws.workspaceId || '') || name
        }
      } catch {}
      if (!name) {
        try {
          const summary = sessionsService?.list?.getSnapshot?.()?.byId?.[sessionId]
          const cwd = summary && (summary.cwd || summary.projectionValues?.workingDirectory)
          if (cwd) {
            name = String(cwd).split(/[\\/]/).filter(Boolean).pop() || ''
            seed = String(cwd)
          }
        } catch {}
      }
      if (!name) return null
      const ch = Array.from(name)[0] || ''
      if (!ch) return null
      return { ch: ch.toUpperCase(), key: seed || name, seed: seed || name }
    }

    function badgeBackground(key, seed) {
      const custom = settings.dirColors && typeof settings.dirColors === 'object' ? normalizeHexColor(settings.dirColors[key]) : ''
      if (custom) return custom
      const accent = autoAccentFor(seed)
      return resolveAppearance() === 'dark' ? accent.dark : accent.light
    }

    function syncFlatBadges() {
      const body = document.body
      if (!body || !body.hasAttribute(ATTR)) return
      const flat = document.querySelector('[class*="_sidebarCol"] [class*="_flatList"]')
      const rows = document.querySelectorAll('[class*="_sidebarCol"] [data-row-key^="session:"]')
      for (const row of rows) {
        const existing = row.querySelector(':scope > .tv-flat-badge')
        if (!flat || !flat.contains(row)) {
          if (existing) existing.remove()
          continue
        }
        const key = row.getAttribute('data-row-key') || ''
        const info = workspaceBadgeInfo(key.slice('session:'.length))
        if (!info) {
          if (existing) existing.remove()
          continue
        }
        let badge = existing
        if (!badge) {
          badge = document.createElement('span')
          badge.className = 'tv-flat-badge'
          badge.setAttribute('aria-hidden', 'true')
        }
        if (badge.textContent !== '') badge.textContent = ''
        const bg = badgeBackground(info.key, info.seed)
        if (badge.style.getPropertyValue('--tv-badge-bg') !== bg) badge.style.setProperty('--tv-badge-bg', bg)
        if (badge.style.getPropertyValue('--tv-badge-fg')) badge.style.removeProperty('--tv-badge-fg')
        if (row.firstElementChild !== badge) row.insertBefore(badge, row.firstChild)
      }
    }

    function scheduleFlatBadges() {
      if (!skinMounted || flatBadgeFrame) return
      flatBadgeFrame = window.requestAnimationFrame(() => {
        flatBadgeFrame = 0
        syncFlatBadges()
      })
    }

    function mount() {
      if (typeof document === 'undefined' || document.head === null) return () => {}
      skinMounted = true
      const style = document.createElement('style')
      style.setAttribute('data-tivano-skin-style', '')
      style.textContent = CSS
      document.head.appendChild(style)
      const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null
      const onMq = () => { if (settings.appearance === 'system') applyAll() }
      try { mq?.addEventListener('change', onMq) } catch {}
      try {
        if (workspacesService?.list?.subscribe) flatBadgeUnsub = workspacesService.list.subscribe(scheduleFlatBadges)
      } catch { flatBadgeUnsub = null }
      const caret = installCaretMotion(() => caretMode)
      caretResync = caret.resync
      applyBody()
      syncMotion()
      const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
      motion.addEventListener('change', updateWeather)
      const onVisibility = () => {
        if (document.hidden) {
          window.clearTimeout(weatherTimer)
          if (weatherIncoming) {
            cleanupWeatherVideo(weatherIncoming)
            weatherIncoming = null
            weatherAnimKey = ''
          }
          weatherEl?.querySelectorAll('video').forEach(video => video.pause())
        } else {
          updateWeather()
          if (weatherVideo?.paused && !weatherIncoming) weatherVideo.play().catch(() => {})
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
        // ResizeObserver delivers the initial measurement after layout.
      }
      syncPanelTabs()
      watchComposer()
      syncFolderIcons(document.querySelectorAll(workspaceRow))
      const onPanelContextMenu = event => {
        const entry = event.target.closest?.('[class*="_sidebarCol"] [class*="_panelList"] > [class*="_panelEntry"]')
        if (!entry || !entry.querySelector('button[class*="_panelUnpin"]')) return
        event.preventDefault()
        showPanelMenu(entry, event.clientX, event.clientY, event.target.closest('button'))
      }
      document.addEventListener('contextmenu', onPanelContextMenu)
      document.addEventListener('pointerover', onPanelTipOver)
      document.addEventListener('pointerout', onPanelTipOut)
      document.addEventListener('focusin', onPanelTipOver)
      document.addEventListener('focusout', onPanelTipOut)
      window.addEventListener('scroll', hidePanelTip, true)
      window.addEventListener('resize', hidePanelTip)
      const sidebar = '[class*="_sidebarCol"], [class*="_logoRow"], [class*="_newSessionRow"], [class*="_scrollRegion"], [data-conversation-content]'
      const composer = '[data-composer-card], [data-composer-dock]'
      const panels = '[class*="_panelList"]'
      const watched = [sidebar, composer, panels, workspaceRow].join(', ')
      const dirtyRows = new Set()
      const WEATHER = 1, PANELS = 2, COMPOSER = 4, STATS = 8
      let layoutFrame = 0
      let layoutDirty = 0
      let badgeDirty = true
      const runLayout = () => {
        layoutFrame = 0
        const flags = layoutDirty
        const syncBadges = badgeDirty
        layoutDirty = 0
        badgeDirty = false
        if (syncBadges) syncFlatBadges()
        if (flags & WEATHER) ensureWeather()
        if (flags & PANELS) syncPanelTabs()
        if (dirtyRows.size) {
          syncFolderIcons(dirtyRows)
          dirtyRows.clear()
        }
        if (flags & COMPOSER) watchComposer()
        else if (flags & STATS) positionComposerStats()
      }
      const markPart = node => {
        if (node.matches(workspaceRow) && node.isConnected) dirtyRows.add(node)
        if (node.matches(sidebar)) layoutDirty |= WEATHER
        if (node.matches(panels)) layoutDirty |= PANELS
        if (node.matches(composer)) layoutDirty |= COMPOSER
      }
      const scanParts = nodes => {
        for (const node of nodes) {
          if (node.nodeType !== 1 || node.classList.contains('tv-kubai-folder')) continue
          if (node.matches(watched)) markPart(node)
          if (node.childElementCount) {
            for (const part of node.querySelectorAll(watched)) markPart(part)
          }
        }
      }
      const layout = new MutationObserver(records => {
        for (const record of records) {
          const target = record.target
          if (target instanceof Element && target.closest('[class*="_sidebarCol"]')) badgeDirty = true
          if (record.type === 'attributes') {
            if (record.attributeName === 'data-conversation-session') layoutDirty |= WEATHER
            else if (record.attributeName === 'aria-expanded') {
              if (target.matches(workspaceRow)) dirtyRows.add(target)
            } else if (target.matches(panelButtons) && target.closest(panels)) layoutDirty |= PANELS
            continue
          }
          // Skip message and editor churn before inspecting any changed subtree.
          // The conversation shell itself may still mount a new composer.
          if (target.closest('[data-conversation-scroll], [data-message-bubble], [data-composer-input], .tv-weather, [data-tv-caret-layer]')) continue
          if (target.closest('[data-composer-dock]')) {
            if (target.matches('[data-composer-dock]') && target.childElementCount) layoutDirty |= STATS
            continue
          }
          if (target.matches('[data-composer-card], [data-composer-card] > [class*="_row"]')) layoutDirty |= COMPOSER
          if (target.closest(panels)) layoutDirty |= PANELS
          const row = target.closest(workspaceRow)
          if (row) {
            if (!record.removedNodes.length && record.addedNodes.length === 1 && record.addedNodes[0].classList?.contains('tv-kubai-folder')) continue
            dirtyRows.add(row)
          }
          scanParts(record.addedNodes)
          scanParts(record.removedNodes)
        }
        if ((layoutDirty || dirtyRows.size || badgeDirty) && !layoutFrame) layoutFrame = window.requestAnimationFrame(runLayout)
      })
      layout.observe(document.body, { subtree: true, childList: true, attributeFilter: ['data-conversation-session', 'aria-label', 'aria-expanded'] })
      const HERO_HEADLINE = '今天想做点什么？'
      // span -> the host text we replaced, so unmount can give the original back.
      // A span absent from this map was never touched; a span whose current text
      // differs from HERO_HEADLINE was rewritten by the host, so we stand down.
      const heroOriginals = new Map()
      const syncHeroLine = () => {
        for (const el of document.querySelectorAll('[class$="_titleGroup"]')) {
          const span = el.firstElementChild
          if (span === null) continue
          if (heroOriginals.has(span)) {
            if (span.textContent === HERO_HEADLINE) continue
            heroOriginals.delete(span)
            continue
          }
          if (span.textContent === HERO_HEADLINE) continue
          heroOriginals.set(span, span.textContent)
          span.textContent = HERO_HEADLINE
        }
      }
      syncHeroLine()
      const heroWatch = new MutationObserver(syncHeroLine)
      heroWatch.observe(document.body, { subtree: true, childList: true, characterData: true })
      return () => {
        skinMounted = false
        ++wallpaperAttempt
        layout.disconnect()
        heroWatch.disconnect()
        for (const [span, original] of heroOriginals) {
          if (span.isConnected && span.textContent === HERO_HEADLINE) span.textContent = original
        }
        heroOriginals.clear()
        dirtyRows.clear()
        document.querySelectorAll('.tv-kubai-folder').forEach(el => {
          el.remove()
        })
        document.removeEventListener('contextmenu', onPanelContextMenu)
        document.removeEventListener('pointerover', onPanelTipOver)
        document.removeEventListener('pointerout', onPanelTipOut)
        document.removeEventListener('focusin', onPanelTipOver)
        document.removeEventListener('focusout', onPanelTipOut)
        window.removeEventListener('scroll', hidePanelTip, true)
        window.removeEventListener('resize', hidePanelTip)
        hidePanelTip()
        panelTip?.remove()
        panelTip = null
        hidePanelMenu()
        if (layoutFrame) window.cancelAnimationFrame(layoutFrame)
        uninstallMotion()
        caret.dispose()
        caretResync = null
        clearFont()
        if (applyAllFrame) window.cancelAnimationFrame(applyAllFrame)
        if (weatherFrame) window.cancelAnimationFrame(weatherFrame)
        applyAllFrame = weatherFrame = 0
        sizes.disconnect()
        motion.removeEventListener('change', updateWeather)
        document.removeEventListener('visibilitychange', onVisibility)
        window.clearTimeout(weatherTimer)
        ++weatherAnimSeq
        weatherSessions.clear()
        try { flatBadgeUnsub?.() } catch {}
        flatBadgeUnsub = null
        if (flatBadgeFrame) window.cancelAnimationFrame(flatBadgeFrame)
        flatBadgeFrame = 0
        document.querySelectorAll('.tv-flat-badge').forEach(el => el.remove())
        clearComposerStats()
        try { mq?.removeEventListener('change', onMq) } catch {}
        stopWeatherVideos()
        weatherEl?.remove()
        weatherEl = null
        weatherVideo = null
        weatherIncoming = null
        appliedWallpaper = ''
        weatherAnimKey = ''
        const body = document.body
        if (body) {
          body.removeAttribute(ATTR)
          body.removeAttribute('data-tivano-appearance')
          body.removeAttribute('data-tivano-accent')
          body.removeAttribute('data-tivano-nav')
          body.removeAttribute('data-tivano-idle-dot')
          body.removeAttribute('data-tivano-width')
          body.removeAttribute('data-tivano-motion')
          body.removeAttribute('data-tivano-font')
          body.removeAttribute('data-tivano-wallpaper')
          body.style.removeProperty('--tv-window-alpha')
          body.style.removeProperty('--tv-wallpaper')
        }
        for (const [btn, saved] of panelTitles) restorePanelTitle(btn, saved)
        style.remove()
      }
    }

    return {
      inject: ['slots', 'workspaces', 'sessions'],
      apply(ctx) {
        try { workspacesService = ctx.get('workspaces') || null } catch {}
        try { sessionsService = ctx.get('sessions') || null } catch {}
        ctx.effect(mount)
        if (ctx.slots?.inject) {
          ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
            name: 'conversation.composer.dock', id: 'dsh-tivano-weather', order: 18,
          }, WeatherStatus))
          ctx.slots.inject('sidebar.session.row.leading', () => ctx.slots.register({
            name: 'sidebar.session.row.leading', id: 'dsh-tivano-idle-dot', order: 18,
          }, IdleDot))
          ctx.slots.inject('contextMenu.content', () => ctx.slots.register({
            name: 'contextMenu.content', key: 'workspace',
          }, WorkspaceColorMenu))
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
