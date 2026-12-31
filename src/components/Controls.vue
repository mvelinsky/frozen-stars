<script setup lang="ts">
import { computed } from 'vue'
import { createUnits } from '../engine/units'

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
  { label: '10 M☉', value: 10 },
  { label: 'Sgr A*', value: 4.3e6 },
  { label: 'M87*', value: 6.5e9 },
]

function onMassInput(event: Event) {
  const raw = Number((event.target as HTMLInputElement).value)
  if (Number.isFinite(raw) && raw > 0) {
    emit('update:mass', raw)
  }
}

function onUpdateFaller(value: number) {
  emit('update:nFaller', Math.max(value, props.nObserver + 0.1))
}

function onUpdateObserver(value: number) {
  emit('update:nObserver', Math.min(value, props.nFaller - 0.1))
}

function formatDistanceFromHorizon(n: number): string {
  const km = units.value.rs_km * Math.pow(10, -n)
  if (!Number.isFinite(km)) return '∞'
  if (km < 1e-3) return `${(km * 1e6).toFixed(1)} mm`
  if (km < 1) return `${(km * 1000).toFixed(1)} m`
  if (km < 1e3) return `${km.toFixed(1)} km`
  if (km < 1e6) return `${(km / 1e3).toFixed(1)}k km`
  const au = km / 1.496e8
  if (au < 0.1) return `${(km / 1e6).toFixed(2)}M km`
  if (au < 1e4) return `${au.toFixed(2)} AU`
  const ly = km / 9.461e12
  if (ly < 1e6) return `${ly.toFixed(1)} ly`
  return `${ly.toExponential(1)} ly`
}

function formatRs(km: number): string {
  if (km >= 1e9) return `${(km / 1e9).toFixed(2)}B km`
  if (km >= 1e6) return `${(km / 1e6).toFixed(2)}M km`
  if (km >= 1e3) return `${(km / 1e3).toFixed(1)}k km`
  return `${km.toFixed(2)} km`
}
</script>

<template>
  <div class="space-y-5">
    <!-- Mass -->
    <div class="space-y-2">
      <div class="flex justify-between items-center text-xs">
        <span class="text-gray-400">Mass (M☉)</span>
        <span class="font-mono text-gray-500 text-[11px] tabular-nums">rₛ = {{ formatRs(units.rs_km) }}</span>
      </div>
      <input
        type="number"
        :value="mass"
        @input="onMassInput"
        min="0.1"
        step="any"
        class="w-full px-2.5 py-1.5 bg-white/[0.04] border border-white/[0.08] rounded-lg text-gray-200 text-xs font-mono focus:outline-none focus:border-blue-400/50"
      />
      <div class="grid grid-cols-3 gap-1.5">
        <button
          v-for="preset in massPresets"
          :key="preset.label"
          type="button"
          @click="emit('update:mass', preset.value)"
          :class="[
            'py-1 text-[11px] font-mono rounded-md transition-colors cursor-pointer',
            Math.abs(safeMass - preset.value) / preset.value < 0.01
              ? 'bg-white/12 text-white'
              : 'bg-white/[0.03] text-gray-500 hover:text-gray-300 hover:bg-white/[0.06]'
          ]"
        >
          {{ preset.label }}
        </button>
      </div>
    </div>

    <!-- Faller Start -->
    <div class="space-y-1.5">
      <div class="flex justify-between items-center text-xs">
        <span class="text-gray-400">Faller Start</span>
        <span class="font-mono text-gray-300 text-[11px] tabular-nums">{{ formatDistanceFromHorizon(nFaller) }}</span>
      </div>
      <input
        type="range"
        :value="nFaller"
        @input="onUpdateFaller(Number(($event.target as HTMLInputElement).value))"
        min="-10"
        max="2"
        step="0.1"
        class="slider-reversed cosmic-slider w-full"
      />
    </div>

    <!-- Observer Position -->
    <div class="space-y-1.5">
      <div class="flex justify-between items-center text-xs">
        <span class="text-gray-400">Observer</span>
        <span class="font-mono text-gray-300 text-[11px] tabular-nums">{{ formatDistanceFromHorizon(nObserver) }}</span>
      </div>
      <input
        type="range"
        :value="nObserver"
        @input="onUpdateObserver(Number(($event.target as HTMLInputElement).value))"
        min="-10"
        max="2"
        step="0.1"
        class="slider-reversed cosmic-slider w-full"
      />
    </div>
  </div>
</template>

<style scoped>
.slider-reversed {
  direction: rtl;
}
</style>
