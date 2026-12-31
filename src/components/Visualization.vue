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

// Container & Canvas refs
const containerRef = ref<HTMLDivElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)

const containerWidth = ref<number>(1000)
const containerHeight = ref<number>(340)

// Schwarzschild radius in pixels at 1x zoom
const RS_PIXELS = 44
const HORIZON_EDGE_X = 96

// Logarithmic zoom state: zoom = 10^logZoom (smooth across 80+ orders of magnitude!)
const targetLogZoom = ref<number>(0)
const displayedLogZoom = ref<number>(0)
const autozoom = ref<boolean>(true)
let zoomAnimId: number | null = null

// Photon ping animation (Observer -> Faller -> Observer) to demonstrate ongoing causal contact
interface PhotonPing {
  id: number
  phase: 'inward' | 'outward'
  progress: number // 0 -> 1
  startTime: number
}
const activePing = ref<PhotonPing | null>(null)
const lastPingMessage = ref<string>('')
let pingAnimId: number | null = null
let nextPingId = 1

function sendLightSignal() {
  if (pingAnimId !== null) cancelAnimationFrame(pingAnimId)
  const ping: PhotonPing = {
    id: nextPingId++,
    phase: 'inward',
    progress: 0,
    startTime: performance.now(),
  }
  activePing.value = ping
  lastPingMessage.value = 'Signal traveling inward toward faller…'

  const inwardDuration = 750
  const outwardDuration = 750

  function animatePing(now: number) {
    if (!activePing.value || activePing.value.id !== ping.id) return
    const elapsed = now - activePing.value.startTime

    if (activePing.value.phase === 'inward') {
      const p = Math.min(1, elapsed / inwardDuration)
      activePing.value = { ...activePing.value, progress: p }
      if (p >= 1) {
        activePing.value = {
          ...activePing.value,
          phase: 'outward',
          progress: 0,
          startTime: now,
        }
        lastPingMessage.value = 'Reflected off faller — returning to observer…'
      }
      drawScene()
      pingAnimId = requestAnimationFrame(animatePing)
    } else {
      const p = Math.min(1, elapsed / outwardDuration)
      activePing.value = { ...activePing.value, progress: p }
      drawScene()
      if (p < 1) {
        pingAnimId = requestAnimationFrame(animatePing)
      } else {
        activePing.value = null
        pingAnimId = null
        lastPingMessage.value = 'Echo received! Faller is still outside the horizon.'
        drawScene()
      }
    }
  }

  pingAnimId = requestAnimationFrame(animatePing)
}

