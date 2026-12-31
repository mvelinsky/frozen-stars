# Frozen Stars — Black Hole Horizon Simulator

An interactive General Relativity visualization exploring the stark contrast between an infalling object's proper time and a distant stationary observer's clock near a Schwarzschild black hole.

**Live demo:** [https://mvelinsky.github.io/frozen-stars/](https://mvelinsky.github.io/frozen-stars/)

## Features

- **Dual Reference Frames:** Compare the faller's proper time ($\tau$) against a stationary external observer's proper time as the faller approaches $r = r_s$.
- **Logarithmic Horizon Coordinate ($n$):** Uses $n = -\log_{10}((r - r_s)/r_s)$ to explore scales from astronomical distances down to Planck lengths ($\ell_P$) and beyond without floating-point underflow.
- **Two Physics Engines:**
  - **Dramatic:** Simplified scaling approximation ($t \sim 10^n$) that exaggerates observer time dilation early in the fall for visual intuition.
  - **Advanced:** Exact radial Schwarzschild geodesics via cycloid parameterization with asymptotic near-horizon extrapolation ($t \sim \ln(10)\cdot n$).
- **Interactive Controls:** Play/Pause (`Space`), Step, Skip, Reset (`R`), logarithmic approach scrubber ($n_\tau$), automatic timescale downscaling down to $10^{-81}\,\text{s/tick}$, and black hole mass presets (`10 M☉`, `Sgr A*`, `M87*`).
- **Relativistic Canvas Visualization:** Smooth logarithmic autozoom across 80+ orders of magnitude, redshift/tidal glow on the faller, dynamic physical scale bar, and an offscreen observer indicator expressed in the active zoom scale's units.

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Deployment

Pushes to `main` automatically build and deploy to GitHub Pages via [.github/workflows/deploy.yml](.github/workflows/deploy.yml).
