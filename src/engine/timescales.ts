export interface TimeScale {
  exponent: number;
  seconds: number;
  label: string;
  reference: string;
}

export const timeScales: TimeScale[] = [
  // Planck & quantum gravity scale
  { exponent: -44, seconds: 1e-44, label: "10⁻⁴⁴ s", reference: "Planck time (~5.4 × 10⁻⁴⁴ s)" },
  { exponent: -43, seconds: 1e-43, label: "10⁻⁴³ s", reference: "quantum gravity regime" },
  { exponent: -42, seconds: 1e-42, label: "10⁻⁴² s", reference: "~20 Planck times" },
  { exponent: -41, seconds: 1e-41, label: "10⁻⁴¹ s", reference: "~200 Planck times" },
  { exponent: -40, seconds: 1e-40, label: "10⁻⁴⁰ s", reference: "string scale regime" },

  // Early universe / GUT / inflation
  { exponent: -39, seconds: 1e-39, label: "10⁻³⁹ s", reference: "approaching GUT epoch" },
  { exponent: -38, seconds: 1e-38, label: "10⁻³⁸ s", reference: "grand unification scale" },
  { exponent: -37, seconds: 1e-37, label: "10⁻³⁷ s", reference: "GUT symmetry breaking" },
  { exponent: -36, seconds: 1e-36, label: "10⁻³⁶ s", reference: "cosmic inflation begins" },
  { exponent: -35, seconds: 1e-35, label: "10⁻³⁵ s", reference: "cosmic inflation" },
  { exponent: -34, seconds: 1e-34, label: "10⁻³⁴ s", reference: "cosmic inflation" },
  { exponent: -33, seconds: 1e-33, label: "10⁻³³ s", reference: "inflation ending" },
  { exponent: -32, seconds: 1e-32, label: "10⁻³² s", reference: "reheating after inflation" },
  { exponent: -31, seconds: 1e-31, label: "10⁻³¹ s", reference: "hot primordial plasma" },
  { exponent: -30, seconds: 1e-30, label: "1 qs", reference: "1 quectosecond (early quark epoch)" },

  // Particle physics timescales
  { exponent: -29, seconds: 1e-29, label: "10 qs", reference: "beyond collider timescales" },
  { exponent: -28, seconds: 1e-28, label: "100 qs", reference: "beyond collider timescales" },
  { exponent: -27, seconds: 1e-27, label: "1 rs", reference: "1 rontosecond" },
  { exponent: -26, seconds: 1e-26, label: "10 rs", reference: "LHC TeV interaction timescale" },
  { exponent: -25, seconds: 1e-25, label: "100 rs", reference: "W/Z boson & top quark lifetime" },
  { exponent: -24, seconds: 1e-24, label: "1 ys", reference: "light crosses a proton (~5 ys)" },
  { exponent: -23, seconds: 1e-23, label: "10 ys", reference: "light crosses a heavy nucleus" },
  { exponent: -22, seconds: 1e-22, label: "100 ys", reference: "Higgs boson lifetime (~160 ys)" },

  // Zepto
  { exponent: -21, seconds: 1e-21, label: "1 zs", reference: "nuclear gamma-ray period" },
  { exponent: -20, seconds: 1e-20, label: "10 zs", reference: "hard X-ray cycle" },
  { exponent: -19, seconds: 1e-19, label: "100 zs", reference: "light crosses a hydrogen atom (~330 zs)" },

  // Atto
  { exponent: -18, seconds: 1e-18, label: "1 as", reference: "soft X-ray cycle" },
  { exponent: -17, seconds: 1e-17, label: "10 as", reference: "inner-shell electron dynamics" },
  { exponent: -16, seconds: 1e-16, label: "100 as", reference: "electron orbit in hydrogen (~152 as)" },

  // Femto
  { exponent: -15, seconds: 1e-15, label: "1 fs", reference: "visible light wave cycle (~2 fs)" },
  { exponent: -14, seconds: 1e-14, label: "10 fs", reference: "fastest molecular bond vibrations" },
  { exponent: -13, seconds: 1e-13, label: "100 fs", reference: "chemical bond breaking" },

  // Pico
  { exponent: -12, seconds: 1e-12, label: "1 ps", reference: "light travels 0.3 mm" },
  { exponent: -11, seconds: 1e-11, label: "10 ps", reference: "light travels 3 mm" },
  { exponent: -10, seconds: 1e-10, label: "100 ps", reference: "one modern CPU clock cycle (~0.3 ns)" },

  // Nano
  { exponent: -9, seconds: 1e-9, label: "1 ns", reference: "light travels 30 cm" },
  { exponent: -8, seconds: 1e-8, label: "10 ns", reference: "L3 cache access time" },
  { exponent: -7, seconds: 1e-7, label: "100 ns", reference: "RAM access time (~50–100 ns)" },

  // Micro
  { exponent: -6, seconds: 1e-6, label: "1 μs", reference: "sound travels 0.34 mm" },
  { exponent: -5, seconds: 1e-5, label: "10 μs", reference: "high-speed camera flash" },
  { exponent: -4, seconds: 1e-4, label: "100 μs", reference: "light travels 30 km" },

  // Milli
  { exponent: -3, seconds: 1e-3, label: "1 ms", reference: "neuron action potential (~1 ms)" },
  { exponent: -2, seconds: 1e-2, label: "10 ms", reference: "one video frame (100 fps)" },
  { exponent: -1, seconds: 1e-1, label: "100 ms", reference: "blink of an eye (~100–300 ms)" },

  // Seconds
  { exponent: 0, seconds: 1, label: "1 s", reference: "one heartbeat" },
  { exponent: 1, seconds: 10, label: "10 s", reference: "deep breath" },
  { exponent: 2, seconds: 100, label: "2 min", reference: "brushing teeth" },

  // Minutes to days
  { exponent: 3, seconds: 1e3, label: "17 min", reference: "coffee break" },
  { exponent: 4, seconds: 1e4, label: "3 hr", reference: "feature film" },
  { exponent: 5, seconds: 1e5, label: "28 hr", reference: "one Earth day" },

  // Days to years
  { exponent: 6, seconds: 1e6, label: "12 days", reference: "two weeks" },
  { exponent: 7, seconds: 1e7, label: "4 months", reference: "one season" },
  { exponent: 8, seconds: 1e8, label: "3 years", reference: "university degree" },

  // Human & biological scales
  { exponent: 9, seconds: 1e9, label: "32 years", reference: "one human generation" },
  { exponent: 10, seconds: 1e10, label: "317 years", reference: "Greenland shark lifespan" },
  { exponent: 11, seconds: 1e11, label: "3,170 years", reference: "oldest bristlecone pines" },

  // Geological & evolutionary
  { exponent: 12, seconds: 1e12, label: "32 kyr", reference: "Earth axial precession (~26 kyr)" },
  { exponent: 13, seconds: 1e13, label: "317 kyr", reference: "age of Homo sapiens" },
  { exponent: 14, seconds: 1e14, label: "3 Myr", reference: "hominin evolution timescale" },
  { exponent: 15, seconds: 1e15, label: "32 Myr", reference: "half the time since dinosaurs" },
  { exponent: 16, seconds: 1e16, label: "317 Myr", reference: "one galactic orbit of the Sun (~230 Myr)" },
  { exponent: 17, seconds: 1e17, label: "3.2 Gyr", reference: "Sun approaches red giant phase (~5 Gyr)" },

  // Cosmological
  { exponent: 18, seconds: 1e18, label: "32 Gyr", reference: "~2.3× current age of universe" },
  { exponent: 19, seconds: 1e19, label: "317 Gyr", reference: "Sun long a cooling white dwarf" },
  { exponent: 20, seconds: 1e20, label: "3.2 Tyr", reference: "red dwarfs still burning" },

  // Stelliferous era ends (~10^14 yr ≈ 3e21 s)
  { exponent: 21, seconds: 1e21, label: "32 Tyr", reference: "star formation winding down" },
  { exponent: 22, seconds: 1e22, label: "317 Tyr", reference: "last red dwarfs dying (~10¹⁴ yr)" },
  { exponent: 23, seconds: 1e23, label: "3.2 × 10¹⁵ yr", reference: "degenerate era begins" },

  // Degenerate era (10^15 – 10^39 yr ≈ 10^22 – 10^46 s)
  { exponent: 24, seconds: 1e24, label: "10²⁴ s", reference: "planets stripped by passing stars" },
  { exponent: 25, seconds: 1e25, label: "10²⁵ s", reference: "white dwarfs cooling toward black dwarfs" },
  { exponent: 26, seconds: 1e26, label: "10²⁶ s", reference: "galaxies dynamically relaxing" },
  { exponent: 27, seconds: 1e27, label: "10²⁷ s", reference: "stars ejected from galaxies (~10¹⁹ yr)" },
  { exponent: 28, seconds: 1e28, label: "10²⁸ s", reference: "galaxy remnants evaporating" },
  { exponent: 29, seconds: 1e29, label: "10²⁹ s", reference: "tight binary orbits decay via GWs" },
  { exponent: 30, seconds: 1e30, label: "10³⁰ s", reference: "stellar remnants scattered in space" },
  { exponent: 35, seconds: 1e35, label: "10³⁵ s", reference: "black dwarfs completely dark" },
  { exponent: 41, seconds: 1e41, label: "10⁴¹ s", reference: "experimental lower bound on proton lifetime (>10³⁴ yr)" },
  { exponent: 44, seconds: 1e44, label: "10⁴⁴ s", reference: "GUT proton decay era (~10³⁶–10⁴⁰ yr, if protons decay)" },
  { exponent: 48, seconds: 1e48, label: "10⁴⁸ s", reference: "ordinary matter dissolved (if protons decay)" },

  // Black hole Hawking evaporation era: t_evap ≈ 6.6e74 × (M / M_sun)^3 seconds
  { exponent: 52, seconds: 1e52, label: "10⁵² s", reference: "Moon-mass BH evaporates (~3 × 10⁵² s)" },
  { exponent: 58, seconds: 1e58, label: "10⁵⁸ s", reference: "Earth-mass BH evaporates (~2 × 10⁵⁸ s)" },
  { exponent: 65, seconds: 1e65, label: "10⁶⁵ s", reference: "Jupiter-mass BH evaporates (~6 × 10⁶⁵ s)" },
  { exponent: 70, seconds: 1e70, label: "10⁷⁰ s", reference: "sub-solar BHs evaporating" },
  { exponent: 75, seconds: 1e75, label: "10⁷⁵ s", reference: "1 M☉ black hole evaporates (~2 × 10⁶⁷ yr)" },
  { exponent: 78, seconds: 1e78, label: "10⁷⁸ s", reference: "10 M☉ stellar BH evaporates (~2 × 10⁷⁰ yr)" },
  { exponent: 84, seconds: 1e84, label: "10⁸⁴ s", reference: "intermediate-mass BHs evaporating" },
  { exponent: 95, seconds: 1e95, label: "10⁹⁵ s", reference: "Sgr A* (4.3M M☉) evaporates (~2 × 10⁸⁷ yr)" },
  { exponent: 100, seconds: 1e100, label: "10¹⁰⁰ s", reference: "1 googol seconds · supermassive BHs shrinking" },
  { exponent: 104, seconds: 1e104, label: "10¹⁰⁴ s", reference: "M87* (6.5B M☉) evaporates (~6 × 10⁹⁶ yr)" },
  { exponent: 107, seconds: 1e107, label: "10¹⁰⁷ s", reference: "largest ultramassive BHs evaporate (~10¹⁰⁰ yr)" },
  { exponent: 110, seconds: 1e110, label: "10¹¹⁰ s", reference: "Dark Era — only stray photons and leptons remain" },
];
