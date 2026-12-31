<script setup lang="ts">
import { ref } from 'vue'
import Controls from './Controls.vue'
import SimulationControls from './SimulationControls.vue'

defineProps<{
  mass: number
  nFaller: number
  nObserver: number
  currentNTau: number
  physicsEngine: 'dramatic' | 'advanced'
  isRunning: boolean
  tauMax: number
  tauToSeconds: (tau: number) => number
  resetCounter: number
}>()

const emit = defineEmits<{
  'update:mass': [value: number]
  'update:nFaller': [value: number]
  'update:nObserver': [value: number]
  'update:currentNTau': [value: number]
  'update:physicsEngine': [value: 'dramatic' | 'advanced']
  'update:isRunning': [value: boolean]
  'reset': []
}>()

const simControlsRef = ref<InstanceType<typeof SimulationControls> | null>(null)

defineExpose({
  togglePlayPause: () => simControlsRef.value?.togglePlayPause(),
})
</script>

<template>
  <aside class="w-80 flex-none h-full bg-[#0b0d17] border-r border-white/[0.08] flex flex-col">
    <!-- Header -->
    <header class="px-5 py-4 border-b border-white/[0.08]">
      <div class="flex items-center gap-2.5">
        <div class="w-6 h-6 rounded-full bg-black border border-amber-400/50 shadow-[0_0_12px_rgba(251,191,36,0.35)] flex items-center justify-center">
          <div class="w-2.5 h-2.5 rounded-full bg-black ring-1 ring-amber-300/60"></div>
        </div>
        <div>
          <h1 class="text-sm font-semibold tracking-tight text-white">Frozen Stars</h1>
          <p class="text-[11px] text-gray-500">Schwarzschild Horizon Simulator</p>
        </div>
      </div>

      <!-- Physics Engine Switch -->
      <div class="mt-3.5 flex items-center gap-2">
        <span class="text-[10px] text-gray-500 uppercase tracking-widest font-medium">Engine</span>
        <div class="flex-1 flex bg-white/[0.04] border border-white/[0.06] rounded-lg p-0.5">
          <button
            type="button"
            @click="emit('update:physicsEngine', 'dramatic')"
            :class="[
              'flex-1 py-1 text-xs font-medium rounded-md transition-all cursor-pointer',
              physicsEngine === 'dramatic'
                ? 'bg-blue-500/90 text-white shadow-sm'
                : 'text-gray-400 hover:text-gray-200'
            ]"
          >
            Dramatic
          </button>
          <button
            type="button"
            @click="emit('update:physicsEngine', 'advanced')"
            :class="[
              'flex-1 py-1 text-xs font-medium rounded-md transition-all cursor-pointer',
              physicsEngine === 'advanced'
                ? 'bg-purple-500/90 text-white shadow-sm'
                : 'text-gray-400 hover:text-gray-200'
            ]"
          >
            Advanced
          </button>
        </div>
      </div>
    </header>

    <!-- Scrollable content -->
    <div class="flex-1 overflow-y-auto">
      <!-- Simulation Section (placed at top for immediate access) -->
      <div class="px-5 py-4 border-b border-white/[0.08]">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-[11px] font-semibold text-gray-400 uppercase tracking-[0.14em]">Simulation</h2>
          <span class="text-[10px] text-gray-600 font-mono">Space · R</span>
        </div>
        <SimulationControls
          ref="simControlsRef"
          :tau-max="tauMax"
          :current-n-tau="currentNTau"
          :tau-to-seconds="tauToSeconds"
          :reset-counter="resetCounter"
          @update:current-n-tau="emit('update:currentNTau', $event)"
          @update:is-running="emit('update:isRunning', $event)"
          @reset="emit('reset')"
        />
      </div>

      <!-- Parameters Section -->
      <Controls
        :mass="mass"
        :n-faller="nFaller"
        :n-observer="nObserver"
        @update:mass="emit('update:mass', $event)"
        @update:n-faller="emit('update:nFaller', $event)"
        @update:n-observer="emit('update:nObserver', $event)"
      />
    </div>
  </aside>
</template>
