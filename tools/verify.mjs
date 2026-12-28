#!/usr/bin/env node
// Zero-dependency smoke checks for the Tivano skin. Run: node tools/verify.mjs
//  1. JS parses (client.js is loaded via window.__ModuleLoader__, so plain
//     `node --check` would pass trivially — compile it with vm instead,
//     which also catches syntax errors inside template literals).
//  2. Every top-level CSS rule in the template is scoped to the skin.
//  3. Every weather asset the code can request exists on disk.
//  4. Locale + package JSON parse; plugin manifest references resolve.
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const fail = msg => { console.error('FAIL  ' + msg); process.exitCode = 1 }
const ok = msg => console.log('ok    ' + msg)

const src = readFileSync(join(root, 'client.js'), 'utf8')

// 1. Compile check (syntax only; __ModuleLoader__ is never invoked).
try { new vm.Script(src); ok('client.js parses') }
catch (e) { fail('client.js does not parse: ' + e.message) }

// Extract the CSS template literal assigned to `const CSS`.
function cssTemplate(source) {
  const marker = 'const CSS = `'
  const start = source.indexOf(marker)
  if (start < 0) return null
  let i = start + marker.length
  let depth = 0
  const out = []
  while (i < source.length) {
    const ch = source[i]
    if (depth === 0 && ch === '`') return out.join('')
    if (depth === 0 && ch === '$' && source[i + 1] === '{') { depth = 1; out.push(' '); i += 2; continue }
    if (depth > 0) {
      if (ch === '{') depth++
      else if (ch === '}') { depth--; if (depth === 0) { i++; continue } }
      i++; continue
    }
    out.push(ch); i++
  }
  return null
}

const css = cssTemplate(src)
if (css === null) fail('CSS template not found in client.js')

// 2. Rule scoping: walk braces; a "prelude" is the text before each '{'.
//    Selectors must contain body[data-tivano-skin] (or html:has(...) wrappers).
//    At-rules (@media/@container/@keyframes) and their inner keyframe steps are exempt
//    only for @keyframes steps; @media/@container inner rules are still checked.
if (css !== null) {
  const keyframes = new Set()
  for (const m of css.matchAll(/@keyframes\s+([\w-]+)/g)) keyframes.add(m[1])
  // Container names defined on skin-scoped elements gate their @container
  // inner rules in effect (the container itself only exists under the skin),
  // so those inner rules are scoped too.
  const containerNames = new Set()
  for (const m of css.matchAll(/body\[data-tivano-skin\][^{}]*\{[^}]*container:\s*([\w-]+)\s*\//g)) containerNames.add(m[1])
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, ' ')
  const splitSelectors = sel => {
    const parts = []; let depth = 0, cur = ''
    for (const ch of sel) {
      if (ch === '(' || ch === '[') depth++
      else if (ch === ')' || ch === ']') depth--
      if (ch === ',' && depth === 0) { parts.push(cur); cur = '' } else cur += ch
    }
    if (cur.trim()) parts.push(cur)
    return parts.map(s => s.trim()).filter(Boolean)
  }
  const bad = []
  const stack = [] // frames: { type: 'at'|'rule'|'step', name, scoped }
  let prelude = ''
  let i = 0
  while (i < noComments.length) {
    const ch = noComments[i]
    if (ch === '{') {
      const sel = prelude.trim().split(';').pop().trim()
      if (sel.startsWith('@')) {
        const m = sel.match(/^@([\w-]+)(?:\s+(\S+))?/)
        const name = m ? m[1] : ''
        const arg = m && m[2] ? m[2] : ''
        const parent = [...stack].reverse().find(f => f.type === 'rule')
        const gated = name === 'container' && containerNames.has(arg)
        stack.push({ type: 'at', name, scoped: gated || !!(parent && parent.scoped) })
      } else if (stack.some(f => f.type === 'at' && f.name === 'keyframes')) {
        stack.push({ type: 'step', scoped: true })
      } else if (sel) {
        const parent = [...stack].reverse().find(f => f.type === 'rule')
        const inGatedContainer = stack.some(f => f.type === 'at' && f.name === 'container' && f.scoped)
        let scoped = true
        for (const part of splitSelectors(sel)) {
          if (part.includes('data-tivano-skin') || part.startsWith('html:has(body[data-tivano-skin])')) continue
          if (part.startsWith('&') && parent && parent.scoped) continue
          if (inGatedContainer) continue
          scoped = false
          bad.push(part.replace(/\s+/g, ' '))
        }
        stack.push({ type: 'rule', scoped })
      } else stack.push({ type: 'rule', scoped: true })
      prelude = ''
    } else if (ch === '}') {
      stack.pop()
      prelude = ''
    } else prelude += ch
    i++
  }
  if (bad.length) fail('unscoped CSS selectors:\n  ' + bad.join('\n  '))
  else ok('all CSS rules scoped to body[data-tivano-skin]')

  // Referenced animation names must be defined (catches renamed @keyframes).
  const defined = new Set([...keyframes])
  const used = new Set()
  for (const m of css.matchAll(/animation(?:-name)?:\s*([^;}]+)/g)) {
    for (const part of m[1].split(',')) {
      const name = part.trim().split(/\s+/)[0]
      if (name && name !== 'none') used.add(name)
    }
  }
  const missingAnim = [...used].filter(n => !defined.has(n))
  if (missingAnim.length) fail('animation references undefined @keyframes: ' + missingAnim.join(', '))
  else ok('animation names defined (' + [...used].join(', ') + ')')
}

// 3. Weather assets: states x periods x modes, both poster (webp) and anim.
const states = ['idle', 'awaiting', 'done', 'failed']
const periods = ['dawn', 'day', 'dusk', 'night']
const modes = ['light', 'dark']
const missing = []
for (const s of states) for (const p of periods) for (const m of modes) {
  for (const ext of ['webp', 'anim.png']) {
    const rel = `assets/weather/${s}-${p}-${m}.${ext}`
    if (!existsSync(join(root, rel))) missing.push(rel)
  }
}
if (missing.length) fail('missing weather assets:\n  ' + missing.join('\n  '))
else ok('all 64 weather assets present')

// 4. JSON + manifest references.
try {
  const en = JSON.parse(readFileSync(join(root, 'locale/en.json'), 'utf8'))
  const zh = JSON.parse(readFileSync(join(root, 'locale/zh.json'), 'utf8'))
  if (!en.meta?.title || !zh.meta?.title) fail('locale meta.title missing')
  else ok('locale JSON valid')
} catch (e) { fail('locale JSON invalid: ' + e.message) }

try {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  for (const key of ['exports', 'files']) {
    if (!pkg[key]) fail('package.json missing "' + key + '"')
  }
  for (const rel of ['index.js', 'client.js', 'icon.svg', 'cordis.patch.yml']) {
    if (!existsSync(join(root, rel))) fail('package.json references missing file: ' + rel)
  }
  if (!process.exitCode) ok('package.json manifest resolves')
} catch (e) { fail('package.json invalid: ' + e.message) }

if (!src.includes("id: 'dsh-tivano-skin'")) fail('client.js plugin id changed')
if (!src.includes("'slots', 'workspaces', 'sessions'")) fail('client.js inject list changed — update verify anchors')
ok('plugin id + inject list intact')
