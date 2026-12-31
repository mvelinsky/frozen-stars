<script setup lang="ts">
import { ref, computed, onUnmounted, watch } from 'vue'
import { timeScales } from '../engine/timescales'

const props = defineProps<{
  tauMax: number
  currentNTau: number
  tauToSeconds: (tau: number) => number
  resetCounter: number
}>()

const emit = defineEmits<{
  'update:currentNTau': [value: number]
  'update:isRunning': [value: boolean]
  'reset': []
}>()

const isRunning = ref<boolean>(false)
const stopOneTickBefore = ref<boolean>(true)
const autoDownscale = ref<boolean>(true)

const TARGET_FPS = 30
const FRAME_INTERVAL = 1000 / TARGET_FPS // 33.33ms per tick

type SpeedOption = {
  value: string
  label: string
  secondsPerTick: number
}

const speedOptions: SpeedOption[] = [
  { value: '1e-81s', label: '10⁻⁸¹ s/tick', secondsPerTick: 1e-81 },
  { value: '1e-78s', label: '10⁻⁷⁸ s/tick', secondsPerTick: 1e-78 },
  { value: '1e-75s', label: '10⁻⁷⁵ s/tick', secondsPerTick: 1e-75 },
  { value: '1e-72s', label: '10⁻⁷² s/tick', secondsPerTick: 1e-72 },
  { value: '1e-69s', label: '10⁻⁶⁹ s/tick', secondsPerTick: 1e-69 },
  { value: '1e-66s', label: '10⁻⁶⁶ s/tick', secondsPerTick: 1e-66 },
  { value: '1e-63s', label: '10⁻⁶³ s/tick', secondsPerTick: 1e-63 },
  { value: '1e-60s', label: '10⁻⁶⁰ s/tick', secondsPerTick: 1e-60 },
  { value: '1e-57s', label: '10⁻⁵⁷ s/tick', secondsPerTick: 1e-57 },
  { value: '1e-54s', label: '10⁻⁵⁴ s/tick', secondsPerTick: 1e-54 },
  { value: '1e-51s', label: '10⁻⁵¹ s/tick', secondsPerTick: 1e-51 },
  { value: '1e-48s', label: '10⁻⁴⁸ s/tick', secondsPerTick: 1e-48 },
  { value: '1e-45s', label: '10⁻⁴⁵ s/tick (~Planck)', secondsPerTick: 1e-45 },
  { value: '1e-42s', label: '10⁻⁴² s/tick', secondsPerTick: 1e-42 },
  { value: '1e-39s', label: '10⁻³⁹ s/tick', secondsPerTick: 1e-39 },
  { value: '1e-36s', label: '10⁻³⁶ s/tick', secondsPerTick: 1e-36 },
  { value: '1e-33s', label: '10⁻³³ s/tick', secondsPerTick: 1e-33 },
  { value: '1qs', label: '1 qs/tick (10⁻³⁰ s)', secondsPerTick: 1e-30 },
  { value: '1rs', label: '1 rs/tick (10⁻²⁷ s)', secondsPerTick: 1e-27 },
  { value: '1ys', label: '1 ys/tick (10⁻²⁴ s)', secondsPerTick: 1e-24 },
  { value: '1zs', label: '1 zs/tick (10⁻²¹ s)', secondsPerTick: 1e-21 },
  { value: '1as', label: '1 as/tick (10⁻¹⁸ s)', secondsPerTick: 1e-18 },
  { value: '1fs', label: '1 fs/tick (10⁻¹⁵ s)', secondsPerTick: 1e-15 },
  { value: '1ps', label: '1 ps/tick (10⁻¹² s)', secondsPerTick: 1e-12 },
  { value: '1ns', label: '1 ns/tick (10⁻⁹ s)', secondsPerTick: 1e-9 },
  { value: '1us', label: '1 μs/tick (10⁻⁶ s)', secondsPerTick: 1e-6 },
  { value: '1ms', label: '1 ms/tick (10⁻³ s)', secondsPerTick: 1e-3 },
  { value: '1s', label: '1 s/tick', secondsPerTick: 1 },
  { value: '1m', label: '1 min/tick (60 s)', secondsPerTick: 60 },
  { value: '1h', label: '1 hr/tick (3600 s)', secondsPerTick: 3600 },
  { value: '1d', label: '1 day/tick (86400 s)', secondsPerTick: 86400 },
  { value: '1min', label: 'Smooth Log (~1 min)', secondsPerTick: 0 },
]

