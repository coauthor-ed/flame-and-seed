/**
 * CarbonTrackerScene-fat - blk-l05-07-06-s03 (observe). Follow one labelled
 * triglyceride through the whole staircase and find out where ten kilograms of
 * it go: label the fat, run the month, read the mass out as carbon dioxide and
 * as water, put it on the balance, then label the oxygen the man breathes in.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens    - the Lens card: one fat drawn whole, a month in eight seconds,
 *               carbons red and hydrogens blue.
 *   1 Month   - LABEL THE FAT, then RUN THE MONTH. Six labelled carbons walk
 *               the coenzyme A handle, ride one turn of the wheel and go out
 *               through the lungs; six labelled hydrogens fill a bucket, hop the
 *               four pullers and finish as water. The record fills a row at a time.
 *   2 Balance - READ THE MASS OUT twice, then CHECK THE BALANCE. Ten kilos of
 *               fat and twenty-nine of oxygen on one pan; twenty-eight of carbon
 *               dioxide and eleven of water on the other. The beam comes level.
 *   3 Oxygen  - LABEL THE OXYGEN he breathes in. The label rides the air down
 *               past the turbine to the last puller and lands in the water.
 *
 * Canvas: the packets walking the staircase and the beam settling are continuous
 * motion; the labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawClockIcon, darken, mix, leader } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  FAT_KG, O2_KG, CO2_KG, H2O_KG, kg,
  N_C, N_H, AIR, SCALE, JAR, JAR_CX, LUNGS, FAT,
  FatRun, drawRig, drawRecord, drawPartNames, drawLedgerScale, drawPacket, o2Pos, mark,
} from './CarbonTrackerKit.js';

const S_LENS = 0, S_MONTH = 1, S_BALANCE = 2, S_OXYGEN = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_MONTH, dwellMs: null }],
  [{ idx: S_BALANCE, dwellMs: null }],
  [{ idx: S_OXYGEN, dwellMs: null }],
];

const O2_S = 3.6;        // the labelled breath's ride from the lungs to the last puller
const SETTLE_S = 1.7;    // the balance beam coming level
const LAND_S = 0.6;      // how long a landed packet's chip stays up

export class CarbonTrackerSceneFat extends StoryScene {
  static CONTINUOUS = false;      // every move is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Follow one labelled fat molecule through a cell for a month. Its carbons ride a coenzyme A handle, go ' +
    'round the wheel and leave as carbon dioxide through the lungs; its hydrogens fill carriers, fall down four ' +
    'pullers and finish as water on the oxygen. Twenty-nine kilograms of oxygen are breathed in for every ten ' +
    'kilograms of fat. On the balance, ten of fat and twenty-nine of oxygen on one pan close exactly against ' +
    'twenty-eight of carbon dioxide and eleven of water on the other, so the beam comes level. Finally, label ' +
    'the oxygen that is breathed in: it rides down the chain to the last puller and ends up in the water, not in ' +
    'the carbon dioxide.';

  static CONTROLS = [
    { type: 'button', id: 'label', label: 'Label the fat' },
    { type: 'button', id: 'run', label: 'Run the month' },
    { type: 'button', id: 'check', label: 'Check the balance' },
    { type: 'button', id: 'o2', label: 'Label the oxygen in' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new FatRun();
    this._tagged = false;
    this._o2T = -1;
    this._o2Tagged = false;
    this._balanceT = -1;
    this._landC = -1;
    this._landH = -1;
    this._cheered = false;
    this._last = 0;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y + 2, 15, 0, Math.PI * 2);
          g.fillStyle = darken(c.s2, 0.3);
          g.fill();
          g.beginPath();
          g.arc(x, y, 15, 0, Math.PI * 2);
          g.fillStyle = c.s2;
          g.fill();
        },
        text: 'one fat, drawn whole', sub: 'ten kilos is billions of them',
      },
      {
        icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t),
        text: 'a month: eight seconds', sub: 'really thirty days',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x - 10, y, 8, 0, Math.PI * 2);
          g.fillStyle = c.s6;
          g.fill();
          g.beginPath();
          g.arc(x + 9, y, 6, 0, Math.PI * 2);
          g.fillStyle = c.s1;
          g.fill();
        },
        text: 'carbons red, hydrogens blue', sub: 'the labels are real isotopes',
      },
    ];
  }

  enter(stage) {
    this._run.reset();
    this._tagged = false;
    this._o2T = -1;
    this._o2Tagged = false;
    this._balanceT = -1;
    this._landC = -1;
    this._landH = -1;
    this._cheered = false;
    // A beat can be the first the scene ever sees, so 2 and 3 start with the
    // month already run: they are about reading the result, not making it.
    if (stage >= S_BALANCE) this._run.finish();
  }

  // -- controls -------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'label') return this.stage !== S_MONTH || this._tagged;
    if (id === 'run') return this.stage !== S_MONTH || !this._tagged || this._run.co2 > 0;
    if (id === 'check') return this.stage !== S_BALANCE || this._run.co2 <= 0 || this._balanceT >= 0;
    if (id === 'o2') return this.stage !== S_OXYGEN || this._o2T >= 0;
    return true;
  }
  isControlDisabled() { return false; }
  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'label') this._tagged = true;
    else if (id === 'run') { this._run.start(false); this._o2T = -1; this._o2Tagged = false; }
    else if (id === 'check') this._balanceT = 0;
    else if (id === 'o2') { this._o2T = 0; this._o2Tagged = true; }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_MONTH) {
      if (Math.hypot(p.x - FAT.x, p.y - FAT.y) < FAT.r + 18) {
        if (this._guard('label')) { this._tagged = true; this.requestUiUpdate?.(); return; }
      }
      if (this._tagged && this._guard('run')) { this._run.start(false); this.requestUiUpdate?.(); }
      return;
    }
    if (this.stage === S_BALANCE && this._guard('check')) { this._balanceT = 0; this.requestUiUpdate?.(); return; }
    if (this.stage === S_OXYGEN && this._guard('o2')) { this._o2T = 0; this._o2Tagged = true; this.requestUiUpdate?.(); }
  }

  update(d) {
    if (this._landC >= 0) this._landC = Math.min(LAND_S, this._landC + d);
    if (this._landH >= 0) this._landH = Math.min(LAND_S, this._landH + d);
    if (this._o2T >= 0) this._o2T = Math.min(O2_S, this._o2T + d);
    if (this._balanceT >= 0) this._balanceT = Math.min(SETTLE_S, this._balanceT + d);
    const ev = this._run.step(d);
    if (ev.c) this._landC = 0;
    if (ev.h) this._landH = 0;
    const r = this._run;
    const done = r.co2 >= 1 && r.water >= 1;
    // The resolve is the balance closing, not pressing a button: the learner
    // has to have read the two masses off the record and checked them.
    if (done && this._balanceT >= SETTLE_S && !this._cheered) {
      this._cheered = true;
      this._last = this.age;
      this.celebrate(SCALE.cx, SCALE.beamY - 46, 30);
    }
  }

  busy() {
    return this._run.busy
      || (this._o2T >= 0 && this._o2T < O2_S)
      || (this._balanceT >= 0 && this._balanceT < SETTLE_S)
      || (this._landC >= 0 && this._landC < LAND_S)
      || (this._landH >= 0 && this._landH < LAND_S);
  }

  // -- draw -----------------------------------------------------------------

  draw(ctx, c, t) {
    const r = this._run;
    drawRig(ctx, c, t, {
      tag: this._tagged ? 1 : 0,
      mood: r.mood,
      vent: r.vent,
      wheelAng: r.wheelAng,
      turbineAng: r.turbineAng,
      bucketFill: r.bucketFill,
      jarFill: r.jarFill,
      coaSwing: r.coaSwing,
      oxyTagged: this._o2Tagged && this._o2T > O2_S * 0.66,
    });
    if (this.stage === S_LENS) return;

    this._packets(ctx, c);
    // On the oxygen beat the two reveal chips take over the names of the parts
    // they answer for, rather than sitting on top of them.
    const hide = this.stage === S_OXYGEN && this._o2T > O2_S * 0.7 ? ['water', 'oxygen', 'breathed out'] : [];
    if (this.stage === S_MONTH && !this._tagged) hide.push('the fat');
    drawPartNames(ctx, c, hide);
    this._record(ctx, c);
    this._balance(ctx, c);
    this._breath(ctx, c, t);
    this._chips(ctx, c, t);
  }

  /** The labelled packets, where each one is right now. */
  _packets(ctx, c) {
    const r = this._run;
    for (let i = 0; i < N_C; i++) {
      const p = r.carbonPos(i);
      if (p && !p.out && p.fading == null) drawPacket(ctx, c, p.x, p.y, c.s6, 7, !p.onWheel);
    }
    for (let i = 0; i < N_H; i++) {
      const p = r.hydrogenPos(i);
      if (p && !p.inJar && p.fading == null) drawPacket(ctx, c, p.x, p.y, c.s1, 6, true);
    }
    if (this._o2T >= 0 && this._o2T < O2_S * 0.78) {
      const p = o2Pos(this._o2T / (O2_S * 0.78));
      ctx.beginPath();
      ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
      ctx.fillStyle = c.s3;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
      ctx.strokeStyle = c.s3;
      ctx.lineWidth = 3;
      ctx.stroke();
      pill(ctx, c, 'the label', p.x, p.y - 26, { bg: c.s3, size: 14 });
    }
  }

  /** The record: the slide's five numbers, filling a row at a time. */
  _record(ctx, c) {
    const r = this._run;
    const started = r.co2 > 0 || r.water > 0;
    drawRecord(ctx, c, {
      rows: [
        { label: 'oxygen in', value: started ? kg(O2_KG * r.co2) : '-', col: c.s1 },
        { label: 'CO2 out', value: started ? kg(CO2_KG * r.co2) : '-', col: c.glass },
        { label: 'water out', value: started ? kg(H2O_KG * r.water) : '-', col: c.water },
        { label: 'the balance', value: r.co2 >= 1 && r.water >= 1 ? 'closes' : 'open', col: r.co2 >= 1 && r.water >= 1 ? c.good : c.labelMuted, row: r.co2 },
      ],
    });
    if (this._landC >= 0 && this._landC < LAND_S) {
      const p = popAt(this._landC, 0);
      if (p) pill(ctx, c, 'a carbon out as gas', 470, 78, { bg: c.glass, size: 14, ...p });
    }
    if (this._landH >= 0 && this._landH < LAND_S) {
      const p = popAt(this._landH, 0);
      if (p) pill(ctx, c, 'a hydrogen onto oxygen', 300, 366, { bg: c.water, size: 14, ...p });
    }
  }

  /** The two-pan ledger balance, and the verdict once the learner checks it. */
  _balance(ctx, c) {
    const r = this._run;
    const started = r.co2 > 0 || r.water > 0;
    const inKg = (started ? FAT_KG : 0) + O2_KG * r.co2;
    const outKg = CO2_KG * r.co2 + H2O_KG * r.water;
    // Before the check the right pan is still empty, so the beam hangs over.
    // On the oxygen beat the check is already done - that was beat 2's job - so
    // the balance is shown closed and the verdict chip pops as the label lands.
    const k = this._balanceT < 0
      ? (this.stage === S_OXYGEN && this._o2T > O2_S * 0.72 ? 1 : 0)
      : Math.min(1, this._balanceT / SETTLE_S);
    const g = drawLedgerScale(ctx, c, {
      inRows: [{ v: started ? FAT_KG : 0, col: c.s2 }, { v: O2_KG * r.co2, col: c.s1 }],
      outRows: [{ v: CO2_KG * r.co2 * k, col: c.glass }, { v: H2O_KG * r.water * k, col: c.water }],
      diff: inKg - outKg * k,
    });
    const gy = g.footY + 24;
    const closed = this.stage === S_OXYGEN && this._o2T > O2_S * 0.72;
    if (this._balanceT < 0 && !closed) {
      const level = started && Math.abs(inKg - outKg) < 0.05;
      if (level) pill(ctx, c, 'check the balance', SCALE.cx, gy, { bg: c.accent, size: 14 });
      else pill(ctx, c, 'nothing to weigh yet', SCALE.cx, gy, { bg: c.labelMuted, size: 14 });
      return;
    }
    const p = this._balanceT < 0
      ? popAt(this._o2T, O2_S * 0.72)
      : popAt(this._balanceT, 0.2);
    if (!p) return;
    const level = Math.abs(inKg - outKg) < 0.05;
    mark(ctx, c, 34, gy, 11, level);
    pill(ctx, c, `in ${kg(inKg)}`, 122, gy, { bg: c.labelMuted, size: 15, ...p });
    pill(ctx, c, `out ${kg(outKg)}`, 240, gy, { bg: c.labelMuted, size: 15, ...p });
    if (level) pill(ctx, c, 'closes', 348, gy, { bg: c.good, size: 15, ...p });
    else pill(ctx, c, `short ${kg(inKg - outKg)}`, 348, gy, { bg: c.bad, size: 15, ...p });
  }

  /** The breath: air coming in from the right, and the labelled oxygen on it. */
  _breath(ctx, c, t) {
    const r = this._run;
    if (this._o2T < 0 && r.vent <= 0) return;
    for (let i = 0; i < 6; i++) {
      const u = (t * 0.24 + i / 6) % 1;
      const x = AIR.x0 + (AIR.x1 - AIR.x0) * u;
      const y = AIR.y + (AIR.y1 - AIR.y) * u + Math.sin(t * 2.2 + i) * 2;
      const tagged = this._o2Tagged && u > 0.6;
      ctx.beginPath();
      ctx.arc(x, y, tagged ? 5.5 : 4, 0, Math.PI * 2);
      ctx.fillStyle = tagged ? c.s3 : mix(c.bgDeep, c.glass, 0.45);
      ctx.fill();
    }
  }

  /** The state chip, the hints, and the labels of the things just named. */
  _chips(ctx, c, t) {
    const st = this.stage;
    const r = this._run;
    if (st === S_MONTH) {
      if (!this._tagged) {
        pill(ctx, c, 'label the fat first', 400, 40, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
        // Kabir stands in the empty water under the fat, looking at the one
        // piece he has not labelled yet.
        drawKabir(ctx, c, 214, 196, 0.5, 'think', t);
        return;
      }
      if (r.co2 <= 0) {
        pill(ctx, c, 'now run the month', 400, 40, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
        return;
      }
      const day = Math.max(1, Math.min(30, Math.round((r.co2 * 0.6 + r.water * 0.4) * 30)));
      pill(ctx, c, `day ${day} of 30`, 400, 40, { bg: c.s5, size: 15 });
      return;
    }
    if (st === S_BALANCE) {
      const done = r.co2 >= 1 && r.water >= 1;
      const line = !done ? 'run the month first' : this._balanceT < 0 ? 'now check the balance' : 'nothing left over';
      pill(ctx, c, line, 400, 40, {
        bg: done ? c.good : c.accent, size: 15,
        scale: done && this._balanceT < 0 ? 1 + 0.05 * Math.sin(t * 5) : undefined,
      });
      if (done) {
        pill(ctx, c, 'in', SCALE.cx - SCALE.arm, SCALE.beamY - 24, { bg: c.s1, size: 14 });
        pill(ctx, c, 'out', SCALE.cx + SCALE.arm, SCALE.beamY - 24, { bg: c.glass, size: 14 });
      }
      return;
    }
    if (st === S_OXYGEN && r.co2 >= 1 && r.water >= 1) {
      pill(ctx, c, 'in', SCALE.cx - SCALE.arm, SCALE.beamY - 24, { bg: c.s1, size: 14 });
      pill(ctx, c, 'out', SCALE.cx + SCALE.arm, SCALE.beamY - 24, { bg: c.glass, size: 14 });
    }
    if (st === S_OXYGEN && this._o2T < 0) {
      pill(ctx, c, 'label the oxygen in', 400, 40, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const u = this._o2T / O2_S;
    if (u < 0.3) {
      const p = popAt(this._o2T, 0);
      if (p) pill(ctx, c, 'where does it come out?', 400, 40, { bg: c.warning, size: 15, ...p });
      return;
    }
    if (u < 0.72) {
      pill(ctx, c, 'the label rides down the chain', 400, 40, { bg: c.s3, size: 15 });
      return;
    }
    const p = popAt(this._o2T, O2_S * 0.72);
    if (!p) return;
    pill(ctx, c, 'the label lands in the water', 400, 40, { bg: c.good, size: 15, ...p });
    const a = pill(ctx, c, 'into the water', 568, 246, { bg: c.water, size: 14, ...p });
    leader(ctx, a.x0 + a.w / 2, a.y0 + a.h + 2, JAR_CX, JAR.y0 + 10, c.labelMuted, 0.8);
    // "not in the gas" means not in the carbon dioxide breathed out, so its
    // leader ends in the lungs, not on the oxygen the label came from.
    const b = pill(ctx, c, 'not in the gas', 540, 180, { bg: c.bad, size: 14, ...p });
    leader(ctx, b.x0 + b.w / 2, b.y0 - 2, LUNGS.x, LUNGS.y - 40, c.labelMuted, 0.8);
  }
}
