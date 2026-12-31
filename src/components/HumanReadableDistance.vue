<script setup lang="ts">
import { computed } from 'vue'
import { createUnits } from '../engine/units'

const props = defineProps<{
  solarMass: number
  n: number
}>()

const units = computed(() => createUnits(props.solarMass))

// Distance from horizon: (r - rs) = rs * 10^(-n)
const distanceKm = computed(() => {
  return units.value.rs_km * Math.pow(10, -props.n)
})

const formattedDistance = computed(() => {
  const km = distanceKm.value
  if (!Number.isFinite(km)) return '∞'
  if (km < 1e-3) return `${(km * 1e6).toFixed(1)} mm`
  if (km < 1) return `${(km * 1000).toFixed(1)} m`
  if (km < 1e3) return `${km.toFixed(2)} km`
  if (km < 1e6) return `${(km / 1e3).toFixed(2)}k km`
  const au = km / 1.496e8
  if (au < 0.1) return `${(km / 1e6).toFixed(2)}M km`
  if (au < 1e4) return `${au.toFixed(2)} AU`
  const ly = km / 9.461e12
  if (ly < 1e6) return `${ly.toFixed(2)} ly`
  return `${ly.toExponential(2)} ly`
})

const approximateExample = computed(() => {
  const km = distanceKm.value
  const au = km / 1.496e8

  if (km < 10) return ''
  if (km < 100) return '≈ city width'
  if (km < 2000) return '≈ small country'
  if (km < 20000) return '≈ Earth diameter'
  if (km < 200000) return '≈ half way to Moon'
  if (km < 600000) return '≈ Earth–Moon distance'
  if (km < 5e7) return `≈ ${(km / 384400).toFixed(0)}× Moon distance`
  if (au < 0.8) return '≈ Venus orbit'
  if (au < 1.4) return '≈ 1 AU (Earth orbit)'
  if (au < 3) return '≈ Mars orbit'
  if (au < 8) return '≈ Jupiter orbit'
  if (au < 20) return '≈ Saturn orbit'
  if (au < 60) return '≈ Pluto / Kuiper Belt'
  if (au < 2000) return '≈ outer Kuiper Belt'
  if (au < 1e5) return '≈ Oort Cloud'
  const ly = km / 9.461e12
  if (ly < 10) return '≈ Proxima Centauri scale'
  if (ly < 1000) return '≈ nearby stars'
  if (ly < 1e5) return '≈ Milky Way scale'
  return 'intergalactic scale'
})
</script>

<template>
  <div class="flex flex-col items-end text-right">
    <span class="font-mono text-blue-300/90 text-[11px] tabular-nums">{{ formattedDistance }}</span>
    <span v-if="approximateExample" class="text-[11px] text-gray-500">{{ approximateExample }}</span>
  </div>
</template>
