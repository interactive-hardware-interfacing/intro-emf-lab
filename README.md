# intro-EMF-lab

Browser-based field simulators for EGRE 309 (Intro to Electromagnetism) at VCU. One static
page, thirty-six tabs grouped by topic, plus an About page that explains each tab
and lists every equation. Served from GitHub Pages; plain ES modules, no build step, no
dependency beyond a vendored KaTeX.

Live site: https://interactive-hardware-interfacing.github.io/intro-emf-lab/

## Tabs

Rows follow the tab bar: Electrostatics, Currents & circuits, Magnetostatics, Induction,
Waves, Tools.

| Tab | What it shows | Method |
| --- | --- | --- |
| Point charges | V, E, field lines of up to four charges; a Randomize puzzle mode | Coulomb superposition |
| 3D point charges | The same charges in a box: cut planes, 3D field lines, orbit | Coulomb superposition |
| Electric dipole | The ±q pair against the ideal point dipole: the 1/r³ field with its 2:1 axis/broadside ratio, where the ideal picture fails, and a dipole in a uniform field with torque p × E and energy −p·E | Closed form |
| Ring charge | A ring of N point charges against the continuous ring; remove charges one at a time; per-charge contributions at the probe | Closed form + quadrature |
| Line charge | Two charged rods in cross-section, exact image solution, C′ | Closed form |
| Gauss's law | A movable sphere or cube tiled into patches; E·n painted and summed against Q_enc/ε₀ | Coulomb + midpoint sum |
| Charged bodies | Gauss's law for the textbook distributions (uniform sphere, spherical shell, infinite cylinder, cylindrical shell, slab): drag the Gaussian surface, flux vs Q_enc/ε₀, E, V and Q_enc against radius | Closed form |
| Images | Method of images: a charge above a grounded plane, a line charge above a plane, a charge near a grounded sphere, a charge in a 90° corner; the images, the induced surface charge and the force | Closed form |
| Interface | Plane boundary: dielectric–dielectric, dielectric–conductor, magnetic–magnetic; refraction, bound charge | Boundary conditions, closed form |
| Capacitors | Disk capacitor, three-layer dielectric, C from Gauss and from energy, sweeps, axis plots | Gauss–Seidel in (r, z) |
| Dielectrics | Parallel plates with up to four dielectrics, layered (same D, series) or side by side (same E, parallel) or tilted; free and bound charge face by face; hold V or hold Q; slab force from dC/dx | Gauss–Seidel in (x, y) |
| Conduction (J) | Steady current between electrodes, J = σE, current through a cut, R | Gauss–Seidel in (r, z) |
| Energy flow | Poynting's vector in a DC resistor (flux I²R through its side) and in a charging capacitor (flux d(½CV²)/dt through its rim, carried by the displacement current's H); a coaxial surface you slide | Closed form |
| Filters | RC and series-RLC filters as impedance dividers: Bode plots, waveforms and energy exchange at a drive frequency, step response, the real capacitor (ESR, ESL, f_SR); C and L pulled from the field tabs; Q·V_in against breakdown | Closed form (handout §6) |
| Magnetic fields | Line currents and a sheet current; a Randomize puzzle mode | Biot–Savart closed forms |
| Ampère's law | A draggable Amperian loop with B·t̂ painted segment by segment and summed against μ₀ I_enc; wires, thick wire, coax, sheet, solenoid and toroid cross-sections | Closed forms + midpoint sum |
| Solenoids | A solenoid built from its turns: B along the axis vs μ₀nI and the finite-sheet formula, the ends, discrete turns vs the ideal sheet, a single loop, Helmholtz and anti-Helmholtz pairs; exact field lines | Biot–Savart loop field (elliptic integrals) |
| Charges in fields | The Lorentz force: a particle tracer (cyclotron circles, E×B cycloid, velocity selector, mass spectrometer, parabola), the Hall effect, the force between wires, torque on a loop | Boris pusher + closed forms |
| Inductors | Solenoid or ring sensor with a permeable object; optional saturating core μ(B); L from flux linkage and energy | Gauss–Seidel for ψ = rA_φ |
| Magnetic circuits | A core with an air gap as a circuit of reluctances: NI = Φ Σℛ, B in core and gap, L = N²/ℛ, energy and force in the gap, fringing, saturation, L against gap | Closed form |
| Faraday's law | ε = −dΦ/dt animated: a bar on rails (driven or coasting with magnetic braking), a loop through a field region, a loop in a changing B, a generator; Lenz, force, power balance | Closed form |
| Coupled coils | Two coaxial coils: M by the filament sum, k, the field line that grazes the second coil, M and k against offset, transformer action with an open or loaded secondary | Closed form (Maxwell filaments, Nagaoka) |
| Eddy currents | A conductor in an AC coil: skin depth, induced currents, field phase, coil R + jωL vs frequency, animated cycle | Complex Gauss–Seidel for ψ = rA_φ (quasi-static) |
| Transmission lines | C′, L′, Z₀, v of coax, twin-lead, parallel plates, with a numeric check | Closed form + Gauss–Seidel |
| Line waves | A terminated line: Γ, VSWR, standing-wave envelopes with the forward and reflected waves animated, Z_in along the line, the step bounce diagram and V(z, t); Z₀ and v from the Transmission lines tab. TDR view: a step into a cable of up to four sections with shunt C/R joints and R, R–L, R–C or R∥C loads, read as V, ρ or apparent Z with a time-to-distance cursor; a hidden-fault puzzle | Closed form (lossless line); method of characteristics for TDR |
| Lossy lines | R′, L′, G′, C′ to γ = α + jβ and complex Z₀; attenuation; the distortionless condition; dispersion of v_p and v_g; the standing wave on a lossy terminated line and the power lost along it | Closed form |
| Smith chart | The chart drawn live: Γ ↔ z, the SWR circle, moving toward the generator, admittance, quarter-wave and single-stub matching worked on the chart | Closed form |
| Plane waves | The uniform plane wave in closed form: E and H along z animated, lossy media and skin depth, normal incidence on a second medium (Γ, τ, standing wave, decay), polarization | Closed form |
| Oblique incidence | A plane wave on a boundary at an angle: Snell, Fresnel for both polarisations against angle, Brewster, critical angle, total internal reflection with the evanescent tail; the field animated | Closed form |
| Waveguides | Rectangular guide: TE10 fields animated with the bouncing-wave picture, the cutoff of every mode, the dispersion diagram with v_p > c > v_g, λ_g and Z_TE | Closed form |
| Radiation | The Hertzian dipole in closed form: the exact fields animated with the E lines pinching off into closed loops, near vs far field along a radius (1/r³, 1/r², 1/r), the sin²θ pattern, R_rad and P_rad | Closed form |
| Antennas | Finite dipole of any length: pattern, directivity, R_rad, R_in, beamwidth and main-lobe direction, all by quadrature; two dipoles as an array with the array factor, pattern multiplication, broadside, end-fire and grating-lobe presets | Closed form + quadrature |
| Time-varying | 2-D FDTD with ∂D/∂t on: pulse, slab, slit, lens, waveguide; paint; Ez(t) at the probe; PML or Mur walls | Yee FDTD (TMz) |
| Gradient and line integrals | A scalar field and its gradient, a path you draw, the running ∫F·dl against V(a) − V(b) for gradient fields and the circulation for swirls and the wire field, the polar unit vectors at the probe | Closed form + quadrature |
| Div and curl | Divergence as flux per area through a shrinking box and curl as circulation per area around a shrinking loop, at the probe, on a library of 2-D fields (linear with coefficients, line source, vortex, dipole, swirl, bump) | Closed forms + midpoint sums |
| Sandbox | Paint conductors, dielectrics and charge; watch the neighbour average converge; Gauss paths | Gauss–Seidel (Laplace / Poisson) |
| About | Per-tab descriptions, how the numbers are computed, every equation | — |

