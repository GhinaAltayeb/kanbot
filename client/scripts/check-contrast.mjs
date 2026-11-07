// Kanbot contrast verifier — zero dependencies.
// Reads the real global stylesheet (the one main.tsx imports), parses the
// :root (light) and .dark (dark) token blocks, and runs the same WCAG 2.1
// contrast checks for BOTH themes. Exits non-zero if any check fails.
//
// OKLCH -> linear sRGB -> relative luminance -> WCAG contrast ratio.
// OKLab matrices from Ottosson (each M1 row sums to 1).

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SRC_ENTRY = path.resolve(__dirname, '../src/index.css')

// ---------- CSS loading (follow local @imports) ----------
function loadCss(file, seen = new Set()) {
  const real = path.resolve(file)
  if (seen.has(real)) return ''
  seen.add(real)
  let css
  try {
    css = fs.readFileSync(real, 'utf8')
  } catch {
    throw new Error(`Cannot read CSS file: ${real}`)
  }
  let out = css
  const re = /@import\s+['"]([^'"]+)['"]\s*;/g
  let m
  while ((m = re.exec(css)) !== null) {
    const spec = m[1]
    // Only follow local relative CSS files; skip bare/package specifiers.
    if ((spec.startsWith('./') || spec.startsWith('../') || spec.startsWith('/')) && spec.endsWith('.css')) {
      out += '\n' + loadCss(path.resolve(path.dirname(real), spec), seen)
    }
  }
  return out
}

// Extract the inner text of a top-level selector block via brace matching.
function extractBlock(css, selectorRegex) {
  const m = selectorRegex.exec(css)
  if (!m) return null
  const brace = css.indexOf('{', m.index)
  if (brace === -1) return null
  let depth = 1
  let i = brace + 1
  const start = i
  while (i < css.length && depth > 0) {
    const c = css[i]
    if (c === '{') depth++
    else if (c === '}') depth--
    i++
  }
  return css.slice(start, i - 1)
}

// Parse "--name: value;" declarations into a Map.
function parseDeclarations(block) {
  const map = new Map()
  if (!block) return map
  const re = /--([\w-]+)\s*:\s*([^;]+);/g
  let m
  while ((m = re.exec(block)) !== null) {
    map.set(m[1], m[2].trim())
  }
  return map
}

// Parse an oklch(...) value into { L, C, H, alpha } or null if not oklch.
const OKLCH_RE =
  /oklch\(\s*([0-9]*\.?[0-9]+)\s+([0-9]*\.?[0-9]+)\s+([0-9]*\.?[0-9]+)\s*(?:\/\s*([0-9]*\.?[0-9]+)(%)?\s*)?\)/
function parseOklch(value) {
  if (!value) return null
  const m = OKLCH_RE.exec(value)
  if (!m) return null
  let alpha = 1
  if (m[4] !== undefined) alpha = m[5] === '%' ? Number(m[4]) / 100 : Number(m[4])
  return { L: Number(m[1]), C: Number(m[2]), H: Number(m[3]), alpha }
}

