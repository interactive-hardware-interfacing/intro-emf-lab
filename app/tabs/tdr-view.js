// The TDR view of the Line waves tab: a step launched into a cable of up to four sections, with
// lumped discontinuities at the joints and the tab's load at the far end; the trace is V at the
// generator end against time, read as V, as ρ, or as the apparent impedance, with a cursor that
// converts time to distance. A hidden-fault mode draws a cable from a seed in the URL, so an
// assignment link always shows the same fault.
//
// Mixed into the tab object (tline-waves.js); uses this.p, this.shell and the tab's load.

import { runTdr, rhoOf, zOfRho, positionAt } from '../../core/tdr.js';
import { MU0, EPS0 } from '../../core/constants.js';
import { ui, sci } from '../shell.js';

const C0 = 1 / Math.sqrt(MU0 * EPS0);
export const MAX_SECTIONS = 4;
const JOINTS = [['none', 'plain joint'], ['C', 'shunt C (pF)'], ['R', 'shunt R (Ω)']];

export const TDR_PRESETS = [
  { label: 'TDR: open end', p: { sec: '50,0.667,2', jt: '', load: 'open' } },
  { label: 'TDR: short end', p: { sec: '50,0.667,2', jt: '', load: 'short' } },
  { label: 'TDR: 75 Ω section in a 50 Ω cable', p: { sec: '50,0.667,1;75,0.667,0.5;50,0.667,1', jt: 'none;none', load: 'matched' } },
  { label: 'TDR: crushed cable (shunt C)', p: { sec: '50,0.667,1.2;50,0.667,1.3', jt: 'C:3', load: 'matched' } },
  { label: 'TDR: partial short at 1.2 m', p: { sec: '50,0.667,1.2;50,0.667,1.3', jt: 'R:25', load: 'matched' } },
  { label: 'TDR: inductive load (R–L)', p: { sec: '50,0.667,2', jt: '', load: 'RL', RL: 10, Lload: 50 } },
  { label: 'TDR: capacitive load (R ∥ C)', p: { sec: '50,0.667,2', jt: '', load: 'RpC', RL: 100, Cload: 20 } },
  { label: 'TDR: two speeds (foam then PE)', p: { sec: '50,0.85,1;50,0.66,1', jt: 'none', load: 'open' } },
];

/** Deterministic generator for the hidden-fault mode (mulberry32). */
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** The hidden cable for a seed: a 50 Ω, v = 0.66c cable of 3–10 m with one fault, and an open or matched far end. */
export function faultCable(seed) {
  const r = rng(seed), pick = (a) => a[Math.floor(r() * a.length)];
  const vc = 0.66, len = +(3 + 7 * r()).toFixed(2), x = +(len * (0.15 + 0.6 * r())).toFixed(2);
  const kind = pick(['open', 'short', 'R', 'C', 'Zhi', 'Zlo']);
  const far = pick(['open', 'matched']);
  if (kind === 'open' || kind === 'short') return { sections: [{ Z: 50, vc, len: x }], joints: [], load: { kind }, truth: `the cable is cut at ${x} m and the end is ${kind === 'open' ? 'open' : 'shorted'}`, x, len };
  if (kind === 'R' || kind === 'C') {
    const val = kind === 'R' ? pick([10, 25, 50, 150]) : pick([1, 2, 4, 6]);
    return { sections: [{ Z: 50, vc, len: x }, { Z: 50, vc, len: +(len - x).toFixed(2) }], joints: [{ kind, val }], load: { kind: far }, truth: `a shunt ${kind === 'R' ? `${val} Ω (partial short)` : `${val} pF (crush or kink)`} at ${x} m; far end ${far} at ${len} m`, x, len };
  }
  const Z = kind === 'Zhi' ? pick([65, 75, 90]) : pick([25, 30, 35]), w = +(0.2 + 0.8 * r()).toFixed(2);
  return { sections: [{ Z: 50, vc, len: x }, { Z, vc, len: w }, { Z: 50, vc, len: Math.max(0.1, +(len - x - w).toFixed(2)) }], joints: [{ kind: 'none' }, { kind: 'none' }], load: { kind: far }, truth: `a ${w} m stretch of ${Z} Ω (${Z > 50 ? 'higher Z: a stretched or damaged shield' : 'lower Z: a squashed cable'}) starting at ${x} m; far end ${far} at ${+(x + w + Math.max(0.1, len - x - w)).toFixed(2)} m`, x, len };
}

