<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { createUnits } from '../engine/units'

const props = defineProps<{
  solarMass: number
  nFaller: number
  nObserver: number
  nCurrentFaller: number
  resetCounter: number
}>()

const units = computed(() => createUnits(props.solarMass))

const containerRef = ref<HTMLDivElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)

const containerWidth = ref<number>(1000)
const containerHeight = ref<number>(350)

const RS_PIXELS = 46
const HORIZON_EDGE_X = 104

const targetLogZoom = ref<number>(0)
const displayedLogZoom = ref<number>(0)
const autozoom = ref<boolean>(true)
let zoomAnimId: number | null = null
let ambientAnimId: number | null = null
let ambientPhase = 0

// Two-layer deterministic starfield with subtle color temperatures
const stars = Array.from({ length: 110 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898) * 43758.5453
  const s2 = Math.sin(i * 78.233) * 43758.5453
  const s3 = Math.sin(i * 39.425) * 43758.5453
  const s4 = Math.sin(i * 93.117) * 43758.5453
  const tintPick = s4 - Math.floor(s4)
  const color = tintPick > 0.82
    ? '191, 219, 254' // cool blue star
    : tintPick < 0.14
      ? '253, 230, 138' // warm gold star
      : '226, 232, 240' // crisp white star
  return {
    xFrac: s1 - Math.floor(s1),
    yFrac: s2 - Math.floor(s2),
    r: 0.45 + (s3 - Math.floor(s3)) * 1.15,
    alpha: 0.1 + (s3 - Math.floor(s3)) * 0.42,
    depth: 0.3 + (s4 - Math.floor(s4)) * 0.7,
    color,
  }
})

function animateLogZoom(target: number, duration = 650) {
  if (zoomAnimId !== null) {
    cancelAnimationFrame(zoomAnimId)
    zoomAnimId = null
  }

  const start = displayedLogZoom.value
  if (Math.abs(target - start) < 1e-4) {
    displayedLogZoom.value = target
    return
  }

  const startTime = performance.now()
  function step(now: number) {
    const t = Math.min(1, (now - startTime) / duration)
    const eased = 1 - Math.pow(1 - t, 3)
    displayedLogZoom.value = start + (target - start) * eased
    if (t < 1) {
      zoomAnimId = requestAnimationFrame(step)
    } else {
      displayedLogZoom.value = target
      zoomAnimId = null
    }
  }

  zoomAnimId = requestAnimationFrame(step)
}

function zoomIn() {
  targetLogZoom.value = Math.min(85, targetLogZoom.value + 1)
  animateLogZoom(targetLogZoom.value, 450)
}

function zoomOut() {
  targetLogZoom.value = Math.max(-4, targetLogZoom.value - 1)
  animateLogZoom(targetLogZoom.value, 450)
}

function resetZoom() {
  targetLogZoom.value = 0
  animateLogZoom(0, 400)
}

function computeAutoLogZoom(nCurr: number): number {
  const deltaN = nCurr - props.nFaller
  if (deltaN <= 0.35) return 0
  return Math.max(0, Math.floor(deltaN + 0.35))
}

watch(() => props.nCurrentFaller, (newN) => {
  if (!autozoom.value || !Number.isFinite(newN)) return
  const desired = computeAutoLogZoom(newN)
  if (desired !== targetLogZoom.value) {
    targetLogZoom.value = desired
    animateLogZoom(desired, 550)
  }
})

watch(() => props.resetCounter, () => {
  targetLogZoom.value = 0
  animateLogZoom(0, 350)
})

const obsBaseScreenX = computed(() => Math.max(HORIZON_EDGE_X + 260, Math.min(containerWidth.value - 90, 760)))
const baseSpanPx = computed(() => obsBaseScreenX.value - HORIZON_EDGE_X)

function getScreenX(n: number): number {
  if (!Number.isFinite(n)) return HORIZON_EDGE_X
  const logFactor = props.nObserver - n + displayedLogZoom.value
  if (logFactor < -15) return HORIZON_EDGE_X
  if (logFactor > 10) return containerWidth.value + 500
  return HORIZON_EDGE_X + baseSpanPx.value * Math.pow(10, logFactor)
}

const fallerX = computed(() => getScreenX(props.nCurrentFaller))
const observerX = computed(() => getScreenX(props.nObserver))
const observerOffscreen = computed(() => observerX.value > containerWidth.value - 24)

const PLANCK_LENGTH_M = 1.616255e-35
const LOG10_PLANCK_M = Math.log10(PLANCK_LENGTH_M)