// ---------- OKLCH -> luminance ----------
const M1 = [
  [0.4122214708, 0.5363325363, 0.0514459929],
  [0.2119034982, 0.6806995451, 0.1073969566],
  [0.0883024619, 0.2817188376, 0.6299787005],
]
const M2 = [
  [0.2104542553, 0.793617785, -0.0040720468],
  [1.9779984951, -2.428592205, 0.4505937099],
  [0.0259040371, 0.7827717662, -0.808675766],
]
function inv3(m) {
  const [a, b, c] = m[0]
  const [d, e, f] = m[1]
  const [g, h, i] = m[2]
  const A = e * i - f * h
  const B = -(d * i - f * g)
  const C = d * h - e * g
  const D = -(b * i - c * h)
  const E = a * i - c * g
  const F = -(a * h - b * g)
  const G = b * f - c * e
  const H = -(a * f - c * d)
  const I = a * e - b * d
  const det = a * A + b * B + c * C
  return [
    [A / det, D / det, G / det],
    [B / det, E / det, H / det],
    [C / det, F / det, I / det],
  ]
}
const invM1 = inv3(M1)
const invM2 = inv3(M2)
function mv(m, v) {
  return [
    m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
    m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
    m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
  ]
}
function oklchToLinRGB(L, C, h) {
  const hp = (h * Math.PI) / 180
  const a = C * Math.cos(hp)
  const b = C * Math.sin(hp)
  const [l_, m_, s_] = mv(invM2, [L, a, b])
  const [l, m, s] = [l_ ** 3, m_ ** 3, s_ ** 3]
  return mv(invM1, [l, m, s]).map((x) => Math.max(0, Math.min(1, x)))
}
function lumOklch(L, C, h) {
  const [r, g, b] = oklchToLinRGB(L, C, h)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function ratio(a, b) {
  const la = lumOklch(a.L, a.C, a.H)
  const lb = lumOklch(b.L, b.C, b.H)
  const hi = Math.max(la, lb)
  const lo = Math.min(la, lb)
  return (hi + 0.05) / (lo + 0.05)
}

// ---------- Build theme token maps ----------
function buildTokens(rootMap, darkMap) {
  const merged = new Map()
  for (const [k, v] of rootMap) merged.set(k, v)
  for (const [k, v] of darkMap) merged.set(k, v) // dark overrides
  const colors = new Map()
  for (const [k, v] of merged) {
    const ok = parseOklch(v)
    if (ok) colors.set(k, ok)
  }
  return colors
}

// ---------- Checks ----------
const PAIRS_45 = [
  ['foreground', 'background'],
  ['card-foreground', 'card'],
  ['popover-foreground', 'popover'],
  ['primary-foreground', 'primary'],
  ['secondary-foreground', 'secondary'],
  ['muted-foreground', 'muted'],
  ['accent-foreground', 'accent'],
  ['destructive-foreground', 'destructive'],
  ['sidebar-foreground', 'sidebar'],
  ['sidebar-primary-foreground', 'sidebar-primary'],
  ['sidebar-accent-foreground', 'sidebar-accent'],
  ['status-todo-foreground', 'status-todo-surface'],
  ['status-progress-foreground', 'status-progress-surface'],
  ['status-review-foreground', 'status-review-surface'],
  ['status-done-foreground', 'status-done-surface'],
  ['type-story-foreground', 'type-story-surface'],
  ['type-task-foreground', 'type-task-surface'],
  ['type-bug-foreground', 'type-bug-surface'],
  ['priority-urgent-foreground', 'priority-urgent-surface'],
  ['priority-high-foreground', 'priority-high-surface'],
  // approved additions (foreground on tinted/soft surfaces)
  ['foreground', 'primary-faint'],
  ['foreground', 'primary-soft'],
  ['foreground', 'danger-soft'],
  ['foreground', 'background-subtle'],
  // muted-foreground on neutral surfaces (incl. input/placeholder: inputs use bg-background)
  ['muted-foreground', 'background'],
  ['muted-foreground', 'card'],
  // primary used as accent text (e.g. "Project backlog" label, KAN-12 key chip)
  ['primary', 'background'],
  ['primary', 'card'],
  ['primary', 'primary-faint'],
  // destructive button (light pattern): text-destructive on bg-danger-soft
  ['destructive', 'danger-soft'],
  // general card text
  ['foreground', 'card'],
]

const AVATARS = ['avatar-teal', 'avatar-orange', 'avatar-rose', 'avatar-violet', 'avatar-green']
const WHITE = { L: 1, C: 0, H: 0 }
const BLACK = { L: 0, C: 0, H: 0 }

const CHECKS_3 = [
  ['input', 'background'],
  ['input', 'card'],
  ['ring', 'background'],
  ['ring', 'card'],
  ['status-done', 'muted'], // progress fill vs track
]

function checkPairs(tokens, pairs, need, label, failLog) {
  console.log(`\n--- ${label} (need ${need}:1) ---`)
  let fails = 0
  for (const [fg, bg] of pairs) {
    const f = tokens.get(fg)
    const b = tokens.get(bg)
    if (!f || !b) {
      const msg = `MISSING token: ${!f ? fg : bg}`
      console.log(`FAIL  --    ${fg} / ${bg}  (${msg})`)
      failLog.push(`${label}: ${fg}/${bg} — ${msg}`)
      fails++
      continue
    }
    const r = ratio(f, b)
    const ok = r >= need
    if (!ok) fails++
    const tag = ok ? 'PASS' : 'FAIL'
    console.log(`${tag}  ${r.toFixed(2)}  ${fg} / ${bg}`)
    if (!ok) failLog.push(`${label}: ${fg}/${bg} = ${r.toFixed(2)} (need ${need})`)
  }
  return fails
}

function checkAvatars(tokens, failLog) {
  console.log('\n--- Avatars: white / dark text (need 4.5:1; app uses white) ---')
  let fails = 0
  for (const av of AVATARS) {
    const c = tokens.get(av)
    if (!c) {
      console.log(`FAIL  --    ${av}  (missing token)`)
      failLog.push(`avatars: ${av} — missing token`)
      fails++
      continue
    }
    const rw = ratio(WHITE, c)
    const rb = ratio(BLACK, c)
    const whiteOk = rw >= 4.5
    const darkOk = rb >= 4.5
    // Spec: "white or dark text on every avatar color" — a compliant choice must exist.
    const ok = whiteOk || darkOk
    if (!ok) fails++
    console.log(
      `${ok ? 'PASS' : 'FAIL'}  white ${rw.toFixed(2)}${whiteOk ? '' : '(app uses this)'} · dark ${rb.toFixed(
        2,
      )}  ${av}`,
    )
    if (!ok) failLog.push(`avatars: ${av} — white ${rw.toFixed(2)}, dark ${rb.toFixed(2)} both < 4.5`)
  }
  return fails
}

function runTheme(name, tokens, failLog) {
  console.log(`\n================ ${name} ================`)
  let fails = 0
  fails += checkPairs(tokens, PAIRS_45, 4.5, 'Foreground / surface text pairs', failLog)
  fails += checkAvatars(tokens, failLog)
  fails += checkPairs(tokens, CHECKS_3, 3, 'Input / ring / progress', failLog)
  return fails
}

// ---------- main ----------
function main() {
  // sanity checks
  console.log('sanity  white lum =', lumOklch(1, 0, 0).toFixed(4), '(expect 1.0000)')
  console.log('sanity  black lum =', lumOklch(0, 0, 0).toFixed(4), '(expect 0.0000)')
  console.log('sanity  L0.5 gray lum =', lumOklch(0.5, 0, 0).toFixed(4), '(expect ~0.1253)')

  console.log(`\nsource: ${SRC_ENTRY}`)
  const css = loadCss(SRC_ENTRY)
  const rootBlock = extractBlock(css, /:root\s*\{/)
  const darkBlock = extractBlock(css, /\.dark\s*\{/)
  if (!rootBlock) throw new Error('Could not find :root block')
  if (!darkBlock) throw new Error('Could not find .dark block')

  const rootMap = parseDeclarations(rootBlock)
  const darkMap = parseDeclarations(darkBlock)
  console.log(`parsed :root tokens = ${rootMap.size}, .dark tokens = ${darkMap.size}`)

  const lightTokens = buildTokens(rootMap, new Map())
  const darkTokens = buildTokens(rootMap, darkMap)

  const failLog = []
  const totalFails = runTheme('LIGHT (:root)', lightTokens, failLog) + runTheme('DARK (.dark)', darkTokens, failLog)

  console.log(`\n===== TOTAL FAILURES: ${totalFails} =====`)
  if (failLog.length) {
    console.log('Failures:')
    for (const f of failLog) console.log('  - ' + f)
  }
  process.exit(totalFails > 0 ? 1 : 0)
}

main()
