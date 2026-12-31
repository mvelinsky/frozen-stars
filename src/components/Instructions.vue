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
  {
    q: "Isn't this just a coordinate artifact?",
    a: 'Schwarzschild coordinate time diverging to infinity reflects something operationally real for stationary external observers: no external observer at any finite radius ever observes the crossing occur. In Kruskal–Szekeres coordinates the crossing happens at finite coordinate values, but that extension covers regions lying strictly beyond t = ∞ in Schwarzschild coordinates.',
  },
  {
    q: "What about the infalling observer's experience?",
    a: 'The infalling observer experiences a smooth infall and crosses the event horizon in finite proper time (~278 microseconds for a 10 M☉ black hole starting at 2 rₛ). The tension is between what the infaller experiences on their own clock and what can ever be observed or verified from outside.',
  },
  {
    q: "Can't we observe black holes with LIGO?",
    a: 'LIGO observes ultra-compact objects whose gravitational waves closely match black hole mergers. However, the ringdown signal from an object hovering at r = 2M + ε can be nearly indistinguishable from a true horizon at r = 2M for sufficiently small ε. Research groups continue to search for late-time "echoes" that would point to a reflective surface rather than an absorbing horizon, with no conclusive detection so far.',
  },
  {
    q: 'Is the "frozen star" picture a fringe position?',
    a: 'Oppenheimer and Snyder (1939) first derived gravitational collapse freezing as seen from infinity, and Soviet physicists (notably Zel\'dovich and Novikov in the 1960s) popularized the term "frozen star" before Kruskal–Szekeres coordinates (1960) and Wheeler\'s term "black hole" (1967) became standard. In modern physics, most researchers treat the horizon and interior as physically real, though horizonless compact-object models and quantum back-reaction proposals remain active topics of research.',
  },
  {
    q: 'Where does GR break down?',
    a: 'Classical GR remains smooth and well-defined everywhere outside r = 2M (and even at the horizon itself, where curvature is finite). The real question is whether quantum gravity modifies the near-horizon regime before a classical horizon or singularity can form.',
  },
  {
    q: 'Why does standard physics treat black hole interiors as real?',
    a: 'Because the Schwarzschild coordinate singularity at r = 2M is removable by a coordinate change (such as Eddington–Finkelstein or Kruskal–Szekeres coordinates), and a freely falling observer crosses smoothly in finite proper time with finite local curvature. Standard GR therefore treats the maximal spacetime extension as physical.',
  },
  {
    q: 'How could observations distinguish horizons from horizonless objects?',
    a: 'Detecting gravitational-wave echoes or thermal emission from a physical surface would be strong evidence for a horizonless compact object (a frozen star or exotic compact object). Conversely, pure ringdown with no echoes and completely dark shadows are consistent with true event horizons, though ruling out arbitrarily small ε remains observationally challenging.',
  },
]
</script>