// Pick a sensible default speed (~100-300 ticks to reach horizon margin)
function pickDefaultSpeed(): string {
  const maxSec = props.tauToSeconds(props.tauMax)
  if (!Number.isFinite(maxSec) || maxSec <= 0) return '1us'
  const targetSecPerTick = maxSec / 150
  // Find largest option with secondsPerTick <= targetSecPerTick
  let best = speedOptions[0]
  for (const opt of speedOptions) {
    if (opt.value === '1min') continue
    if (opt.secondsPerTick <= targetSecPerTick) {
      best = opt
    } else {
      break
    }
  }
  return best.value
}

const selectedSpeed = ref<string>(pickDefaultSpeed())

// When auto-downscale is enabled, stop-one-tick-before must also be enabled
watch(autoDownscale, (enabled) => {
  if (enabled) {
    stopOneTickBefore.value = true
  }
})

// Local mirror of currentNTau for smooth 30fps loop without prop latency
const localNTau = ref<number>(props.currentNTau)

watch(() => props.currentNTau, (val) => {
  localNTau.value = val
})

// Watch external resets (Reset button, mass/geometry/engine changes)
watch(() => props.resetCounter, () => {
  stop()
  localNTau.value = 0
  selectedSpeed.value = pickDefaultSpeed()
})

// Also pick a sensible speed if mass changes while at t=0 and not running
watch(() => props.tauToSeconds(props.tauMax), () => {
  if (!isRunning.value && localNTau.value === 0) {
    selectedSpeed.value = pickDefaultSpeed()
  }
})

function setRunning(val: boolean) {
  isRunning.value = val
  emit('update:isRunning', val)
}

function getSmallerTimescale(currentValue: string): SpeedOption | null {
  const idx = speedOptions.findIndex(o => o.value === currentValue)
  if (idx <= 0) return null
  const prev = speedOptions[idx - 1]
  if (prev.value === '1min') return null
  return prev
}

function getStopNTau(option: SpeedOption): number {
  if (!stopOneTickBefore.value) return 100
  if (option.value === '1min') return 25
  const secPerUnit = props.tauToSeconds(1)
  if (secPerUnit <= 0) return 20
  const tauPerTick = option.secondsPerTick / secPerUnit
  if (tauPerTick >= props.tauMax) return -1 // Tick is larger than total infall time
  return Math.log10(props.tauMax / tauPerTick)
}

function computeNTauDelta(option: SpeedOption, currentN: number): number {
  if (option.value === '1min') {
    const totalTicks = 60 * TARGET_FPS
    return 25 / totalTicks
  }

  const secPerUnit = props.tauToSeconds(1)
  if (secPerUnit <= 0 || props.tauMax <= 0) return 0

  const tauDelta = option.secondsPerTick / secPerUnit
  // x = tauDelta / (tauMax * 10^(-n)) = (tauDelta / tauMax) * 10^n
  const log10X = Math.log10(tauDelta / props.tauMax) + currentN

  if (log10X >= 0) {
    return 100 // Step reaches or crosses horizon
  }

  const x = Math.pow(10, log10X)
  if (x < 1e-10) {
    return x / Math.LN10
  }
  return -Math.log10(1 - x)
}

// Find a fitting smaller timescale if current one is too coarse for currentNTau
function findFittingSpeed(startValue: string, currentN: number): SpeedOption | null {
  let idx = speedOptions.findIndex(o => o.value === startValue)
  if (idx === -1) return null
  if (speedOptions[idx].value === '1min') return speedOptions[idx]

  while (idx >= 0) {
    const opt = speedOptions[idx]
    const stopN = getStopNTau(opt)
    if (stopN > currentN + 1e-9) {
      return opt
    }
    idx--
  }
  return null
}

function nTauToTau(n: number, tauMax: number): number {
  if (!Number.isFinite(n) || n > 308) return tauMax
  const cappedN = Math.max(0, n)
  return tauMax * (1 - Math.pow(10, -cappedN))
}