Every number a student can read is reproducible from the page URL ("Share link").

## Layout

```
index.html              the single page
app/
  main.js               boot: builds the Shell from the tab registry
  shell.js              shared UI: tab bar, controls, canvas stack, layers, probe, export, assignment lock
  state.js              URL query string <-> app state; CSV/PNG download helpers
  version.js            the semester tag
  equations.js          TeX per tab and per layer (rendered on the About page)
  about.js              site introduction and per-tab what/shows/look-for text
  views.js              plot views and the isometric 3D cut-plane view
  scene3d.js            orbit camera, painted planes, field lines shared by the 3D tabs
  cutplane.js           XY / XZ / YZ cut-plane control for closed-form 3D fields
  mirror.js             mirror a half-plane (r, z) grid into a full cross-section
  solverclient.js       promise wrapper around the worker for run-to-convergence tabs
  workers/relax-worker.js   the solvers off the main thread (cartesian, axisym, axisym-mag, axisym-eddy, fdtd)
  tabs/                 one module per tab; tabs/index.js is the registry (tdr-view.js is the TDR view mixed into Line waves)
core/                   em-core: the numerics, no DOM; a git subtree of github.com/interactive-hardware-interfacing/em-core (docs/em-core.md)
  constants.js          eps0, mu0
  grid.js               Float64 grid with bilinear sampling and gradients
  analytic.js           closed forms: point/line/ring charges, wires, sheets, loops, Nagaoka
  render.js             colormap, scalar fields, quiver, streamlines, contours, viewport
  relax2d.js            plain neighbour-averaging Laplace/Poisson solver + Lab 2 presets
  dielectrics.js        parallel plates with up to four dielectric regions on Relax2D; plate/bound charges, region table, slab force
  ampere.js             closed-form current distributions, the Amperian loop, ∮B·dl by midpoint sum, I_enc by geometry
  solenoid.js           exact loop field and A_phi (elliptic integrals), solenoid as N turns, finite-sheet axis formula, Helmholtz pair, Nagaoka L
  filters.js            RC / series-RLC transfer functions, resonance numbers, steady state with energies, step response, real-capacitor impedance
  faraday.js            Φ(t), ε = −dΦ/dt, current, force/torque and power for the bar, loop, changing-B and generator settings
  lorentz.js            Boris pusher and particle tracer; cyclotron, E×B, selector, spectrometer, Hall, parallel wires, loop torque
  tline.js              waves on a lossless line: Γ, VSWR, Z_in, steady state with envelopes and instantaneous parts, step bounce diagram
  tdr.js                time-domain reflectometry: cascaded lossless sections by the method of characteristics, shunt C/R joints, reactive loads, ramp source, time → position
  planewave.js          medium parameters (γ, η, δ, loss tangent), normal-incidence Fresnel, E and H along z, Poynting flux, polarization
  operators.js          2-D field library with closed-form div and curl; box flux and loop circulation; central differences
  coupled.js            coil turns, mutual inductance by the filament sum, Nagaoka/ring self-inductance, coupling, the transformer in phasors
  antennas.js           finite-dipole pattern/figures, two-element array factor and directivity (closed form + Simpson)
  vectorcalc.js         scalar/vector field library, gradients, line integrals along polylines, circulation, polar unit vectors
  magcircuit.js         magnetic circuit: reluctances, flux, B, H, L, energy split, gap force, saturation by bisection, sweeps
  poynting.js           energy flow: resistor and charging-capacitor fields, S, power through coaxial surfaces
  lossyline.js          lossy line: γ, complex Z₀, dB, distortionless, v_g, lossy steady state and power bookkeeping
  waveguide.js          rectangular waveguide: cutoffs, mode list, β, λ_g, v_p, v_g, Z, bounce angle, TE10 fields, dispersion
  dipole.js             electric dipole: exact pair, ideal dipole, torque, energy, the pair in a uniform field
  images.js             method of images: image sets, field and V outside the conductor, induced σ, totals, force
  charged-bodies.js     Gauss's law for sphere, shell, cylinder, cylindrical shell, slab: Q_enc, E, V, flux
  smith.js              Smith chart: Γ ↔ z, rotation, extrema, quarter-wave transformer, single shunt stub
  oblique.js            oblique incidence: Snell, Fresnel ⊥ and ∥, Brewster, critical, evanescent field, the pictured field
  radiation.js          Hertzian dipole: exact and far-field phasors, instantaneous fields, the stream function for E lines, Poynting, R_rad, P_rad
  axisym.js             (r, z) solvers: Axisym (eps or sigma, explicit faces) and AxisymMag (psi = r A_phi, mu(B))
  eddy.js               AxisymEddy: complex psi for AC coils and conductors (quasi-static eddy currents)
  fdtd2d.js             2-D TMz Yee FDTD with CPML / Mur walls
  test/                 em-core's own checks (core, fdtd, eddy, dielectrics, ampere, solenoid, filters, faraday, lorentz, tline, planewave, operators, coupled, radiation, oblique, smith, charged-bodies, images, dipole, lossy-waveguide, poynting, magcircuit, vectorcalc, antennas) and runner; bench/run.js imports them
bench/
  run.js                the test runner (`npm test`): core/test checks + the app layer + parse of every module
  app.js                app-layer tests: worker protocol, URL state, contracts, KaTeX, golden files
  tline.js, fdtd.js     app-side tests for transmission lines and the FDTD presets
  golden.json           frozen handout numbers (see Semester releases)
  smoke.mjs             headless-Chromium pass over every tab and view, URL round trips, solver tabs rebuilt mid-solve, pointer drags (`npm run smoke`)
  fuzz.mjs              every numeric control at its min and max on every tab, page errors and NaN reported; slow, by hand (`npm run fuzz`)
docs/                   architecture, instructor guide, build notes; docs/matlab has relax2d.m
.github/workflows/deploy.yml   bench + smoke, then deploy to Pages
```