// Deterministic background starfield
const stars = Array.from({ length: 75 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898) * 43758.5453
  const s2 = Math.sin(i * 78.233) * 43758.5453
  const s3 = Math.sin(i * 39.425) * 43758.5453
  return {
    xFrac: s1 - Math.floor(s1),
    yFrac: s2 - Math.floor(s2),
    r: 0.5 + (s3 - Math.floor(s3)) * 1.1,
    alpha: 0.12 + (s3 - Math.floor(s3)) * 0.35,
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
    // Smooth ease-out cubic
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

// Compute ideal logZoom so the faller stays comfortably visible in the viewport
function computeAutoLogZoom(nCurr: number): number {
  const deltaN = nCurr - props.nFaller
  if (deltaN <= 0.35) return 0
  // Keep faller around 15–65% of the viewport width as n increases
  return Math.max(0, Math.floor(deltaN + 0.35))
}

// Autozoom tracks faller in BOTH directions (zooms in as it falls, zooms out when scrubbing back)
watch(() => props.nCurrentFaller, (newN) => {
  if (!autozoom.value || !Number.isFinite(newN)) return
  const desired = computeAutoLogZoom(newN)
  if (desired !== targetLogZoom.value) {
    targetLogZoom.value = desired
    animateLogZoom(desired, 550)
  }
})

// Reset zoom & clear photon pings on full simulation reset
watch(() => props.resetCounter, () => {
  if (pingAnimId !== null) {
    cancelAnimationFrame(pingAnimId)
    pingAnimId = null
  }
  activePing.value = null
  lastPingMessage.value = ''
  targetLogZoom.value = 0
  animateLogZoom(0, 350)
})

// Log-space math to avoid underflow/overflow at extreme n (up to n = 100+)
// distance(n) = rs_m * 10^(-n)
// baseScale = (obsScreenX - HORIZON_EDGE_X) / (rs_m * 10^(-nObserver))
// pixels(n) = (obsScreenX - HORIZON_EDGE_X) * 10^(nObserver - n + displayedLogZoom)
const obsBaseScreenX = computed(() => Math.max(HORIZON_EDGE_X + 260, Math.min(containerWidth.value - 110, 760)))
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

// log10(pixels per meter) for the scale ruler
const log10PixelsPerMeter = computed(() => {
  const rsMeters = units.value.distanceToKm(1) * 1000
  if (rsMeters <= 0) return 0
  return Math.log10(baseSpanPx.value) - Math.log10(rsMeters) + props.nObserver + displayedLogZoom.value
})

// Clean, non-duplicate physical scale reference table (exact powers of 10 + Planck length)
const scaleUnits: { logMeters: number; label: string; ref: string }[] = [
  { logMeters: 16, label: '1 ly', ref: 'Light-year (~9.46 × 10¹⁵ m)' },
  { logMeters: 15, label: '10¹⁵ m', ref: '~0.1 light-year (Oort Cloud)' },
  { logMeters: 14, label: '10¹⁴ m', ref: '~670 AU (outer solar system)' },
  { logMeters: 13, label: '10¹³ m', ref: '~67 AU (Kuiper Belt)' },
  { logMeters: 12, label: '10¹² m', ref: '~6.7 AU (Jupiter orbit)' },
  { logMeters: 11, label: '10¹¹ m', ref: '~0.67 AU (Earth–Sun scale)' },
  { logMeters: 10, label: '10⁷ km', ref: '26× Earth–Moon distance' },
  { logMeters: 9, label: '10⁶ km', ref: '2.6× Earth–Moon distance' },
  { logMeters: 8, label: '100,000 km', ref: 'Quarter way to the Moon' },
  { logMeters: 7, label: '10,000 km', ref: 'Earth diameter (~12,742 km)' },
  { logMeters: 6, label: '1,000 km', ref: 'Length of France / Germany' },
  { logMeters: 5, label: '100 km', ref: '1 hour highway drive' },
  { logMeters: 4, label: '10 km', ref: 'Cruising altitude of a jet' },
  { logMeters: 3, label: '1 km', ref: '3–4 city blocks' },
  { logMeters: 2, label: '100 m', ref: 'Football pitch length' },
  { logMeters: 1, label: '10 m', ref: 'City bus length' },
  { logMeters: 0, label: '1 m', ref: 'Human stride' },
  { logMeters: -1, label: '10 cm', ref: 'Width of a palm' },
  { logMeters: -2, label: '1 cm', ref: 'Fingernail width' },
  { logMeters: -3, label: '1 mm', ref: 'Grain of sand' },
  { logMeters: -4, label: '100 μm', ref: 'Human hair thickness' },
  { logMeters: -5, label: '10 μm', ref: 'Red blood cell' },
  { logMeters: -6, label: '1 μm', ref: 'Bacterium (E. coli)' },
  { logMeters: -7, label: '100 nm', ref: 'Virus particle' },
  { logMeters: -8, label: '10 nm', ref: 'Cell membrane thickness' },
  { logMeters: -9, label: '1 nm', ref: 'DNA helix diameter' },
  { logMeters: -10, label: '100 pm', ref: 'Carbon atom diameter' },
  { logMeters: -11, label: '10 pm', ref: 'X-ray wavelength' },
  { logMeters: -12, label: '1 pm', ref: 'Gamma-ray wavelength' },
  { logMeters: -13, label: '100 fm', ref: '10× atomic nucleus' },
  { logMeters: -14, label: '10 fm', ref: 'Heavy atomic nucleus' },
  { logMeters: -15, label: '1 fm', ref: 'Proton radius (~0.84 fm)' },
  { logMeters: -16, label: '100 am', ref: 'Sub-proton quark scale' },
  { logMeters: -17, label: '10 am', ref: 'Weak force range' },
  { logMeters: -18, label: '1 am', ref: 'Upper limit on electron size' },
  { logMeters: -19, label: '100 zm', ref: 'LHC collision resolution' },
  { logMeters: -20, label: '10 zm', ref: 'Deep subatomic regime' },
  { logMeters: -21, label: '1 zm', ref: 'Neutrino interaction scale' },
  { logMeters: -24, label: '1 ym', ref: 'Smallest named SI prefix (yocto)' },
  { logMeters: -27, label: '1 rm', ref: 'Rontometer scale' },
  { logMeters: -30, label: '1 qm', ref: 'Quectometer (approaching Planck)' },
  { logMeters: -33, label: '10⁻³³ m', ref: 'Spacetime foam regime' },
  { logMeters: -35, label: '1 ℓ_P', ref: 'Planck length (~1.6 × 10⁻³⁵ m)' },
]

const scaleRuler = computed(() => {
  // We want a bar between 55px and 190px (ideal ~110px)
  // pixels = 10^(log10PixelsPerMeter + logMeters)
  const idealLogMeters = Math.log10(110) - log10PixelsPerMeter.value
  const roundedExp = Math.round(idealLogMeters)
  const px = Math.pow(10, log10PixelsPerMeter.value + roundedExp)
  const clampedPx = Math.max(40, Math.min(200, px))

  // Find closest reference entry
  const exact = scaleUnits.find(u => u.logMeters === roundedExp)
  if (exact) {
    return { label: exact.label, pixels: clampedPx, ref: exact.ref }
  }

  if (roundedExp < -35) {
    const subPlanck = roundedExp + 35
    return {
      label: `10^${roundedExp} m`,
      pixels: clampedPx,
      ref: `10^${subPlanck} Planck lengths (sub-Planck regime)`,
    }
  }

  return {
    label: `10^${roundedExp} m`,
    pixels: clampedPx,
    ref: roundedExp > 16 ? 'Interstellar / cosmological scale' : 'Extreme subatomic scale',
  }
})

// Format zoom badge cleanly across 80+ orders of magnitude
const zoomBadge = computed(() => {
  const lz = displayedLogZoom.value
  if (Math.abs(lz) < 0.01) return '1×'
  if (lz >= 0 && lz < 4) return `${Math.pow(10, lz).toFixed(lz < 1 ? 1 : 0)}×`
  if (lz < 0 && lz > -3) return `${Math.pow(10, lz).toFixed(2)}×`
  return `10^${lz.toFixed(1)}×`
})

// Format distance from horizon for marker labels (handles down to sub-Planck!)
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

// Render the HiDPI cosmic canvas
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

  // Deep cosmic background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, w, 0)
  bgGrad.addColorStop(0, '#05060c')
  bgGrad.addColorStop(0.25, '#0b0e1c')
  bgGrad.addColorStop(1, '#090b16')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, w, h)

  // Subtle starfield (to the right of horizon)
  for (const s of stars) {
    const sx = HORIZON_EDGE_X + s.xFrac * (w - HORIZON_EDGE_X)
    const sy = s.yFrac * h
    ctx.fillStyle = `rgba(226, 232, 240, ${s.alpha})`
    ctx.beginPath()
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2)
    ctx.fill()
  }

  const centerY = h / 2

  // Subtle radial axis line
  const axisGrad = ctx.createLinearGradient(HORIZON_EDGE_X, centerY, w, centerY)
  axisGrad.addColorStop(0, 'rgba(96, 165, 250, 0.25)')
  axisGrad.addColorStop(0.5, 'rgba(148, 163, 184, 0.12)')
  axisGrad.addColorStop(1, 'rgba(148, 163, 184, 0.03)')
  ctx.strokeStyle = axisGrad
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(HORIZON_EDGE_X, centerY)
  ctx.lineTo(w, centerY)
  ctx.stroke()

  // Black hole geometry
  const zoomFactor = displayedLogZoom.value > 5 ? 1e6 : Math.pow(10, displayedLogZoom.value)
  const radius = RS_PIXELS * zoomFactor
  const centerX = HORIZON_EDGE_X - radius

  if (displayedLogZoom.value >= 4.5) {
    // At extreme zoom, event horizon is an imperceptibly flat wall
    // Warm relativistic horizon glow
    const edgeGlow = ctx.createLinearGradient(HORIZON_EDGE_X - 4, 0, HORIZON_EDGE_X + 28, 0)
    edgeGlow.addColorStop(0, 'rgba(251, 146, 60, 0.45)')
    edgeGlow.addColorStop(0.3, 'rgba(251, 191, 36, 0.14)')
    edgeGlow.addColorStop(1, 'rgba(251, 191, 36, 0)')
    ctx.fillStyle = edgeGlow
    ctx.fillRect(HORIZON_EDGE_X, 0, 28, h)

    // Black hole interior
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, HORIZON_EDGE_X, h)

    // Crisp horizon boundary line
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(HORIZON_EDGE_X, 0)
    ctx.lineTo(HORIZON_EDGE_X, h)
    ctx.stroke()
  } else {
    // Glowing accretion halo & photon sphere around the black hole
    const diskOuter = radius * 3.4
    if (diskOuter < w * 6) {
      const diskGrad = ctx.createRadialGradient(centerX, centerY, radius * 0.98, centerX, centerY, diskOuter)
      diskGrad.addColorStop(0, 'rgba(255, 235, 190, 0.7)')
      diskGrad.addColorStop(0.06, 'rgba(251, 166, 60, 0.5)')
      diskGrad.addColorStop(0.22, 'rgba(234, 88, 12, 0.24)')
      diskGrad.addColorStop(0.55, 'rgba(154, 52, 18, 0.08)')
      diskGrad.addColorStop(1, 'rgba(154, 52, 18, 0)')

      ctx.fillStyle = diskGrad
      ctx.beginPath()
      ctx.arc(centerX, centerY, diskOuter, 0, Math.PI * 2)
      ctx.fill()

      // Photon sphere subtle dashed ring at 1.5 rs
      const photonSphereR = radius * 1.5
      if (photonSphereR < w * 3) {
        ctx.save()
        ctx.setLineDash([3, 5])
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.22)'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.arc(centerX, centerY, photonSphereR, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      }
    }

    // Black hole shadow interior
    ctx.fillStyle = '#000000'
    ctx.beginPath()
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2)
    ctx.fill()

    // Event horizon rim
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Draw active photon signal pulse if present
  if (activePing.value) {
    const startX = Math.min(observerX.value, w - 16)
    const targetX = Math.max(HORIZON_EDGE_X + 2, Math.min(fallerX.value, w - 20))
    const p = activePing.value.progress
    const px = activePing.value.phase === 'inward'
      ? startX + (targetX - startX) * p
      : targetX + (startX - targetX) * p

    // Photon trail
    const trailLen = 36
    const dir = activePing.value.phase === 'inward' ? 1 : -1
    const trailGrad = ctx.createLinearGradient(px, centerY, px + dir * trailLen, centerY)
    trailGrad.addColorStop(0, 'rgba(34, 211, 238, 0.95)')
    trailGrad.addColorStop(1, 'rgba(34, 211, 238, 0)')

    ctx.strokeStyle = trailGrad
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(px, centerY)
    ctx.lineTo(px + dir * trailLen, centerY)
    ctx.stroke()

    // Photon core glow
    const glow = ctx.createRadialGradient(px, centerY, 0, px, centerY, 12)
    glow.addColorStop(0, 'rgba(207, 250, 254, 1)')
    glow.addColorStop(0.4, 'rgba(34, 211, 238, 0.6)')
    glow.addColorStop(1, 'rgba(34, 211, 238, 0)')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(px, centerY, 12, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.restore()
}

// Redraw whenever zoom, dimensions, or positions change
watch([displayedLogZoom, containerWidth, containerHeight, () => props.nCurrentFaller], () => {
  drawScene()
})

let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  if (containerRef.value) {
    containerWidth.value = containerRef.value.clientWidth || 1000
    containerHeight.value = containerRef.value.clientHeight || 340
    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        containerWidth.value = Math.max(320, Math.round(entry.contentRect.width))
        containerHeight.value = Math.max(220, Math.round(entry.contentRect.height))
      }
    })
    resizeObserver.observe(containerRef.value)
  }
  drawScene()
})

