<script setup lang="ts">
import { ref, watch, computed, onMounted, onUnmounted } from 'vue'
import { BlackHoleEngine as DramaticEngine } from './engine/BlackHoleEngine'
import { BlackHoleEngine as AdvancedEngine } from './engine/advanced/BlackHoleEngine'
import { createUnits } from './engine/units'
import { nToRadius } from './engine/physics'
import { timeScales } from './engine/timescales'
import Aside from './components/Aside.vue'
import DistanceToHorizon from './components/DistanceToHorizon.vue'
import Visualization from './components/Visualization.vue'
import Instructions from './components/Instructions.vue'

// Configuration
const mass = ref<number>(10)
const nFaller = ref<number>(0)
const nObserver = ref<number>(-1)
const physicsEngine = ref<'dramatic' | 'advanced'>('dramatic')

// Safe mass value for physics calculations (prevents 0/NaN while typing)
const safeMass = computed(() => {
  const m = Number(mass.value)
  return Number.isFinite(m) && m >= 0.01 ? m : 10
})

// Single source of truth for the active physics engine
const engine = computed(() => {
  const EngineClass = physicsEngine.value === 'dramatic' ? DramaticEngine : AdvancedEngine
  return new EngineClass({
    nFaller: nFaller.value,
    nObserver: nObserver.value,
  })
})

const tauMax = computed(() => engine.value.tauMax)

// Current simulation time in logarithmic form (n_tau)
const currentNTau = ref<number>(0)
const isRunning = ref<boolean>(false)
const resetCounter = ref<number>(0)

const asideRef = ref<InstanceType<typeof Aside> | null>(null)

// Get units for time conversion
const units = computed(() => createUnits(safeMass.value))

// Get current state from engine using logarithmic time
const currentState = computed(() => engine.value.getStateByNTau(currentNTau.value))

// Full reset: stops animation, resets nTau to 0, resets speed & zoom
function handleReset() {
  isRunning.value = false
  currentNTau.value = 0
  resetCounter.value++
}

// Reset simulation when geometry or physics engine changes
watch([nFaller, nObserver, physicsEngine], () => {
  handleReset()
})

interface FormattedTime {
  value: string
  exp?: string
  unit: string
}

function formatSecondsParts(seconds: number, precision: number = 2): FormattedTime {
  if (!Number.isFinite(seconds)) return { value: '∞', unit: '' }
  if (seconds <= 0) return { value: `0.${'0'.repeat(precision)}`, unit: 's' }
  if (seconds < 1e-18) {
    const exp = Math.floor(Math.log10(seconds))
    const mantissa = seconds / Math.pow(10, exp)
    return { value: mantissa.toFixed(precision), exp: String(exp), unit: 's' }
  }
  if (seconds < 1e-15) return { value: (seconds * 1e18).toFixed(precision), unit: 'as' }
  if (seconds < 1e-12) return { value: (seconds * 1e15).toFixed(precision), unit: 'fs' }
  if (seconds < 1e-9) return { value: (seconds * 1e12).toFixed(precision), unit: 'ps' }
  if (seconds < 1e-6) return { value: (seconds * 1e9).toFixed(precision), unit: 'ns' }
  if (seconds < 1e-3) return { value: (seconds * 1e6).toFixed(precision), unit: 'μs' }
  if (seconds < 1) return { value: (seconds * 1e3).toFixed(precision), unit: 'ms' }
  if (seconds < 60) return { value: seconds.toFixed(precision), unit: 's' }
  if (seconds < 3600) return { value: (seconds / 60).toFixed(precision), unit: 'm' }
  if (seconds < 86400) return { value: (seconds / 3600).toFixed(precision), unit: 'h' }
  if (seconds < 31536000) return { value: (seconds / 86400).toFixed(precision), unit: 'd' }
  const years = seconds / 31536000
  if (years < 1e3) return { value: years.toFixed(precision), unit: 'y' }
  if (years < 1e6) return { value: (years / 1e3).toFixed(precision), unit: 'kyr' }
  if (years < 1e9) return { value: (years / 1e6).toFixed(precision), unit: 'Myr' }
  if (years < 1e12) return { value: (years / 1e9).toFixed(precision), unit: 'Gyr' }
  if (years < 1e15) return { value: (years / 1e12).toFixed(precision), unit: 'Tyr' }
  const exp = Math.floor(Math.log10(years))
  const mantissa = years / Math.pow(10, exp)
  return { value: mantissa.toFixed(precision), exp: String(exp), unit: 'y' }
}

