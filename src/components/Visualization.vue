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
const HORIZON_EDGE_X = 98

const targetLogZoom = ref<number>(0)
const displayedLogZoom = ref<number>(0)
const autozoom = ref<boolean>(true)
let zoomAnimId: number | null = null

const stars = Array.from({ length: 65 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898) * 43758.5453
  const s2 = Math.sin(i * 78.233) * 43758.5453
  const s3 = Math.sin(i * 39.425) * 43758.5453
  return {
    xFrac: s1 - Math.floor(s1),
    yFrac: s2 - Math.floor(s2),
    r: 0.5 + (s3 - Math.floor(s3)) * 1.0,
    alpha: 0.1 + (s3 - Math.floor(s3)) * 0.28,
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

const log10PixelsPerMeter = computed(() => {
  const rsMeters = units.value.distanceToKm(1) * 1000
  if (rsMeters <= 0) return 0
  return Math.log10(baseSpanPx.value) - Math.log10(rsMeters) + props.nObserver + displayedLogZoom.value
})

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
  { logMeters: 5, label: '100 km', ref: '1 hour highway drive' },
  { logMeters: 4, label: '10 km', ref: 'Jet cruising altitude' },
  { logMeters: 3, label: '1 km', ref: '3–4 city blocks' },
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
  { logMeters: -9, label: '1 nm', ref: 'DNA helix width' },
  { logMeters: -10, label: '100 pm', ref: 'Carbon atom' },
  { logMeters: -11, label: '10 pm', ref: 'X-ray wavelength' },
  { logMeters: -12, label: '1 pm', ref: 'Gamma-ray wavelength' },
  { logMeters: -13, label: '100 fm', ref: '10× atomic nucleus' },
  { logMeters: -14, label: '10 fm', ref: 'Heavy atomic nucleus' },
  { logMeters: -15, label: '1 fm', ref: 'Proton radius' },
  { logMeters: -16, label: '100 am', ref: 'Quark scale' },
  { logMeters: -17, label: '10 am', ref: 'Weak force range' },
  { logMeters: -18, label: '1 am', ref: 'Electron scale' },
  { logMeters: -19, label: '100 zm', ref: 'LHC resolution' },
  { logMeters: -20, label: '10 zm', ref: 'Subatomic regime' },
  { logMeters: -21, label: '1 zm', ref: 'Neutrino scale' },
  { logMeters: -24, label: '1 ym', ref: 'Yoctometer' },
  { logMeters: -27, label: '1 rm', ref: 'Rontometer' },
  { logMeters: -30, label: '1 qm', ref: 'Quectometer' },
  { logMeters: -33, label: '10⁻³³ m', ref: 'Spacetime foam' },
  { logMeters: -35, label: '1 ℓ_P', ref: 'Planck length' },
]

const scaleRuler = computed(() => {
  const idealLogMeters = Math.log10(110) - log10PixelsPerMeter.value
  const roundedExp = Math.round(idealLogMeters)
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

const zoomBadge = computed(() => {
  const lz = displayedLogZoom.value
  if (Math.abs(lz) < 0.01) return '1×'
  if (lz >= 0 && lz < 4) return `${Math.pow(10, lz).toFixed(lz < 1 ? 1 : 0)}×`
  if (lz < 0 && lz > -3) return `${Math.pow(10, lz).toFixed(2)}×`
  return `10^${lz.toFixed(1)}×`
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

  const bgGrad = ctx.createLinearGradient(0, 0, w, 0)
  bgGrad.addColorStop(0, '#05060b')
  bgGrad.addColorStop(0.3, '#080a14')
  bgGrad.addColorStop(1, '#070912')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, w, h)

  for (const s of stars) {
    const sx = HORIZON_EDGE_X + s.xFrac * (w - HORIZON_EDGE_X)
    const sy = s.yFrac * h
    ctx.fillStyle = `rgba(226, 232, 240, ${s.alpha})`
    ctx.beginPath()
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2)
    ctx.fill()
  }

  const centerY = h / 2

  const axisGrad = ctx.createLinearGradient(HORIZON_EDGE_X, centerY, w, centerY)
  axisGrad.addColorStop(0, 'rgba(96, 165, 250, 0.2)')
  axisGrad.addColorStop(0.6, 'rgba(148, 163, 184, 0.08)')
  axisGrad.addColorStop(1, 'rgba(148, 163, 184, 0.02)')
  ctx.strokeStyle = axisGrad
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(HORIZON_EDGE_X, centerY)
  ctx.lineTo(w, centerY)
  ctx.stroke()

  const zoomFactor = displayedLogZoom.value > 5 ? 1e6 : Math.pow(10, displayedLogZoom.value)
  const radius = RS_PIXELS * zoomFactor
  const centerX = HORIZON_EDGE_X - radius

  if (displayedLogZoom.value >= 4.5) {
    const edgeGlow = ctx.createLinearGradient(HORIZON_EDGE_X - 2, 0, HORIZON_EDGE_X + 26, 0)
    edgeGlow.addColorStop(0, 'rgba(251, 146, 60, 0.4)')
    edgeGlow.addColorStop(0.35, 'rgba(251, 191, 36, 0.1)')
    edgeGlow.addColorStop(1, 'rgba(251, 191, 36, 0)')
    ctx.fillStyle = edgeGlow
    ctx.fillRect(HORIZON_EDGE_X, 0, 26, h)

    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, HORIZON_EDGE_X, h)

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(HORIZON_EDGE_X, 0)
    ctx.lineTo(HORIZON_EDGE_X, h)
    ctx.stroke()
  } else {
    const diskOuter = radius * 3.2
    if (diskOuter < w * 6) {
      const diskGrad = ctx.createRadialGradient(centerX, centerY, radius * 0.98, centerX, centerY, diskOuter)
      diskGrad.addColorStop(0, 'rgba(255, 235, 190, 0.65)')
      diskGrad.addColorStop(0.06, 'rgba(251, 166, 60, 0.45)')
      diskGrad.addColorStop(0.24, 'rgba(234, 88, 12, 0.18)')
      diskGrad.addColorStop(0.6, 'rgba(154, 52, 18, 0.05)')
      diskGrad.addColorStop(1, 'rgba(154, 52, 18, 0)')

      ctx.fillStyle = diskGrad
      ctx.beginPath()
      ctx.arc(centerX, centerY, diskOuter, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.fillStyle = '#000000'
    ctx.beginPath()
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2)
    ctx.fill()

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2)
    ctx.stroke()
  }

  ctx.restore()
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
  drawScene()
})