<template>
  <div class="flex flex-col h-full min-h-0 bg-[#080a12]">
    <!-- Header Bar -->
    <div
      class="flex items-center justify-between border-b border-white/[0.06] px-6 py-1 cursor-pointer hover:bg-white/[0.02] transition-colors select-none"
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
              ? 'border-blue-400 text-gray-100'
              : 'border-transparent text-gray-500 hover:text-gray-300'
          ]"
        >
          {{ tab.label }}
        </button>
      </div>

      <button
        type="button"
        @click.stop="$emit('toggle')"
        class="p-1.5 text-gray-500 hover:text-gray-200 transition-colors rounded-md hover:bg-white/[0.05] cursor-pointer"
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
          <h1 class="text-base font-semibold text-gray-100">Black Holes Take Infinite Coordinate Time to Form</h1>
          <p class="text-xs text-gray-500 mt-1">Comparing the infalling frame and a distant stationary observer in Schwarzschild spacetime</p>
        </div>

        <p class="text-sm text-gray-300 leading-relaxed">
          This simulation illustrates a striking consequence of Einstein's General Relativity: as an object falls toward a Schwarzschild black hole, two reference frames describe the journey very differently.
        </p>

        <p class="text-sm text-gray-300 leading-relaxed">
          On its own clock, the infalling object experiences a smooth fall and crosses the event horizon in finite proper time—typically microseconds to hours depending on black hole mass. In the Schwarzschild coordinate time of a distant stationary observer, however, the crossing is pushed out to t → ∞. Light emitted by the faller just before crossing arrives increasingly redshifted and delayed, so an external observer never sees the crossing complete.
        </p>

        <p class="text-sm text-gray-300 leading-relaxed">
          This raises a subtle conceptual question: if a black hole eventually evaporates via Hawking radiation in finite external time—or if the universe ends at a finite time (such as a Big Rip or vacuum decay)—what does it mean for an event to occur at Schwarzschild coordinate time t = ∞?
        </p>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div>
            <h2 class="text-xs uppercase tracking-wider text-blue-300 font-medium">Orthodox GR view</h2>
            <p class="text-xs text-gray-400 leading-relaxed mt-2">
              The divergence at r = 2M is a coordinate singularity of Schwarzschild time. In Kruskal–Szekeres coordinates, the infaller smoothly crosses the horizon in finite proper time and the interior is a genuine region of spacetime, even though no signal from inside can return to the exterior.
            </p>
          </div>
          <div>
            <h2 class="text-xs uppercase tracking-wider text-amber-300 font-medium">Frozen star perspective</h2>
            <p class="text-xs text-gray-400 leading-relaxed mt-2">
              Focus strictly on what is operationally observable from the outside. From any external stationary frame, infalling matter asymptotically approaches r = 2M without ever being seen to cross—appearing as an ultra-compact "frozen star" arbitrarily close to the horizon.
            </p>
          </div>
        </div>
      </div>

      <!-- Simulation Instructions Tab -->
      <div v-else-if="activeTab === 'simulation'" class="max-w-3xl space-y-5">
        <h2 class="text-base font-semibold text-gray-100">How to Use</h2>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div class="space-y-1">
            <span class="text-gray-200 font-medium">Start / Pause (Space)</span>
            <p class="text-gray-400 leading-relaxed">Runs or pauses continuous infall at 30 ticks per second.</p>
          </div>
          <div class="space-y-1">
            <span class="text-gray-200 font-medium">Reset (R)</span>
            <p class="text-gray-400 leading-relaxed">Stops playback, returns the faller to its start position, restores the default timescale, and resets zoom to 1×.</p>
          </div>
          <div class="space-y-1">
            <span class="text-gray-200 font-medium">Step &amp; Skip</span>
            <p class="text-gray-400 leading-relaxed">Step advances by 1 tick of proper time. Skip jumps to 1 tick before the horizon at the current timescale.</p>
          </div>
          <div class="space-y-1">
            <span class="text-gray-200 font-medium">Approach Scrubber (n<sub>τ</sub>)</span>
            <p class="text-gray-400 leading-relaxed">Scrub logarithmically across orders of magnitude of remaining proper time (10<sup>−n</sup>). Autozoom tracks the faller in both directions.</p>
          </div>
        </div>

        <p class="text-xs text-gray-400 leading-relaxed pt-1">
          When <span class="text-gray-200">Auto</span> is enabled next to Timescale, reaching 1 tick before the horizon automatically shifts to the next finer timescale (1 μs → 1 ns → 1 ps → … → 10<sup>−81</sup> s) so you can watch the observer's clock climb arbitrarily high while the faller remains outside r<sub>s</sub>.
        </p>
      </div>

      <!-- Physics Engine Tab -->
      <div v-else-if="activeTab === 'physics'" class="max-w-3xl space-y-5">
        <h2 class="text-base font-semibold text-gray-100">
          Physics Engine: {{ physicsEngine === 'dramatic' ? 'Dramatic' : 'Advanced (Exact Geodesics)' }}
        </h2>

        <div v-if="physicsEngine === 'dramatic'" class="space-y-5">
          <p class="text-sm text-gray-300 leading-relaxed">
            The <span class="text-blue-300 font-medium">Dramatic engine</span> uses a simplified scaling approximation where coordinate time grows exponentially in n (t ~ 10<sup>n</sup>) rather than logarithmically as in exact GR. This exaggerates observer time dilation early in the fall for clearer visual intuition.
          </p>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div class="bg-white/[0.025] border border-white/[0.06] p-4 rounded-xl">
              <p class="text-gray-300 text-xs font-medium mb-2">Logarithmic Coordinate</p>
              <div v-html="renderLatex('n = -\\log_{10}\\left(\\frac{r - r_s}{r_s}\\right)')"></div>
              <p class="text-gray-500 text-[11px] mt-2">Maintains full precision arbitrarily close to r<sub>s</sub></p>
            </div>

            <div class="bg-white/[0.025] border border-white/[0.06] p-4 rounded-xl">
              <p class="text-gray-300 text-xs font-medium mb-2">Infall Trajectory</p>
              <div v-html="renderLatex('n(\\tau) = n_0 - \\log_{10}\\left(1 - \\frac{\\tau}{\\tau_{\\max}}\\right)')"></div>
              <p class="text-gray-500 text-[11px] mt-2">Logarithmic approach to horizon as τ → τ<sub>max</sub></p>
            </div>

            <div class="bg-white/[0.025] border border-white/[0.06] p-4 rounded-xl">
              <p class="text-gray-300 text-xs font-medium mb-2">Coordinate Time (Exaggerated)</p>
              <div v-html="renderLatex('t(n) = 10^n - 10^{n_0}')"></div>
              <p class="text-gray-500 text-[11px] mt-2">Exaggerated power-law divergence in (r − r<sub>s</sub>)<sup>−1</sup></p>
            </div>

            <div class="bg-white/[0.025] border border-white/[0.06] p-4 rounded-xl">
              <p class="text-gray-300 text-xs font-medium mb-2">Stationary Observer Time</p>
              <div v-html="renderLatex('\\tau_{\\text{obs}} = t \\sqrt{1 - \\frac{r_s}{r}}')"></div>
              <p class="text-gray-500 text-[11px] mt-2">Gravitational time dilation at observer radius</p>
            </div>
          </div>
        </div>

        <div v-else class="space-y-5">
          <p class="text-sm text-gray-300 leading-relaxed">
            The <span class="text-purple-300 font-medium">Advanced engine</span> solves exact radial Schwarzschild geodesics using cycloid parameterization and asymptotic extrapolation, where coordinate time diverges logarithmically as t(n) ~ ln(10)·n.
          </p>

          <div class="space-y-3">
            <div class="bg-white/[0.025] border border-white/[0.06] p-4 rounded-xl">
              <p class="text-gray-300 text-xs font-medium mb-2">Cycloid Parameterization</p>
              <div class="space-y-2">
                <div v-html="renderLatex('r(\\eta) = \\frac{R}{2}(1 + \\cos \\eta)')"></div>
                <div v-html="renderLatex('\\tau(\\eta) = \\frac{\\tau_s}{\\pi}(\\eta + \\sin \\eta), \\quad \\tau_s = \\pi\\sqrt{\\frac{R^3}{4}}')"></div>
              </div>
              <p class="text-gray-500 text-[11px] mt-2">Exact solution for radial freefall from rest at r = R</p>
            </div>

            <div class="bg-white/[0.025] border border-white/[0.06] p-4 rounded-xl">
              <p class="text-gray-300 text-xs font-medium mb-2">Near-Horizon Linearization &amp; Extrapolation</p>
              <div class="space-y-2">
                <div v-html="renderLatex('r - r_s \\approx E(\\tau_h - \\tau)')"></div>
                <div v-html="renderLatex('t(n) \\approx t_{\\text{anchor}} + \\ln(10)\\cdot(n - n_{\\text{anchor}}), \\quad n \\gg 1')"></div>
              </div>
              <p class="text-gray-500 text-[11px] mt-2">True GR logarithmic divergence without IEEE 754 underflow</p>
            </div>
          </div>
        </div>
      </div>

      <!-- FAQ Tab -->
      <div v-else-if="activeTab === 'faq'" class="max-w-3xl space-y-5">
        <div v-for="(item, index) in faqItems" :key="index" class="border-b border-white/[0.05] pb-5 last:border-0">
          <p class="text-sm text-gray-200 font-medium mb-1.5">{{ item.q }}</p>
          <p class="text-xs text-gray-400 leading-relaxed">{{ item.a }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