const fallerTimeDisplay = computed<FormattedTime>(() => {
  return formatSecondsParts(units.value.tauToSeconds(currentState.value.object1.tau), 2)
})

// Handles both finite observer tau and extreme overflow in dramatic mode (n > 308)
const observerTimeDisplay = computed<FormattedTime>(() => {
  const tauObs = currentState.value.object2.tau
  const seconds = units.value.tauToSeconds(tauObs)
  if (Number.isFinite(seconds)) {
    return formatSecondsParts(seconds, 2)
  }
  // Dramatic engine overflows 10^n around n > 308; compute log10(years) directly
  const n = currentState.value.object1.n
  if (physicsEngine.value === 'dramatic' && Number.isFinite(n)) {
    const rObs = nToRadius(nObserver.value)
    const dilation = Math.sqrt(1 - 1 / rObs)
    const log10Sec = n + Math.log10(units.value.tauToSeconds(1) * dilation)
    const log10Years = log10Sec - Math.log10(31536000)
    const exp = Math.floor(log10Years)
    const mantissa = Math.pow(10, log10Years - exp)
    return { value: mantissa.toFixed(2), exp: String(exp), unit: 'y' }
  }
  return { value: '∞', unit: '' }
})

const observerTimeReference = computed(() => {
  const tauObs = currentState.value.object2.tau
  const seconds = units.value.tauToSeconds(tauObs)
  if (seconds <= 0) return 'At rest — simulation ready'
  if (!Number.isFinite(seconds)) return 'Beyond Poincaré recurrence — effectively ∞'
  const scale = timeScales.find(s => seconds < s.seconds * 10)
  return scale?.reference || 'Beyond 1 googol years'
})

// Remaining proper time to horizon for faller
const fallerRemainingTime = computed<FormattedTime>(() => {
  if (currentNTau.value <= 0) return formatSecondsParts(units.value.tauToSeconds(tauMax.value), 2)
  const log10RemainingSec = Math.log10(units.value.tauToSeconds(tauMax.value)) - currentNTau.value
  const remainingSec = Math.pow(10, log10RemainingSec)
  if (remainingSec > 0 && Number.isFinite(remainingSec)) {
    return formatSecondsParts(remainingSec, 2)
  }
  const exp = Math.floor(log10RemainingSec)
  const mantissa = Math.pow(10, log10RemainingSec - exp)
  return { value: mantissa.toFixed(2), exp: String(exp), unit: 's' }
})

// Show/hide instructions
const showInstructions = ref(true)

function toggleInstructions() {
  showInstructions.value = !showInstructions.value
}

// Keyboard shortcuts: Space to play/pause, R to reset
function onKeyDown(e: KeyboardEvent) {
  const target = e.target as HTMLElement | null
  if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
    return
  }
  if (e.code === 'Space') {
    e.preventDefault()
    asideRef.value?.togglePlayPause()
  } else if (e.key === 'r' || e.key === 'R') {
    e.preventDefault()
    handleReset()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown)
})
</script>