const log10PixelsPerMeter = computed(() => {
  const rsMeters = units.value.distanceToKm(1) * 1000
  if (rsMeters <= 0) return 0
  return Math.log10(baseSpanPx.value) - Math.log10(rsMeters) + props.nObserver + displayedLogZoom.value
})

// Physical screen width (px) of a 1 Planck-length stretched horizon / quantum membrane
const log10PlanckLayerPx = computed(() => log10PixelsPerMeter.value + LOG10_PLANCK_M)
const planckLayerPx = computed(() => {
  const lp = log10PlanckLayerPx.value
  if (lp < -2) return 0
  if (lp > 6) return containerWidth.value * 4
  return Math.pow(10, lp)
})
const showMembraneLabel = computed(() => planckLayerPx.value >= 28)
const insideMembrane = computed(() => planckLayerPx.value >= containerWidth.value - HORIZON_EDGE_X)

const scaleUnits: { logMeters: number; label: string; ref: string }[] = [
  { logMeters: 16, label: '1 ly', ref: 'Light-year' },
  { logMeters: 15, label: '10¹⁵ m', ref: 'Oort Cloud scale' },
  { logMeters: 14, label: '10¹⁴ m', ref: 'Outer solar system' },
  { logMeters: 13, label: '10¹³ m', ref: 'Kuiper Belt' },
  { logMeters: 12, label: '10¹² m', ref: 'Jupiter orbit' },
  { logMeters: 11, label: '10¹¹ m', ref: 'Earth–Sun scale' },
  { logMeters: 10, label: '10⁷ km', ref: '26× Earth–Moon' },
  { logMeters: 9, label: '10⁶ km', ref: '2.6× Earth–Moon' },
  { logMeters: 8, label: '100,000 km', ref: 'Quarter way to Moon' },
  { logMeters: 7, label: '10,000 km', ref: 'Earth diameter' },
  { logMeters: 6, label: '1,000 km', ref: 'Length of France' },
  { logMeters: 5, label: '100 km', ref: 'Kármán line (edge of space)' },
  { logMeters: 4, label: '10 km', ref: 'Jet cruising altitude' },
  { logMeters: 3, label: '1 km', ref: '~10 city blocks' },
  { logMeters: 2, label: '100 m', ref: 'Football pitch' },
  { logMeters: 1, label: '10 m', ref: 'City bus length' },
  { logMeters: 0, label: '1 m', ref: 'Human stride' },
  { logMeters: -1, label: '10 cm', ref: 'Width of a palm' },
  { logMeters: -2, label: '1 cm', ref: 'Fingernail width' },
  { logMeters: -3, label: '1 mm', ref: 'Grain of sand' },
  { logMeters: -4, label: '100 μm', ref: 'Human hair' },
  { logMeters: -5, label: '10 μm', ref: 'Red blood cell' },
  { logMeters: -6, label: '1 μm', ref: 'Bacterium' },
  { logMeters: -7, label: '100 nm', ref: 'Virus particle' },
  { logMeters: -8, label: '10 nm', ref: 'Cell membrane' },
  { logMeters: -9, label: '1 nm', ref: 'Small molecule (~half DNA width)' },
  { logMeters: -10, label: '100 pm', ref: 'Hydrogen atom diameter' },
  { logMeters: -11, label: '10 pm', ref: 'Hard X-ray wavelength' },
  { logMeters: -12, label: '1 pm', ref: 'Gamma-ray wavelength' },
  { logMeters: -13, label: '100 fm', ref: '~10× atomic nucleus' },
  { logMeters: -14, label: '10 fm', ref: 'Heavy atomic nucleus' },
  { logMeters: -15, label: '1 fm', ref: 'Proton radius (~0.84 fm)' },
  { logMeters: -16, label: '100 am', ref: '~0.1× proton radius' },
  { logMeters: -17, label: '10 am', ref: '100× smaller than a proton' },
  { logMeters: -18, label: '1 am', ref: 'Weak force range (W/Z boson)' },
  { logMeters: -19, label: '100 zm', ref: 'TeV collider probe scale' },
  { logMeters: -20, label: '10 zm', ref: 'LHC resolution limit' },
  { logMeters: -21, label: '1 zm', ref: 'Beyond current colliders' },
  { logMeters: -24, label: '1 ym', ref: 'Yoctometer' },
  { logMeters: -27, label: '1 rm', ref: 'Rontometer' },
  { logMeters: -30, label: '1 qm', ref: 'Quectometer' },
  { logMeters: -33, label: '10⁻³³ m', ref: 'Approaching Planck scale' },
  { logMeters: -35, label: '1 ℓ_P', ref: 'Planck length (1.6 × 10⁻³⁵ m)' },
]

