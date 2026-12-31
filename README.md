# Frozen Stars

Interactive Schwarzschild black hole simulation comparing an infalling object's proper time against a distant stationary observer's clock.

**Live site:** https://mvelinsky.github.io/frozen-stars/

## Overview

- **Two reference frames** — tracks the faller's finite proper time ($\tau$) alongside a stationary external observer's clock as $r \to r_s$.
- **Logarithmic horizon coordinate** — uses $n = -\log_{10}((r - r_s)/r_s)$ to stay numerically exact from astronomical distances down to sub-Planck scales.
- **Two physics engines** — switch between **Dramatic** ($t \sim 10^n$, exaggerating time dilation early in the fall) and **Advanced** (exact radial Schwarzschild geodesics via cycloid parameterization, where $t \sim \ln(10)\cdot n$).
- **Playback and scrubbing** — run, pause (`Space`), step, skip to the horizon margin, reset (`R`), or scrub directly along $n_\tau$ with automatic timescale downscaling down to $10^{-81}\,\text{s/tick}$.
- **Zoomable canvas** — autozooms smoothly across 80+ orders of magnitude, shifts the faller's glow with redshift, shows offscreen observer distance in the active zoom scale's units, and resolves a $1\,\ell_P$ stretched horizon layer at Planck scale.

## Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

Pushes to `main` build and deploy automatically to GitHub Pages via [.github/workflows/deploy.yml](.github/workflows/deploy.yml).