const currentTauComputed = computed(() => nTauToTau(localNTau.value, props.tauMax))

const progress = computed(() => {
  if (props.tauMax <= 0) return 0
  return Math.min(100, Math.max(0, (currentTauComputed.value / props.tauMax) * 100))
})

// Dynamic max for the logarithmic n_tau scrubber
const maxScrubNTau = computed(() => Math.max(20, Math.ceil(localNTau.value / 5) * 5))

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds)) return '∞'
  if (seconds <= 0) return '0.00 s'
  if (seconds < 1e-18) return `${seconds.toExponential(1)} s`
  if (seconds < 1e-15) return `${(seconds * 1e18).toFixed(2)} as`
  if (seconds < 1e-12) return `${(seconds * 1e15).toFixed(2)} fs`
  if (seconds < 1e-9) return `${(seconds * 1e12).toFixed(2)} ps`
  if (seconds < 1e-6) return `${(seconds * 1e9).toFixed(2)} ns`
  if (seconds < 1e-3) return `${(seconds * 1e6).toFixed(2)} μs`
  if (seconds < 1) return `${(seconds * 1e3).toFixed(2)} ms`
  if (seconds < 60) return `${seconds.toFixed(2)} s`
  if (seconds < 3600) return `${(seconds / 60).toFixed(2)} m`
  if (seconds < 86400) return `${(seconds / 3600).toFixed(2)} h`
  if (seconds < 31536000) return `${(seconds / 86400).toFixed(2)} d`
  const years = seconds / 31536000
  if (years < 1e6) return `${years.toFixed(2)} y`
  return `${years.toExponential(2)} y`
}

const currentTimeFormatted = computed(() => formatTime(props.tauToSeconds(currentTauComputed.value)))
const maxTimeFormatted = computed(() => formatTime(props.tauToSeconds(props.tauMax)))

const speedReference = computed(() => {
  const option = speedOptions.find(o => o.value === selectedSpeed.value)
  if (!option) return ''
  if (option.value === '1min') return 'Uniform logarithmic pace (~1 min to n_τ = 25)'
  const scale = timeScales.find(s => option.secondsPerTick < s.seconds * 10)
  return scale ? `1 tick ≈ ${scale.reference}` : ''
})

let animationFrameId: number | null = null
let lastTime = 0

function animate(currentTime: number) {
  if (!isRunning.value) return

  if (lastTime === 0) {
    lastTime = currentTime
  }

  const elapsed = currentTime - lastTime

  if (elapsed >= FRAME_INTERVAL) {
    let option = speedOptions.find(o => o.value === selectedSpeed.value)
    if (!option) {
      stop()
      return
    }

    let stopNTau = getStopNTau(option)

    // If current speed is already at/past stop point or too coarse, downscale if enabled
    if (stopNTau <= localNTau.value + 1e-12) {
      if (autoDownscale.value && stopOneTickBefore.value) {
        const fitting = findFittingSpeed(selectedSpeed.value, localNTau.value)
        if (fitting) {
          selectedSpeed.value = fitting.value
          option = fitting
          stopNTau = getStopNTau(option)
        } else {
          stop()
          return
        }
      } else {
        stop()
        return
      }
    }

    const nTauDelta = computeNTauDelta(option, localNTau.value)
    if (!Number.isFinite(nTauDelta) || nTauDelta <= 0) {
      stop()
      return
    }

    const newNTau = localNTau.value + nTauDelta

    if (newNTau >= stopNTau || !Number.isFinite(newNTau)) {
      if (localNTau.value < stopNTau) {
        localNTau.value = stopNTau
        emit('update:currentNTau', stopNTau)
      }

      if (autoDownscale.value && stopOneTickBefore.value) {
        const smaller = getSmallerTimescale(selectedSpeed.value)
        if (smaller) {
          selectedSpeed.value = smaller.value
          lastTime = currentTime
          animationFrameId = requestAnimationFrame(animate)
          return
        }
      }

      stop()
      return
    }

    localNTau.value = newNTau
    emit('update:currentNTau', newNTau)
    lastTime = currentTime
  }

  animationFrameId = requestAnimationFrame(animate)
}

