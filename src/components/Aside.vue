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
  <aside class="w-[292px] flex-none h-full bg-[#0a0c15] border-r border-white/[0.06] flex flex-col">
    <!-- Minimal Header -->
    <header class="px-5 pt-5 pb-4">
      <div class="flex items-center gap-2.5">
        <div class="w-5 h-5 rounded-full bg-black ring-1 ring-amber-400/60 shadow-[0_0_10px_rgba(251,191,36,0.28)]"></div>
        <h1 class="text-sm font-semibold tracking-tight text-white">Frozen Stars</h1>
      </div>

      <!-- Segmented Engine Switch -->
      <div class="mt-4 flex bg-white/[0.04] rounded-lg p-0.5">
        <button
          type="button"
          @click="emit('update:physicsEngine', 'dramatic')"
          :class="[
            'flex-1 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer',
            physicsEngine === 'dramatic'
              ? 'bg-white/10 text-white'
              : 'text-gray-500 hover:text-gray-300'
          ]"
        >
          Dramatic
        </button>
        <button
          type="button"
          @click="emit('update:physicsEngine', 'advanced')"
          :class="[
            'flex-1 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer',
            physicsEngine === 'advanced'
              ? 'bg-white/10 text-white'
              : 'text-gray-500 hover:text-gray-300'
          ]"
        >
          Advanced
        </button>
      </div>
    </header>

    <!-- Scrollable content -->
    <div class="flex-1 overflow-y-auto px-5 pb-6 space-y-7">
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

      <div class="h-px bg-white/[0.06]"></div>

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
