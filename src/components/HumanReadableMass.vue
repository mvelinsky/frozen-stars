<script setup lang="ts">
import { computed } from 'vue'
import { M_SUN } from '../engine/units'

const props = defineProps<{
  solarMass: number
}>()

const massKg = computed(() => props.solarMass * M_SUN)

const formattedMass = computed(() => {
  const kg = massKg.value
  if (!Number.isFinite(kg) || kg <= 0) return '—'
  const exp = Math.floor(Math.log10(kg))
  const mantissa = kg / Math.pow(10, exp)
  return `${mantissa.toFixed(2)} × 10^${exp} kg`
})

const approximateExample = computed(() => {
  const m = props.solarMass

  if (m < 0.1) return 'sub-stellar'
  if (m < 0.8) return 'red dwarf mass'
  if (m < 1.5) return '≈ Solar mass'
  if (m < 3) return '≈ Sirius A (2 M☉)'
  if (m < 20) return 'stellar-mass BH'
  if (m < 100) return 'heavy stellar BH'
  if (m < 1e5) return 'intermediate-mass BH'
  if (m < 1e6) return 'small supermassive BH'
  if (m < 1e7) return '≈ Sgr A* (4.3M M☉)'
  if (m < 1e9) return 'supermassive BH'
  if (m < 2e10) return '≈ M87* (6.5B M☉)'
  return '≈ TON 618 class (ultramassive)'
})
</script>

<template>
  <div class="flex flex-col items-end text-right">
    <span class="font-mono text-blue-300/90 text-[11px] tabular-nums">{{ formattedMass }}</span>
    <span class="text-[11px] text-gray-500">{{ approximateExample }}</span>
  </div>
</template>
