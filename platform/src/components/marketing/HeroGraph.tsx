'use client'
import { useEffect, useRef } from 'react'
import { usePrefersReducedMotion } from '@/lib/hooks/usePrefersReducedMotion'

/**
 * 3D-граф-облако в hero (правая колонка). Canvas 2D + ручная перспективная
 * проекция — БЕЗ three.js (важно для веса бандла). Тёплое ember-свечение через
 * additive-композитинг, импульсы-сигналы по рёбрам, реакция на курсор.
 *
 * Архитектура:
 *  - Узлы (~96 деск / 54 моб) распределены по сфере кластерами («нейронная» форма).
 *  - Рёбра — k-NN по 3D-дистанции с порогом (чтобы не было каши).
 *  - Каждый кадр: доворачиваем углы → проецируем в экран (перспектива + fog по глубине)
 *    → считаем отталкивание/свечение от курсора → рисуем рёбра, импульсы, узлы.
 *  - Свечение: pre-rendered радиальные спрайты + globalCompositeOperation='lighter'.
 *  - Вежливость: rAF пауза при visibilitychange и вне вьюпорта (IntersectionObserver),
 *    DPR ≤ 2, меньше узлов/высота на мобиле, prefers-reduced-motion → статичный кадр.
 *  - Первый кадр рисуется СИНХРОННО при монтировании (виден даже при замороженном rAF).
 */

type NodeT = {
  bx: number
  by: number
  bz: number // базовая позиция (home) на/около единичной сферы
  phase: number // фаза мерцания (детерминированная, не рандом каждый кадр)
  size: number // индивидуальный масштаб радиуса
  hue: 0 | 1 // 0 = ember, 1 = gold
  // per-frame:
  px: number
  py: number // экранная проекция без cursor-смещения
  ox: number
  oy: number // сглаженное cursor-отталкивание (пружинит к 0)
  fog: number // 0 (далеко) .. 1 (близко)
  zc: number // глубина в камере
  glow: number // сглаженное свечение от курсора / прилёта импульса
}

type Edge = { a: number; b: number }
type Pulse = { e: number; t: number; speed: number }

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

/** Равномерная точка на единичной сфере. */
function randDir(rand: () => number): [number, number, number] {
  const u = rand() * 2 - 1
  const th = rand() * Math.PI * 2
  const s = Math.sqrt(1 - u * u)
  return [s * Math.cos(th), u, s * Math.sin(th)]
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v)

/** Читает RGB-канал из CSS-переменной (пробелы/запятые), иначе fallback. */
function readVar(name: string, fb: [number, number, number]): [number, number, number] {
  if (typeof window === 'undefined') return fb
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  const p = raw.split(/[\s,]+/).map(Number).filter((n) => !Number.isNaN(n))
  return p.length >= 3 ? [p[0], p[1], p[2]] : fb
}

type Palette = {
  ember: [number, number, number]
  gold: [number, number, number]
  bgDark: boolean
}

function readPalette(): Palette {
  const ember = readVar('--c-accent-hover', [224, 122, 77]) // #E07A4D
  const gold = readVar('--code-num', [216, 166, 87]) // #D8A657
  const bg = readVar('--c-bg', [23, 19, 20])
  const lum = (bg[0] * 0.299 + bg[1] * 0.587 + bg[2] * 0.114) / 255
  return { ember, gold, bgDark: lum < 0.5 }
}

/** Мягкий круглый спрайт свечения (радиальный градиент → прозрачность). */
function makeGlowSprite([r, g, b]: [number, number, number], coreAlpha: number): HTMLCanvasElement {
  const s = 64
  const c = document.createElement('canvas')
  c.width = s
  c.height = s
  const g2 = c.getContext('2d')!
  const rad = s / 2
  const grd = g2.createRadialGradient(rad, rad, 0, rad, rad, rad)
  grd.addColorStop(0, `rgba(${r},${g},${b},${coreAlpha})`)
  grd.addColorStop(0.28, `rgba(${r},${g},${b},${coreAlpha * 0.5})`)
  grd.addColorStop(1, `rgba(${r},${g},${b},0)`)
  g2.fillStyle = grd
  g2.beginPath()
  g2.arc(rad, rad, rad, 0, Math.PI * 2)
  g2.fill()
  return c
}

// Камера / перспектива (в юнитах сферы).
const CAM = 3.3 // расстояние камеры
const FOCAL = 3.3 // фокус (persp = 1 в центре сцены)
const BASE_TILT = -0.18 // лёгкий наклон вниз
const AUTO_YAW_SPEED = 0.12 // рад/сек — медленное автовращение вокруг Y