const currentScaleExp = computed(() => Math.round(Math.log10(110) - log10PixelsPerMeter.value))

const scaleRuler = computed(() => {
  const roundedExp = currentScaleExp.value
  const px = Math.pow(10, log10PixelsPerMeter.value + roundedExp)
  const clampedPx = Math.max(40, Math.min(180, px))

  const exact = scaleUnits.find(u => u.logMeters === roundedExp)
  if (exact) return { label: exact.label, pixels: clampedPx, ref: exact.ref }

  if (roundedExp < -35) {
    return {
      label: `10^${roundedExp} m`,
      pixels: clampedPx,
      ref: 'Sub-Planck regime',
    }
  }

  return {
    label: `10^${roundedExp} m`,
    pixels: clampedPx,
    ref: roundedExp > 16 ? 'Cosmological scale' : 'Subatomic scale',
  }
})

// Express the offscreen observer's distance in the CURRENT zoom scale's unit!
interface ZoomScaledDistance {
  value: string
  exp?: string
  unit: string
}

const observerDistanceInCurrentScale = computed<ZoomScaledDistance>(() => {
  const rsMeters = units.value.distanceToKm(1) * 1000
  if (rsMeters <= 0 || !Number.isFinite(props.nObserver)) {
    return { value: '∞', unit: '' }
  }

  // Distance from faller to observer in log10(meters)
  // obs - faller = rs * (10^(-nObs) - 10^(-nFaller))
  const deltaN = props.nCurrentFaller - props.nObserver
  const factor = deltaN > 12 ? 1 : Math.max(1e-12, 1 - Math.pow(10, -deltaN))
  const logDistMeters = Math.log10(rsMeters) - props.nObserver + Math.log10(factor)

  // Pick unit matching current viewport zoom scale
  const scaleExp = currentScaleExp.value
  let unitLogMeters: number
  let unitLabel: string

  if (scaleExp <= -31) {
    unitLogMeters = Math.log10(1.616255e-35)
    unitLabel = 'ℓ_P'
  } else if (scaleExp <= -28) {
    unitLogMeters = -30
    unitLabel = 'qm'
  } else if (scaleExp <= -25) {
    unitLogMeters = -27
    unitLabel = 'rm'
  } else if (scaleExp <= -22) {
    unitLogMeters = -24
    unitLabel = 'ym'
  } else if (scaleExp <= -19) {
    unitLogMeters = -21
    unitLabel = 'zm'
  } else if (scaleExp <= -16) {
    unitLogMeters = -18
    unitLabel = 'am'
  } else if (scaleExp <= -13) {
    unitLogMeters = -15
    unitLabel = 'fm'
  } else if (scaleExp <= -10) {
    unitLogMeters = -12
    unitLabel = 'pm'
  } else if (scaleExp <= -7) {
    unitLogMeters = -9
    unitLabel = 'nm'
  } else if (scaleExp <= -4) {
    unitLogMeters = -6
    unitLabel = 'μm'
  } else if (scaleExp <= -2) {
    unitLogMeters = -3
    unitLabel = 'mm'
  } else if (scaleExp <= -1) {
    unitLogMeters = -2
    unitLabel = 'cm'
  } else if (scaleExp <= 2) {
    unitLogMeters = 0
    unitLabel = 'm'
  } else if (scaleExp <= 10) {
    unitLogMeters = 3
    unitLabel = 'km'
  } else if (scaleExp <= 14) {
    unitLogMeters = Math.log10(1.496e11)
    unitLabel = 'AU'
  } else {
    unitLogMeters = Math.log10(9.461e15)
    unitLabel = 'ly'
  }

  const logInUnits = logDistMeters - unitLogMeters

  // Format cleanly: comma-separated for readable numbers up to 1e6, crisp scientific notation above
  if (logInUnits < 6) {
    const val = Math.pow(10, logInUnits)
    if (val >= 100) {
      return { value: Math.round(val).toLocaleString('en-US'), unit: unitLabel }
    }
    return { value: val.toFixed(1), unit: unitLabel }
  }

  const exp = Math.floor(logInUnits)
  const mantissa = Math.pow(10, logInUnits - exp)
  return { value: mantissa.toFixed(2), exp: String(exp), unit: unitLabel }
})