<template>
  <div class="h-screen bg-[#07080f] text-gray-100 flex overflow-hidden">
    <!-- Sidebar -->
    <Aside
      ref="asideRef"
      v-model:mass="mass"
      v-model:n-faller="nFaller"
      v-model:n-observer="nObserver"
      v-model:current-n-tau="currentNTau"
      v-model:physics-engine="physicsEngine"
      v-model:is-running="isRunning"
      :tau-max="tauMax"
      :tau-to-seconds="units.tauToSeconds"
      :reset-counter="resetCounter"
      @reset="handleReset"
    />

    <!-- Main Workspace -->
    <div class="flex-1 flex flex-col bg-[#07080f] overflow-hidden min-w-0">
      <!-- Telemetry / Proper Time Header -->
      <div class="flex-none bg-gradient-to-b from-[#0f1120] to-[#0b0d18] border-b border-white/[0.08] px-7 py-5">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          <!-- Faller Telemetry Card -->
          <div class="relative rounded-xl bg-white/[0.025] border border-blue-400/15 px-5 py-4 overflow-hidden">
            <div class="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/40 to-transparent"></div>
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <div class="flex items-center gap-2 min-w-0">
                <span class="w-2 h-2 flex-none rounded-full bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.8)]"></span>
                <h3 class="text-[11px] text-blue-300/80 uppercase tracking-[0.12em] font-semibold whitespace-nowrap">Faller Proper Time</h3>
              </div>
              <span class="text-[11px] font-mono text-gray-400 tabular-nums whitespace-nowrap flex-none">
                Δτ left:
                <span class="text-blue-300">
                  <template v-if="fallerRemainingTime.exp !== undefined">
                    {{ fallerRemainingTime.value }} × 10<sup class="text-[0.72em]">{{ fallerRemainingTime.exp }}</sup> {{ fallerRemainingTime.unit }}
                  </template>
                  <template v-else>
                    {{ fallerRemainingTime.value }} {{ fallerRemainingTime.unit }}
                  </template>
                </span>
              </span>
            </div>
            <p class="font-mono text-3xl lg:text-4xl text-blue-300 font-light tracking-tight tabular-nums leading-tight">
              <template v-if="fallerTimeDisplay.exp !== undefined">
                {{ fallerTimeDisplay.value }}<span class="text-blue-300/55 mx-1.5 text-[0.75em]">×</span>10<sup class="text-[0.55em] text-blue-200 ml-0.5">{{ fallerTimeDisplay.exp }}</sup>
                <span v-if="fallerTimeDisplay.unit" class="text-[0.68em] text-blue-300/75 ml-1.5">{{ fallerTimeDisplay.unit }}</span>
              </template>
              <template v-else>
                {{ fallerTimeDisplay.value }}<span v-if="fallerTimeDisplay.unit" class="text-[0.68em] text-blue-300/75 ml-1.5">{{ fallerTimeDisplay.unit }}</span>
              </template>
            </p>
            <div class="mt-2.5 flex items-center justify-between gap-2 text-xs text-gray-400">
              <span class="truncate">
                Distance to horizon: <DistanceToHorizon :solar-mass="safeMass" :n="currentState.object1.n" />
              </span>
            </div>
          </div>

          <!-- Observer Telemetry Card -->
          <div class="relative rounded-xl bg-white/[0.025] border border-amber-400/15 px-5 py-4 overflow-hidden">
            <div class="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/40 to-transparent"></div>
            <div class="flex items-center justify-between mb-1.5">
              <div class="flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]"></span>
                <h3 class="text-[11px] text-amber-300/80 uppercase tracking-[0.14em] font-semibold">Observer Proper Time</h3>
              </div>
              <span
                class="text-[10px] font-mono px-2 py-0.5 rounded-full border"
                :class="isRunning
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                  : currentNTau > 0
                    ? 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                    : 'bg-white/5 text-gray-400 border-white/10'"
              >
                {{ isRunning ? 'RUNNING' : currentNTau > 0 ? 'PAUSED' : 'READY' }}
              </span>
            </div>
            <p class="font-mono text-3xl lg:text-4xl text-amber-300 font-light tracking-tight tabular-nums leading-tight">
              <template v-if="observerTimeDisplay.exp !== undefined">
                {{ observerTimeDisplay.value }}<span class="text-amber-300/55 mx-1.5 text-[0.75em]">×</span>10<sup class="text-[0.55em] text-amber-200 ml-0.5">{{ observerTimeDisplay.exp }}</sup>
                <span v-if="observerTimeDisplay.unit" class="text-[0.68em] text-amber-300/75 ml-1.5">{{ observerTimeDisplay.unit }}</span>
              </template>
              <template v-else>
                {{ observerTimeDisplay.value }}<span v-if="observerTimeDisplay.unit" class="text-[0.68em] text-amber-300/75 ml-1.5">{{ observerTimeDisplay.unit }}</span>
              </template>
            </p>
            <p class="text-gray-400 mt-2.5 text-xs truncate">
              {{ observerTimeReference }}
            </p>
          </div>
        </div>
      </div>

      <!-- Main Visualization -->
      <div
        class="relative overflow-hidden transition-[height] duration-300"
        :class="showInstructions ? 'h-[340px] flex-none' : 'flex-1 min-h-[300px]'"
      >
        <Visualization
          :solar-mass="safeMass"
          :n-faller="nFaller"
          :n-observer="nObserver"
          :n-current-faller="currentState.object1.n"
          :reset-counter="resetCounter"
        />
      </div>

      <!-- Instructions Section -->
      <div
        class="flex flex-col border-t border-white/[0.08] min-h-0"
        :class="showInstructions ? 'flex-1' : 'flex-none'"
      >
        <Instructions
          :expanded="showInstructions"
          :physics-engine="physicsEngine"
          @toggle="toggleInstructions"
        />
      </div>
    </div>
  </div>
</template>