export function parseSections(str) {
  const out = [];
  for (const part of String(str ?? '').split(';')) {
    const [Z, vc, len] = part.split(',').map(Number);
    if ([Z, vc, len].every(Number.isFinite) && Z > 0 && vc > 0 && vc <= 1 && len > 0) out.push({ Z, vc, len });
    if (out.length === MAX_SECTIONS) break;
  }
  return out.length ? out : [{ Z: 50, vc: 0.667, len: 2 }];
}
export function parseJoints(str, n) {
  const parts = String(str ?? '').split(';');
  return Array.from({ length: Math.max(0, n - 1) }, (_, k) => {
    const [kind, val] = (parts[k] ?? 'none').split(':');
    const v = Number(val);
    return (kind === 'C' || kind === 'R') && v > 0 ? { kind, val: v } : { kind: 'none' };
  });
}
const fmtSections = (secs) => secs.map((s) => `${+s.Z.toPrecision(5)},${+s.vc.toPrecision(4)},${+s.len.toPrecision(5)}`).join(';');
const fmtJoints = (jts) => jts.map((j) => (j.kind === 'none' ? 'none' : `${j.kind}:${+j.val.toPrecision(4)}`)).join(';');

export const tdrMixin = {
  /** The cable as the solver wants it, and what the student may see of it. */
  tdrCable() {
    const p = this.p;
    if (p.fault > 0) {
      const f = faultCable(p.fault);
      return { ...f, hidden: !p.rev, sections: f.sections.map((s) => ({ Z: s.Z, v: s.vc * C0, len: s.len, vc: s.vc })), joints: f.joints.map((j) => (j.kind === 'C' ? { kind: 'shuntC', C: j.val * 1e-12 } : j.kind === 'R' ? { kind: 'shuntR', R: j.val } : { kind: 'none' })) };
    }
    const secs = parseSections(p.sec), jts = parseJoints(p.jt, secs.length);
    const kind = p.load === 'matched' ? 'R' : p.load;
    const load = { kind, R: p.load === 'matched' ? secs[secs.length - 1].Z : p.RL, L: p.Lload * 1e-9, C: p.Cload * 1e-12 };
    return {
      hidden: false,
      sections: secs.map((s) => ({ Z: s.Z, v: s.vc * C0, len: s.len, vc: s.vc })),
      joints: jts.map((j) => (j.kind === 'C' ? { kind: 'shuntC', C: j.val * 1e-12 } : j.kind === 'R' ? { kind: 'shuntR', R: j.val } : { kind: 'none' })),
      load,
    };
  },

  tdrCompute() {
    const p = this.p, cab = this.tdrCable();
    const Ttot = cab.sections.reduce((a, s) => a + s.len / s.v, 0);
    // time constants of the lumped parts, so the run lasts long enough to see them settle
    const Zl = cab.sections[cab.sections.length - 1].Z, L = cab.load;
    let tc = 0;
    if (L.kind === 'RL') tc = L.L / (Zl + L.R); else if (L.kind === 'RC') tc = (Zl + L.R) * L.C; else if (L.kind === 'RpC') tc = ((Zl * L.R) / (Zl + L.R)) * L.C;
    for (const j of cab.joints) if (j.kind === 'shuntC') tc = Math.max(tc, (Zl / 2) * j.C);
    const tEnd = 2 * Ttot + Math.max(0.6 * 2 * Ttot, 6 * tc, 4 * p.tr * 1e-12);
    const tr = p.tr * 1e-12;
    const dt = Math.max(Math.min(Ttot / 2000, tr > 0 ? tr / 10 : Infinity, tc > 0 ? tc / 200 : Infinity), tEnd / 200000);
    const run = runTdr({ sections: cab.sections, joints: cab.joints, load: cab.load, source: { Vs: p.Vs, Rs: p.Rs, tr }, tEnd, dt });
    this.tdr = { cab, run, Ttot, tEnd, matched: Math.abs(p.Rs - cab.sections[0].Z) < 1e-9 * cab.sections[0].Z };
    return this.tdr;
  },

  /** y of the trace in the chosen reading. */
  tdrY(V) {
    const r = this.tdr.run, m = this.p.y;
    if (m === 'rho') return rhoOf(V, r.Vinc);
    if (m === 'Z') { const z = zOfRho(rhoOf(V, r.Vinc), this.tdr.cab.sections[0].Z); return Number.isFinite(z) ? z : NaN; }
    return V;
  },

  drawTdr(ctx, W, H) {
    if (this.tdrBox && !this.tdrBox.dataset.auto) { this.tdrBox.open = true; this.tdrBox.dataset.auto = '1'; }
    const T = this.tdrCompute(), r = T.run, p = this.p, cab = T.cab, ns = 1e9;
    const cableH = 70, plotH = H - cableH;
    const ys = [], ts = [];
    const stride = Math.max(1, Math.floor(r.t.length / 3000));
    for (let s = 0; s < r.t.length; s += stride) { ts.push(r.t[s] * ns); ys.push(this.tdrY(r.Vg[s])); }
    let lo, hi;
    if (p.y === 'rho') { lo = -1.1; hi = 1.1; }
    else if (p.y === 'Z') { const fin = ys.filter(Number.isFinite); const Z1 = cab.sections[0].Z; lo = 0; hi = Math.min(Math.max(2 * Z1, ...fin) * 1.1, 6 * Z1); }
    else { const m = Math.max(...ys.map(Math.abs), p.Vs) * 1.1; lo = Math.min(0, ...ys) < -1e-9 ? -m : -0.05 * m; hi = m; }
    const ylab = p.y === 'rho' ? 'ρ = V/V_inc − 1' : p.y === 'Z' ? 'apparent Z (Ω)' : 'V at the generator end (V)';
    const A = this.frame(ctx, W, plotH, { lo, hi, a0: 0, a1: T.tEnd * ns, xlabel: 'time (ns): the round trip to a feature and back', ylabel: ylab, top: 70, bottom: 44, fmtX: (v) => v.toPrecision(3) });
    if (p.y === 'Z') { ctx.strokeStyle = '#bbb'; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(A.px(0), A.py(cab.sections[0].Z)); ctx.lineTo(A.px(T.tEnd * ns), A.py(cab.sections[0].Z)); ctx.stroke(); ctx.setLineDash([]); }
    // the joints and the load, at their round-trip times (not shown for a hidden cable)
    if (!cab.hidden) {
      let acc = 0;
      cab.sections.forEach((s, k) => { acc += (2 * s.len) / s.v; A.vline(acc * ns, '#9aa4b8', k === cab.sections.length - 1 ? `load: 2T = ${(acc * ns).toPrecision(3)} ns` : `joint ${k + 1}`, k % 2); });
    }
    A.line(ts, ys, '#e5484d', [], 2);
    // cursor
    const cur = p.cur;
    if (cur > 0 && cur < T.tEnd * ns) {
      const s = Math.min(r.t.length - 1, Math.round(cur / ns / r.dt)), V = r.Vg[s], pos = positionAt(cur / ns, cab.sections);
      A.vline(cur, '#f5a623', '', 0);
      ctx.fillStyle = '#f5a623'; ctx.beginPath(); ctx.arc(A.px(cur), A.py(this.tdrY(V)), 4, 0, 2 * Math.PI); ctx.fill();
      this.tdrCursor = { t: cur / ns, V, rho: rhoOf(V, r.Vinc), Z: zOfRho(rhoOf(V, r.Vinc), cab.sections[0].Z), z: pos.z, past: pos.section >= cab.sections.length };
    } else this.tdrCursor = null;
    const y = A.legend([['trace', '#e5484d'], ['cursor', '#f5a623']]);
    A.caption(`A ${sci(p.Vs, 3)} V step with ${p.tr} ps rise through R_s = ${p.Rs} Ω launches V_inc = ${sci(r.Vinc, 4)} V. A feature at distance z returns at t = 2z/v; its first echo gives ρ = V/V_inc − 1 and Z = Z₁(1 + ρ)/(1 − ρ).${T.matched ? '' : ' R_s ≠ Z₁: the source re-reflects echoes, and ρ read this way is only right before the first one returns.'} Past the first feature the apparent Z ignores the energy already reflected.`, y);
    this.tdrMap = { x0: A.px(0), x1: A.px(T.tEnd * ns), a1: T.tEnd * ns, top: A.T, bottom: plotH - A.B };
    // the cable, to scale in length
    ctx.save(); ctx.translate(0, plotH);
    this.drawCable(ctx, W, cableH, cab, A);
    ctx.restore();
  },

  /** The cable under the trace, each point drawn at the round-trip time of its echo, so a feature sits under its step. */
  drawCable(ctx, W, H, cab, A) {
    const ns = 1e9, mid = H / 2 - 6;
    const tAt = (z) => { let t = 0, left = z; for (const s of cab.sections) { const d = Math.min(left, s.len); t += (2 * d) / s.v; left -= d; if (left <= 0) break; } return t; };
    const X = (z) => A.px(tAt(z) * ns);
    ctx.font = '11.5px system-ui'; ctx.textAlign = 'center';
    ctx.fillStyle = '#5a5955'; ctx.fillText('the cable, drawn at the round-trip time of each point: a feature sits under its echo', (A.L + W - A.Rm) / 2, H - 4);
    if (cab.hidden) {
      ctx.fillStyle = '#d9d6cf'; ctx.fillRect(A.L, mid - 7, W - A.Rm - A.L, 14);
      ctx.fillStyle = '#5a5955'; ctx.fillText('?  hidden: find the fault from the trace  ?', (A.L + W - A.Rm) / 2, mid + 4);
      ctx.textAlign = 'left'; return;
    }
    let z = 0;
    const Zs = cab.sections.map((s) => s.Z), zmin = Math.min(...Zs, 25), zmax = Math.max(...Zs, 100);
    cab.sections.forEach((s, k) => {
      const th = 6 + 14 * (1 - (s.Z - zmin) / (zmax - zmin || 1)); // a low-Z line drawn fatter (more C per metre)
      ctx.fillStyle = ['#7aa2e3', '#f0b26b', '#8fd19e', '#c3a6f0'][k % 4];
      ctx.fillRect(X(z), mid - th / 2, X(z + s.len) - X(z), th);
      ctx.fillStyle = '#1c1c1a'; ctx.fillText(`${+s.Z.toPrecision(3)} Ω, ${+s.vc.toPrecision(3)}c, ${+s.len.toPrecision(3)} m`, (X(z) + X(z + s.len)) / 2, mid - 13);
      z += s.len;
      const j = cab.joints[k];
      if (j && j.kind !== 'none') { ctx.fillStyle = '#e5484d'; ctx.fillRect(X(z) - 2, mid - 12, 4, 24); ctx.fillText(j.kind === 'shuntC' ? `${sci(j.C * 1e12, 3)} pF` : `${sci(j.R, 3)} Ω`, X(z), mid + 24); }
    });
    const Ld = cab.load, lab = { open: 'open', short: 'short', R: `${sci(Ld.R, 3)} Ω`, RL: `${sci(Ld.R, 3)} Ω + ${sci(Ld.L * 1e9, 3)} nH`, RC: `${sci(Ld.R, 3)} Ω + ${sci(Ld.C * 1e12, 3)} pF`, RpC: `${sci(Ld.R, 3)} Ω ∥ ${sci(Ld.C * 1e12, 3)} pF` }[Ld.kind];
    ctx.fillStyle = '#1c1c1a'; ctx.fillRect(X(z) - 1, mid - 9, 3, 18);
    ctx.textAlign = 'left'; ctx.fillText(`load: ${lab}`, X(z) + 6, mid + 24);
  },

  tdrClick(x, y) {
    const m = this.tdrMap; if (!m || x < m.x0 || x > m.x1 || y < m.top || y > m.bottom) return;
    this.p.cur = +(((x - m.x0) / (m.x1 - m.x0)) * m.a1).toPrecision(4);
    this.shell.updateStageView(); this.renderResults(); this.shell.syncUrl();
  },

  tdrControls(ctl, inst) {
    const p = this.p;
    const sel = ui.select([['V', 'voltage V'], ['rho', 'reflection ρ'], ['Z', 'apparent Z']], p.y, (v) => { p.y = v; inst.update(); this.shell.syncUrl(); });
    sel.style.width = 'auto';
    const lab = ui.el('label', '', 'read the trace as'); lab.appendChild(sel);
    ctl.append(lab, ui.el('span', 'hint', 'click the trace to place a cursor'));
    ctl.append(ui.button('Cable settings', () => { if (this.tdrBox) { this.tdrBox.open = true; this.tdrBox.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, 'btn btn-small btn-quiet'));
    ctl.append(ui.button('clear cursor', () => { p.cur = 0; inst.update(); this.renderResults(); this.shell.syncUrl(); }, 'btn btn-small'));
  },

  /** The TDR block of the control panel. `re` rebuilds and recomputes. */
  buildTdrControls(box, re, applyPreset, presets) {
    const p = this.p, shell = this.shell;
    const det = ui.el('details', 'tdr-box');
    det.open = (shell.stageView ?? shell.state?.sv) === 'tdr' || p.fault > 0;
    this.tdrBox = det;
    det.appendChild(ui.el('summary', '', 'TDR: the cable under test'));
    box.appendChild(det);
    const add = (el) => det.appendChild(el);
    add(ui.el('p', 'hint', 'Used by the TDR view only. The source (V_s, R_s) and the load above drive it; set R_s = Z₁ for a clean trace, as a TDR instrument does.'));
    const tr = ui.el('div', 'row');
    tr.append(ui.field('Rise time (ps)', ui.number(p.tr, { min: 0, max: 1e5, onChange: (v) => { p.tr = v; re(); } })));
    add(tr);
    const pw = ui.el('div', 'row');
    for (const pr of presets) pw.appendChild(ui.button(pr.label.replace(/^TDR: /, ''), () => { p.fault = 0; p.rev = 0; p.cur = 0; applyPreset(pr); }, 'btn btn-small'));
    add(pw);
    if (p.fault > 0) {
      const f = faultCable(p.fault);
      add(ui.el('p', 'hint', `Hidden fault #${p.fault}: a 50 Ω cable, v = 0.66c, with one fault and an open or matched far end. From the trace, find where the fault is and what it is.`));
      const rw = ui.el('div', 'row');
      rw.append(ui.button(p.rev ? 'Hide again' : 'Reveal', () => { p.rev = p.rev ? 0 : 1; re(); }, 'btn btn-small'),
        ui.button('New fault', () => { p.fault = 1 + Math.floor(Math.random() * 999999); p.rev = 0; p.cur = 0; re(); }, 'btn btn-small'),
        ui.button('Back to my cable', () => { p.fault = 0; p.rev = 0; re(); }, 'btn btn-small'));
      add(rw);
      if (p.rev) add(ui.el('p', 'hint', `Answer: ${f.truth}.`));
      return;
    }
    const secs = parseSections(p.sec), jts = parseJoints(p.jt, secs.length);
    const save = () => { p.sec = fmtSections(secs); p.jt = fmtJoints(jts); re(); };
    const nrow = ui.el('div', 'row');
    nrow.append(ui.field('Sections', ui.select([1, 2, 3, 4].map((n) => [String(n), String(n)]), String(secs.length), (v) => {
      const n = +v; while (secs.length < n) { const last = secs[secs.length - 1]; secs.push({ ...last }); jts.push({ kind: 'none' }); } secs.length = n; jts.length = Math.max(0, n - 1); save();
    })));
    add(nrow);
    const tbl = ui.el('div', 'tdr-sections');
    secs.forEach((s, k) => {
      const r = ui.el('div', 'row');
      const f = (key, label, min, max) => ui.field(label, ui.number(s[key], { min, max, ariaLabel: `section ${k + 1} ${label}`, onChange: (v) => { s[key] = v; save(); } }));
      r.append(ui.el('span', 'tdr-k', String(k + 1)), f('Z', 'Z (Ω)', 1, 1e4), f('vc', 'v / c', 0.01, 1), f('len', 'length (m)', 0.01, 1e4));
      tbl.appendChild(r);
      if (k < secs.length - 1) {
        const j = jts[k], jr = ui.el('div', 'row tdr-joint');
        const sel = ui.select(JOINTS.map(([a, b]) => [a, b]), j.kind, (v) => { jts[k] = v === 'none' ? { kind: 'none' } : { kind: v, val: v === 'C' ? 2 : 25 }; save(); });
        sel.setAttribute('aria-label', `joint ${k + 1}`);
        jr.append(ui.el('span', 'tdr-k', '↕'), sel);
        if (j.kind !== 'none') jr.append(ui.number(j.val, { min: 1e-3, max: 1e9, ariaLabel: `joint ${k + 1} value`, onChange: (v) => { j.val = v; save(); } }));
        tbl.appendChild(jr);
      }
    });
    add(tbl);
    const pr = ui.el('div', 'row');
    pr.append(ui.button('Hidden fault (puzzle)', () => { p.fault = 1 + Math.floor(Math.random() * 999999); p.rev = 0; p.cur = 0; if (p.Rs !== 50) p.Rs = 50; re(); shell.setStageView('tdr'); shell.syncUrl(); }, 'btn btn-small'));
    add(pr);
  },

  tdrRows(row) {
    if (!this.tdr) return;
    const T = this.tdr, c = this.tdrCursor;
    row('TDR: launched step V_inc = V_s Z₁/(R_s + Z₁)', `${sci(T.run.Vinc, 4)} V`);
    if (!T.cab.hidden) row('TDR: round trip to the load 2T', `${sci(2 * T.Ttot, 4)} s`);
    row('TDR: time step (delays rounded to it)', `${sci(T.run.dt, 3)} s`);
    if (c) {
      row('TDR cursor: t (round trip)', `${sci(c.t, 4)} s`);
      row('TDR cursor: V, ρ', `${sci(c.V, 4)} V, ${c.rho.toFixed(4)}`);
      row('TDR cursor: apparent Z = Z₁(1 + ρ)/(1 − ρ)', Number.isFinite(c.Z) ? `${c.Z.toPrecision(4)} Ω` : '∞');
      row('TDR cursor: distance z (t/2 through the sections)', c.past ? 'past the far end' : `${c.z.toPrecision(4)} m`);
    }
  },

  tdrCsv() {
    const T = this.tdr ?? this.tdrCompute(), r = T.run, lines = ['t_s,Vg_V,rho'];
    for (let s = 0; s < r.t.length; s++) lines.push(`${r.t[s]},${r.Vg[s]},${rhoOf(r.Vg[s], r.Vinc)}`);
    return lines.join('\n');
  },
};
