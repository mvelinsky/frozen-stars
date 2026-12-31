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

const safeMass = computed(() => {
  const m = Number(mass.value)
  return Number.isFinite(m) && m >= 0.01 ? m : 10
})

const engine = computed(() => {
  const EngineClass = physicsEngine.value === 'dramatic' ? DramaticEngine : AdvancedEngine
  return new EngineClass({
    nFaller: nFaller.value,
    nObserver: nObserver.value,
  })
})

const tauMax = computed(() => engine.value.tauMax)

const currentNTau = ref<number>(0)
const isRunning = ref<boolean>(false)
const resetCounter = ref<number>(0)

const asideRef = ref<InstanceType<typeof Aside> | null>(null)
const units = computed(() => createUnits(safeMass.value))
const currentState = computed(() => engine.value.getStateByNTau(currentNTau.value))

function handleReset() {
  isRunning.value = false
  currentNTau.value = 0
  resetCounter.value++
}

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

const observerTimeDisplay = computed<FormattedTime>(() => {
  const tauObs = currentState.value.object2.tau
  const seconds = units.value.tauToSeconds(tauObs)
  if (Number.isFinite(seconds)) {
    return formatSecondsParts(seconds, 2)
  }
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
  if (seconds <= 0) return 'Stationary frame · ready'
  if (!Number.isFinite(seconds)) return 'Beyond Poincaré recurrence'
  const scale = timeScales.find(s => seconds < s.seconds * 10)
  return scale?.reference || 'Beyond 1 googol years'
})

const showInstructions = ref(true)

function toggleInstructions() {
  showInstructions.value = !showInstructions.value
}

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
      <!-- Clean Typographic Telemetry Strip -->
      <div class="flex-none bg-[#0a0c15] border-b border-white/[0.06] px-8 py-6">
        <div class="grid grid-cols-2 divide-x divide-white/[0.06] items-start">
          <!-- Faller -->
          <div class="pr-8">
            <div class="flex items-center gap-2 mb-2">
              <span class="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
              <span class="text-[11px] text-gray-400 uppercase tracking-[0.12em] font-medium">Faller Proper Time</span>
            </div>
            <p class="font-mono text-3xl lg:text-4xl text-blue-300 font-light tracking-tight tabular-nums leading-none">
              <template v-if="fallerTimeDisplay.exp !== undefined">
                {{ fallerTimeDisplay.value }}<span class="text-blue-300/45 mx-1 text-[0.75em]">×</span>10<sup class="text-[0.55em] text-blue-200 ml-0.5">{{ fallerTimeDisplay.exp }}</sup><span v-if="fallerTimeDisplay.unit" class="text-[0.65em] text-blue-300/70 ml-1.5">{{ fallerTimeDisplay.unit }}</span>
              </template>
              <template v-else>
                {{ fallerTimeDisplay.value }}<span v-if="fallerTimeDisplay.unit" class="text-[0.65em] text-blue-300/70 ml-1.5">{{ fallerTimeDisplay.unit }}</span>
              </template>
            </p>
            <p class="mt-2.5 text-xs text-gray-500 truncate">
              <DistanceToHorizon :solar-mass="safeMass" :n="currentState.object1.n" /> from horizon
            </p>
          </div>

          <!-- Observer -->
          <div class="pl-8">
            <div class="flex items-center gap-2 mb-2">
              <span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
              <span class="text-[11px] text-gray-400 uppercase tracking-[0.12em] font-medium">Observer Proper Time</span>
            </div>
            <p class="font-mono text-3xl lg:text-4xl text-amber-300 font-light tracking-tight tabular-nums leading-none">
              <template v-if="observerTimeDisplay.exp !== undefined">
                {{ observerTimeDisplay.value }}<span class="text-amber-300/45 mx-1 text-[0.75em]">×</span>10<sup class="text-[0.55em] text-amber-200 ml-0.5">{{ observerTimeDisplay.exp }}</sup><span v-if="observerTimeDisplay.unit" class="text-[0.65em] text-amber-300/70 ml-1.5">{{ observerTimeDisplay.unit }}</span>
              </template>
              <template v-else>
                {{ observerTimeDisplay.value }}<span v-if="observerTimeDisplay.unit" class="text-[0.65em] text-amber-300/70 ml-1.5">{{ observerTimeDisplay.unit }}</span>
              </template>
            </p>
            <p class="mt-2.5 text-xs text-gray-500 truncate">
              {{ observerTimeReference }}
            </p>
          </div>
        </div>
      </div>

      <!-- Main Visualization -->
      <div
        class="relative overflow-hidden transition-[height] duration-300"
        :class="showInstructions ? 'h-[350px] flex-none' : 'flex-1 min-h-[320px]'"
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
        class="flex flex-col border-t border-white/[0.06] min-h-0"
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