const zoomBadge = computed(() => {
  const lz = displayedLogZoom.value
  if (Math.abs(lz) < 0.01) return '1×'
  if (lz >= 0 && lz < 4) return `${Math.pow(10, lz).toFixed(lz < 1 ? 1 : 0)}×`
  if (lz < 0 && lz > -3) return `${Math.pow(10, lz).toFixed(2)}×`
  return `10^${lz.toFixed(1)}×`
})

// Relativistic redshift color interpolation for the faller as it approaches horizon
// Smoothly shifts from cool blue -> warm gold -> deep crimson as n increases
const fallerRedshiftFactor = computed(() => {
  const dn = Math.max(0, props.nCurrentFaller - props.nFaller)
  return Math.min(1, dn / 8)
})

const fallerColorRgb = computed(() => {
  const t = fallerRedshiftFactor.value
  // t=0: (96, 165, 250) blue-400
  // t=0.5: (251, 146, 60) orange-400
  // t=1: (239, 68, 68) red-500
  let r: number, g: number, b: number
  if (t < 0.5) {
    const u = t * 2
    r = Math.round(96 + (251 - 96) * u)
    g = Math.round(165 + (146 - 165) * u)
    b = Math.round(250 + (60 - 250) * u)
  } else {
    const u = (t - 0.5) * 2
    r = Math.round(251 + (239 - 251) * u)
    g = Math.round(146 + (68 - 146) * u)
    b = Math.round(60 + (68 - 60) * u)
  }
  return `${r}, ${g}, ${b}`
})

function formatDistanceFromHorizon(n: number): string {
  if (!Number.isFinite(n)) return 'at horizon'
  const rsMeters = units.value.distanceToKm(1) * 1000
  const logMeters = Math.log10(rsMeters) - n

  if (logMeters < -35) {
    const logPlancks = logMeters - Math.log10(1.616e-35)
    return `10^${logPlancks.toFixed(1)} ℓ_P`
  }

  const d = Math.pow(10, logMeters)
  if (d < 1e-18) return `${(d / 1.616e-35).toExponential(1)} ℓ_P`
  if (d < 1e-15) return `${(d * 1e18).toFixed(1)} am`
  if (d < 1e-12) return `${(d * 1e15).toFixed(1)} fm`
  if (d < 1e-9) return `${(d * 1e12).toFixed(1)} pm`
  if (d < 1e-6) return `${(d * 1e9).toFixed(1)} nm`
  if (d < 1e-3) return `${(d * 1e6).toFixed(1)} μm`
  if (d < 1) return `${(d * 1e3).toFixed(1)} mm`
  if (d < 1000) return `${d.toFixed(1)} m`
  if (d < 1e6) return `${(d / 1000).toFixed(1)} km`
  const AU = 1.496e11
  if (d < AU * 1000) return `${(d / AU).toFixed(2)} AU`
  return `${d.toExponential(1)} m`
}