`docs/architecture.md` explains how a tab plugs into the shell and how to add one.
`docs/instructor-guide.md` covers assignment links, semester releases and which tab serves
which lab.

## Running locally

Any static server works. ES modules need http, not file://.

```
python3 -m http.server 8000
# then open http://localhost:8000/
```

## Tests

```
npm test          # bench/run.js: the count is printed at the end
npm run smoke     # headless Chromium; needs: npm install --no-save playwright && npx playwright install chromium
npm run fuzz      # same setup; ~10 min; optional tab ids as arguments
```

The bench (`npm test`) covers:

- every closed form against textbook results;
- each solver against problems with known answers: the exact layered capacitor, the
  saturating rod, Nagaoka at two resolutions, the thick-winding filament sum, FDTD reflection
  coefficients and wall absorption, the eddy-current Bessel solution;
- the Dielectrics builder: two-dielectric series and parallel shares and the slab-force slope;
- Ampère: every source against its textbook field, and ∮B·dl against μ₀I_enc for loops off
  the symmetry;
- Solenoids: the loop field against brute-force Biot–Savart and the solenoid against the
  finite-sheet formula;
- Filters: the numbers of handout Examples 6.1–6.3;
- the app layer: discrete identities, the worker protocol, URL state, the Sandbox geometry
  encoding, mirroring, CSV alignment, tab/equation/DOM contracts, a KaTeX render of every
  equation and a parse of every module;
