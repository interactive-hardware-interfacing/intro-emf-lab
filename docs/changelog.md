# Changelog

Notes per patch, oldest first, from the review of the first release onward. Earlier
construction notes are in `phase-0-notes.md` … `phase-4-notes.md`.

## Review fixes (patch 6a)
1. Layered dielectrics in `diskCapacitor` were one cell thin on the centre layer because
   eps lived on nodes. `Axisym` now carries explicit face arrays (`faceR`, `faceZ`) set by
   `setFacesFrom(epsAt)`; the layered 1-D check gives C/C_ideal = 1.00000. `cellsPerLayer`
   is forced even so the gap is centred.
2. CSV on mirrored tabs (Capacitors, Inductors) now writes the solver's own half-plane.
3. Zoomed colour maps honour the viewport (`opts.extent` through `drawScalarField`).
4. The two-rod reference uses the exact image solution (b = sqrt(d^2 - a^2)), so the rod
   surface is an equipotential to 0.03%.

Tests added: `bench/app.js` (worker protocol under node, URL-state round trip, Sandbox
RLE, mirroring, CSV alignment, tab/equation/DOM contract lint), golden files for the
handout numbers (`bench/golden.json`, `npm run freeze`), and `bench/smoke.mjs`, a headless
Chromium pass over every tab and view that fails CI on any console error.

## About page (patch 6b)
`app/about.js` holds the site introduction, a what/shows/look-for block per tab
(`TAB_INFO`) and every equation set; `app/tabs/about.js` renders it as a page view. The
equation panel left the side bar (it never had room next to the layer list), so each tab's
lead line links to its About section instead.

## Nonlinear mu(B) (patch 6c)
`AxisymMag.setSaturation({mask, muI, Bsat})` gives the masked cells the curve

    B(H) = mu0 H + Bsat tanh( mu0 (mu_i - 1) H / Bsat )

Between relaxation chunks `updateMu()` re-evaluates mu_r in each masked cell by
successive substitution from the H side: H = |B| / (mu0 mu_current), mu_new = B(H)/(mu0 H),
with 50% damping. Iterating mu(|B|) directly oscillated near the knee (the B-side map has
gain > 1 there); the H-side map is a contraction because B(H) is concave. Convergence
requires both the field residual and the mu change to be small. The worker returns `eps`
and the mean mu_r with every frame so the tab can draw the mu_r map and compute H and M
with the material it actually solved with. Bench: 1-D saturating rod against the exact
transcendental flux balance (0.15%); mean mu_r within 3%. On the Inductors tab the option
is "Saturating core" with B_sat; at I = 100 A the default rod's centre field drops from
2.07 T to 1.62 T.

## Gauss's law tab (patch 6d)
`app/scene3d.js` factors the orbit camera, painted cut planes, box outline, charge
spheres and 3D field-line tracing out of the 3D point-charges tab. The Gaussian surface
(sphere or cube) is tiled into patches with exact areas; E.n on each patch is painted via
the colour map and summed (midpoint rule). Q_enc is counted geometrically. The cube reports
flux per face. Bench: centred charge exact to 1e-15; off-centre charge in a cube 0.01%;
charge outside gives ~zero net flux.

## Interface tab (patch 6d)
Plane interface at x = 0, uniform field in medium 1 at angle theta1 from the normal,
medium 2 from the boundary conditions (closed form). Cases: dielectric-dielectric
(E_t, D_n + rho_s), dielectric-perfect conductor (E2 = 0, rho_s = D1.n), magnetic-magnetic
(B_n, H_t + K). V (or A_z) is continuous across the interface. Reports theta2, the bound
surface charge (P1 - P2).n or the magnetisation surface current, and draws the rays and
angle arcs. Bench: refraction ratios, continuity, jumps by rho_s and K, conductor case.

