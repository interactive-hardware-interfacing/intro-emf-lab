// Time-domain reflectometry on a cascade of lossless line sections.
//
// Method of characteristics (Branin): each section k is a pair of delay lines carrying the
// forward and backward voltage waves, n_k time steps long, with Z_k and v_k. A wave arriving at
// a node sees the rest of its line as a source 2V_inc behind Z_k (Thevenin), so every node is a
// tiny circuit solved once per step; what leaves on each line is V_node − V_inc. This is exact
// for lossless lines (no grid dispersion): with resistive joints and loads it reproduces the
// bounce-diagram sums sample for sample. Lumped C and L use the trapezoidal companion model.
//
// The source is a step of amplitude Vs through Rs with a linear ramp of rise time tr (0–100 %).
// The trace is V at the generator end against time: what a TDR instrument shows.

/**
 * Section delays rounded to whole time steps.
 * sections: [{ Z, v, len }] (Ω, m/s, m). Returns { dt, n: [steps per section], T: [actual one-way delays] }.
 */
export function discretize(sections, { stepsPerTotal = 2000, dt } = {}) {
  const Ts = sections.map((s) => s.len / s.v);
  const Ttot = Ts.reduce((a, b) => a + b, 0);
  const step = dt ?? Ttot / stepsPerTotal;
  const n = Ts.map((T) => Math.max(1, Math.round(T / step)));
  return { dt: step, n, T: n.map((k) => k * step), Tnominal: Ts };
}

/** Source voltage at time t: a ramp from 0 to Vs over tr (tr = 0: a step at t = 0). */
export function sourceV(t, Vs, tr) {
  if (t < 0) return 0;
  if (!(tr > 0)) return Vs;
  return t >= tr ? Vs : (Vs * t) / tr;
}

/**
 * Run the line.
 *   sections: [{ Z, v, len }]
 *   joints:   [{ kind: 'none' | 'shuntC' | 'shuntR', C?, R? }]  one per internal junction (sections.length − 1)
 *   load:     { kind: 'R' | 'open' | 'short' | 'RL' | 'RC' | 'RpC', R?, L?, C? }  RL, RC series; RpC = R ∥ C
 *   source:   { Vs, Rs, tr }
 *   tEnd:     run length (s); default 2.5 round trips of the whole line
 * Returns { dt, n, T, t: Float64Array, Vg, Vload, Vjoint: [Float64Array per joint], Vinc }
 * Vinc = Vs Z1/(Rs + Z1) is the launched step (what a matched line would show forever).
 */