onUnmounted(() => {
  if (zoomAnimId !== null) cancelAnimationFrame(zoomAnimId)
  if (pingAnimId !== null) cancelAnimationFrame(pingAnimId)
  if (resizeObserver) resizeObserver.disconnect()
})
</script>

<template>
  <div ref="containerRef" class="w-full h-full relative overflow-hidden select-none bg-[#07080f]">
    <!-- HiDPI Black Hole & Starfield Canvas -->
    <canvas
      ref="canvasRef"
      class="absolute inset-0 w-full h-full pointer-events-none"
    />

    <!-- Horizon Vertical Label -->
    <div
      class="absolute top-3 -translate-x-1/2 pointer-events-none z-10"
      :style="{ left: `${HORIZON_EDGE_X}px` }"
    >
      <span class="text-[10px] font-mono uppercase tracking-widest text-amber-300/60 bg-[#07080f]/75 px-1.5 py-0.5 rounded border border-amber-400/20">
        Horizon rₛ
      </span>
    </div>

    <!-- Top-Left Scale Ruler -->
    <div class="absolute top-4 left-[155px] flex flex-col items-start z-20 pointer-events-none">
      <div class="flex items-center gap-2">
        <div class="relative flex items-center">
          <div class="w-px h-2 bg-white/50"></div>
          <div class="h-[2px] bg-white/50" :style="{ width: `${scaleRuler.pixels}px` }"></div>
          <div class="w-px h-2 bg-white/50"></div>
        </div>
        <span class="text-xs text-gray-200 font-mono font-medium">{{ scaleRuler.label }}</span>
      </div>
      <span class="text-[11px] text-gray-400 mt-0.5">{{ scaleRuler.ref }}</span>
    </div>

    <!-- Top-Right Light Signal (Causal Contact) Button -->
    <div class="absolute top-3.5 right-4 z-20 flex flex-col items-end gap-1.5">
      <button
        type="button"
        @click="sendLightSignal"
        title="Send a photon from the observer to the faller to test causal contact"
        class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-cyan-500/15 text-cyan-300 border border-cyan-400/30 rounded-lg hover:bg-cyan-500/25 transition-colors backdrop-blur-sm cursor-pointer"
      >
        <span class="w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.9)]"></span>
        <span>Ping Faller (Light)</span>
      </button>
      <span
        v-if="lastPingMessage"
        class="text-[11px] text-cyan-300/90 bg-cyan-950/60 border border-cyan-400/25 px-2.5 py-1 rounded-md backdrop-blur-sm"
      >
        {{ lastPingMessage }}
      </span>
    </div>

    <!-- Faller Distance Span (above axis) -->
    <div
      v-if="fallerX > HORIZON_EDGE_X + 6"
      class="absolute top-1/2 -translate-y-[26px] border-b border-dashed border-blue-400/40 pointer-events-none z-10 flex justify-center"
      :style="{
        left: `${HORIZON_EDGE_X}px`,
        width: `${Math.min(fallerX - HORIZON_EDGE_X, containerWidth - HORIZON_EDGE_X - 16)}px`
      }"
    >
      <span class="text-[11px] text-blue-300 font-mono -translate-y-1.5 px-1.5 py-0.5 rounded bg-[#0b0e1c]/85 border border-blue-400/20 whitespace-nowrap">
        {{ formatDistanceFromHorizon(nCurrentFaller) }}
      </span>
    </div>

    <!-- Observer Distance Span (below axis, when visible) -->
    <div
      v-if="isFinite(nObserver) && !observerOffscreen && observerX > HORIZON_EDGE_X + 40"
      class="absolute top-1/2 translate-y-[22px] border-t border-dashed border-amber-400/35 pointer-events-none z-10 flex justify-center"
      :style="{
        left: `${HORIZON_EDGE_X}px`,
        width: `${observerX - HORIZON_EDGE_X}px`
      }"
    >
      <span class="text-[11px] text-amber-300/85 font-mono translate-y-1 px-1.5 py-0.5 rounded bg-[#0b0e1c]/85 border border-amber-400/20 whitespace-nowrap">
        {{ formatDistanceFromHorizon(nObserver) }}
      </span>
    </div>

    <!-- Faller Marker -->
    <div
      class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 pointer-events-none"
      :style="{ left: `${Math.max(HORIZON_EDGE_X + 3, Math.min(fallerX, containerWidth - 20))}px` }"
    >
      <div class="w-3 h-3 rounded-full bg-blue-400 ring-2 ring-blue-200/80 shadow-[0_0_16px_rgba(96,165,250,0.9)]"></div>
      <div class="absolute top-full mt-2 left-1/2 -translate-x-1/2 whitespace-nowrap">
        <span class="text-[10px] font-semibold tracking-wide text-blue-300 bg-[#07080f]/80 px-1.5 py-0.5 rounded">Faller</span>
      </div>
    </div>

    <!-- Observer Marker (on-screen) -->
    <div
      v-if="isFinite(nObserver) && !observerOffscreen"
      class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 pointer-events-none"
      :style="{ left: `${observerX}px` }"
    >
      <div class="w-3 h-3 rounded-full bg-amber-400 ring-2 ring-amber-200/80 shadow-[0_0_14px_rgba(251,191,36,0.8)]"></div>
      <div class="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 whitespace-nowrap">
        <span class="text-[10px] font-semibold tracking-wide text-amber-300 bg-[#07080f]/80 px-1.5 py-0.5 rounded">Observer</span>
      </div>
    </div>

    <!-- Observer Offscreen Indicator (when zoomed in) -->
    <div
      v-if="isFinite(nObserver) && observerOffscreen"
      class="absolute top-1/2 -translate-y-1/2 right-3 z-20 flex items-center gap-1.5 px-2 py-1 rounded-md bg-amber-500/10 border border-amber-400/30 text-[11px] font-mono text-amber-300 pointer-events-none"
    >
      <span>Observer {{ formatDistanceFromHorizon(nObserver) }}</span>
      <span>→</span>
    </div>

    <!-- Bottom-Left Horizon Radius Info -->
    <div class="absolute bottom-3 left-4 text-[11px] text-gray-500 font-mono bg-[#07080f]/70 px-2 py-1 rounded border border-white/[0.06] pointer-events-none">
      rₛ = {{ units.distanceToKm(1) >= 1e6 ? `${(units.distanceToKm(1) / 1e6).toFixed(2)}M km` : `${units.distanceToKm(1).toFixed(2)} km` }}
    </div>

    <!-- Bottom-Right Zoom Controls -->
    <div class="absolute bottom-3 right-4 z-20 flex items-center gap-2.5 bg-[#0b0d17]/85 border border-white/10 rounded-lg px-2.5 py-1.5 backdrop-blur-sm">
      <label class="flex items-center gap-1.5 cursor-pointer select-none">
        <input
          type="checkbox"
          v-model="autozoom"
          class="w-3 h-3 rounded accent-blue-500 cursor-pointer"
        />
        <span class="text-[11px] text-gray-400">Autozoom</span>
      </label>
      <div class="w-px h-3.5 bg-white/10"></div>
      <span class="text-[11px] text-blue-300 font-mono tabular-nums min-w-[44px] text-right">{{ zoomBadge }}</span>
      <div class="flex gap-1">
        <button
          type="button"
          @click="zoomOut"
          title="Zoom out 10×"
          class="w-6 h-6 flex items-center justify-center text-xs bg-white/5 border border-white/10 text-gray-300 rounded hover:bg-white/15 transition-colors cursor-pointer"
        >−</button>
        <button
          type="button"
          @click="resetZoom"
          title="Reset zoom to 1×"
          class="w-6 h-6 flex items-center justify-center text-xs bg-white/5 border border-white/10 text-gray-300 rounded hover:bg-white/15 transition-colors cursor-pointer"
        >⟲</button>
        <button
          type="button"
          @click="zoomIn"
          title="Zoom in 10×"
          class="w-6 h-6 flex items-center justify-center text-xs bg-white/5 border border-white/10 text-gray-300 rounded hover:bg-white/15 transition-colors cursor-pointer"
        >+</button>
      </div>
    </div>
  </div>
</template>