onUnmounted(() => {
  if (zoomAnimId !== null) cancelAnimationFrame(zoomAnimId)
  if (resizeObserver) resizeObserver.disconnect()
})
</script>

<template>
  <div ref="containerRef" class="w-full h-full relative overflow-hidden select-none bg-[#07080f]">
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
      class="absolute top-1/2 -translate-y-[22px] border-b border-dashed border-blue-400/30 pointer-events-none z-10 flex justify-center"
      :style="{
        left: `${HORIZON_EDGE_X}px`,
        width: `${Math.min(fallerX - HORIZON_EDGE_X, containerWidth - HORIZON_EDGE_X - 24)}px`
      }"
    >
      <span class="text-[11px] text-blue-300/90 font-mono -translate-y-1.5 px-1.5 rounded bg-[#07080f]/75 whitespace-nowrap">
        {{ formatDistanceFromHorizon(nCurrentFaller) }}
      </span>
    </div>

    <!-- Faller Marker -->
    <div
      class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 pointer-events-none"
      :style="{ left: `${Math.max(HORIZON_EDGE_X + 3, Math.min(fallerX, containerWidth - 20))}px` }"
    >
      <div class="w-3 h-3 rounded-full bg-blue-400 shadow-[0_0_16px_rgba(96,165,250,0.9)]"></div>
      <span class="absolute top-full mt-2 left-1/2 -translate-x-1/2 text-[11px] text-blue-300/80 whitespace-nowrap">Faller</span>
    </div>

    <!-- Observer Marker -->
    <div
      v-if="isFinite(nObserver) && !observerOffscreen"
      class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 pointer-events-none"
      :style="{ left: `${observerX}px` }"
    >
      <div class="w-3 h-3 rounded-full bg-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.75)]"></div>
      <span class="absolute top-full mt-2 left-1/2 -translate-x-1/2 text-[11px] text-amber-300/80 whitespace-nowrap">Observer</span>
    </div>

    <!-- Observer Offscreen Indicator -->
    <div
      v-if="isFinite(nObserver) && observerOffscreen"
      class="absolute top-1/2 -translate-y-1/2 right-4 z-20 text-[11px] font-mono text-amber-300/75 pointer-events-none"
    >
      Observer →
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