- golden files: `bench/golden.json` freezes the numbers quoted in the handouts to 0.5%. If a
  solver change is meant to move one of them, run `npm run freeze` and say so in the commit.

The smoke test (`npm run smoke`):

- opens every tab and view and fails on any console error;
- round-trips a perturbed URL on every tab and checks randomize-on-load;
- requires an accessible name on every control;
- checks the assignment lock and the semester tag on every download;
- checks the 900 px layout for overflow.

The GitHub Action runs both and refuses to deploy if either fails.

## Conventions

- Plain ES modules, `Float64Array` grids, SI units everywhere (m, C, A, V, T).
- The solver is the plain Gauss–Seidel neighbour average on purpose. Its iterations are
  shown on screen. No over-relaxation or multigrid in the default path.
- Every number a student can read must be reproducible from the URL.
- One release per semester so graded cohorts keep their numbers.

## Semester releases

`app/version.js` holds the semester tag (`fall-2026`). It is shown in the page footer and
on the About page, and every exported file carries it in its name
(`capacitors-field.fall-2026.csv`). At the start of a term:

1. Set `SEMESTER` in `app/version.js`.
2. Re-freeze the handout numbers: `npm run freeze` (writes `bench/golden.json` with the tag).
3. Commit.

The tag in a student's file name says which semester's build produced the number.

## Assignment links

In the Export section of any tab, **Assignment link (instructors)** copies a link to the
current view with `lock=1`: the tab bar and the control panel are hidden, so the student
sees the problem exactly as set and can only probe, switch layers and export. An optional
note (`note=`) is shown in a banner at the top. "Open full controls" in the banner lifts
the lock. See `docs/instructor-guide.md`.

## Licence

Copyright (c) 2026 L. Linkous and the Interactive Hardware Interfacing project. Licensed
under the GNU General Public License, version 2 only (GPL-2.0-only); see `LICENSE`. The
vendored KaTeX in `vendor/katex/` keeps its own MIT licence (`vendor/katex/LICENSE`).
