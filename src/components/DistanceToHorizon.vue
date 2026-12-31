<script setup lang="ts">
import { computed } from 'vue'
import { createUnits } from '../engine/units'

const props = defineProps<{
  solarMass: number
  n: number
}>()

const units = computed(() => createUnits(props.solarMass))

const formattedDistance = computed(() => {
  if (!Number.isFinite(props.n)) return '0 m (at horizon)'

  const rsMeters = units.value.distanceToKm(1) * 1000
  const logMeters = Math.log10(rsMeters) - props.n
  const planckLength = 1.616255e-35
  const logPlancks = logMeters - Math.log10(planckLength)

  if (logPlancks < -20) {
    return `10^${logPlancks.toFixed(1)} ℓ_P (sub-Planck)`
  }

  const meters = Math.pow(10, logMeters)
  const plancks = meters / planckLength

  if (plancks < 0.01) return `${plancks.toExponential(2)} ℓ_P (sub-Planck)`
  if (plancks < 1) return `${plancks.toFixed(3)} ℓ_P (sub-Planck)`
  if (plancks < 10) return `${plancks.toFixed(2)} ℓ_P (Planck scale)`
  if (plancks < 1e3) return `${plancks.toFixed(1)} ℓ_P (string scale)`
  if (plancks < 1e6) return `${(plancks / 1e3).toFixed(2)}k ℓ_P (GUT scale)`
  if (plancks < 1e15) return `${plancks.toExponential(2)} ℓ_P`

  // SI subatomic through macroscopic (accurate 10^3 boundaries)
  if (meters < 1e-18) return `${(meters * 1e21).toFixed(2)} zm`
  if (meters < 1e-15) return `${(meters * 1e18).toFixed(2)} am (weak-force scale)`
  if (meters < 1e-12) return `${(meters * 1e15).toFixed(2)} fm (nuclear scale)`
  if (meters < 1e-9) return `${(meters * 1e12).toFixed(2)} pm (atomic scale)`
  if (meters < 1e-6) return `${(meters * 1e9).toFixed(2)} nm (molecular)`
  if (meters < 1e-3) return `${(meters * 1e6).toFixed(2)} μm (cellular)`
  if (meters < 1e-2) return `${(meters * 1e3).toFixed(2)} mm`
  if (meters < 1) return `${(meters * 100).toFixed(2)} cm`
  if (meters < 1000) return `${meters.toFixed(2)} m`
  if (meters < 1e6) return `${(meters / 1000).toFixed(2)} km`

  const AU = 1.496e11
  if (meters < AU * 0.05) return `${(meters / 1e6).toFixed(2)}k km`
  if (meters < AU * 1e4) return `${(meters / AU).toFixed(2)} AU`

  const lightYear = 9.461e15
  if (meters < lightYear * 1e3) return `${(meters / lightYear).toFixed(2)} ly`

  const parsec = 3.086e16
  if (meters < parsec * 1e3) return `${(meters / parsec).toFixed(2)} pc`
  if (meters < parsec * 1e6) return `${(meters / parsec / 1e3).toFixed(2)} kpc`
  if (meters < parsec * 1e9) return `${(meters / parsec / 1e6).toFixed(2)} Mpc`

  return `${(meters / lightYear).toExponential(2)} ly`
})
</script>

<template>
  <span class="font-mono text-gray-300 tabular-nums">{{ formattedDistance }}</span>
</template>
