'use client'
import { useEffect, useRef } from 'react'
import { usePrefersReducedMotion } from '@/lib/hooks/usePrefersReducedMotion'

/**
 * Премиальный 3D-граф-облако в hero (правая колонка). Canvas 2D + ручная
 * перспективная проекция — БЕЗ three.js (важно для веса бандла).
 *
 * Форма: НЕ случайный ком, а чистая геометрия — три вложенные сферические
 * оболочки, узлы на каждой разложены по спирали Фибоначчи (золотой угол →
 * идеально равномерно, «дизайнерски»). Оболочки чуть разного радиуса и КАЖДАЯ
 * со своей скоростью вращения → параллакс глубины. Центр пустой — читается объём.
 *
 * Рёбра — только ВНУТРИ оболочки, к 2–3 ближайшим соседям по поверхности с
 * порогом длины (никаких длинных хорд через шар; оболочка вращается как жёсткий
 * каркас — рёбра не «плывут»).
 *
 * Палитра по глубине (ember, без хаки): дальние узлы — тусклый уголёк, ближние
 * ярко-оранжевые, ~7 «горячих» почти белые. Ядро узла — ЧЁТКИЙ кружок (arc-fill,
 * source-over), гало — деликатный radial-спрайт (alpha ≤ ~0.25, additive).
 *
 * Залипательность: медленное вращение + «дыхание» радиуса, импульсы-кометы с
 * хвостом (персистентный оффскрин-буфер, гаснет через destination-out — канвас
 * остаётся прозрачным, ореол/сетка секции просвечивают, без серой пелены),
 * вспышка узла при прилёте, мерцание у ~20% узлов.
 *
 * Курсор: доворот оси (tilt ±12°, lerp), «курсор — временный узел» (к 3–4
 * ближайшим экранным узлам тянутся светящиеся рёбра, узлы разгораются), мягкое
 * пружинное отталкивание в радиусе ~90px, тач-драг вращает (passive, без ломки скролла).
 *
 * Вежливость: пауза rAF вне вьюпорта (IntersectionObserver) и при visibilitychange,
 * DPR ≤ 2, меньше узлов/ниже на мобиле, prefers-reduced-motion → статичный кадр без
 * листенеров, первый кадр синхронно при монтировании, aria-hidden.
 */

type NodeT = {
  bx: number
  by: number
  bz: number // базовая позиция на оболочке (|v| = радиус оболочки)
  shell: number // 0..2 — своя скорость вращения
  phase: number // фаза «дыхания»/базового мерцания
  twinkle: number // 0 = без пульсации, иначе период в секундах (3–7с)
  tphase: number // фаза пульсации
  size: number // индивидуальный масштаб радиуса ядра
  hot: boolean // «горячий» почти белый узел (их ~7)
  // per-frame:
  px: number
  py: number // экранная проекция (без cursor-смещения)
  ox: number
  oy: number // сглаженное cursor-отталкивание (пружинит к 0)
  fog: number // 0 (далеко) .. 1 (близко)
  zc: number // глубина в камере
  glow: number // сглаженное разгорание (курсор / прилёт импульса)
}

type Edge = { a: number; b: number }
/** Импульс бежит по ЦЕПОЧКЕ узлов (2–4 ребра), оставляя хвост. */
type Pulse = { path: number[]; t: number; speed: number }

/** Детерминированный PRNG — стабильная раскладка (нет мигания, воспроизводимо). */
function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v)
const TWO_PI = Math.PI * 2

type RGB = [number, number, number]
type Palette = {
  coreFar: RGB
  coreMid: RGB
  coreNear: RGB
  hot: RGB
  halo: RGB
  haloHot: RGB
  edge: RGB
  pulse: RGB
  edgeFar: number // alpha дальнего ребра
  edgeNear: number // alpha ближнего ребра
  additive: boolean // 'lighter' на тёмном фоне, 'source-over' на светлом
}

