// TDR checks: the method-of-characteristics line against the bounce-diagram sums (sample for
// sample with resistive ends), the two-step echo of an impedance section, a shunt-R fault's
// final value, the R–L, R–C and R∥C load echoes against their exponentials, the charge a shunt
// C takes out of the trace, and the time-to-position walk through sections of different v.
import { runTdr, positionAt, rhoOf, zOfRho, firstEchoClosedForm, sourceV } from '../tdr.js';
import { stepSetup, bounces, stepV } from '../tline.js';

export function tdrChecks(check) {
  const v = 2e8;
  // 1. one section, Rs = 25, RL = 150 (the Line waves bounce preset): equal to the bounce sums at mid-step times
  {
    const l = 1, sec = [{ Z: 50, v, len: l }];
    const r = runTdr({ sections: sec, load: { kind: 'R', R: 150 }, source: { Vs: 2, Rs: 25, tr: 0 }, tEnd: 8 * l / v, stepsPerTotal: 100 });
    const su = stepSetup({ Vs: 2, Rs: 25, Z0: 50, RL: 150, l, v }), w = bounces(su, 12);
    let worstG = 0, worstL = 0;
    for (let s = 1; s < r.t.length - 1; s++) {
      const tm = r.t[s] + 1e-3 * r.dt; // just after the sample: an arrival exactly at a sample counts as arrived
      worstG = Math.max(worstG, Math.abs(r.Vg[s] - stepV(su, w, l, 0, tm)));
      worstL = Math.max(worstL, Math.abs(r.Vload[s] - stepV(su, w, l, l, tm)));
    }
    check('tdr vs bounce sums: V at the generator, every sample', worstG, 0, 1e-12);
    check('tdr vs bounce sums: V at the load, every sample', worstL, 0, 1e-12);
  }
  // 2. 50 → 75 → 50 Ω, matched both ends: two echoes, ρ1 = +0.2, then −0.2 × 1.2 × 0.8 = −0.192
  {
    const sec = [{ Z: 50, v, len: 1 }, { Z: 75, v, len: 0.5 }, { Z: 50, v, len: 1 }];
    const r = runTdr({ sections: sec, load: { kind: 'R', R: 50 }, source: { Vs: 2, Rs: 50, tr: 0 } });
    const at = (t) => r.Vg[Math.round(t / r.dt)];
    const T1 = 1 / v, T2 = 0.5 / v;
    check('tdr 75 Ω section: launched step V_inc = Vs/2', at(0.5 * T1), 1, 1e-12);
    check('tdr 75 Ω section: first echo ρ = (75 − 50)/(75 + 50) = 0.2', rhoOf(at(2 * T1 + T2), r.Vinc), 0.2, 1e-12);
    check('tdr 75 Ω section: apparent Z on the first plateau = 75 Ω', zOfRho(rhoOf(at(2 * T1 + T2), r.Vinc), 50), 75, 1e-12);
    check('tdr 75 Ω section: second echo ρ = 0.2 − 0.2·1.2·0.8 = 0.008', rhoOf(at(2 * (T1 + T2) + 0.5 * T2), r.Vinc), 0.008, 1e-9);
    check('tdr 75 Ω section: apparent Z after it is not 50 Ω (re-reflections): 50.8 Ω', zOfRho(rhoOf(at(2 * (T1 + T2) + 0.5 * T2), r.Vinc), 50), 50 * 1.008 / 0.992, 1e-9);
  }
  // 3. a shunt R fault mid-cable: late-time voltage is the DC divider Vs (R ∥ RL)/(Rs + R ∥ RL)
  {
    const sec = [{ Z: 50, v, len: 1 }, { Z: 50, v, len: 1 }];
    const r = runTdr({ sections: sec, joints: [{ kind: 'shuntR', R: 25 }], load: { kind: 'R', R: 50 }, source: { Vs: 2, Rs: 50, tr: 0 }, tEnd: 60 / v });
    const Rp = (25 * 50) / 75;
    check('tdr shunt-R fault: first echo ρ = −Z/(Z + 2R) = −0.5', rhoOf(r.Vg[Math.round((2.5 / v) / r.dt)], r.Vinc), -0.5, 1e-12);
    check('tdr shunt-R fault: settles to the DC divider', r.Vg[r.Vg.length - 1], (2 * Rp) / (50 + Rp), 1e-6);
  }
  // 4. reactive loads against their exponentials (matched source; the echo of V_load arrives at 2T)
  for (const [kind, load, name] of [
    ['RL', { R: 10, L: 50e-9 }, 'series R–L: spike up, decays to R'],
    ['RC', { R: 10, C: 20e-12 }, 'series R–C: dip to R, recovers to open'],
    ['RpC', { R: 100, C: 20e-12 }, 'R ∥ C: dip to 0, recovers to R'],
  ]) {
    const Z = 50, l = 1, T = l / v;
    const r = runTdr({ sections: [{ Z, v, len: l }], load: { kind, ...load }, source: { Vs: 2, Rs: 50, tr: 0 }, tEnd: 2 * T + 6e-9, dt: 2e-12 });
    let worst = 0;
    for (const tau of [0.2e-9, 0.5e-9, 1e-9, 2e-9, 4e-9]) {
      const got = r.Vg[Math.round((2 * T + tau) / r.dt)] / r.Vinc, want = firstEchoClosedForm(kind, { Z, ...load }, tau);
      worst = Math.max(worst, Math.abs(got - want));
    }
    check(`tdr ${name}: echo vs exponential (trapezoidal, dt = 2 ps)`, worst, 0, 2e-3);
  }
  // 5. shunt C at a joint of matched lines: the dip's area is −Z C V_inc/2 (the charge C V_inc seen through Z/2)
  {
    const C = 2e-12, Z = 50;
    const sec = [{ Z, v, len: 1 }, { Z, v, len: 1 }];
    const r = runTdr({ sections: sec, joints: [{ kind: 'shuntC', C }], load: { kind: 'R', R: Z }, source: { Vs: 2, Rs: 50, tr: 0 }, dt: 1e-12 });
    let area = 0; for (let s = 0; s < r.t.length; s++) if (r.t[s] > 1 / v) area += (r.Vg[s] - r.Vinc) * r.dt;
    check('tdr shunt C: dip area = −Z C V_inc/2', area, (-Z * C * r.Vinc) / 2, 2e-3);
    check('tdr shunt C: back to V_inc afterwards', r.Vg[r.Vg.length - 1], r.Vinc, 1e-6);
  }
  // 6. ends and the source
  {
    const sec = [{ Z: 50, v, len: 1 }];
    const op = runTdr({ sections: sec, load: { kind: 'open' }, source: { Vs: 2, Rs: 50, tr: 0 } });
    const sh = runTdr({ sections: sec, load: { kind: 'short' }, source: { Vs: 2, Rs: 50, tr: 0 } });
    const late = (r) => r.Vg[r.Vg.length - 1];
    check('tdr open end: doubles to Vs', late(op), 2, 1e-12);
    check('tdr short end: falls to 0', late(sh), 0, 1e-12);
    check('tdr ramp source: half way at tr/2', sourceV(0.5e-9, 2, 1e-9), 1, 1e-15);
    const ramp = runTdr({ sections: sec, load: { kind: 'open' }, source: { Vs: 2, Rs: 50, tr: 1e-9 }, dt: 1e-12 });
    check('tdr ramp: the echo of an open is the launched ramp, delayed 2T', ramp.Vg[Math.round((10e-9 + 0.5e-9) / ramp.dt)], 1.5, 1e-9);
  }
  // 7. time → position, walking sections of different velocity
  {
    const sec = [{ Z: 50, v: 2e8, len: 1 }, { Z: 50, v: 1e8, len: 1 }];
    check('tdr position: inside section 1', positionAt(5e-9, sec).z, 0.5, 1e-12);
    check('tdr position: 0.5 m into the slow section', positionAt(2 * (5e-9 + 5e-9), sec).z, 1.5, 1e-12);
    check('tdr position: past the load', positionAt(1, sec).section, 2, 0);
  }
}