export function HeroGraph() {
  const reduced = usePrefersReducedMotion()
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    const ctx = canvas.getContext('2d')!
    if (!ctx) return // рантайм-страховка; `!` держит тип non-null внутри замыканий render/frame

    const mobile = window.matchMedia('(max-width: 640px)').matches
    const NODE_COUNT = mobile ? 54 : 96
    const K = mobile ? 2 : 3 // соседей на узел
    const EDGE_THRESH = 0.62 // макс длина ребра (юниты) — режет кашу
    const NODE_R = mobile ? 6.2 : 8.4 // базовый радиус узла (css px в центре)
    const PULSE_CAP = mobile ? 4 : 8
    const REPEL_R = mobile ? 96 : 128 // радиус влияния курсора (css px)
    const REPEL_FORCE = mobile ? 22 : 30

    // ---- Раскладка графа (детерминированная) ----
    const rand = mulberry32(0x9e3779b1)
    const CLUSTERS = mobile ? 4 : 6
    const centers: [number, number, number][] = []
    for (let i = 0; i < CLUSTERS; i++) centers.push(randDir(rand))

    const nodes: NodeT[] = []
    for (let i = 0; i < NODE_COUNT; i++) {
      const c = centers[(rand() * CLUSTERS) | 0]
      const spread = 0.5 + rand() * 0.55
      const j = randDir(rand)
      let dx = c[0] + j[0] * spread
      let dy = c[1] + j[1] * spread
      let dz = c[2] + j[2] * spread
      const len = Math.hypot(dx, dy, dz) || 1
      dx /= len
      dy /= len
      dz /= len
      const rr = 0.72 + rand() * 0.5 // толщина оболочки + немного глубины
      nodes.push({
        bx: dx * rr,
        by: dy * rr,
        bz: dz * rr,
        phase: rand() * Math.PI * 2,
        size: 0.7 + rand() * 0.75,
        hue: rand() < 0.5 ? 0 : 1,
        px: 0,
        py: 0,
        ox: 0,
        oy: 0,
        fog: 1,
        zc: CAM,
        glow: 0,
      })
    }

    // ---- Рёбра: k-NN по 3D-дистанции с порогом ----
    const edges: Edge[] = []
    const seen = new Set<number>()
    const dbuf: { d: number; j: number }[] = []
    for (let i = 0; i < NODE_COUNT; i++) {
      dbuf.length = 0
      const a = nodes[i]
      for (let j = 0; j < NODE_COUNT; j++) {
        if (j === i) continue
        const b = nodes[j]
        const d = Math.hypot(a.bx - b.bx, a.by - b.by, a.bz - b.bz)
        dbuf.push({ d, j })
      }
      dbuf.sort((p, q) => p.d - q.d)
      for (let n = 0; n < K && n < dbuf.length; n++) {
        const { d, j } = dbuf[n]
        if (d > EDGE_THRESH) break
        const key = i < j ? i * NODE_COUNT + j : j * NODE_COUNT + i
        if (seen.has(key)) continue
        seen.add(key)
        edges.push({ a: i, b: j })
      }
    }

    // ---- Цвета / спрайты (тема-aware) ----
    let pal = readPalette()
    let spriteEmber = makeGlowSprite(pal.ember, 0.95)
    let spriteGold = makeGlowSprite(pal.gold, 0.95)
    let spriteSpark = makeGlowSprite([255, 214, 176], 1)
    let composite: GlobalCompositeOperation = pal.bgDark ? 'lighter' : 'source-over'
    const rebuildSprites = () => {
      pal = readPalette()
      spriteEmber = makeGlowSprite(pal.ember, 0.95)
      spriteGold = makeGlowSprite(pal.gold, 0.95)
      spriteSpark = makeGlowSprite([255, 214, 176], 1)
      composite = pal.bgDark ? 'lighter' : 'source-over'
    }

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
      cx = W / 2
      cy = H / 2
      scaleUnit = Math.min(W, H) * 0.38
    }

    // ---- Состояние движения / указателя ----
    let autoYaw = 0.5 // приятный стартовый ракурс
    let hoverYaw = 0
    let hoverPitch = 0 // плавно доворачивается за курсором (lerp)
    let dragYaw = 0
    let dragPitch = 0 // накопленное вращение тач-драгом
    let targetYaw = 0
    let targetPitch = 0
    const pointer = { x: 0, y: 0, active: false } // css px относительно канваса; active = над графом
    let touchLast: { x: number; y: number } | null = null
    const pulses: Pulse[] = []
    let spawnTimer = 0.6

    // ---- Один полный кадр ----
    function render(dt: number, elapsed: number) {
      // 1) доворот углов
      autoYaw += AUTO_YAW_SPEED * dt
      const k = clamp(dt * 3, 0, 1)
      hoverYaw += (targetYaw - hoverYaw) * k
      hoverPitch += (targetPitch - hoverPitch) * k
      const wobble = Math.sin(elapsed * 0.5) * 0.1
      const rotY = autoYaw + hoverYaw + dragYaw
      const rotX = BASE_TILT + wobble + hoverPitch + dragPitch
      const cosY = Math.cos(rotY)
      const sinY = Math.sin(rotY)
      const cosX = Math.cos(rotX)
      const sinX = Math.sin(rotX)

      // 2) проекция + fog
      for (const n of nodes) {
        const x1 = n.bx * cosY + n.bz * sinY
        const z1 = -n.bx * sinY + n.bz * cosY
        const y1 = n.by * cosX - z1 * sinX
        const z2 = n.by * sinX + z1 * cosX
        const zc = z2 + CAM
        const persp = FOCAL / zc
        n.px = cx + x1 * persp * scaleUnit
        n.py = cy + y1 * persp * scaleUnit
        n.zc = zc
        n.fog = clamp((CAM + 1.3 - zc) / 2.6, 0.06, 1)
      }

      // 3) реакция на курсор: отталкивание + свечение (пружинят)
      const ek = clamp(dt * 8, 0, 1)
      const gk = clamp(dt * 6, 0, 1)
      for (const n of nodes) {
        let tgtGlow = 0
        let pushX = 0
        let pushY = 0
        if (pointer.active) {
          const dx = n.px - pointer.x
          const dy = n.py - pointer.y
          const dist = Math.hypot(dx, dy)
          if (dist < REPEL_R) {
            const f = 1 - dist / REPEL_R
            tgtGlow = f * 0.9
            const inv = (f * REPEL_FORCE) / (dist + 0.001)
            pushX = dx * inv
            pushY = dy * inv
          }
        }
        n.ox += (pushX - n.ox) * ek
        n.oy += (pushY - n.oy) * ek
        n.glow += (tgtGlow - n.glow) * gk
      }

      // 4) импульсы-сигналы по рёбрам
      if (edges.length) {
        spawnTimer -= dt
        if (spawnTimer <= 0 && pulses.length < PULSE_CAP) {
          pulses.push({ e: (Math.random() * edges.length) | 0, t: 0, speed: 0.55 + Math.random() * 0.6 })
          spawnTimer = 0.3 + Math.random() * 0.85
        }
        for (let i = pulses.length - 1; i >= 0; i--) {
          const p = pulses[i]
          p.t += p.speed * dt
          if (p.t >= 1) {
            // вспышка на узле-приёмнике (цепная реакция) и снятие импульса
            const nb = nodes[edges[p.e].b]
            nb.glow = Math.min(1, nb.glow + 0.55)
            pulses.splice(i, 1)
          }
        }
      }

      // ---- Отрисовка ----
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, W, H)
      ctx.globalCompositeOperation = composite

      // рёбра (полупрозрачные; ярче у ярких/близких узлов и под курсором)
      const [er, eg, eb] = pal.ember
      for (const e of edges) {
        const a = nodes[e.a]
        const b = nodes[e.b]
        const f = (a.fog + b.fog) * 0.5
        let alpha = 0.05 + 0.1 * f + 0.28 * (a.glow + b.glow)
        if (alpha < 0.02) continue
        alpha = alpha > 0.6 ? 0.6 : alpha
        ctx.strokeStyle = `rgba(${er},${eg},${eb},${alpha})`
        ctx.lineWidth = 0.6 + 0.55 * f
        ctx.beginPath()
        ctx.moveTo(a.px + a.ox, a.py + a.oy)
        ctx.lineTo(b.px + b.ox, b.py + b.oy)
        ctx.stroke()
      }

      // импульсы (искры, бегущие по ребру)
      for (const p of pulses) {
        const e = edges[p.e]
        const a = nodes[e.a]
        const b = nodes[e.b]
        const ax = a.px + a.ox
        const ay = a.py + a.oy
        const t = p.t
        const sx = ax + (b.px + b.ox - ax) * t
        const sy = ay + (b.py + b.oy - ay) * t
        const fade = Math.sin(Math.PI * t) // ярче в середине пути
        const r = (mobile ? 4.5 : 6) * (0.7 + 0.5 * fade)
        ctx.globalAlpha = 0.85 * fade + 0.15
        ctx.drawImage(spriteSpark, sx - r, sy - r, r * 2, r * 2)
      }
      ctx.globalAlpha = 1

      // узлы (сзади наперёд — для аккуратного наложения размеров)
      const order = nodes
        .map((_, i) => i)
        .sort((i, jj) => nodes[jj].zc - nodes[i].zc)
      const refPersp = FOCAL / CAM
      for (const i of order) {
        const n = nodes[i]
        const twinkle = 1 + 0.16 * Math.sin(elapsed * 1.6 + n.phase)
        const bright = clamp((0.42 + 0.58 * n.fog) * twinkle + n.glow * 0.85, 0, 1.35)
        const r = NODE_R * n.size * (FOCAL / n.zc / refPersp) * (1 + n.glow * 0.5)
        ctx.globalAlpha = clamp(bright, 0, 1)
        const sprite = n.hue === 0 ? spriteEmber : spriteGold
        ctx.drawImage(sprite, n.px + n.ox - r, n.py + n.oy - r, r * 2, r * 2)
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

    // Статичный режим: без цикла, без реакции на курсор, только перерисовка на resize/тему.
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
      targetYaw = nx * 0.5
      targetPitch = -ny * 0.32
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

    // steer-слушатель вешаем на секцию hero (движение над всем героем доворачивает граф),
    // отталкивание активно только когда курсор реально над канвасом.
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
      resize()
      if (!running) render(0, elapsed) // держим статичный кадр корректным на паузе
    })
    ro.observe(wrap)

    const mo = new MutationObserver(() => rebuildSprites())
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    start()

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
      {/* accent-radial подложку держит правая колонка Hero (чтобы не дублировать ореол). */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  )
}