// Тёмная тема (primary): ember-свечение, additive.
const DARK: Palette = {
  coreFar: [90, 50, 38], // #5a3226 — тусклый уголёк
  coreMid: [194, 88, 47], // #c2582f
  coreNear: [255, 138, 74], // #ff8a4a
  hot: [255, 217, 180], // #ffd9b4 — почти белый
  halo: [255, 138, 74],
  haloHot: [255, 224, 196],
  edge: [224, 122, 77], // #e07a4d
  pulse: [255, 178, 122], // #ffb27a
  edgeFar: 0.06,
  edgeNear: 0.28,
  additive: true,
}

// Светлая тема: те же ember-тона, но инверс яркости по глубине (ближние —
// тёмные насыщенные, дальние — светлые/приглушённые) чтобы читалось на кремовом.
const LIGHT: Palette = {
  coreFar: [201, 158, 120], // приглушённый тёплый — «уходит» в фон
  coreMid: [176, 84, 40],
  coreNear: [143, 61, 26], // тёмный ember — «выходит вперёд»
  hot: [94, 40, 16], // самый тёмный — максимально контрастный на светлом
  halo: [168, 70, 31],
  haloHot: [120, 50, 22],
  edge: [168, 70, 31], // #a8461f
  pulse: [176, 72, 36],
  edgeFar: 0.05,
  edgeNear: 0.22,
  additive: false,
}

/** Тёмный ли фон страницы (по --c-bg). Выбор палитры/композита. */
function bgIsDark(): boolean {
  if (typeof window === 'undefined') return true
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--c-bg').trim()
  const p = raw.split(/[\s,]+/).map(Number).filter((n) => !Number.isNaN(n))
  if (p.length < 3) return true
  return (p[0] * 0.299 + p[1] * 0.587 + p[2] * 0.114) / 255 < 0.5
}

/** Мягкий круглый спрайт гало (радиальный градиент → прозрачность). */
function makeGlowSprite([r, g, b]: RGB, peak: number): HTMLCanvasElement {
  const s = 64
  const c = document.createElement('canvas')
  c.width = s
  c.height = s
  const g2 = c.getContext('2d')!
  const rad = s / 2
  const grd = g2.createRadialGradient(rad, rad, 0, rad, rad, rad)
  grd.addColorStop(0, `rgba(${r},${g},${b},${peak})`)
  grd.addColorStop(0.35, `rgba(${r},${g},${b},${peak * 0.35})`)
  grd.addColorStop(1, `rgba(${r},${g},${b},0)`)
  g2.fillStyle = grd
  g2.beginPath()
  g2.arc(rad, rad, rad, 0, TWO_PI)
  g2.fill()
  return c
}

