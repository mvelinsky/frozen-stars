<script setup lang="ts">
import { ref } from 'vue'
import katex from 'katex'

const activeTab = ref<'main' | 'simulation' | 'physics' | 'faq'>('main')

const props = defineProps<{ expanded: boolean; physicsEngine: 'dramatic' | 'advanced' }>()
const emit = defineEmits<{ toggle: [] }>()

function selectTab(tab: 'main' | 'simulation' | 'physics' | 'faq') {
  activeTab.value = tab
  if (!props.expanded) {
    emit('toggle')
  }
}

// Helper to render LaTeX with KaTeX
function renderLatex(latex: string): string {
  try {
    return katex.renderToString(latex, {
      displayMode: false,
      throwOnError: false,
      trust: true,
    })
  } catch {
    return latex
  }
}

const faqItems = [
  { q: "Isn't this just a coordinate artifact?", a: 'Coordinate time approaching infinity is telling you something physical: the crossing takes infinite time as measured by stationary observers at any finite radius. You can switch to Kruskal coordinates where the crossing happens at finite coordinate values, but Kruskal coordinates implicitly assume time extends to t = ∞. If the universe ends at finite t, the Kruskal extension describes regions causally disconnected from the external universe.' },
  { q: "What about the infalling observer's experience?", a: 'The infalling observer definitely experiences crossing in finite proper time (~278 microseconds for a 10 M☉ black hole starting at 2 rₛ). The question isn\'t "what does B experience?" but "what exists in the observable universe from external frame A?" These can have different answers when events require infinite coordinate time.' },
  { q: "Can't we observe black holes with LIGO?", a: 'LIGO observes ultra-compact objects producing gravitational waves consistent with objects very close to r = 2M. The ringdown signals from an object at r = 2M + ε (frozen star) are nearly indistinguishable from r = 2M (true black hole) for arbitrarily small ε. To date, no observation definitively confirms event horizon crossing. Some research groups search for "echoes" that would indicate a surface rather than a horizon, but results remain inconclusive.' },
  { q: 'Is this a fringe position?', a: 'The "frozen star" interpretation was the original understanding (Wheeler, 1950s) before Kruskal-Szekeres coordinates (1960) enabled working with the maximal extension. Recent years have seen renewed serious discussion (Mersini-Houghton, Vachaspati, others) as quantum gravity has failed to resolve black hole paradoxes in 70+ years. The position is scientifically defensible: assert only what\'s operationally verifiable rather than mathematical extensions into causally inaccessible regions.' },
  { q: 'Where does GR break down?', a: 'GR\'s equations remain valid at all radii r > 2M shown here. The Schwarzschild metric is smooth and well-defined. The "breakdown" isn\'t mathematical—it\'s interpretational: does the maximal extension represent physical reality, or just mathematical possibility?' },
  { q: 'Why does standard physics claim black holes exist?', a: 'Most physicists treat the Kruskal extension as physically real, not just mathematically valid. This is a philosophical choice: trust the complete mathematical solution over operational verifiability. Both positions use the same GR equations; they disagree on what "exists" means for regions requiring infinite coordinate time to verify.' },
  { q: 'What would prove horizons are real?', a: 'Detecting distinctive signatures impossible for frozen stars: gravitational wave echoes from a surface (absent in true horizons), or quantum gravity effects that allow finite-time crossing. Neither has been observed. Until then, "frozen star" and "true black hole" remain observationally equivalent.' }
]
</script>