## Transmission lines tab (branch tline)
Closed-form C', L' = mu eps / C', Z0 and v for coax, twin-lead (exact image solution,
d > 2a) and parallel plates (ideal interior field, fringing noted). The "Numeric check"
view solves the same cross-section with Relax2D and reads lambda from a Gauss box:
coax -1.5% at 161^2 (staircased circles), twin-lead -2.4% with walls held at the exact
far-field potential, plates +5% because the Neumann walls admit fringing. Bench: 17 checks
(b/a = e -> 60 ohm, RG-58 -> 47.45 ohm and v = 0.667c, L'C' = mu eps for every geometry,
thin-wire limit of the exact twin-lead C').

## Time-varying (FDTD) tab (branch fdtd)
`core/fdtd2d.js`: 2-D TMz Yee grid (Ez, Hx, Hy), dt = 0.99 h / (c sqrt 2), per-cell
eps_r, PEC mask, soft point or line sources (Gaussian pulse or CW), first-order Mur
absorbing walls (top/bottom optionally mirror or PEC). Worker kind 'fdtd' runs k steps a
frame and keeps the probe trace Ez(t). Presets: free-space pulse, dielectric slab, slit
in a conducting wall, dielectric cylinder lens, parallel-plate waveguide; paint tools for
PEC and dielectric. Bench: pulse speed c (0.1%), Mur energy bounded, Gamma = -1/3 at a
dielectric step (0.5%), tau = 2/3, PEC Gamma = -1, Courant number.

## Audit fixes (patch 6g)
Second independent audit after the four new tabs. Fixed: the Capacitors energy-based C
was rebuilt from node eps without the explicit layer faces (layered stacks read 5-12%
high; now identical to the solver's own energy and within 1e-6 of the Gauss value); the
magnetic Interface case had H2t = H1t - K and (M1 - M2)xn with the wrong sign (n x (H2 - H1)
= K with n from 1 to 2 gives H2t = H1t + K); Randomize puzzles loaded from a link showed the
default charges as the hidden answer (fresh draw when the values are absent); the probe log
is per tab and its CSV writes a header before every run of rows with a new shape; PNG
snapshot exports the active plot/3D view, not the hidden field canvases; the FDTD Mur walls
use the local wave speed c/sqrt(eps_r) of the adjacent cell (a slab painted up to the wall
reflected 33%, now < 2%); log colour scales ignore non-positive bounds and never collapse to
1e-300; the Ez(t) trace survives a paint stroke and is capped. Drift: README check count,
Transmission lines phase tag, Line charge re-clamps a when d is lowered.
Tests: 17 new bench checks (174) and three smoke passes (URL round trip with one control
perturbed per tab, randomize-on-load, 900 px layout without horizontal overflow).
Deferred to the polish batch: Interface units in magnetic mode, Gauss's-law default probe
on a charge, accessibility labels on the charge-table inputs and 3D sliders.

## Polish (patch 6h)
Interface layer names and units follow the case (E/D/P/V or B/H/M/A_z) via applyMode();
normal incidence gets its own status line. Gauss's-law default charge 1 moved off the
probe/surface centre. Every input and slider has an accessible name (aria-label on the
charge-table inputs, orbit/tilt/density, cut-plane and surface sliders) and the smoke test
now fails on any control without one. README no longer lists build phases; the footer
phase label is gone.

## Instructor tools and PML (patch 6i)
- Assignment links: `lock=1` hides the tab bar, the control panel and Reset; `note=` shows
  a banner. Layers, probe, views and export stay. "Open full controls" lifts the lock.
  Instructors make one from the Export section (note field + copy button).
- Semester tag: `app/version.js` SEMESTER, shown in the footer and on About, in every
  exported file name, and recorded in bench/golden.json by `npm run freeze`. README has the
  per-term steps and the git tag command.
- FDTD open walls: CPML (10 cells, m = 3, sigma_max = 0.8(m+1)/(eta0 h), alpha = 0) is the
  default, Mur the alternative, as a toggle so the two can be compared. The Mur wall stays
  behind the PML so the curl-free DC remainder of a soft Gaussian source drains out instead
  of ringing (a PML cannot absorb a static field). A CPML alpha of 0.05 S/m, a textbook
  value for mm cells at tens of GHz, reflected 12% at 1 GHz because alpha/eps0 was not small
  against omega; it is zero here. Bench: normal incidence Mur 5.7e-4 / PML 5.4e-5; grazing
  2-D case Mur 52% / PML 2% of the direct peak; PML in a dielectric < 2%.

## Third audit (patch 6k)
Fixed: the assignment banner was visible on every page (`.assign-banner { display:flex }`
beat `[hidden]`); the locked layout collapsed the right panel below 1100 px; the FDTD line
source sat inside the PML on the 101^2 grid (now clamped to npml + 3 cells); the PNG
snapshot carried no semester tag; the live-site URL in the docs was mixed case (GitHub
Pages serves only `intro-emf-lab`); a paint stroke re-created the FDTD solver and so wiped
the PML's memory arrays (materials now change in place through a `materials` worker
command; fields, clock, trace and PML memory continue); the Ez(t) trace went NaN after a
paint with the probe off-grid; docs inaccuracies (tab count, Lab 3 R/gap, Lab 4 geometry,
parse list, `summary` fallback).

Inductor winding: `solenoidWithObject` snapped the winding onto whole cells, so a 0.5 mm
change in wire thickness moved L by 3% and the Nagaoka comparison passed by luck (the ring
landed at +5% in R^2). The winding is now deposited cloud-in-cell, which fixes the
current-weighted mean radius at Rc on any grid. Against Nagaoka's thin-sheet formula the
empty default coil now reads -7.5% at nr = 81, -4.2% at 161, -3.8% at 241 (converged to
1e-13): the 1 mm winding is thinner than a cell and the grid smears it over about two, so L
is low and converges slowly but monotonically. Golden numbers moved and were re-frozen:
Lab 5 default L 276.42 -> 275.12 uH, empty coil 191.81 -> 188.57 uH. Tests: 9 new bench
checks (188) and two smoke passes (lock behaviour at 900 px, semester tag on every download).

## Patch 6l: thick-winding reference, eddy-current tab, About notes
- `thickCoilL` (core/analytic.js): filament sum of Maxwell mutual inductances over the
  winding cross-section with an exact rectangle-GMD self term; 0.4% from Nagaoka in the thin
  limit, 0.8% from Wheeler's multilayer formula at 10 mm thickness. Inductors tab:
  "Reference L" select (Nagaoka / thick / thick at the grid's effective thickness max(tw, 2h)).
- `AxisymEddy` (core/eddy.js): frequency-domain magnetic diffusion for complex psi; same
  Gauss-Seidel with a complex diagonal; `Bc`, `Je`, `power`, `impedance`. Verified against
  the long-cylinder Bessel solution (1% at a/delta = 1.5, 6% deep inside at a/delta = 4.8
  where the field is 5% of the surface value) and by the power identity P = R I^2 / 2 (0.5%).
  Worker kind 'axisym-eddy'. Tab: materials, log-frequency slider, amplitude/phase/snapshot
  layers, animated cycle, radial profile view, frequency sweep of L(f) and R(f). Box factor 4
  (not 8) for a finer grid around the object; the empty-coil L is solved on the same grid.
- A ferromagnetic conductor does not go "diamagnetic" until mu_r delta is small against its
  size: for a 5 mm steel rod that is beyond the frequencies this grid resolves, so the About
  text describes the rise in L shrinking with frequency rather than a crossover.

## Deep audit, pass A (patch 7a)
Four independent reviewers re-derived the math and tested numerically. Fixed:
- Interface, perfect conductor: rho_s = D2n - D1n = -D1n (n into the conductor); the sign
  was flipped and the bench test enshrined it.
- thickCoilL: cells are now kept square (count derived from the thinner dimension, 900
  filament budget); long thin windings had 125:1 slivers and read 17% above Nagaoka's
  upper bound. Now -0.14% at tw = 0.05 mm, below Nagaoka for every tw, converging to it.
- Eddy tab: the empty-coil reference is solved on the object's grid (the box follows the
  largest dimension, so a and Lo must be passed); a long object gave a spurious -0.8% dL.
- Transmission lines: the coax Gauss box kept its corners inside the outer conductor
  (b/a = 1.5 read -28%; now -3%, the staircase error). Bench covers b/a = 3.3 and 1.5.
- FDTD: prepare() no longer reallocates the PML psi arrays or the Mur history (a paint
  stroke mid-run injected ~1.4% of the pulse peak); waveguide plates sit outside the gap so
  the spacing is 0.64 m on every grid (f_c = 0.234 GHz).
- Capacitors: tolerance 2e-8 V (100x tighter): the Gauss-box C lagged the energy C by 0.17%
  at the old tolerance and read like a method difference; now 1.7e-5. Golden re-frozen
  (values move in the 5th digit). Normal-resolution solve takes ~4.5 s.
- Worker: convergence tested after every sweep, so the stopping sweep and every digit are
  machine-independent (chunking used to move the 5th digit between reloads).
- Probe-log CSV: header fields with commas are quoted (RFC 4180); Inductors' log was misaligned.
- Kirchhoff row: thin-plate formula only (the thickness term could not be verified against
  the literature); labelled "thin plates".
- Stated numbers: box walls lower L by 0.2% (not 1-2%); steel's skin depth is ~4x thinner
  than copper's (not 10x); PML reflection ~1e-4 to 45 degrees, ~1e-2 near grazing.
- Tests: the 1-D sheet+rod reference uses the control-volume radius a + h/2 (three mu_r at
  1e-3); face-based energy identity (energyFaces = energyJA to 1e-8); shipped-vs-100x-tighter
  tolerance consistency for every panel quantity; live probe CSV on every tab; eddy grid
  match; deterministic worker stop; CW phase velocity vs the Yee dispersion relation (1e-4);
  lossy-medium attenuation; prepare() no-op; both Mur and PML in the energy test; eddy
  power identity at 1e-6; thick-coil thin limit, upper bound and cell-count independence;
  exact coax energy = Gauss identity; eddy in the smoke round trip. 239 checks.

## Deep audit, pass B (patch 7b)
- Status flag race: a solve() superseded by a newer one (parameter changed mid-solve) cleared
  the running flag when its cancelled await resumed, so the status read "not converged"
  through the whole new solve. Each solve carries a token; a stale continuation returns.
- Energy row on Inductors relabelled "from node-averaged B (reads low)" with the honest
  explanation (O(h) smoothing everywhere, ~4% at normal resolution), since the face-based
  energy equals the flux-linkage value identically. About and the instructor guide updated.

## Dielectrics tab (patch 7c)
- New tab between Capacitors and Conduction: a Cartesian parallel-plate capacitor with two to
  four dielectric regions, layered (same D, series), side by side (same E, parallel) or split
  by a tilted interface (no closed form; Wiener bounds). Built on `Relax2D` through the new
  `core/dielectrics.js` (em-core), which also does the bookkeeping: free charge on the plates
  from D·n, bound charge on every dielectric face from P·n (both sides added at a
  dielectric–dielectric face), Gauss box, per-region table, ideal formulas, slab force.
- The solve runs at 1 V and is scaled, so "hold V" and "hold Q" (V = Q/C) and the depth need
  no re-solve; changing a permittivity at fixed Q shows V, E and W falling by εr.
- Region fractions snap to the grid. With node-centred ε and harmonic-mean faces the
  effective interface is half a cell beyond a region's last node and a conductor surface is
  its node row, so a layer against a plate is (k + ½) cells and an interior layer m cells;
  the status line and the ideal formulas use the snapped values. The harmonic-mean face is
  half a cell of each material, so its voltage drop is attributed 1/ε₁ : 1/ε₂ (not half and
  half; the first draft did that and read D 10 % discontinuous). A 5 % air gap needs the fine
  resolution (1.5 cells of 30) and then takes exactly the handout's 20.8 % of V.
- Box: plates plus 1.5 gaps of clear space; w/d = 5 by default (fringing ~10–25 % on C,
  visible and discussed, while the per-region ratios are exact). Plain Gauss–Seidel at
  321×189 took 77 s, so the box is kept small: 10/20/30 cells across the gap are 0.2 / 3 /
  11 s, helped ~25 % by starting from the 1-D stack. Grids over 361 cells wide coarsen.
- Slab force: two extra solves with the first interface moved ±1 column give dC/dx; the
  result equals (ε₁ − ε₂)ε₀ℓV²/(2d) to four digits, because the fringe at the plate ends
  does not move. The About text says so rather than claiming a fringing correction.
- Tests: `core/test/dielectrics.js` (57 checks: snapping, identities at a tight solve and
  at the shipped tolerance, series shares to 1e-4 for two layers and 2e-3 for four (a little
  flux spreads sideways through an εr = 8 layer), the air gap, side-by-side shares, zero
  bound charge on a side-by-side interface, the slab-force slope, Wiener bounds and
  refraction direction for the tilted case, a slab that fills only the gap raising C by less
  than εr); bench app checks for URL state, CSV, `scale()`; a golden case for the default C;
  the smoke round trip. 305 checks, smoke on 16 tabs.

## Ampère's law tab (patch 7d)
- New tab after Magnetic fields: closed-form current distributions along z (up to four line
  currents, a thick wire with uniform J, a coax, a finite sheet, a solenoid winding in
  cross-section as two rows of turns, a toroid as two rings) and an Amperian loop (circle or
  rectangle) dragged on the canvas or set by sliders. B·t̂ is drawn as a bar on each segment
  and summed by the midpoint rule; I_enc comes from geometry (turns inside, strip length
  inside, J × area inside). Nine presets walk the textbook argument; an "Along the loop" view
  plots B·t̂ against distance with the running integral.
- `core/ampere.js` (em-core). The enclosed current for round conductors is a radial integral
  of J r θ_in(r), with θ_in analytic for a circular loop and sampled on 1440 angles for a
  rectangle; a first draft summed J on a 400² grid over the bounding box and read −0.004 A
  for the coax "loop outside" preset, which is exactly the residue the preset is meant to
  show is zero. A rectangle wholly inside the inner conductor is exact (J w h).
- The "solenoid" here is a winding very wide in z (two sheets of turns), so the Ampère
  rectangle is the textbook one but the centre field is μ₀nI·(2/π)atan(L/2a), not the round
  solenoid's; the About text and panel say so and the round solenoid is the next tab.
- Sign conventions: I > 0 along +z (out of the page), loop counter-clockwise; the
  "Clockwise" option flips both sides. The sheet along z maps analytic.sheetB through the
  right-handed (X, Y, Z) = (−x, z, y), checked against a 4000-wire sum.
- Tests: `core/test/ampere.js` (50 checks), bench app checks for state and CSV, smoke
  round trip. 361 checks, smoke on 17 tabs.

## Solenoids tab (patch 7e)
- New tab between Ampère's law and Inductors: a solenoid built from its turns, each the exact
  circular-loop field by complete elliptic integrals (`core/solenoid.js`, em-core), shown in
  the plane through the axis with the field lines as contours of ψ = ρA_φ (exact). Kinds: N
  turns, the ideal current sheet (400 filaments carrying NI), a single loop, and a pair
  (Helmholtz when d = a, anti-Helmholtz with the second reversed). Presets include the
  Inductors default coil without its rod, so the two tabs share a reference (Nagaoka's L).
- Readouts: B at the centre against μ₀nI and the (cos θ₁ + cos θ₂)/2 sheet formula, B at
  the end (→ half), B halfway to the wall, the axis length within 1 % of the centre, Nagaoka
  and long-solenoid L; for the loop the μ₀I/2a and dipole checks; for the pair the Helmholtz
  flatness at z = a/10 or the gradient against 48μ₀I/(25√5a²). Plots along the axis
  (turns, sheet formula, μ₀nI) and across the coil at the centre and at the end.
- Compute cost: 161×121 grid with the x ≥ 0 half mirrored; 200 turns ~0.35 s, the 400-
  filament sheet ~0.75 s.
- Tests: `core/test/solenoid.js` (36 checks: loop field vs brute-force Biot–Savart to 1e-8
  at four points, ψ derivatives, 400 turns vs the sheet formula to 2e-5, Helmholtz values to
  1e-12 and 1e-5), bench app checks, smoke round trip. 402 checks, smoke on 18 tabs.

## Filters tab (patch 7f)
- New field-less tab before Time-varying (handout §6): RC or series RLC with the output across
  one element, as an impedance divider. Views: Bode magnitude and phase (f_c / f₀, f₁, f₂,
  −3 dB, drive marked), waveforms at the drive frequency with ½Cv_C² and ½Li² exchanging,
  step response (closed form for all three damping cases, with ringing frequency, overshoot
  and decay), and the real capacitor's |Z| (ESR, ESL, f_SR). Presets reproduce Examples
  6.1–6.3 to the printed digits; the About entry lists them.
- Cross-tab components: "C from Capacitors / Dielectrics" and "L from Inductors /
  Solenoids" read the other tab's last `results` through `shell.tabs` (the tab objects
  persist for the session), and the pulled gap sets V_max = E_bd·d for the breakdown row,
  which compares Q·V_in at resonance against it. An unsolved tab gives a reason, not a value.
- `core/filters.js` (em-core): `transfer`, `characteristics`, `steadyState`, `stepResponse`,
  `realCapacitorZ`, `selfResonance`, `rlcLimits`.
- Found while wiring: a field-less tab re-initialised on a second visit kept its previous
  `results` while its parameters were re-read from the (now default) URL, and the panel
  tried to render RLC rows from RC results. `init()` now clears `results`; Solenoids got the
  same guard in `build()`.
- Tests: `core/test/filters.js` (62 checks), bench app checks for state, cross-tab pulls,
  compute and CSV, smoke round trip. 471 checks, smoke on 19 tabs.

## Tab bar grouped by topic; changelog (patch 7g)
- The registry (`app/tabs/index.js`) is now a list of groups (Electrostatics, Currents &
  circuits, Magnetostatics, Induction, Waves, Tools, with About alone at the front); each tab
  carries its group label and the shell renders the bar as labelled clusters that wrap as
  units. The bench checks every tab is in exactly one group. Tab ids and URLs are unchanged.
- `docs/phase-6-notes.md` was the running log for everything after the first release; it is
  now `docs/changelog.md`.

## Faraday's law tab (patch 7h)
- New field-less tab heading the Induction group: four settings (sliding bar, driven or
  coasting; loop through a field region; stationary loop in B(t); generator), each with Φ(t)
  in closed form and ε as its exact derivative (`core/faraday.js`, em-core). The scene
  draws the induced current's direction (Lenz) and the velocity and opposing force; the
  plots show Φ, ε and I with a marker at the current time; the table carries the identities
  (ε = Blv, F = BIl, F·v = ε²/R, τ = mR/B²l², Q = ΔΦ/R, N B₀ A ω, peak and rms EMF, τω = ε²/R).
- Animation: play / pause / scrub with a log speed slider, looping over one pass or two
  periods; `destroy()` cancels the frame loop.
- Tests: `core/test/faraday.js` (37 checks), bench app checks, smoke round trip. 516 checks,
  smoke on 20 tabs.

## Charges in fields tab (patch 7i)
- New field-less tab in the Magnetostatics group: a particle tracer (up to three particles,
  one or two field regions with E in the plane and B along z, a plate with a slit and a
  detector at x = 0 in two-region mode), the Hall effect in a strip, the force between
  parallel wires and the torque on a loop. `core/lorentz.js` (em-core) holds the Boris
  pusher and the closed forms.
- The tracer uses the leapfrog-staggered Boris scheme with the velocity kicked back by half
  a Boris step at the start and synchronised forward by half a step for output; the first
  draft reported the staggered velocity and read the cyclotron centre 0.8 % off and the
  parabola 1 % off (one step's worth of drift). With the exact half-rotation the kinetic
  energy in a pure B is conserved to 1e-15 and the orbit closes to 1e-4 of r.
- Tests: `core/test/lorentz.js` (28 checks), bench app checks (state, traces, detector,
  m/q, CSV, Hall), smoke round trip. 551 checks, smoke on 21 tabs.

## Line waves tab (patch 7j)
- New field-less tab in the Waves group, after Transmission lines: the sinusoidal steady
  state on a terminated lossless line (Γ_L, VSWR, return loss, the V and I envelopes with
  the forward, reflected and total waves animated, Z_in along the line with λ/4 and λ/2
  marked) and the step transient (bounce diagram with every wave labelled and the running
  voltage at each end; V(z, t) snapshots; V at the load and generator against time; a pulse
  option). Loads: R, matched, open, short, R + jωL, R + 1/jωC; the transient uses the
  resistive part. "Z₀, v from the Transmission lines tab" pulls that tab's cross-section.
- `core/tline.js` (em-core). Tests: `core/test/tline.js` (52 checks: textbook loads,
  envelopes against |V⁺|(1 ± |Γ|), quarter- and half-wave transformers, power bookkeeping,
  the bounce sums against hand values), bench app checks, smoke round trip. 608 checks,
  smoke on 22 tabs.

## Plane waves tab (patch 7k)
- New field-less tab in the Waves group: E_x and η₀H_y along z animated (one medium, or
  normal incidence on a second with the incident and reflected parts shown), the amplitude
  along z (flat, decaying with δ marked, or the partial standing wave), and the polarization
  ellipse with the two components against time. Media presets include seawater and copper
  so the skin depth is seen at both ends of its range. `core/planewave.js` (em-core).
- Polarization handedness follows IEEE: φ < 0 (E_y lagging) turns E from x toward y, a
  right-handed screw along the propagation direction; the first draft had the two labels
  swapped and the test now pins the convention.
- Tests: `core/test/planewave.js` (38 checks), bench app checks, smoke round trip. 651
  checks, smoke on 23 tabs.

## Div and curl tab (patch 7l)
- New tab heading the Tools group: a library of 2-D fields painted with ∇·F and (∇×F)_z, and
  at the probe a box and a loop whose flux per area and circulation per area are summed at
  the chosen size, half and a quarter of it, beside the closed forms and a central-difference
  estimate. The line source and vortex read 2π through any box or loop around the origin and
  0 otherwise. `core/operators.js` (em-core). The probe starts off the origin since two of
  the fields are singular there.
- Tests: `core/test/operators.js` (33 checks), bench app checks, smoke round trip. 689
  checks, smoke on 24 tabs.

## Coupled coils tab (patch 7m)
- New tab in the Induction group between Faraday's law and Eddy currents: two coaxial
  air-core coils with M from the filament sum over turn pairs, L₁ and L₂ from Nagaoka (ring
  formula for a single turn), k, the field of coil 1 with the ψ contour through coil 2's
  winding marked in red (the shared flux), k against offset, and the transformer in phasors
  with an open or loaded secondary (reflected impedance, power balance). A preset pairs the
  Inductors coil with its ring sensor. `core/coupled.js` (em-core).
- Tests: `core/test/coupled.js` (21 checks), bench app checks, smoke round trip. 715
  checks, smoke on 25 tabs.

## Radiation tab (patch 7n)
- New tab in the Waves group between Plane waves and Time-varying: the Hertzian dipole from
  its exact fields in the plane through its axis, animated. The E field lines are drawn as
  contours of r sinθ H_φ so the loops can be watched pinching off at kr ≈ 1 and leaving at
  c; the kr = 1 circle, a wavelength bar, |E|, H_φ and the time-average Poynting vector as
  colour maps. Plots: |E_θ| and |E_r| against kr on log axes with the 1/r³, 1/r² and 1/r
  asymptotes; the sin²θ pattern with the half-power points. Numbers: λ, k, R_rad (exact and
  80π² forms), P_rad, directivity, and the far-field E and power density at a chosen
  distance. `core/radiation.js` (em-core).
- Tests: `core/test/radiation.js` (30 checks), bench app checks, smoke round trip. 754
  checks, smoke on 26 tabs.

## Audit of the seven new tabs (patch 7o)
Independent re-derivation of every new core module against textbook forms and numeric
cross-checks (Neumann double integral for the filament M, finite-difference tangency for
field lines, power through spheres). Two sign defects and two robustness items, each with a
regression test:
- **Faraday's law (drawing):** the induced-current arrows ran the wrong way. The core counts
  flux with the normal into the page, so a positive EMF is clockwise seen from above; the tab
  drew I > 0 counter-clockwise, showing a clockwise current for a bar entering a ×-field where
  Lenz (and q v×B by hand) gives counter-clockwise. The states now carry `sense` ('cw'/'ccw'
  seen from above) from one rule in `core/faraday.js`; the tab draws from it; tests pin the
  Lenz direction for the bar, the loop entering and leaving, and a rising or falling B.
- **Radiation (field lines):** the E lines were contours of r sinθ·Re[H_φ e^{jωt}]. From
  ∇×H = ε ∂E/∂t those are the lines of ∂E/∂t, a quarter period ahead of E; the instantaneous E
  is tangent to contours of r sinθ·Im[H_φ e^{jωt}] (= Re[H_φ e^{jωt}/j]). Same picture, now in
  step with the E arrows. A test checks the tangency at 12 points and times (|sin ∠| < 1e-6)
  and that the old form is not tangent.
- **Line waves:** V⁺ was V_in divided by (e^{jβl} + Γe^{−jβl}), which is 0/0 for an open λ/4
  or shorted λ/2 line (only floating point kept it finite). It is now Vs/(A + (Rs/Z0)B) from
  the source loop, finite for every length and for Rs = 0; tests at both resonant lengths.
- **Div and curl:** the dipole field is −∇(x/r²) (E of a line dipole along +x), not ∇(x/r²) as
  its label said; label fixed, test pins the direction on the axes.
- Coast-mode window on the Faraday tab used the braking time only for B > 0; now for B ≠ 0.
- 599 em-core checks, 772 in the bench, smoke on 26 tabs. No defects found in lorentz,
  planewave, coupled, filters, ampere or solenoid; their forms were re-derived and agree.

## Tinted tab groups and wider stage (patch 7p)
- Each topic group in the tab bar has a faint tint (blue electrostatics, amber currents, green
  magnetostatics, purple induction, teal waves, grey tools) with its label in a darker shade of
  the same hue, so the groups read at a glance. `data-group` on `.tab-group`, colours in CSS.
- The stage box is as tall as the window allows and as wide as its aspect ratio wants: a 2:1
  capacitor extent now fills the width of a wide screen instead of a square, and plot views are
  at least 3:2. The shell publishes `--ar` (field aspect) and `--war` (whichever view is
  showing) on `#stage`; `.canvas-stack`, `.stage-view`, `.stage-tabs` and `.stage-footer`
  size from them. The stage height allowance is 100vh − 240px to clear the three-row tab bar.
- Ampère's law, Radiation and Div and curl now use 4:3 extents (same half-height as before,
  wider in x). Circles still draw as circles; the grids are 4:3 in metres.

## Whole-site audit (patch 7q)
Independent re-derivation of every core module not covered by the 14 November audit
(analytic closed forms, the (r, z) electrostatic and magnetostatic solvers and their energy
and Gauss bookkeeping, the Cartesian solver, dielectrics bookkeeping, eddy currents, FDTD,
transmission-line geometry, interface conditions) plus an implementation pass (worker
protocol, URL state, test rig, CI) and a control-extremes fuzz over every tab in a headless
browser (each numeric control set to its minimum and its maximum, page errors and NaN in
the status/probe text recorded). Physics: no errors found; convergence at the tabs'
tolerances was measured (charges and energies move < 0.03 % when the tolerance is
tightened 10⁴×). Fixes:
- **Stale solver frames (Dielectrics crashed; Capacitors, Conduction, Inductors, Eddy
  exposed):** rebuilding a tab while a solve was running let a frame or `done` from the old
  grid reach the new one (the worker had posted it before it processed the new `init`), and
  `Float64Array.set` threw "offset is out of bounds". `SolverClient` now drops frames and
  `done` messages that arrive while an `init` is pending and cancels the old run on `init`;
  the routing is a pure function, `routeMessage`, with bench checks.
- **Coupled coils:** two identical coils (every turn pair coincident) gave M = 3×10⁶ H and
  k = 10¹⁰; a coincident pair now counts the ring self-term of a wire of radius rw, which
  gives k = 0.98 for identical coils. A zero-length winding (the length field allows 0) gave
  L = −∞; l is clamped to one wire diameter. Every other pair and every normal coil is
  unchanged (tests pin that).
- Dead "coming in Phase N" placeholder text in the shell reworded (no tab uses it).
- 604 em-core checks, 784 in the bench, smoke on 26 tabs.

## Second whole-site pass (patch 7r)
- **Test rig gaps closed.** The smoke test now (a) sets the first two geometry controls of
  every solver tab to their extremes 150 ms apart, so the worker is still posting frames for
  the old grid when the new one is built (this reproduces the stale-frame crash fixed in 7q
  when that fix is removed: 3 errors; clean with it), (b) hops between solver tabs faster
  than they converge, and (c) drives real pointer events (click, drag, hover) through every
  tab with an `onPointer` handler. `bench/fuzz.mjs` (`npm run fuzz`) is the control-extremes
  fuzz from the audit as a standing script.
- **CSV exports:** cells sampled exactly on a point charge or a line current came out as
  `NaN`/`Infinity`; they are blanked on download (`cleanCsv`, with a check).
- **Radiation animation:** the phasors on the grid are computed once per geometry and only
  rotated by e^{jωt} per frame (28 ms per frame headless, was 67), with colour ranges fixed
  over the cycle; three checks pin the rotated grid to the closed form at t ≠ 0.
- Audited and left alone: every About/equation sentence that states a number or a direction
  (recomputed by hand), the Randomize puzzle's URL (hidden values are kept out until Reveal),
  animations stopped on leaving a tab (0 frame requests after switching), rapid tab switching.

## Oblique incidence tab (patch 8a)
- New Waves tab between Plane waves and Radiation: a plane wave on a plane boundary at an
  angle. Field view (E_y for ⊥, H_y for ∥, animated) with the three rays; a plot of Γ and R
  against angle for both polarisations with Brewster and critical angles; numbers including
  complex Γ past critical, the power split, wavelengths and the evanescent depth. Presets
  for air→glass, glass→air below and above critical, water, Brewster. `core/oblique.js`.
- `app/views.js` gains `axesFrame` (the plot frame the newer tabs had each been carrying)
  and `wrapText`; `app/state.js` gains `getStr`.
- Tests: `core/test/oblique.js` (28 checks: Snell, Fresnel at normal incidence and Brewster,
  power conservation at six angles both polarisations, TIR |Γ| = 1 and decay, continuity of
  the pictured field across the interface at 36 samples), bench app checks, smoke entry.

## Smith chart tab (patch 8b)
- New Waves tab after Line waves: the chart drawn live with the load, SWR circle, the walk
  toward the generator (slider), the admittance point and the g = 1 circle; single-stub and
  quarter-wave matching marked and worked out; z_in along half a wavelength. `core/smith.js`.
- `ui.range` takes an `onChange` (URL sync on release). Tests: `core/test/smith.js` (26
  checks, including both stub solutions substituted back for five loads), bench app checks,
  smoke entry.

## Charged bodies tab (patch 8c)
- New Electrostatics tab after Gauss's law: the five textbook distributions with a draggable Gaussian surface (sphere, cylinder per metre, pillbox), the flux E·A against Q_enc/ε₀, |E| and V maps with equipotentials, and E, V, Q_enc against distance. `core/charged-bodies.js`.
- Tests: `core/test/charged-bodies.js` (26 checks: every closed form, continuity of E and V at the surface, the σ/ε₀ jump at shells, E = −dV/ds for every body, E·A·ε₀ = Q_enc for every body at three sizes, in-plane divergence ρ/ε₀ for the cylinder and ⅔ρ/ε₀ for the sphere cut), bench app checks, smoke entry.

## Images tab (patch 8d)
- New Electrostatics tab after Charged bodies: the method of images for a point charge above a grounded plane, a line charge above a plane, a point charge near a grounded sphere and a charge in a 90° corner. V and |E| in the physical region with the conductor grey, an optional layer that shows the images and their (fictitious) field inside, induced σ as bars and as a plot, the total induced charge and the force. `core/images.js`.
- Tests: `core/test/images.js` (23 checks: V = 0 on every conductor, E normal to it, σ = ε₀E_n, ∫σ = −q / −λ / −q a/D by quadrature, forces against the closed forms), bench app checks, smoke entry.
- Tab bar: slightly smaller tabs (12 px, 4 × 5 px padding) so the growing bar stays at four rows at 1500 px.

## Electric dipole tab (patch 8e)
- New Electrostatics tab after 3D point charges: the ±q pair with its V, |E|, arrows and equipotentials, the ideal dipole's equipotentials as a dashed overlay for comparison, |E| against distance on log axes (pair, ideal, single charge), and the pair in a uniform field with the torque arc, τ and U against angle. `core/dipole.js`.
- Tests: `core/test/dipole.js` (19 checks: ideal forms, E = −∇V for both, the +½(s/r)² and −⅜(s/r)² errors and their 1/r² scaling, torque from p × E against the two forces, τ = −dU/dθ), bench app checks, smoke entry.
- The About tab moves to the end of the Tools group so the tab bar packs into four rows.

## Lossy lines and Waveguides tabs (patch 8f)
- Lossy lines (Waves, after Line waves): R′, L′, G′, C′ → α, β, complex Z₀, dB/m, the low-loss estimate, the distortionless test, v_p and v_g; the standing wave on a lossy terminated line with its envelope and the power flowing past each point; α, v_p, v_g against frequency. Presets for RG-58, lossless, distortionless and a telephone pair; a button pulls L′ and C′ from the Transmission lines tab. `core/lossyline.js`.
- Waveguides (Waves, after Oblique incidence): rectangular guide with standard sizes; TE10 E_y and in-plane H animated with the bouncing-plane-wave rays; the mode chart and dispersion diagram (β against f for the first six modes, the light line, the single-mode band); numbers for any TE/TM mode. `core/waveguide.js`.
- Tests: `core/test/lossy-waveguide.js` (36 checks: lossless and distortionless limits, low-loss α, matched-line dB, P_in = P_L + P_lost, |Γ_in| = |Γ_L|e^{−2αl}; WR-90 cutoffs, β, λ_g, v_p v_g = c², Z_TE, the bounce angle, Faraday's law on the TE10 field grid, the power formula), bench app checks, smoke entries.

## Energy flow tab (patch 8g)
- New Currents & circuits tab between Conduction and Filters: Poynting's vector in a DC resistor and in a charging capacitor on the (r, z) plane, with |S|, E_z, H_φ, S and E arrows, the body outline and a coaxial Poynting surface on a slider; the flux through the side equals I²R, through the rim equals d(½CV²)/dt; power within radius r as a plot. `core/poynting.js`.
- Tests: `core/test/poynting.js` (17 checks: R, side flux = I²R, inward S, H continuity, J = σE, r² growth; C, rim flux = C V dV/dt, I_d = C dV/dt, Ampère–Maxwell on a loop, ½CV²), bench app checks, smoke entry.

## Magnetic circuits tab (patch 8h)
- New Magnetostatics tab after Inductors: a core with an air gap and a winding drawn with its flux and the equivalent circuit of two reluctances; B against NI with and without the gap (saturation optional); L against gap length; numbers for ℛ, Φ, B, H, the MMF drops, L, the energy share in the gap and the pull on the pole faces. `core/magcircuit.js`.
- Tests: `core/test/magcircuit.js` (26 checks: reluctances, NI = H_c l_c + H_g g, L two ways, energy share, force by virtual work, fringing, saturation limits and monotonic L, the sweeps), bench app checks, smoke entry.

## Gradient and line integrals tab (patch 8i)
- New Tools tab before Div and curl: six scalar fields with their gradients and three non-conservative fields (swirl, shear, the wire's B); click to draw a path, the running ∫F·dl is labelled at each vertex and compared with V(a) − V(b); a view of F·t̂, the running integral and V(a) − V(s) along the path; r̂ and φ̂ at the probe with F in that basis; the circulation around the unit circle and around a circle away from the origin in the numbers. `core/vectorcalc.js`.
- Tests: `core/test/vectorcalc.js` (18 checks: analytic vs numeric gradients, path independence on two paths for every gradient field, closed-loop zero, Stokes for the swirl and shear, 2π around the wire and 0 away from it, the unit vectors), bench app checks, smoke entry.

## Antennas tab (patch 8j)

- New Waves tab **Antennas**: a centre-fed dipole of any length (0.02–2 λ) with the sinusoidal-current pattern, directivity, R_rad referred to I_max, R_in referred to the feed current, half-power beamwidth and main-lobe direction, all by Simpson quadrature; two dipoles on the x axis as an array with the array factor, pattern multiplication, array directivity (and the same array of isotropic sources for comparison) and presets for broadside, end-fire both ways, grating lobes and a single element.
- Views: polar E- and H-plane cuts; D, R_rad, R_in and HPBW against length; array factor, element pattern and product around the H-plane.
- `core/antennas.js` + 32 checks (λ/2: 73 Ω, 1.64, 78°; short dipole 20π²(L/λ)²; full wave 2.41; 1.5 λ lobe tilt; array factor limits; broadside/end-fire pair directivities; isotropic pairs exactly 2).
- `axesFrame` gains a `yfmt` option.

## Audit of the ten new tabs (patch 8k)

Independent cross-checks (brute-force integrals and Maxwell/boundary identities against every closed form in the ten new cores: Fresnel energy and tangential continuity with μ ≠ 1 and past critical, Smith stub and λ/4 solutions, Gauss by E·A = Q/ε₀ and V = −∫E dr, images at V = 0 with σ = ε₀Eₙ and F = −dW/dD, telegrapher power bookkeeping, TE10 Faraday/Ampère/∇·H, magnetic-circuit Ampère loop, line integrals of gradients) plus a read of every tab. Findings, all fixed:

- **Waveguides (core):** below cutoff `te10Fields` returned H_x = 0. The evanescent mode has H_x = −(α/ωμ) sin(πx/a) e^{−αz} sin ωt, in quadrature with E; without it ∇·H ≠ 0 and Ampère fails on the picture. Tests now check both Maxwell curl equations, ∇·H = 0 and zero time-average power below cutoff.
- **Magnetic circuits (core):** the core's stored energy was ½HB, which overstates it by ~20 % once the iron saturates (the B–H curve bends over). Now ∫H dB per volume (`coreEnergyDensity`, by parts with Simpson); ½HB when linear. The energy row says so; tests pin W < ½LI² for the saturating case.
- **Antennas:** the H-plane polar cut was drawn with φ = 0 at the top while its axis labels put x to the right, so the end-fire beam pointed the wrong way on the picture. The H-plane is now drawn counter-clockwise from the right.
- **Smith chart:** the single-stub construction mixed representations: the load admittance was shown turned over, but the g = 1 points were impedance points on a flipped circle. Now the textbook recipe: walk from y_L on the same |Γ| circle (dotted green arc) and read the r = 1 circle as g = 1; the solutions land where every student expects them (Pozar's 60 − j80 Ω example: 1 ± j1.47 at 0.110 and 0.259 λ).
- **Oblique incidence:** the Γ-against-angle caption said both coefficients reach −1 at grazing; with this (Sadiku) sign convention Γ∥ → +1. Reworded to |Γ| → 1 and the sign explained.
- **Charged bodies:** the E/V/Q_enc plot normalised by the signed maximum, so a negative charge blew the curves up; now by |maximum|. The flux readout's unit was wrong for the cylinder and slab (V per metre, V/m per m² of face).
- **Images:** the σ plot assumed σ < 0 and clipped it for a negative charge; the line-charge axis label was garbled.
- **Lossy lines:** the telephone-pair preset had L′ = 0.6 nH/m, a thousand times too small (Z₀ of 3 Ω); 600 nH/m. "f below R′/L′" → ω.
- **Dipole:** switching to "in a uniform field" with E₀ = 0 showed no torque; it now starts at 10 kV/m.
- **Energy flow:** the H_φ layer label claimed "out of the page", which is only true for the resistor's orientation; the radial plot normalised by the signed maximum (discharging capacitor).
- **Waveguides (tab):** the dispersion caption's slopes are 2π/v_g and 2π/v_p, not 1/v.
- `bench/_x.mjs`, a screenshot helper, had been committed with the Oblique tab; it is gone from the series.

Not changed, noted: the Γ-against-angle plot shows Re Γ (so labelled) past the critical angle, where Γ is complex; R = |Γ|² is the dashed curve. In the RC regime of a lossy line v_g > v_p (β ∝ √ω), which is correct and not an error of the plot.

## Compact tab bar, numbers beside the plot, TDR (patch 9)
1. Tab bar: compact by default, one row of topic chips and one strip with the tabs of the
   active group. Hovering or focusing a chip previews its tabs; a tap holds the preview until
   a tab is chosen; leaving the bar returns to the active group. "Show all tabs" restores the
   full grid and is remembered per browser (localStorage `emf-tabbar`). Every tab button stays
   in the DOM in both modes. At 1366 × 768 the bar went from 215 px to 72 px.
2. Plot-only tabs (no field layers: Line waves, Smith chart, Lossy lines, Plane waves,
   Antennas, Filters, Faraday, Charges in fields, Magnetic circuits) put their Numbers table
   in the right-hand panel through `ui.numbers(shell, box, title)`, each row as a label with
   its value underneath. The Export section, hidden on those tabs before, now shows.
3. TDR, as a fifth view of Line waves. `core/tdr.js` runs up to four lossless sections by the
   method of characteristics: each section a pair of delay lines with its delay rounded to the
   time step, each node a small circuit (2V_inc behind Z per line), shunt C and shunt R at the
   joints, R, open, short, series R–L, series R–C and R∥C loads (trapezoidal companion models),
   and a step with a linear ramp of rise time t_r. The trace is read as V, ρ or apparent Z; a
   click places a cursor reporting t, V, ρ, Z and the distance (t/2 walked through the
   sections' velocities). The cable is drawn under the trace at the round-trip time of each
   point. Hidden-fault mode: `tw_fault=<seed>` draws the cable deterministically (mulberry32),
   so a locked link is the same puzzle for everyone. `loadZ` gained 'RpC' (R ∥ C).
   Checks (`core/test/tdr.js`, 22): equal to the bounce sums sample for sample (Rs = 25,
   RL = 150, error 7e-16); the 75 Ω section's echoes 0.2 and 0.008; the shunt-R fault's first
   echo −Z/(Z + 2R) and its DC value; R–L, R–C and R∥C echoes against the exponentials (error
   1.6e-3 at dt = 2 ps, first order in dt from where the step falls between samples: 8.7e-3,
   3.1e-3, 1.6e-3, 7.9e-4 at 8, 4, 2, 1 ps); the shunt-C dip area −Z C V_inc/2; open, short, the
   ramp; time → position through two velocities.


## Widget fixes (patch 10)
1. Preset drop-downs (Smith chart, Lossy lines, Magnetic circuits, Oblique incidence, the
   antenna-array presets, the waveguide standard sizes) keep showing the chosen preset instead
   of returning to "— choose —". `ui.presetSelect` selects whichever preset the current values
   match and is re-checked on every state change, so editing a value afterwards shows
   "— choose —" again rather than a name that is no longer true.
2. About is a stand-alone button in the tab bar (a group with no label), out of Tools.
3. The probe follows a press-and-drag live on every field tab (Div and curl's box and loop
   included), once per animation frame; the URL is written when the button is released.
4. The overlay canvas (labels, arrows of rays, markers) is drawn at the displayed resolution
   (CSS size × devicePixelRatio, up to 4× the 640 px field layers) and follows resizes, so its
   text is sharp; the PNG snapshot is taken at that resolution. Labels drawn with a shadow halo
   also get a 2.6 px outline in the shadow colour, so they read over arrows and pale colour maps.
5. Compact tab bar: after a tab was clicked, previewing another group hid the focused tab
   button, the resulting focusout looked like "focus left the bar" and snapped the strip back,
   so a group had to be clicked again. Focus loss without a new target is now ignored; a
   clicked group is held until a tab is chosen, another group is clicked, Escape, or a click
   outside the bar; hover previews wait 250 ms so crossing chips on the way to a tab does not
   switch the strip; leaving the bar reverts after 400 ms only if the pointer really left.