/** Цвет ядра по глубине: far → mid → near (горячие берут pal.hot напрямую). */
function coreColor(pal: Palette, fog: number): RGB {
  const a = fog < 0.5 ? pal.coreFar : pal.coreMid
  const b = fog < 0.5 ? pal.coreMid : pal.coreNear
  const t = fog < 0.5 ? fog / 0.5 : (fog - 0.5) / 0.5
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

// Камера / перспектива (в юнитах сферы).
const CAM = 3.4
const FOCAL = 3.4
const BASE_TILT = -0.16
const GOLDEN = Math.PI * (3 - Math.sqrt(5)) // золотой угол — спираль Фибоначчи
const SHELL_R = [0.86, 0.96, 1.04] // радиусы оболочек (лёгкая разница)
const SHELL_SPEED = [0.06, 0.09, 0.12] // рад/сек — СВОЯ скорость → параллакс
const TILT_AMP = 0.209 // ±12° доворот оси за курсором

export function HeroGraph() {
  const reduced = usePrefersReducedMotion()
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    const ctx = canvas.getContext('2d')!
    if (!ctx) return // рантайм-страховка; `!` держит non-null тип в замыканиях

    const mobile = window.matchMedia('(max-width: 640px)').matches
    const NODE_COUNT = mobile ? 80 : 140
    const K = mobile ? 2 : 3 // соседей на узел
    const HOT = mobile ? 5 : 7
    const REPEL_R = mobile ? 70 : 90 // радиус мягкого отталкивания (css px)
    const REPEL_FORCE = mobile ? 18 : 24
    const NEAR_N = mobile ? 3 : 4 // сколько узлов тянутся к курсору
    const MAX_LINK = mobile ? 200 : 300 // макс. длина «курсорного» ребра (css px)
    const PULSE_CAP = mobile ? 3 : 6

    // ---- Раскладка: три оболочки, узлы по спирали Фибоначчи ----
    const rand = mulberry32(0x9e3779b1)
    const counts = [
      Math.round(NODE_COUNT * 0.3),
      Math.round(NODE_COUNT * 0.33),
      0,
    ]
    counts[2] = NODE_COUNT - counts[0] - counts[1]

    const nodes: NodeT[] = []
    const shellIdx: number[][] = [[], [], []]
    for (let s = 0; s < 3; s++) {
      const cnt = counts[s]
      const R = SHELL_R[s]
      for (let k = 0; k < cnt; k++) {
        const y = 1 - ((k + 0.5) / cnt) * 2 // -1..1
        const rr = Math.sqrt(Math.max(0, 1 - y * y))
        const th = k * GOLDEN
        shellIdx[s].push(nodes.length)
        nodes.push({
          bx: Math.cos(th) * rr * R,
          by: y * R,
          bz: Math.sin(th) * rr * R,
          shell: s,
          phase: rand() * TWO_PI,
          twinkle: rand() < 0.2 ? 3 + rand() * 4 : 0,
          tphase: rand() * TWO_PI,
          size: 0.82 + rand() * 0.5,
          hot: false,
          px: 0,
          py: 0,
          ox: 0,
          oy: 0,
          fog: 1,
          zc: CAM,
          glow: 0,
        })
      }
    }
    // ~7 «горячих» узлов — детерминированной перетасовкой (Fisher–Yates).
    const bag = nodes.map((_, i) => i)
    for (let i = bag.length - 1; i > 0; i--) {
      const j = (rand() * (i + 1)) | 0
      const t = bag[i]
      bag[i] = bag[j]
      bag[j] = t
    }
    for (let i = 0; i < HOT && i < bag.length; i++) nodes[bag[i]].hot = true

    // ---- Рёбра: k-NN ВНУТРИ оболочки, порог по длине + список смежности ----
    const edges: Edge[] = []
    const adj: number[][] = nodes.map(() => [])
    const seen = new Set<number>()
    const dbuf: { d: number; j: number }[] = []
    for (let s = 0; s < 3; s++) {
      const idx = shellIdx[s]
      const thresh = SHELL_R[s] * 0.82
      for (const i of idx) {
        dbuf.length = 0
        const a = nodes[i]
        for (const j of idx) {
          if (j === i) continue
          const b = nodes[j]
          dbuf.push({ d: Math.hypot(a.bx - b.bx, a.by - b.by, a.bz - b.bz), j })
        }
        dbuf.sort((p, q) => p.d - q.d)
        for (let n = 0; n < K && n < dbuf.length; n++) {
          const { d, j } = dbuf[n]
          if (d > thresh) break
          const key = i < j ? i * NODE_COUNT + j : j * NODE_COUNT + i
          if (seen.has(key)) continue
          seen.add(key)
          edges.push({ a: i, b: j })
          adj[i].push(j)
          adj[j].push(i)
        }
      }
    }

    // ---- Палитра / спрайты (тема-aware, захардкожены) ----
    let pal = bgIsDark() ? DARK : LIGHT
    let haloEmber = makeGlowSprite(pal.halo, 1)
    let haloHot = makeGlowSprite(pal.haloHot, 1)
    let pulseSprite = makeGlowSprite(pal.pulse, 1)
    const rebuildSprites = () => {
      pal = bgIsDark() ? DARK : LIGHT
      haloEmber = makeGlowSprite(pal.halo, 1)
      haloHot = makeGlowSprite(pal.haloHot, 1)
      pulseSprite = makeGlowSprite(pal.pulse, 1)
    }

    // ---- Оффскрин-буфер хвостов комет (destination-out fade → прозрачный) ----
    const trail = document.createElement('canvas')
    const tctx = trail.getContext('2d')!

    // ---- Размеры / DPR ----
    let W = 0
    let H = 0
    let cx = 0
    let cy = 0
    let scaleUnit = 1
    const resize = () => {
      const rect = wrap.getBoundingClientRect()
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      W = Math.max(1, rect.width)
      H = Math.max(1, rect.height)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      trail.width = canvas.width
      trail.height = canvas.height
      tctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      cx = W / 2
      cy = H / 2
      scaleUnit = Math.min(W, H) * 0.4
    }

    // ---- Состояние движения / указателя ----
    const shellYaw = [0.4, 1.1, 2.0] // стартовые фазы оболочек (разный ракурс)
    let cursorYaw = 0
    let cursorPitch = 0 // плавный доворот оси за курсором (lerp)
    let targetYaw = 0
    let targetPitch = 0
    let dragYaw = 0
    let dragPitch = 0 // накопленное вращение тач-драгом
    const pointer = { x: 0, y: 0, active: false } // css px относительно канваса
    let touchLast: { x: number; y: number } | null = null
    const pulses: Pulse[] = []
    let spawnTimer = 0.8
    const nearest: { i: number; d: number }[] = [] // top-N ближайших к курсору

    function spawnPulse() {
      let start = -1
      for (let t = 0; t < 8; t++) {
        const c = (Math.random() * nodes.length) | 0
        if (adj[c].length) {
          start = c
          break
        }
      }
      if (start < 0) return
      const path = [start]
      const hops = 2 + ((Math.random() * 3) | 0) // 2..4 ребра
      let cur = start
      let prev = -1
      for (let h = 0; h < hops; h++) {
        const opts = adj[cur].filter((n) => n !== prev)
        if (!opts.length) break
        const nx = opts[(Math.random() * opts.length) | 0]
        path.push(nx)
        prev = cur
        cur = nx
      }
      if (path.length >= 2) pulses.push({ path, t: 0, speed: 1.5 + Math.random() * 0.9 })
    }

    // ---- Один полный кадр ----
    function render(dt: number, elapsed: number) {
      // 1) углы: своя скорость на оболочку + плавный доворот оси за курсором
      for (let s = 0; s < 3; s++) shellYaw[s] += SHELL_SPEED[s] * dt
      const tk = clamp(dt * 2.5, 0, 1) // ~lerp 0.04 @60fps
      cursorYaw += (targetYaw - cursorYaw) * tk
      cursorPitch += (targetPitch - cursorPitch) * tk
      const wobble = Math.sin(elapsed * 0.35) * 0.05
      const rotX = BASE_TILT + wobble + cursorPitch + dragPitch
      const cosX = Math.cos(rotX)
      const sinX = Math.sin(rotX)
      const cY: number[] = []
      const sY: number[] = []
      for (let s = 0; s < 3; s++) {
        const ry = shellYaw[s] + cursorYaw + dragYaw
        cY[s] = Math.cos(ry)
        sY[s] = Math.sin(ry)
      }

      // 2) проекция + «дыхание» радиуса + fog
      for (const n of nodes) {
        const breath = 1 + 0.02 * Math.sin(elapsed * 0.6 + n.phase)
        const bx = n.bx * breath
        const by = n.by * breath
        const bz = n.bz * breath
        const cy0 = cY[n.shell]
        const sy0 = sY[n.shell]
        const x1 = bx * cy0 + bz * sy0
        const z1 = -bx * sy0 + bz * cy0
        const y1 = by * cosX - z1 * sinX
        const z2 = by * sinX + z1 * cosX
        const zc = z2 + CAM
        const persp = FOCAL / zc
        n.px = cx + x1 * persp * scaleUnit
        n.py = cy + y1 * persp * scaleUnit
        n.zc = zc
        n.fog = clamp((CAM + 1.1 - zc) / 2.2, 0.04, 1)
      }

      // 3) курсор: N ближайших экранных узлов (для «курсорных рёбер»)
      nearest.length = 0
      if (pointer.active) {
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i]
          const d = Math.hypot(n.px - pointer.x, n.py - pointer.y)
          if (d > MAX_LINK) continue
          if (nearest.length < NEAR_N) {
            nearest.push({ i, d })
            nearest.sort((a, b) => a.d - b.d)
          } else if (d < nearest[nearest.length - 1].d) {
            nearest[nearest.length - 1] = { i, d }
            nearest.sort((a, b) => a.d - b.d)
          }
        }
      }

      // 4) отталкивание (spring) + разгорание (proximity + «курсорные» узлы)
      const ek = clamp(dt * 8, 0, 1)
      const gk = clamp(dt * 5, 0, 1)
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]
        let tgtGlow = 0
        let pushX = 0
        let pushY = 0
        if (pointer.active) {
          const dx = n.px - pointer.x
          const dy = n.py - pointer.y
          const dist = Math.hypot(dx, dy)
          if (dist < REPEL_R) {
            const f = 1 - dist / REPEL_R
            tgtGlow = f * 0.7
            const inv = (f * REPEL_FORCE) / (dist + 0.001)
            pushX = dx * inv
            pushY = dy * inv
          }
        }
        for (const o of nearest) {
          if (o.i === i) {
            tgtGlow = Math.max(tgtGlow, 0.9 * (1 - o.d / MAX_LINK) + 0.25)
            break
          }
        }
        n.ox += (pushX - n.ox) * ek
        n.oy += (pushY - n.oy) * ek
        n.glow += (tgtGlow - n.glow) * gk
      }

      // 5) импульсы-кометы по цепочкам рёбер
      if (edges.length) {
        spawnTimer -= dt
        if (spawnTimer <= 0 && pulses.length < PULSE_CAP) {
          spawnPulse()
          spawnTimer = 1.2 + Math.random() * 0.8
        }
        for (let i = pulses.length - 1; i >= 0; i--) {
          const p = pulses[i]
          p.t += p.speed * dt
          const segMax = p.path.length - 1
          if (p.t >= segMax) {
            const last = nodes[p.path[segMax]]
            last.glow = Math.min(1.3, last.glow + 0.8) // вспышка при прилёте
            pulses.splice(i, 1)
          }
        }
      }

      // ---- Хвосты комет: гасим буфер и рисуем головы (буфер остаётся прозрачным) ----
      tctx.globalCompositeOperation = 'destination-out'
      tctx.fillStyle = 'rgba(0,0,0,0.12)'
      tctx.fillRect(0, 0, W, H)
      tctx.globalCompositeOperation = pal.additive ? 'lighter' : 'source-over'
      for (const p of pulses) {
        const seg = Math.min(p.path.length - 2, Math.floor(p.t))
        const lt = p.t - seg
        const a = nodes[p.path[seg]]
        const b = nodes[p.path[seg + 1]]
        const ax = a.px + a.ox
        const ay = a.py + a.oy
        const hx = ax + (b.px + b.ox - ax) * lt
        const hy = ay + (b.py + b.oy - ay) * lt
        const r = mobile ? 5 : 6.5
        tctx.globalAlpha = 0.9
        tctx.drawImage(pulseSprite, hx - r, hy - r, r * 2, r * 2)
      }
      tctx.globalAlpha = 1

      // ---- Основной кадр ----
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, W, H)
      const comp: GlobalCompositeOperation = pal.additive ? 'lighter' : 'source-over'
      ctx.globalCompositeOperation = comp

      // рёбра (полупрозрачная сеть; ярче у ближних/разгоревшихся)
      const [er, eg, eb] = pal.edge
      for (const e of edges) {
        const a = nodes[e.a]
        const b = nodes[e.b]
        const f = (a.fog + b.fog) * 0.5
        let alpha = pal.edgeFar + (pal.edgeNear - pal.edgeFar) * f + 0.25 * (a.glow + b.glow)
        if (alpha < 0.02) continue
        if (alpha > 0.5) alpha = 0.5
        ctx.strokeStyle = `rgba(${er},${eg},${eb},${alpha})`
        ctx.lineWidth = 0.55 + 0.6 * f
        ctx.beginPath()
        ctx.moveTo(a.px + a.ox, a.py + a.oy)
        ctx.lineTo(b.px + b.ox, b.py + b.oy)
        ctx.stroke()
      }

      // «курсор — временный узел»: светящиеся рёбра к 3–4 ближайшим узлам
      if (pointer.active && nearest.length) {
        const [pr, pg, pb] = pal.pulse
        for (const o of nearest) {
          const n = nodes[o.i]
          const a = 1 - o.d / MAX_LINK
          ctx.strokeStyle = `rgba(${pr},${pg},${pb},${clamp(a * 0.5, 0, 0.5)})`
          ctx.lineWidth = 0.8 + 0.8 * a
          ctx.beginPath()
          ctx.moveTo(n.px + n.ox, n.py + n.oy)
          ctx.lineTo(pointer.x, pointer.y)
          ctx.stroke()
        }
      }

      // хвосты комет (буфер) поверх сети
      ctx.drawImage(trail, 0, 0, W, H)

      // светящаяся точка на самом курсоре
      if (pointer.active) {
        const r = mobile ? 9 : 12
        ctx.globalAlpha = 0.5
        ctx.drawImage(haloHot, pointer.x - r, pointer.y - r, r * 2, r * 2)
        ctx.globalAlpha = 1
      }

      // порядок узлов: сзади наперёд
      const order = nodes.map((_, i) => i).sort((i, j) => nodes[j].zc - nodes[i].zc)

      // гало (additive, деликатное)
      for (const i of order) {
        const n = nodes[i]
        let tw = 1 + 0.14 * Math.sin(elapsed * 1.5 + n.phase)
        if (n.twinkle > 0) tw *= 1 + 0.22 * Math.sin((elapsed * TWO_PI) / n.twinkle + n.tphase)
        const flash = 1 + n.glow * 0.9
        const hr = ((n.hot ? 5.5 : 4) + 6 * n.fog) * flash
        const haloA = clamp(((n.hot ? 0.16 : 0.1) + 0.12 * n.fog) * tw + n.glow * 0.28, 0, 0.5)
        ctx.globalAlpha = haloA
        ctx.drawImage(n.hot ? haloHot : haloEmber, n.px + n.ox - hr, n.py + n.oy - hr, hr * 2, hr * 2)
      }
      ctx.globalAlpha = 1

      // ядра — ЧЁТКИЕ кружки, source-over (точный цвет), поверх гало
      ctx.globalCompositeOperation = 'source-over'
      for (const i of order) {
        const n = nodes[i]
        let tw = 1 + 0.14 * Math.sin(elapsed * 1.5 + n.phase)
        if (n.twinkle > 0) tw *= 1 + 0.22 * Math.sin((elapsed * TWO_PI) / n.twinkle + n.tphase)
        const col = n.hot ? pal.hot : coreColor(pal, n.fog)
        const r = Math.max(0.5, ((n.hot ? 1.8 : 1.2) + 1.5 * n.fog) * (1 + n.glow * 0.35) * n.size)
        ctx.globalAlpha = clamp((0.5 + 0.5 * n.fog) * tw + n.glow * 0.6, 0.18, 1)
        ctx.fillStyle = `rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`
        ctx.beginPath()
        ctx.arc(n.px + n.ox, n.py + n.oy, r, 0, TWO_PI)
        ctx.fill()
      }

      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
    }

    // ---- rAF-цикл с паузой ----
    let raf = 0
    let last = 0
    let elapsed = 0
    let running = false
    let inView = true
    let visible = !document.hidden

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      elapsed += dt
      render(dt, elapsed)
      raf = requestAnimationFrame(frame)
    }
    const start = () => {
      if (running || reduced) return
      running = true
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }
    const maybeRun = () => {
      if (!reduced && visible && inView) start()
      else stop()
    }

    // ---- Инициализация + СИНХРОННЫЙ первый кадр ----
    resize()
    render(0, 0)

    // Статичный режим (reduced-motion): без цикла и листенеров, только resize/тема.
    if (reduced) {
      const ro = new ResizeObserver(() => {
        resize()
        render(0, 0)
      })
      ro.observe(wrap)
      const mo = new MutationObserver(() => {
        rebuildSprites()
        render(0, 0)
      })
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
      return () => {
        ro.disconnect()
        mo.disconnect()
      }
    }

    // ---- Слушатели (passive, без preventDefault) ----
    const steerFrom = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect()
      const nx = clamp(((clientX - rect.left) / rect.width) * 2 - 1, -1, 1)
      const ny = clamp(((clientY - rect.top) / rect.height) * 2 - 1, -1, 1)
      targetYaw = nx * TILT_AMP
      targetPitch = -ny * TILT_AMP
      pointer.x = clientX - rect.left
      pointer.y = clientY - rect.top
      pointer.active =
        clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom
    }

    const onMouseMove = (e: MouseEvent) => steerFrom(e.clientX, e.clientY)
    const onMouseLeave = () => {
      pointer.active = false
      targetYaw = 0
      targetPitch = 0
    }
    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0]
      touchLast = { x: t.clientX, y: t.clientY }
      const rect = canvas.getBoundingClientRect()
      pointer.x = t.clientX - rect.left
      pointer.y = t.clientY - rect.top
      pointer.active = true
    }
    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0]
      if (touchLast) {
        dragYaw += (t.clientX - touchLast.x) * 0.005
        dragPitch += (t.clientY - touchLast.y) * 0.004
        dragPitch = clamp(dragPitch, -0.6, 0.6)
      }
      touchLast = { x: t.clientX, y: t.clientY }
      const rect = canvas.getBoundingClientRect()
      pointer.x = t.clientX - rect.left
      pointer.y = t.clientY - rect.top
    }
    const onTouchEnd = () => {
      touchLast = null
      pointer.active = false
    }

    // steer вешаем на секцию (движение над всем героем доворачивает граф);
    // отталкивание/курсорные рёбра активны только когда курсор над канвасом.
    const steerTarget: HTMLElement = wrap.closest('section') ?? wrap
    steerTarget.addEventListener('mousemove', onMouseMove, { passive: true })
    steerTarget.addEventListener('mouseleave', onMouseLeave, { passive: true })
    wrap.addEventListener('touchstart', onTouchStart, { passive: true })
    wrap.addEventListener('touchmove', onTouchMove, { passive: true })
    wrap.addEventListener('touchend', onTouchEnd, { passive: true })

    const onVisibility = () => {
      visible = !document.hidden
      maybeRun()
    }
    document.addEventListener('visibilitychange', onVisibility)

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true
        maybeRun()
      },
      { threshold: 0.01 },
    )
    io.observe(wrap)

    const ro = new ResizeObserver(() => {
      resize() // присваивание canvas.width СТИРАЕТ канвас —
      render(0, elapsed) // — перерисовываем сразу же, не полагаясь на rAF (в скрытой вкладке он заморожен)
    })
    ro.observe(wrap)

    const mo = new MutationObserver(() => rebuildSprites())
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    // Цикл — только если вкладка видима и граф в вьюпорте (иначе running остался бы
    // true при замороженном rAF). Первый кадр уже нарисован синхронно выше, до гейтинга.
    maybeRun()

    return () => {
      stop()
      steerTarget.removeEventListener('mousemove', onMouseMove)
      steerTarget.removeEventListener('mouseleave', onMouseLeave)
      wrap.removeEventListener('touchstart', onTouchStart)
      wrap.removeEventListener('touchmove', onTouchMove)
      wrap.removeEventListener('touchend', onTouchEnd)
      document.removeEventListener('visibilitychange', onVisibility)
      io.disconnect()
      ro.disconnect()
      mo.disconnect()
    }
  }, [reduced])

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="relative h-[400px] select-none sm:h-[460px] lg:h-[520px]"
    >
      {/* accent-radial подложку держит правая колонка Hero (canvas прозрачный — ореол просвечивает). */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  )
}
