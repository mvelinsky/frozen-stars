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
  const planckLength = 1.616e-35
  const logPlancks = logMeters - Math.log10(planckLength)

  // Handle extreme sub-Planck values without floating-point underflow
  if (logPlancks < -20) {
    return `10^${logPlancks.toFixed(1)} ℓ_P (vastly sub-Planck)`
  }

  const meters = Math.pow(10, logMeters)
  const plancks = meters / planckLength

  if (plancks < 0.01) {
    return `${plancks.toExponential(2)} ℓ_P (sub-Planck)`
  }
  if (plancks < 1) {
    return `${plancks.toFixed(3)} ℓ_P (sub-Planck)`
  }
  if (plancks < 10) {
    return `${plancks.toFixed(2)} ℓ_P (quantum gravity scale)`
  }
  if (plancks < 1e3) {
    return `${plancks.toFixed(1)} ℓ_P (string scale)`
  }
  if (plancks < 1e6) {
    return `${(plancks / 1e3).toFixed(2)}k ℓ_P (GUT scale)`
  }
  if (plancks < 1e9) {
    return `${(plancks / 1e6).toFixed(2)}M ℓ_P (10 trillion× smaller than proton)`
  }
  if (plancks < 1e12) {
    return `${(plancks / 1e9).toFixed(2)}B ℓ_P (10 billion× smaller than proton)`
  }
  if (plancks < 1e15) {
    return `${(plancks / 1e12).toFixed(2)}T ℓ_P (10,000× smaller than proton)`
  }
  if (plancks < 1e18) {
    return `${(plancks / 1e15).toFixed(2)}Q ℓ_P (electroweak scale)`
  }

  if (meters < 1e-18) return `${(meters * 1e18).toFixed(2)} am (subatomic)`
  if (meters < 1e-15) return `${(meters * 1e15).toFixed(2)} fm (nuclear scale)`
  if (meters < 1e-10) return `${(meters * 1e12).toFixed(2)} pm (atomic scale)`
  if (meters < 1e-9) return `${(meters * 1e9).toFixed(2)} nm (molecular)`
  if (meters < 1e-6) return `${(meters * 1e6).toFixed(2)} μm (cellular)`
  if (meters < 1e-3) return `${(meters * 1e3).toFixed(2)} mm (microscopic)`
  if (meters < 1) return `${(meters * 100).toFixed(2)} cm`
  if (meters < 1000) return `${meters.toFixed(2)} m`
  if (meters < 100000) return `${(meters / 1000).toFixed(2)} km`

  const earthRadius = 6.371e6
  if (meters < earthRadius * 100) {
    return `${(meters / earthRadius).toFixed(2)} Earth radii`
  }

  const AU = 1.496e11
  if (meters < AU) {
    return `${(meters / 1e9).toFixed(2)} Gm (${(meters / earthRadius).toFixed(0)}× Earth)`
  }
  if (meters < AU * 100) {
    return `${(meters / AU).toFixed(3)} AU`
  }
  if (meters < AU * 100000) {
    return `${(meters / AU).toFixed(1)} AU (solar system)`
  }

  const lightYear = 9.461e15
  if (meters < lightYear * 1000) {
    return `${(meters / lightYear).toFixed(2)} light-years`
  }

  const parsec = 3.086e16
  if (meters < parsec * 1000) {
    return `${(meters / parsec).toFixed(2)} parsecs`
  }
  if (meters < parsec * 1e6) {
    return `${(meters / parsec / 1000).toFixed(2)} kpc (galactic)`
  }
  if (meters < parsec * 1e9) {
    return `${(meters / parsec / 1e6).toFixed(2)} Mpc (cosmic)`
  }

  return `${(meters / lightYear).toExponential(2)} ly (cosmological)`
})
</script>

<template>
  <span class="font-mono text-gray-300 tabular-nums">{{ formattedDistance }}</span>
</template>