function start() {
  if (isRunning.value) return

  const option = speedOptions.find(o => o.value === selectedSpeed.value)
  if (option) {
    const stopNTau = getStopNTau(option)
    if (stopNTau <= localNTau.value + 1e-12) {
      if (autoDownscale.value && stopOneTickBefore.value) {
        const fitting = findFittingSpeed(selectedSpeed.value, localNTau.value)
        if (fitting) {
          selectedSpeed.value = fitting.value
        } else {
          // Reached the absolute smallest timescale; restart from 0
          emit('reset')
          return
        }
      } else {
        // Restart from 0 when user hits Start at the end
        localNTau.value = 0
        emit('update:currentNTau', 0)
      }
    }
  }

  setRunning(true)
  lastTime = 0
  animationFrameId = requestAnimationFrame(animate)
}

function stop() {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId)
    animationFrameId = null
  }
  if (isRunning.value) {
    setRunning(false)
  }
}

function togglePlayPause() {
  if (isRunning.value) {
    stop()
  } else {
    start()
  }
}

function reset() {
  stop()
  localNTau.value = 0
  selectedSpeed.value = pickDefaultSpeed()
  emit('reset')
}

function step() {
  if (isRunning.value) return
  let option = speedOptions.find(o => o.value === selectedSpeed.value)
  if (!option) return

  let stopNTau = getStopNTau(option)
  if (stopNTau <= localNTau.value + 1e-12) {
    if (autoDownscale.value) {
      const fitting = findFittingSpeed(selectedSpeed.value, localNTau.value)
      if (fitting) {
        selectedSpeed.value = fitting.value
        option = fitting
        stopNTau = getStopNTau(option)
      } else {
        return
      }
    } else {
      return
    }
  }

  const nTauDelta = computeNTauDelta(option, localNTau.value)
  if (!Number.isFinite(nTauDelta) || nTauDelta <= 0) return

  let newNTau = localNTau.value + nTauDelta
  if (newNTau > stopNTau || !Number.isFinite(newNTau)) {
    newNTau = stopNTau
  }

  localNTau.value = newNTau
  emit('update:currentNTau', newNTau)
}

function skipToNearHorizon() {
  if (isRunning.value) stop()
  let option = speedOptions.find(o => o.value === selectedSpeed.value)
  if (!option) return

  let stopNTau = getStopNTau(option)
  if (stopNTau <= localNTau.value + 1e-12) {
    // Downscale one step so "Near Horizon" always advances closer
    const fitting = findFittingSpeed(selectedSpeed.value, localNTau.value)
    if (fitting) {
      selectedSpeed.value = fitting.value
      option = fitting
      stopNTau = getStopNTau(option)
    } else {
      return
    }
  }

  if (stopNTau > localNTau.value) {
    localNTau.value = stopNTau
    emit('update:currentNTau', stopNTau)
  }
}

function onLogSliderInput(event: Event) {
  if (isRunning.value) stop()
  const newNTau = Number((event.target as HTMLInputElement).value)
  localNTau.value = Math.max(0, newNTau)
  emit('update:currentNTau', localNTau.value)
}

onUnmounted(() => {
  stop()
})

defineExpose({
  togglePlayPause,
  reset,
})
</script>