export function runTdr({ sections, joints = [], load, source, tEnd, stepsPerTotal = 2000, dt }) {
  const S = sections.length;
  const disc = discretize(sections, { stepsPerTotal, dt });
  const h = disc.dt;
  const Ttot = disc.T.reduce((a, b) => a + b, 0);
  const end = tEnd ?? 2.5 * 2 * Ttot;
  const N = Math.ceil(end / h) + 1;
  // circular delay buffers: fwd[k][i] is the forward wave entering section k at its left end i steps ago
  const fwd = disc.n.map((m) => new Float64Array(m));
  const bwd = disc.n.map((m) => new Float64Array(m));
  const ptr = new Array(S).fill(0);
  const t = new Float64Array(N), Vg = new Float64Array(N), Vload = new Float64Array(N);
  const Vjoint = sections.slice(1).map(() => new Float64Array(N));
  const { Vs, Rs, tr = 0 } = source;
  // state for the lumped elements (previous sample values)
  const jstate = sections.slice(1).map(() => ({ V: 0, src: 0 }));
  const ls = { V: 0, I: 0, vc: 0, a: 0, src: 0 };
  const Zl = sections[S - 1].Z;

  for (let s = 0; s < N; s++) {
    const tn = s * h; t[s] = tn;
    // waves arriving at the nodes this step: each buffer's oldest sample
    const arrR = fwd.map((b, k) => b[ptr[k]]);  // at the right end of section k, travelling right
    const arrL = bwd.map((b, k) => b[ptr[k]]);  // at the left end of section k, travelling left
    const outR = new Array(S), outL = new Array(S); // waves leaving into section k: from its left end (rightward), from its right end (leftward)

    // generator node: V = (Vs/Rs + 2a/Z1)/(1/Rs + 1/Z1); Rs = 0 holds V = Vs
    {
      const a = arrL[0], Z1 = sections[0].Z, vs = sourceV(tn, Vs, tr);
      const V = Rs > 0 ? (vs / Rs + (2 * a) / Z1) / (1 / Rs + 1 / Z1) : vs;
      Vg[s] = V; outR[0] = V - a;
    }
    // internal joints: shunt G and C to ground between section k and k+1
    for (let j = 0; j < S - 1; j++) {
      const a = arrR[j], b = arrL[j + 1], Za = sections[j].Z, Zb = sections[j + 1].Z, J = joints[j] ?? { kind: 'none' };
      const G = J.kind === 'shuntR' ? 1 / J.R : 0, C = J.kind === 'shuntC' ? J.C : 0;
      const Gs = 1 / Za + 1 / Zb + G, src = (2 * a) / Za + (2 * b) / Zb, st = jstate[j];
      let V;
      // C V' = src − Gs V, trapezoidal: V1 (C/h + Gs/2) = V0 (C/h − Gs/2) + (src1 + src0)/2; C = 0 is the resistive node
      if (C > 0) { const k = C / h; V = (st.V * (k - Gs / 2) + (src + st.src) / 2) / (k + Gs / 2); }
      else V = src / Gs;
      st.V = V; st.src = src;
      Vjoint[j][s] = V; outL[j] = V - a; outR[j + 1] = V - b;
    }
    // load node
    {
      const a = arrR[S - 1];
      let V;
      switch (load.kind) {
        case 'open': V = 2 * a; break;
        case 'short': V = 0; break;
        case 'RL': {
          // 2a = I(Z + R) + L dI/dt, trapezoidal; V = 2a − Z I
          const k = load.L / h, Rt = Zl + load.R;
          const I = k > 0 ? (ls.I * (k - Rt / 2) + a + ls.a) / (k + Rt / 2) : (2 * a) / Rt;
          ls.I = I; ls.a = a; V = 2 * a - Zl * I; break;
        }
        case 'RC': {
          // 2a = I(Z + R) + v_C, v_C' = I/C, trapezoidal
          const q = h / (2 * load.C), Rt = Zl + load.R;
          const I = (2 * a - ls.vc - q * ls.I) / (Rt + q);
          ls.vc += q * (ls.I + I); ls.I = I; V = 2 * a - Zl * I; break;
        }
        case 'RpC': {
          // (2a − V)/Z = V/R + C V', trapezoidal
          const Gs = 1 / Zl + (Number.isFinite(load.R) && load.R > 0 ? 1 / load.R : 0), k = load.C / h, src = (2 * a) / Zl;
          V = (ls.V * (k - Gs / 2) + (src + ls.src) / 2) / (k + Gs / 2);
          ls.V = V; ls.src = src; break;
        }
        default: { const R = load.R; V = Number.isFinite(R) ? (2 * a * R) / (R + Zl) : 2 * a; }
      }
      Vload[s] = V; outL[S - 1] = V - a;
    }
    // push the leaving waves into the buffers (replacing the samples just read)
    for (let k = 0; k < S; k++) { fwd[k][ptr[k]] = outR[k]; bwd[k][ptr[k]] = outL[k]; ptr[k] = (ptr[k] + 1) % disc.n[k]; }
  }
  return { ...disc, t, Vg, Vload, Vjoint, Vinc: (Vs * sections[0].Z) / (Rs + sections[0].Z) };
}

/** Reflection coefficient read off a trace: ρ = V/V_inc − 1 (valid for a matched source, Rs = Z1). */
export function rhoOf(V, Vinc) { return V / Vinc - 1; }
/** Apparent impedance from ρ: Z = Z1 (1 + ρ)/(1 − ρ). Exact only up to the first discontinuity; after that it ignores the re-reflections. */
export function zOfRho(rho, Z1) { return rho >= 1 ? Infinity : (Z1 * (1 + rho)) / (1 - rho); }

/**
 * Convert a round-trip time on the trace to a position along the cable, walking the sections with
 * their own velocities: z(t) for a reflection that left the generator at 0 and returned at t.
 * Returns { z, section } (section index, or sections.length if past the load).
 */
export function positionAt(tRound, sections) {
  let left = tRound / 2, z = 0;
  for (let k = 0; k < sections.length; k++) {
    const T = sections[k].len / sections[k].v;
    if (left <= T) return { z: z + left * sections[k].v, section: k };
    left -= T; z += sections[k].len;
  }
  return { z, section: sections.length };
}

/** Closed-form first echo of a single section ending in a series R–L or R–C, matched source, step input (for checks). */
export function firstEchoClosedForm(kind, { Z, R, L, C }, tau) {
  // V_load(τ) for a step of 2a = 2V_inc behind Z (τ measured from arrival); returns V_load/V_inc.
  if (kind === 'RL') { const Rt = Z + R, tc = L / Rt; return 2 - (2 * Z / Rt) * (1 - Math.exp(-tau / tc)); }
  if (kind === 'RC') { const Rt = Z + R, tc = Rt * C; return 2 - (2 * Z / Rt) * Math.exp(-tau / tc); }
  if (kind === 'RpC') { const Rp = (Z * R) / (Z + R), tc = Rp * C; return ((2 * R) / (Z + R)) * (1 - Math.exp(-tau / tc)); }
  throw new Error(kind);
}