function drawScene() {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const w = containerWidth.value
  const h = containerHeight.value
  const dpr = window.devicePixelRatio || 1

  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
  }

  ctx.save()
  ctx.scale(dpr, dpr)

  const centerY = h / 2

  // 1. Deep cosmic space backdrop with subtle warm gravitational nebula near horizon
  const bgGrad = ctx.createRadialGradient(HORIZON_EDGE_X, centerY, 10, HORIZON_EDGE_X + w * 0.35, centerY, w * 0.95)
  bgGrad.addColorStop(0, '#100c14')
  bgGrad.addColorStop(0.28, '#090b16')
  bgGrad.addColorStop(1, '#05060c')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, w, h)

  // 2. Parallax Starfield (shifts subtly with logZoom to convey depth)
  const zoomShift = displayedLogZoom.value * 22
  for (const s of stars) {
    const rawX = (s.xFrac * (w - HORIZON_EDGE_X) + zoomShift * s.depth) % (w - HORIZON_EDGE_X)
    const sx = HORIZON_EDGE_X + (rawX < 0 ? rawX + (w - HORIZON_EDGE_X) : rawX)
    const sy = s.yFrac * h
    const twinkle = 0.85 + 0.15 * Math.sin(ambientPhase * 1.4 + s.xFrac * 25)
    ctx.fillStyle = `rgba(${s.color}, ${(s.alpha * twinkle).toFixed(3)})`
    ctx.beginPath()
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2)
    ctx.fill()
  }

  // 3. Subtle spacetime curvature / logarithmic scale ripples sweeping from horizon
  const fracZoom = displayedLogZoom.value - Math.floor(displayedLogZoom.value)
  ctx.save()
  for (let k = -1; k <= 3; k++) {
    const span = baseSpanPx.value * Math.pow(10, fracZoom - k)
    if (span < 12 || span > w * 1.8) continue
    const x = HORIZON_EDGE_X + span
    if (x > w + 20) continue
    const alpha = Math.max(0, Math.min(0.08, 0.08 * (1 - Math.abs(span / (w * 0.6) - 0.35))))
    ctx.strokeStyle = `rgba(148, 163, 184, ${alpha.toFixed(3)})`
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, h)
    ctx.stroke()
  }
  ctx.restore()

  // 4. Subtle warped spacetime coordinate curves around the black hole (visible at moderate zoom)
  const zoomFactor = displayedLogZoom.value > 5 ? 1e6 : Math.pow(10, displayedLogZoom.value)
  const radius = RS_PIXELS * zoomFactor
  const centerX = HORIZON_EDGE_X - radius

  if (displayedLogZoom.value < 2.2) {
    const gridFade = Math.max(0, 1 - displayedLogZoom.value / 2.2)
    ctx.save()
    ctx.strokeStyle = `rgba(96, 165, 250, ${(0.06 * gridFade).toFixed(3)})`
    ctx.lineWidth = 1
    for (let mult = 2; mult <= 7; mult++) {
      const gr = radius * mult
      if (gr > w * 2) break
      ctx.beginPath()
      ctx.arc(centerX, centerY, gr, -Math.PI * 0.45, Math.PI * 0.45)
      ctx.stroke()
    }
    ctx.restore()
  }

  // 5. Quiet radial infall trajectory axis
  const axisGrad = ctx.createLinearGradient(HORIZON_EDGE_X, centerY, w, centerY)
  axisGrad.addColorStop(0, `rgba(${fallerColorRgb.value}, 0.28)`)
  axisGrad.addColorStop(0.5, 'rgba(148, 163, 184, 0.09)')
  axisGrad.addColorStop(1, 'rgba(148, 163, 184, 0.02)')
  ctx.strokeStyle = axisGrad
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(HORIZON_EDGE_X, centerY)
  ctx.lineTo(w, centerY)
  ctx.stroke()

  // 6. Black Hole + Continuous Relativistic Accretion Halo + Photon Ring (no boolean pop!)
  const breathe = 0.94 + 0.06 * Math.sin(ambientPhase)

  // Helper: smoothstep from 1 -> 0 over [edge0, edge1]
  const smoothFadeOut = (val: number, edge0: number, edge1: number) => {
    if (val <= edge0) return 1
    if (val >= edge1) return 0
    const t = (val - edge0) / (edge1 - edge0)
    return 1 - t * t * (3 - 2 * t)
  }

  // Wide outer gravitational-lens corona: fades smoothly by zoom level (no radius cutoff!)
  const coronaFade = smoothFadeOut(displayedLogZoom.value, 0.8, 3.6)
  if (coronaFade > 0.002 && displayedLogZoom.value < 4.2) {
    const coronaOuter = radius * 4.4
    const coronaGrad = ctx.createRadialGradient(centerX, centerY, radius * 0.96, centerX, centerY, coronaOuter)
    coronaGrad.addColorStop(0, `rgba(255, 245, 220, ${(0.85 * breathe * coronaFade).toFixed(4)})`)
    coronaGrad.addColorStop(0.035, `rgba(251, 191, 36, ${(0.62 * breathe * coronaFade).toFixed(4)})`)
    coronaGrad.addColorStop(0.12, `rgba(234, 88, 12, ${(0.3 * breathe * coronaFade).toFixed(4)})`)
    coronaGrad.addColorStop(0.34, `rgba(154, 52, 18, ${(0.1 * breathe * coronaFade).toFixed(4)})`)
    coronaGrad.addColorStop(0.7, `rgba(67, 20, 7, ${(0.025 * coronaFade).toFixed(4)})`)
    coronaGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')

    ctx.fillStyle = coronaGrad
    ctx.fillRect(0, 0, w, h)
  }

  // Subtle tilted relativistic accretion disk ellipse: smoothstep fade from 1x -> ~150x
  const diskFade = smoothFadeOut(displayedLogZoom.value, 0.1, 2.2)
  if (diskFade > 0.002 && displayedLogZoom.value < 4.2) {
    ctx.save()
    ctx.translate(centerX, centerY)
    ctx.rotate(-0.18)
    ctx.scale(1, 0.24)
    const diskGrad = ctx.createRadialGradient(0, 0, radius * 1.15, 0, 0, radius * 3.6)
    diskGrad.addColorStop(0, 'rgba(255, 237, 213, 0)')
    diskGrad.addColorStop(0.15, `rgba(254, 215, 170, ${(0.45 * diskFade * breathe).toFixed(4)})`)
    diskGrad.addColorStop(0.42, `rgba(251, 146, 60, ${(0.22 * diskFade * breathe).toFixed(4)})`)
    diskGrad.addColorStop(1, 'rgba(154, 52, 18, 0)')
    ctx.fillStyle = diskGrad
    ctx.beginPath()
    ctx.arc(0, 0, radius * 3.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // Event horizon interior & crisp golden photon rim
  if (displayedLogZoom.value >= 4.2) {
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, HORIZON_EDGE_X, h)

    ctx.save()
    ctx.shadowColor = 'rgba(251, 191, 36, 0.7)'
    ctx.shadowBlur = 10
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.75)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(HORIZON_EDGE_X, 0)
    ctx.lineTo(HORIZON_EDGE_X, h)
    ctx.stroke()
    ctx.restore()
  } else {
    ctx.fillStyle = '#000000'
    ctx.beginPath()
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2)
    ctx.fill()

    ctx.save()
    ctx.shadowColor = 'rgba(251, 191, 36, 0.7)'
    ctx.shadowBlur = 10
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.75)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  // 6b. Zoomable Planck-Scale Stretched Horizon / Quantum Plasma Layer (thickness = 1 ℓ_P)
  const pWidth = planckLayerPx.value
  if (pWidth >= 0.4) {
    const visibleWidth = Math.min(pWidth, w - HORIZON_EDGE_X)
    const intensity = Math.min(1, pWidth / 12)

    // Layered relativistic plasma gradient (grows physically with zoom!)
    const plasmaGrad = ctx.createLinearGradient(HORIZON_EDGE_X, 0, HORIZON_EDGE_X + visibleWidth, 0)
    plasmaGrad.addColorStop(0, `rgba(254, 215, 170, ${(0.34 * intensity * breathe).toFixed(3)})`)
    plasmaGrad.addColorStop(0.28, `rgba(251, 113, 133, ${(0.24 * intensity * breathe).toFixed(3)})`)
    plasmaGrad.addColorStop(0.72, `rgba(192, 132, 252, ${(0.16 * intensity * breathe).toFixed(3)})`)
    plasmaGrad.addColorStop(1, `rgba(168, 85, 247, ${(0.05 * intensity).toFixed(3)})`)
    ctx.fillStyle = plasmaGrad
    ctx.fillRect(HORIZON_EDGE_X, 0, visibleWidth, h)

    // Animated quantum-foam / plasma filaments inside the zoomable membrane
    if (visibleWidth >= 8) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(HORIZON_EDGE_X, 0, visibleWidth, h)
      ctx.clip()

      const numBands = 7
      for (let i = 0; i < numBands; i++) {
        const yBase = ((i + 0.5) / numBands) * h
        ctx.strokeStyle = i % 2 === 0
          ? `rgba(251, 146, 60, ${(0.14 * intensity).toFixed(3)})`
          : `rgba(216, 180, 254, ${(0.12 * intensity).toFixed(3)})`
        ctx.lineWidth = 1.2
        ctx.beginPath()
        for (let x = 0; x <= visibleWidth; x += Math.max(8, visibleWidth / 28)) {
          const wave = Math.sin(x * 0.035 + ambientPhase * (1.2 + i * 0.25) + i * 1.7) * 14
          const px = HORIZON_EDGE_X + x
          const py = yBase + wave
          if (x === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.stroke()
      }
      ctx.restore()
    }

    // Outer edge of the 1 ℓ_P stretched horizon (when still visible inside viewport)
    if (pWidth < w - HORIZON_EDGE_X) {
      const edgeX = HORIZON_EDGE_X + pWidth
      ctx.save()
      ctx.setLineDash([4, 4])
      ctx.strokeStyle = `rgba(216, 180, 254, ${(0.45 * intensity).toFixed(3)})`
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(edgeX, 0)
      ctx.lineTo(edgeX, h)
      ctx.stroke()
      ctx.restore()
    }
  }

  // 7. Faller relativistic wake & redshifted aura directly on canvas
  const fx = Math.max(HORIZON_EDGE_X + 3, Math.min(fallerX.value, w - 20))
  const rgb = fallerColorRgb.value
  const wakeLength = Math.min(90, Math.max(18, (fx - HORIZON_EDGE_X) * 0.35))

  if (props.nCurrentFaller > props.nFaller + 0.005) {
    const wakeGrad = ctx.createLinearGradient(fx, centerY, fx + wakeLength, centerY)
    wakeGrad.addColorStop(0, `rgba(${rgb}, 0.55)`)
    wakeGrad.addColorStop(1, `rgba(${rgb}, 0)`)
    ctx.strokeStyle = wakeGrad
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(fx, centerY)
    ctx.lineTo(fx + wakeLength, centerY)
    ctx.stroke()
  }

  // Soft tidal-stretched halo around faller
  ctx.save()
  ctx.translate(fx, centerY)
  const stretch = 1 + fallerRedshiftFactor.value * 0.55
  ctx.scale(stretch, 1 / Math.sqrt(stretch))
  const auraGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 20)
  auraGrad.addColorStop(0, `rgba(${rgb}, 0.65)`)
  auraGrad.addColorStop(0.45, `rgba(${rgb}, 0.2)`)
  auraGrad.addColorStop(1, `rgba(${rgb}, 0)`)
  ctx.fillStyle = auraGrad
  ctx.beginPath()
  ctx.arc(0, 0, 20, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  ctx.restore()
}

