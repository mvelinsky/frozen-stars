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
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5">
          <div class="w-5 h-5 rounded-full bg-black ring-1 ring-amber-400/60 shadow-[0_0_10px_rgba(251,191,36,0.28)]"></div>
          <h1 class="text-sm font-semibold tracking-tight text-white">Frozen Stars</h1>
        </div>
        <a
          href="https://github.com/mvelinsky/frozen-stars"
          target="_blank"
          rel="noopener noreferrer"
          title="View source on GitHub"
          aria-label="View source on GitHub"
          class="p-1.5 rounded-md text-gray-500 hover:text-gray-200 hover:bg-white/[0.06] transition-colors"
        >
          <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path fill-rule="evenodd" clip-rule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
          </svg>
        </a>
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
