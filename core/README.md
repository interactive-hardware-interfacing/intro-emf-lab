# em-core

Teaching-grade electromagnetics numerics for the browser, written for
[intro-EMF-lab](https://github.com/interactive-hardware-interfacing/intro-EMF-lab) and
usable on their own. Plain ES modules, SI units, `Float64Array` grids, no dependencies, no
build step. The solvers never touch the DOM, so everything runs under node as well.

| Module | What it holds |
| --- | --- |
| `constants.js` | ε₀, μ₀, π, Coulomb's constant |
| `grid.js` | `Grid2D`: a Float64 grid with bilinear sampling, gradients, `fromFunction`, `magnitude` |
| `analytic.js` | Closed forms: point, line and ring charges, wires, current sheets, loops, Nagaoka, Maxwell's filament mutual inductance, the thick-coil filament sum |
| `relax2d.js` | `Relax2D`: Cartesian Gauss–Seidel for ∇·(ε∇V) = −ρ, Gauss-box charge, energy, Lab 2 presets |
| `axisym.js` | `Axisym` (electrostatics/conduction in (r, z) with explicit face permittivities) and `AxisymMag` (magnetostatics for ψ = rA_φ, optional saturating μ(B)); disk-capacitor and solenoid builders |
| `dielectrics.js` | Parallel plates with up to four dielectric regions on `Relax2D`: builder with grid-snapped fractions, plate and bound charges face by face, per-region table, series/parallel/Wiener references, slab force |
| `ampere.js` | Ampère's law: closed-form current distributions (wires, thick wire, coax, sheet, solenoid and toroid cross-sections), Amperian loop segments, ∮B·dl by midpoint sum, enclosed current by geometry |
| `solenoid.js` | Exact circular-loop field and A_φ (elliptic integrals), a solenoid as N turns or an ideal sheet, the finite-sheet axis formula, Helmholtz pairs, Nagaoka's L, the axis profile |
| `filters.js` | RC and series-RLC filters: transfer functions, resonance numbers, steady state with element energies, step response in closed form, real-capacitor impedance |
| `faraday.js` | Faraday's law settings as functions of time: sliding bar (driven or coasting), loop through a field region, loop in B(t), rotating-loop generator; Φ, ε, I, force/torque, powers |
| `lorentz.js` | Boris pusher and tracer for charged particles in E and B; cyclotron, E×B drift, velocity selector, spectrometer radius, Hall effect, force between wires, loop torque |
| `tline.js` | Waves on a lossless transmission line: Γ, VSWR, Z_in(d), the sinusoidal steady state with envelopes and instantaneous forward/reflected parts, the step bounce diagram and V(z, t) |
| `planewave.js` | Uniform plane waves: medium parameters, normal-incidence Fresnel coefficients, E and H along z with an interface, Poynting flux, polarization |
| `operators.js` | 2-D vector fields with closed-form divergence and curl; outward flux through a box and circulation around a loop by midpoint sums; central differences |
| `coupled.js` | Two coaxial coils: mutual inductance by Maxwell's filament sum, Nagaoka or ring self-inductance, coupling coefficient, transformer in phasors |
| `charged-bodies.js` | Gauss's law for the symmetric distributions: enclosed charge, field magnitude, Gaussian area, potential (V(∞) = 0, V(10a) = 0 for cylinders, V(0) = 0 for the slab), field and potential in a cut plane, numeric divergence, densities |
| `dipole.js` | Electric dipole: exact ±q pair and ideal point-dipole field and potential, axis/broadside magnitudes, torque, energy and force in a uniform field, the pair in a background field, the ideal-dipole error |
| `images.js` | Method of images: image sets for plane, line–plane, sphere and corner; field and potential in the physical region (zero inside the conductor); induced σ along the conductor, totals (closed form and quadrature), force, closed-form magnitudes |
| `lossyline.js` | Lossy line: γ and complex Z₀ from R′, L′, G′, C′; low-loss and distortionless forms; group velocity; sweep over frequency; steady state on a lossy terminated line with P_in, P_L, P_lost; matched-line loss |
| `waveguide.js` | Rectangular waveguide: cutoff, mode list, propagation (β or evanescent α, λ_g, v_p, v_g, Z_TE/Z_TM, bounce angle), single-mode band, TE10 instantaneous fields, TE10 power, dispersion curves, standard sizes |
| `poynting.js` | Energy flow: DC resistor and charging capacitor in closed form (E_z, H_φ, S_r on the (r, z) plane), I²R and C V dV/dt through the surfaces, power within a coaxial radius |
| `magcircuit.js` | Magnetic circuit: core B(H) law (linear or saturating), reluctances with optional fringing, flux by closed form or bisection, B and H in core and gap, L, energy split, pole-face force, sweeps of B against NI and L against gap |
| `vectorcalc.js` | Scalar fields with analytic gradients; vector fields (gradient fields plus swirl, shear, wire); line integral along a polyline (midpoint rule), path length, circulation around a circle, numeric gradient, polar and spherical unit vectors, components in the polar basis |
| `antennas.js` | Finite dipole F(θ), P, D, R_rad, R_in, HPBW, main-lobe direction by Simpson; two-element array factor, array directivity, isotropic-pair directivity, E/H cuts |
| `smith.js` | Smith chart arithmetic: Γ ↔ z, y, SWR, rotation toward the generator, V max/min positions, quarter-wave transformer, single shunt stub (both solutions, open and short), chart circle geometry |
| `oblique.js` | Oblique incidence on a plane boundary: Snell, Fresnel Γ and τ for both polarisations (complex past the critical angle), Brewster and critical angles, evanescent depth, the instantaneous out-of-plane field |
| `radiation.js` | Hertzian dipole: exact phasors (E_r, E_θ, H_φ), far-field forms, instantaneous fields, the stream function r sinθ H_φ/j whose contours are the E lines, time-average Poynting, R_rad, P_rad, directivity |
| `eddy.js` | `AxisymEddy`: frequency-domain eddy currents (complex ψ), skin depth, J_eddy, power, coil impedance; the long-cylinder Bessel reference |
| `fdtd2d.js` | `FDTD2D`: 2-D TMz Yee FDTD with per-cell ε_r/σ/PEC, point and line sources, CPML or Mur open walls |
| `render.js` | Canvas drawing: colour maps, scalar fields, quiver, streamlines, marching-squares contours, colour bar, `Viewport` |

The solvers are the plainest possible methods on purpose: the Gauss–Seidel neighbour
average is the loop a student writes in a numerical-methods lab, and the `iterate()`
generators expose every sweep so a page can show convergence happening. There is no
over-relaxation or multigrid in the default path.

## Use

```js
import { Relax2D } from './em-core/relax2d.js';
const s = new Relax2D(129, 129, [0, 1, 0, 1]);
s.fixWhere((x, y) => Math.hypot(x - 0.5, y - 0.5) < 0.1, 1);   // a disc at 1 V
s.solve(1e-8);                                                  // or step through s.iterate(k)
```

Each module's header comment states the equations it discretises and the conventions.

## Tests

```
npm test          # node test/run.js
```

`test/core.js` checks every closed form against textbook values and each solver against a
problem with a known answer (spherical and coaxial capacitors, the exact layered disk
capacitor, a saturating rod against the exact flux balance, Nagaoka at two resolutions, the
thick-winding filament sum against Wheeler); `test/fdtd.js` checks pulse speed, reflection
coefficients and wall absorption (Mur and PML); `test/eddy.js` checks the eddy solver
against the Bessel solution for a long cylinder and the power identity P = ½RI²; `test/dielectrics.js`
checks the parallel-plate builder: same D in a layered stack and same E side by side, drops adding
to V and charges to Q, energy = Gauss = plate charge, free + bound = Q/εr at the plate, the 5 % air
gap taking 20.8 % of V, dC/dx against the slab-force formula, and the Wiener bounds for a tilted
interface; `test/ampere.js` checks every current distribution against its textbook field and
∮B·dl against μ₀ I_enc for loops on and off the symmetry, including the enclosed-current geometry;
`test/solenoid.js` checks the loop field against brute-force Biot–Savart, ψ as a stream function, the
turn sum against the finite-sheet formula, and the Helmholtz values; `test/filters.js` checks the
handout's Examples 6.1–6.3, the sum rule H_LP + H_BP + H_HP = 1, and the step-response identities;
`test/faraday.js` checks ε against a numerical −dΦ/dt in every setting, Lenz, the power balance and the
exponential braking of the coasting bar; `test/lorentz.js` checks the Boris pusher against cyclotron motion
(closure, exact energy), the cycloid's E×B mean velocity, the parabola, the selector and the closed forms;
`test/tline.js` checks Γ, VSWR and Z_in for the textbook loads, the envelopes, the quarter-wave transformer,
power bookkeeping and the bounce-diagram sums; `test/planewave.js` checks the lossless and good-conductor
limits, Fresnel with R + T = 1, field continuity, the standing wave and the polarization classifier;
`test/operators.js` checks every field's div and curl against central differences, the box and loop ratios
(exact for linear fields, converging otherwise) and the 2π of the line source and vortex; `test/coupled.js` checks
the symmetry and dipole limit of M, k against offset, the open-circuit ratio and the loaded transformer's power
balance and reflected impedance; `test/radiation.js` checks the far-field impedance and amplitude, the static-dipole
near field, that the power through a sphere is independent of its radius and equals ½I₀²R_rad, the two R_rad forms, the
sin²θ pattern and the periodicity of the instantaneous fields.

The later modules each have a file of the same kind, checking their closed forms against
textbook values and brute-force integrals: `test/oblique.js`, `test/smith.js`,
`test/antennas.js`, `test/charged-bodies.js`, `test/images.js`, `test/dipole.js`,
`test/lossy-waveguide.js` (lossy lines and waveguides), `test/poynting.js`,
`test/magcircuit.js` and `test/vectorcalc.js`.

## In intro-EMF-lab

The site vendors this package as a `git subtree` at `core/`, so it works offline and with no
build step. See that repository's `docs/em-core.md` for the sync commands.

Copyright (c) 2026 L. Linkous and the Interactive Hardware Interfacing project. Licensed
under the GNU General Public License, version 2 only (GPL-2.0-only); see `LICENSE`.