// Gentle low-cost ambient animation for star twinkle & accretion corona breath
function ambientLoop() {
  ambientPhase += 0.02
  drawScene()
  ambientAnimId = requestAnimationFrame(ambientLoop)
}

watch([displayedLogZoom, containerWidth, containerHeight, () => props.nCurrentFaller], () => {
  drawScene()
})

let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  if (containerRef.value) {
    containerWidth.value = containerRef.value.clientWidth || 1000
    containerHeight.value = containerRef.value.clientHeight || 350
    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        containerWidth.value = Math.max(320, Math.round(entry.contentRect.width))
        containerHeight.value = Math.max(220, Math.round(entry.contentRect.height))
      }
    })
    resizeObserver.observe(containerRef.value)
  }
  ambientAnimId = requestAnimationFrame(ambientLoop)
})

onUnmounted(() => {
  if (zoomAnimId !== null) cancelAnimationFrame(zoomAnimId)
  if (ambientAnimId !== null) cancelAnimationFrame(ambientAnimId)
  if (resizeObserver) resizeObserver.disconnect()
})
</script>

<template>
  <div ref="containerRef" class="w-full h-full relative overflow-hidden select-none bg-[#05060c]">
    <canvas ref="canvasRef" class="absolute inset-0 w-full h-full pointer-events-none" />

    <!-- Minimal Scale Ruler (top-left) -->
    <div class="absolute top-4 left-6 flex flex-col items-start z-20 pointer-events-none">
      <div class="flex items-center gap-2">
        <div class="flex items-center">
          <div class="w-px h-1.5 bg-white/40"></div>
          <div class="h-px bg-white/40" :style="{ width: `${scaleRuler.pixels}px` }"></div>
          <div class="w-px h-1.5 bg-white/40"></div>
        </div>
        <span class="text-[11px] text-gray-300 font-mono">{{ scaleRuler.label }}</span>
      </div>
      <span class="text-[11px] text-gray-500 mt-0.5">{{ scaleRuler.ref }}</span>
    </div>

    <!-- Faller Distance Indicator -->
    <div
      v-if="fallerX > HORIZON_EDGE_X + 12"
      class="absolute top-1/2 -translate-y-[24px] border-b border-dashed pointer-events-none z-10 flex justify-center"
      :style="{
        left: `${HORIZON_EDGE_X}px`,
        width: `${Math.min(fallerX - HORIZON_EDGE_X, containerWidth - HORIZON_EDGE_X - 24)}px`,
        borderColor: `rgba(${fallerColorRgb}, 0.35)`
      }"
    >
      <span class="text-[11px] font-mono text-gray-200 -translate-y-2 px-1.5 py-0.5 rounded bg-[#07080f]/85 whitespace-nowrap">
        {{ formatDistanceFromHorizon(nCurrentFaller) }}
      </span>
    </div>

    <!-- Faller Marker (redshifts as it approaches the horizon) -->
    <div
      class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 pointer-events-none"
      :style="{ left: `${Math.max(HORIZON_EDGE_X + 3, Math.min(fallerX, containerWidth - 20))}px` }"
    >
      <div
        class="w-3 h-3 rounded-full ring-1 ring-white/50"
        :style="{
          backgroundColor: `rgb(${fallerColorRgb})`,
          boxShadow: `0 0 14px rgba(${fallerColorRgb}, 0.9)`
        }"
      ></div>
    </div>

    <!-- Faller Label (clamped to stay strictly outside the horizon, high contrast) -->
    <span
      class="absolute top-1/2 translate-y-3.5 z-20 text-[11px] font-medium text-gray-100 bg-[#07080f]/85 px-1.5 py-0.5 rounded whitespace-nowrap pointer-events-none"
      :style="{ left: `${Math.max(HORIZON_EDGE_X + 10, Math.min(fallerX - 16, containerWidth - 52))}px` }"
    >
      Faller
    </span>

    <!-- Observer Marker (on-screen) -->
    <div
      v-if="isFinite(nObserver) && !observerOffscreen"
      class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 pointer-events-none"
      :style="{ left: `${observerX}px` }"
    >
      <div class="w-3 h-3 rounded-full bg-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.75)]"></div>
      <span class="absolute top-full mt-2.5 left-1/2 -translate-x-1/2 text-[11px] text-amber-300/80 whitespace-nowrap">Observer</span>
    </div>

    <!-- Offscreen Observer Arrow (expressed in current zoom scale units!) -->
    <div
      v-if="isFinite(nObserver) && observerOffscreen"
      class="absolute top-1/2 -translate-y-1/2 right-4 z-20 flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#0a0c15]/80 border border-amber-400/20 backdrop-blur-sm pointer-events-none"
    >
      <div class="flex flex-col items-end leading-tight">
        <span class="text-[10px] uppercase tracking-wider text-amber-300/60">Observer</span>
        <span class="text-xs font-mono text-amber-300 tabular-nums whitespace-nowrap">
          <template v-if="observerDistanceInCurrentScale.exp !== undefined">
            {{ observerDistanceInCurrentScale.value }} × 10<sup class="text-[0.72em]">{{ observerDistanceInCurrentScale.exp }}</sup> {{ observerDistanceInCurrentScale.unit }}
          </template>
          <template v-else>
            {{ observerDistanceInCurrentScale.value }} {{ observerDistanceInCurrentScale.unit }}
          </template>
          <span class="text-amber-300/60 ml-0.5">away</span>
        </span>
      </div>
      <svg class="w-3.5 h-3.5 text-amber-300/90 flex-none" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-6-6l6 6-6 6" />
      </svg>
    </div>

    <!-- Planck-Scale Stretched Horizon / Quantum Plasma Label (bottom-left, appears as layer zooms in) -->
    <div
      v-if="showMembraneLabel"
      class="absolute bottom-4 z-20 flex flex-col items-start pointer-events-none"
      :style="{ left: `${HORIZON_EDGE_X + 12}px` }"
    >
      <span class="text-[11px] font-medium text-purple-200/95 bg-[#07080f]/80 px-2 py-0.5 rounded border border-purple-400/25 whitespace-nowrap">
        {{ insideMembrane ? 'Inside Stretched Horizon (< 1 ℓ_P)' : 'Stretched Horizon (≈ 1 ℓ_P)' }}
      </span>
      <span class="text-[10px] text-purple-300/65 mt-0.5 px-0.5 whitespace-nowrap">
        Quantum / string-theory firewall &amp; membrane regime
      </span>
    </div>

    <!-- Quiet Zoom Bar (bottom-right) -->
    <div class="absolute bottom-4 right-5 z-20 flex items-center gap-2.5 text-xs">
      <label class="flex items-center gap-1.5 cursor-pointer select-none text-gray-500 hover:text-gray-300 transition-colors">
        <input type="checkbox" v-model="autozoom" class="w-3 h-3 rounded accent-blue-500 cursor-pointer" />
        <span class="text-[11px]">Auto</span>
      </label>
      <span class="text-[11px] text-gray-400 font-mono tabular-nums min-w-[40px] text-right">{{ zoomBadge }}</span>
      <div class="flex items-center bg-white/[0.04] rounded-lg overflow-hidden border border-white/[0.07]">
        <button
          type="button"
          @click="zoomOut"
          title="Zoom out 10×"
          class="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
        >−</button>
        <button
          type="button"
          @click="resetZoom"
          title="Reset zoom to 1×"
          class="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
        >⟲</button>
        <button
          type="button"
          @click="zoomIn"
          title="Zoom in 10×"
          class="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
        >+</button>
      </div>
    </div>
  </div>
</template>
