<script setup lang="ts">
import { computed } from 'vue'
import { createUnits } from '../engine/units'
import HumanReadableDistance from './HumanReadableDistance.vue'
import HumanReadableMass from './HumanReadableMass.vue'

const props = defineProps<{
  mass: number
  nFaller: number
  nObserver: number
}>()

const emit = defineEmits<{
  'update:mass': [value: number]
  'update:nFaller': [value: number]
  'update:nObserver': [value: number]
}>()

const safeMass = computed(() => (Number.isFinite(props.mass) && props.mass >= 0.01 ? props.mass : 10))
const units = computed(() => createUnits(safeMass.value))

const massPresets = [
  { label: '10 M☉', value: 10, title: 'Stellar black hole' },
  { label: 'Sgr A*', value: 4.3e6, title: 'Sagittarius A* (4.3M M☉)' },
  { label: 'M87*', value: 6.5e9, title: 'M87* (6.5B M☉)' },
]

function onMassInput(event: Event) {
  const raw = Number((event.target as HTMLInputElement).value)
  if (Number.isFinite(raw) && raw > 0) {
    emit('update:mass', raw)
  }
}

function onUpdateFaller(value: number) {
  // Faller can't go below observer (must stay closer to horizon)
  emit('update:nFaller', Math.max(value, props.nObserver + 0.1))
}

function onUpdateObserver(value: number) {
  // Observer can't go above faller (must stay farther from horizon)
  emit('update:nObserver', Math.min(value, props.nFaller - 0.1))
}

function formatRs(km: number): string {
  if (km >= 1e9) return `${(km / 1e9).toFixed(2)}B km`
  if (km >= 1e6) return `${(km / 1e6).toFixed(2)}M km`
  if (km >= 1e3) return `${(km / 1e3).toFixed(2)}k km`
  return `${km.toFixed(2)} km`
}

function formatMassShort(m: number): string {
  if (m >= 1e9) return `${(m / 1e9).toFixed(2)}B M☉`
  if (m >= 1e6) return `${(m / 1e6).toFixed(2)}M M☉`
  if (m >= 1e3) return `${(m / 1e3).toFixed(1)}k M☉`
  return `${m} M☉`
}
</script>

<template>
  <div class="p-5 space-y-5">
    <h2 class="text-[11px] font-semibold text-gray-400 uppercase tracking-[0.14em]">Parameters</h2>

    <!-- Mass Input -->
    <div class="flex flex-col gap-2">
      <label class="flex justify-between items-center text-xs">
        <span class="text-gray-400">Black Hole Mass</span>
        <span class="font-mono text-blue-300 tabular-nums">{{ formatMassShort(safeMass) }}</span>
      </label>
      <input
        type="number"
        :value="mass"
        @input="onMassInput"
        min="0.1"
        step="any"
        class="w-full px-2.5 py-1.5 bg-[#121526] border border-white/10 rounded-lg text-gray-200 text-xs font-mono focus:outline-none focus:border-blue-400/50"
      />
      <!-- Presets -->
      <div class="grid grid-cols-3 gap-1.5">
        <button
          v-for="preset in massPresets"
          :key="preset.label"
          type="button"
          :title="preset.title"
          @click="emit('update:mass', preset.value)"
          :class="[
            'py-1 text-[11px] font-mono rounded-md border transition-colors cursor-pointer',
            Math.abs(safeMass - preset.value) / preset.value < 0.01
              ? 'bg-blue-500/20 text-blue-300 border-blue-400/40'
              : 'bg-white/[0.03] text-gray-400 border-white/[0.08] hover:text-gray-200 hover:bg-white/[0.06]'
          ]"
        >
          {{ preset.label }}
        </button>
      </div>
      <div class="flex justify-between items-start gap-2 pt-0.5">
        <span class="text-[11px] text-gray-500 font-mono">rₛ = {{ formatRs(units.rs_km) }}</span>
        <HumanReadableMass :solar-mass="safeMass" />
      </div>
    </div>

    <!-- nFaller Slider -->
    <div class="flex flex-col gap-1.5">
      <label class="flex justify-between items-center text-xs">
        <span class="text-gray-400">Faller Start (n)</span>
        <span class="font-mono text-blue-300 tabular-nums">{{ nFaller.toFixed(1) }}</span>
      </label>
      <input
        type="range"
        :value="nFaller"
        @input="onUpdateFaller(Number(($event.target as HTMLInputElement).value))"
        min="-10"
        max="2"
        step="0.1"
        class="slider-reversed cosmic-slider w-full"
      />
      <div class="flex justify-between items-start gap-2">
        <span class="text-[11px] text-gray-500">From horizon:</span>
        <HumanReadableDistance :solar-mass="safeMass" :n="nFaller" />
      </div>
    </div>

    <!-- nObserver Slider -->
    <div class="flex flex-col gap-1.5">
      <label class="flex justify-between items-center text-xs">
        <span class="text-gray-400">Observer (n)</span>
        <span class="font-mono text-amber-300 tabular-nums">{{ nObserver.toFixed(1) }}</span>
      </label>
      <input
        type="range"
        :value="nObserver"
        @input="onUpdateObserver(Number(($event.target as HTMLInputElement).value))"
        min="-10"
        max="2"
        step="0.1"
        class="slider-reversed cosmic-slider w-full"
      />
      <div class="flex justify-between items-start gap-2">
        <span class="text-[11px] text-gray-500">From horizon:</span>
        <HumanReadableDistance :solar-mass="safeMass" :n="nObserver" />
      </div>
    </div>

    <!-- Scale Reference -->
    <div class="pt-4 border-t border-white/[0.06]">
      <div class="text-[10px] font-semibold text-gray-500 mb-2 uppercase tracking-[0.14em]">Log Coordinate (n)</div>
      <div class="flex flex-col gap-1 text-[11px]">
        <div class="flex justify-between">
          <span class="font-mono text-blue-300/80">n = -2</span>
          <span class="text-gray-500">100× rₛ above horizon</span>
        </div>
        <div class="flex justify-between">
          <span class="font-mono text-blue-300/80">n = 0</span>
          <span class="text-gray-500">1× rₛ above horizon</span>
        </div>
        <div class="flex justify-between">
          <span class="font-mono text-blue-300/80">n = 2</span>
          <span class="text-gray-500">0.01× rₛ above horizon</span>
        </div>
        <div class="flex justify-between">
          <span class="font-mono text-blue-300/80">n → ∞</span>
          <span class="text-gray-500">event horizon (r = rₛ)</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Reversed direction for slider - higher value = closer to horizon (left) */
.slider-reversed {
  direction: rtl;
}
</style>