<template>
  <div class="flex flex-col h-full min-h-0 bg-[#080a12]">
    <!-- Header Bar -->
    <div
      class="flex items-center justify-between border-b border-white/[0.07] px-6 py-1.5 cursor-pointer hover:bg-white/[0.02] transition-colors select-none"
      @click="$emit('toggle')"
    >
      <div class="flex gap-1">
        <button
          v-for="tab in ([
            { id: 'main', label: 'What am I looking at?' },
            { id: 'simulation', label: 'How to Use' },
            { id: 'physics', label: 'Physics Engine' },
            { id: 'faq', label: 'FAQ' },
          ] as const)"
          :key="tab.id"
          type="button"
          @click.stop="selectTab(tab.id)"
          :class="[
            'px-3.5 py-2 text-xs font-medium transition-colors border-b-2 -mb-px cursor-pointer',
            activeTab === tab.id && expanded
              ? 'border-blue-400 text-blue-300'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          ]"
        >
          {{ tab.label }}
        </button>
      </div>

      <button
        type="button"
        @click.stop="$emit('toggle')"
        class="p-1.5 text-gray-400 hover:text-gray-200 transition-colors rounded-md hover:bg-white/[0.06] cursor-pointer"
        :title="expanded ? 'Collapse panel' : 'Expand panel'"
      >
        <svg class="w-4 h-4 transition-transform duration-200" :class="{ 'rotate-180': expanded }" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
    </div>

    <!-- Content -->
    <div v-if="expanded" class="flex-1 overflow-y-auto px-8 py-6">
      <!-- Main Text Tab -->
      <div v-if="activeTab === 'main'" class="max-w-3xl space-y-5">
        <div>
          <h1 class="text-lg font-semibold text-blue-300">Black Holes Take Infinite Time to Form</h1>
          <p class="text-xs text-gray-500 mt-1">GR's Prediction: Frozen Stars, Not Black Holes</p>
        </div>

        <p class="text-sm text-gray-300 leading-relaxed">
          This simulation demonstrates a geometric consequence of Einstein's General Relativity that's often overlooked: from the perspective of any external observer, an event horizon never forms in finite time.
        </p>

        <p class="text-sm text-gray-300 leading-relaxed">
          When an object falls toward a black hole, two reference frames tell seemingly different stories. The infalling object experiences a smooth journey and crosses the event horizon in finite proper time—typically microseconds to hours depending on black hole mass. However, from the perspective of a distant stationary observer using Schwarzschild coordinates, the crossing occurs at coordinate time t → ∞.
        </p>

        <p class="text-sm text-gray-300 leading-relaxed">
          This isn't a visual illusion or communication delay. You can verify the object remains outside the horizon by sending light signals: at any finite coordinate time t, a photon sent from the external observer will reach the infalling object before it crosses, and the reflected signal will return. Use the <span class="text-cyan-300 font-medium">Ping Faller (Light)</span> button in the viewport to test this at any stage.
        </p>

        <p class="text-sm text-gray-300 leading-relaxed">
          The critical question: If our universe has a finite lifetime—whether ending in heat death, Big Rip, or any other finite-coordinate-time event—what does it mean for something to "cross the horizon" at t = ∞?
        </p>

        <div class="pt-2">
          <h2 class="text-sm font-semibold text-blue-300 mb-3">Two Interpretations</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="bg-white/[0.025] border border-white/[0.07] rounded-xl p-4">
              <strong class="text-xs uppercase tracking-wider text-blue-300">Orthodox view</strong>
              <p class="text-xs text-gray-400 leading-relaxed mt-2">
                The interior "exists" in the maximal analytic extension of the spacetime (Kruskal-Szekeres coordinates), even though no external observer can verify this before the universe ends.
              </p>
            </div>
            <div class="bg-white/[0.025] border border-white/[0.07] rounded-xl p-4">
              <strong class="text-xs uppercase tracking-wider text-amber-300">Frozen star view</strong>
              <p class="text-xs text-gray-400 leading-relaxed mt-2">
                Only assert what's operationally verifiable. If external observers can signal the infalling matter until the universe ends, then from the external universe's perspective, no horizon has formed—only ultra-compact objects arbitrarily close to r = 2M.
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- Simulation Instructions Tab -->
      <div v-else-if="activeTab === 'simulation'" class="max-w-3xl space-y-6">
        <h2 class="text-base font-semibold text-blue-300">How to Use the Simulation</h2>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div class="bg-white/[0.03] border border-white/[0.07] p-3.5 rounded-xl">
            <span class="text-blue-300 font-medium text-xs">Start / Pause (Space)</span>
            <p class="text-gray-400 text-xs mt-1 leading-relaxed">Runs or pauses continuous infall at 30 ticks/second. Automatically downscales timescales as you approach the horizon.</p>
          </div>
          <div class="bg-white/[0.03] border border-white/[0.07] p-3.5 rounded-xl">
            <span class="text-rose-300 font-medium text-xs">Reset Simulation (R)</span>
            <p class="text-gray-400 text-xs mt-1 leading-relaxed">Stops playback, returns the faller to its starting position, restores the default timescale, and resets camera zoom to 1×.</p>
          </div>
          <div class="bg-white/[0.03] border border-white/[0.07] p-3.5 rounded-xl">
            <span class="text-emerald-300 font-medium text-xs">Step &amp; Skip</span>
            <p class="text-gray-400 text-xs mt-1 leading-relaxed"><strong class="text-gray-300">Step</strong> advances by 1 tick of proper time. <strong class="text-gray-300">Skip</strong> jumps directly to 1 tick before the horizon at the active timescale.</p>
          </div>
          <div class="bg-white/[0.03] border border-white/[0.07] p-3.5 rounded-xl">
            <span class="text-purple-300 font-medium text-xs">Horizon Approach Scrubber (n<sub>τ</sub>)</span>
            <p class="text-gray-400 text-xs mt-1 leading-relaxed">Scrub logarithmically across orders of magnitude (10⁻ⁿ of remaining proper time). Autozoom smoothly tracks the faller in both directions.</p>
          </div>
        </div>

        <div class="bg-white/[0.025] border border-white/[0.07] p-4 rounded-xl space-y-2">
          <h3 class="text-xs font-semibold text-blue-200 uppercase tracking-wider">Auto-Downscale &amp; Stop Margin</h3>
          <p class="text-gray-400 text-xs leading-relaxed">
            When <span class="text-gray-200">Auto-downscale near horizon</span> is enabled, reaching 1 tick before the horizon automatically shifts to the next finer timescale (e.g. 1 μs → 1 ns → 1 ps → … → 10⁻⁸¹ s) so you can watch the observer's clock race past the heat death of the universe while the faller never quite crosses.
          </p>
        </div>
      </div>

      <!-- Physics Engine Tab -->
      <div v-else-if="activeTab === 'physics'" class="max-w-3xl space-y-6">
        <h2 class="text-base font-semibold text-blue-300">
          Physics Engine: {{ physicsEngine === 'dramatic' ? 'Dramatic' : 'Advanced (Exact Geodesics)' }}
        </h2>

        <div v-if="physicsEngine === 'dramatic'" class="space-y-5">
          <p class="text-sm text-gray-300 leading-relaxed">
            The <span class="text-blue-300 font-medium">Dramatic engine</span> uses simplified scaling approximations designed for real-time visualization, highlighting extreme observer time dilation early in the fall.
          </p>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div class="bg-white/[0.03] border border-white/[0.07] p-4 rounded-xl">
              <p class="text-blue-300 text-xs font-medium mb-2">Logarithmic Coordinate</p>
              <div v-html="renderLatex('n = -\\log_{10}\\left(\\frac{r - r_s}{r_s}\\right)')"></div>
              <p class="text-gray-500 text-[11px] mt-2">Maintains full precision arbitrarily close to rₛ</p>
            </div>

            <div class="bg-white/[0.03] border border-white/[0.07] p-4 rounded-xl">
              <p class="text-blue-300 text-xs font-medium mb-2">Infall Trajectory</p>
              <div v-html="renderLatex('n(\\tau) = n_0 - \\log_{10}\\left(1 - \\frac{\\tau}{\\tau_{\\max}}\\right)')"></div>
              <p class="text-gray-500 text-[11px] mt-2">Logarithmic approach to horizon as τ → τ<sub>max</sub></p>
            </div>

            <div class="bg-white/[0.03] border border-white/[0.07] p-4 rounded-xl">
              <p class="text-blue-300 text-xs font-medium mb-2">Coordinate Time</p>
              <div v-html="renderLatex('t(n) = 10^n - 10^{n_0}')"></div>
              <p class="text-gray-500 text-[11px] mt-2">Diverges exponentially as n → ∞</p>
            </div>

            <div class="bg-white/[0.03] border border-white/[0.07] p-4 rounded-xl">
              <p class="text-blue-300 text-xs font-medium mb-2">Stationary Observer Time</p>
              <div v-html="renderLatex('\\tau_{\\text{obs}} = t \\sqrt{1 - \\frac{r_s}{r}}')"></div>
              <p class="text-gray-500 text-[11px] mt-2">Gravitational time dilation at observer radius</p>
            </div>
          </div>
        </div>

        <div v-else class="space-y-5">
          <p class="text-sm text-gray-300 leading-relaxed">
            The <span class="text-purple-300 font-medium">Advanced engine</span> implements exact radial Schwarzschild geodesics with cycloid parameterization and asymptotic extrapolation for arbitrarily high n.
          </p>

          <div class="space-y-3">
            <div class="bg-white/[0.03] border border-white/[0.07] p-4 rounded-xl">
              <p class="text-purple-300 text-xs font-medium mb-2">Cycloid Parameterization</p>
              <div class="space-y-2">
                <div v-html="renderLatex('r(\\eta) = \\frac{R}{2}(1 + \\cos \\eta)')"></div>
                <div v-html="renderLatex('\\tau(\\eta) = \\frac{\\tau_s}{\\pi}(\\eta + \\sin \\eta), \\quad \\tau_s = \\pi\\sqrt{\\frac{R^3}{4}}')"></div>
              </div>
              <p class="text-gray-500 text-[11px] mt-2">Exact solution for radial freefall from rest at r = R</p>
            </div>

            <div class="bg-white/[0.03] border border-white/[0.07] p-4 rounded-xl">
              <p class="text-purple-300 text-xs font-medium mb-2">Near-Horizon Linearization &amp; Extrapolation</p>
              <div class="space-y-2">
                <div v-html="renderLatex('r - r_s \\approx E(\\tau_h - \\tau)')"></div>
                <div v-html="renderLatex('t(n) \\approx t_{\\text{anchor}} + \\ln(10)\\cdot(n - n_{\\text{anchor}}), \\quad n \\gg 1')"></div>
              </div>
              <p class="text-gray-500 text-[11px] mt-2">Avoids IEEE 754 underflow deep in the near-horizon regime</p>
            </div>
          </div>
        </div>
      </div>

      <!-- FAQ Tab -->
      <div v-else-if="activeTab === 'faq'" class="max-w-3xl space-y-5">
        <div v-for="(item, index) in faqItems" :key="index" class="border-b border-white/[0.06] pb-5 last:border-0">
          <p class="text-sm text-blue-300 font-medium mb-1.5">{{ item.q }}</p>
          <p class="text-xs text-gray-400 leading-relaxed">{{ item.a }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