<template>
  <div class="space-y-4">
    <!-- Transport Buttons -->
    <div class="grid grid-cols-2 gap-2">
      <button
        type="button"
        @click="togglePlayPause"
        :class="[
          'col-span-2 flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border transition-all cursor-pointer',
          isRunning
            ? 'bg-amber-500/20 text-amber-300 border-amber-400/40 hover:bg-amber-500/30 shadow-[0_0_14px_rgba(251,191,36,0.15)]'
            : 'bg-blue-500/25 text-blue-200 border-blue-400/40 hover:bg-blue-500/35 shadow-[0_0_14px_rgba(96,165,250,0.18)]'
        ]"
      >
        <svg v-if="!isRunning" class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
          <path d="M8 5v14l11-7z" />
        </svg>
        <svg v-else class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
          <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
        </svg>
        <span>{{ isRunning ? 'Pause' : localNTau > 0 ? 'Resume' : 'Start Infall' }}</span>
      </button>

      <button
        type="button"
        @click="step"
        :disabled="isRunning"
        title="Advance by one tick"
        class="flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white/[0.04] text-emerald-300 border border-white/10 rounded-lg hover:bg-emerald-500/15 hover:border-emerald-400/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
      >
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M5 4l10 8-10 8V4zm14 1v14" />
        </svg>
        <span>Step</span>
      </button>

      <button
        type="button"
        @click="skipToNearHorizon"
        title="Jump to 1 tick before horizon at current timescale"
        class="flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white/[0.04] text-purple-300 border border-white/10 rounded-lg hover:bg-purple-500/15 hover:border-purple-400/30 transition-colors cursor-pointer"
      >
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M13 5l7 7-7 7M5 5l7 7-7 7" />
        </svg>
        <span>Skip</span>
      </button>

      <button
        type="button"
        @click="reset"
        title="Reset simulation, speed, and zoom (R)"
        class="col-span-2 flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white/[0.04] text-gray-300 border border-white/10 rounded-lg hover:bg-rose-500/15 hover:text-rose-200 hover:border-rose-400/30 transition-colors cursor-pointer"
      >
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h5M20 20v-5h-5M5.64 18.36A9 9 0 0020 12M18.36 5.64A9 9 0 004 12" />
        </svg>
        <span>Reset Simulation</span>
      </button>
    </div>

    <!-- Logarithmic Scrubber (n_tau) -->
    <div class="flex flex-col gap-1.5 pt-1">
      <div class="flex justify-between items-center text-xs">
        <span class="text-gray-400">Horizon Approach (n<sub>τ</sub>)</span>
        <span class="font-mono text-purple-300 tabular-nums">{{ localNTau.toFixed(3) }}</span>
      </div>
      <input
        :value="localNTau"
        @input="onLogSliderInput"
        type="range"
        min="0"
        :max="maxScrubNTau"
        step="0.01"
        class="cosmic-slider purple-thumb w-full"
      />
      <!-- Linear progress bar + time readouts -->
      <div class="h-1 w-full bg-white/[0.06] rounded-full overflow-hidden mt-0.5">
        <div
          class="h-full bg-gradient-to-r from-blue-500 to-purple-400 transition-[width] duration-75"
          :style="{ width: `${progress}%` }"
        ></div>
      </div>
      <div class="flex justify-between text-[10px] font-mono text-gray-500 tabular-nums">
        <span>0 s</span>
        <span class="text-blue-300">{{ currentTimeFormatted }} ({{ progress.toFixed(2) }}%)</span>
        <span>{{ maxTimeFormatted }}</span>
      </div>
    </div>

    <!-- Speed Selector -->
    <div class="flex flex-col gap-1.5">
      <label class="flex justify-between items-center text-xs">
        <span class="text-gray-400">Tick Timescale</span>
        <span v-if="autoDownscale" class="text-[10px] text-emerald-400/80 font-mono">auto</span>
      </label>
      <select
        v-model="selectedSpeed"
        :disabled="isRunning"
        class="w-full px-2.5 py-1.5 bg-[#121526] border border-white/10 rounded-lg text-gray-200 text-xs font-mono focus:outline-none focus:border-blue-400/50 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <option v-for="option in speedOptions" :key="option.value" :value="option.value" class="bg-[#0f1120] text-gray-200">
          {{ option.label }}
        </option>
      </select>
      <span v-if="speedReference" class="text-[11px] text-gray-500 leading-snug">{{ speedReference }}</span>
    </div>

    <!-- Options -->
    <div class="space-y-2 pt-1">
      <label class="flex items-center gap-2 text-xs text-gray-400 cursor-pointer select-none">
        <input
          v-model="stopOneTickBefore"
          type="checkbox"
          :disabled="isRunning || autoDownscale"
          class="w-3.5 h-3.5 rounded accent-blue-500 bg-white/5 border-white/10 disabled:opacity-50 cursor-pointer"
        />
        <span>Stop 1 tick before horizon</span>
      </label>

      <label class="flex items-center gap-2 text-xs text-gray-400 cursor-pointer select-none">
        <input
          v-model="autoDownscale"
          type="checkbox"
          :disabled="isRunning"
          class="w-3.5 h-3.5 rounded accent-blue-500 bg-white/5 border-white/10 disabled:opacity-50 cursor-pointer"
        />
        <span>Auto-downscale near horizon</span>
      </label>
    </div>
  </div>
</template>
