/**
 * PruneTheTipScene - blk-l07-05-04-s02 (observe). The Book VII plant on a
 * windowsill: run it a week unpruned and the tip climbs while the side buds
 * stay asleep; pinch the tip and the hormone stops, and within days the buds
 * wake and branch; pinch every new tip as well and the stalk becomes a bush.
 * Then the animal panel: a wound in a patch of skin, and the scattered stem
 * cells that divide to fill it.
 *
 * Beats (splitSteps counts 5):
 *   0 Lens  - the Lens card: a week runs in eight seconds, the signal is drawn
 *              as a colour, and the skin panel is a cartoon at forty times.
 *   1 Stalk - run the unpruned week. The tip climbs to about 26 cm and not one
 *              side bud wakes.
 *   2 Pinch - pinch the tip, then run. The signal empties, the buds wake on day
 *              three, and five branches come.
 *   3 Bush  - five new tips to pinch, one at a time, then run: twenty branches.
 *   4 Skin  - the animal panel. Make a wound, run the mending, and watch which
 *              cell divides and where the daughter came from.
 *
 * Canvas: a stem growing, buds opening, a signal flowing down it, and cells
 * sliding into a gap are all continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, font, mix, alpha, rr } from '../shared/StoryKit.js';
import {
  Plant, Skin, drawRoom, drawPot, drawPlant, drawBeads, drawReadout, drawCardAt, drawGauge,
  setSkinOrigin, drawSkin, POT, SOIL_Y, PANEL, RUN_DAYS, DAY_S, PX_CM, SLEEP_NM, TIP_NM,
  cm, pct, hornCol,
} from './PruneKit.js';

const S_LENS = 0, S_STALK = 1, S_PINCH = 2, S_BUSH = 3, S_SKIN = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_STALK, dwellMs: null }],
  [{ idx: S_PINCH, dwellMs: null }],
  [{ idx: S_BUSH, dwellMs: null }],
  [{ idx: S_SKIN, dwellMs: null }],
];

/** Where the grid sits inside the panel, and the rows and chip under it. */
const GRID_Y = 72;
const ROW_Y = 244;
const CHIP_Y = PANEL.y + 348;

export class PruneTheTipScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A plant in a pot on a windowsill, with a tip at the top and side buds down the stem. Run a week unpruned and the ' +
    'tip climbs from 5 to about 26 centimetres while the signal from it holds every side bud asleep. Pinch the tip and ' +
    'the signal fades; on about day three the side buds wake and five branches come. Pinch each new tip as well and the ' +
    'plant makes twenty branches, a low bush. On the animal panel, cut a wound in a patch of skin and the nearest stem ' +
    'cell divides; six daughters slide into the gap and close it on about day three.';

  static CONTROLS = [
    { type: 'button', id: 'run', label: 'Run the week' },
    { type: 'button', id: 'prune', label: 'Pinch a tip' },
    { type: 'button', id: 'wound', label: 'Make a wound' },
    { type: 'button', id: 'mend', label: 'Run the mending' },
  ];

  constructor(container, config) {
    super(container, config);
    this._plant = new Plant();
    this._skin = new Skin();
    this._wokeAge = -1;
    this._doneAge = -1;
    this._shownAge = 0;
    this._shown = {};
    // how tall this same plant gets in a week with its tip left alone
    const ref = new Plant();
    ref.run();
    let g = 0;
    while (ref.running && g < 4000) { ref.step(0.02); g += 1; }
    this._refCm = ref.heightCm();
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y, t) => {
          g.beginPath();
          g.arc(x, y, 13, 0, Math.PI * 2);
          g.fillStyle = c.s2;
          g.fill();
          g.strokeStyle = c.bgDeep;
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(t * 6) * 8, y + Math.sin(t * 6) * 8);
          g.stroke();
        },
        text: 'a week in 8 seconds',
        sub: 'the plant and pot to one scale',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 9, 0, Math.PI * 2);
          g.fillStyle = hornCol(c);
          g.fill();
          g.beginPath();
          g.arc(x, y, 16, 0, Math.PI * 2);
          g.strokeStyle = alpha(hornCol(c), 0.5);
          g.lineWidth = 2.5;
          g.stroke();
        },
        text: 'the signal is drawn as a colour',
        sub: 'the hormone is invisible',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 15, y - 11, 30, 22, 7);
          g.fillStyle = mix(c.bgSurface, c.s4, 0.34);
          g.fill();
          g.beginPath();
          g.arc(x + 3, y + 1, 3.2, 0, Math.PI * 2);
          g.fillStyle = c.bgDeep;
          g.fill();
        },
        text: 'the skin panel is a cartoon',
        sub: 'drawn far larger than life',
      },
    ];
  }

  enter(stage) {
    this._wokeAge = -1;
    this._doneAge = -1;
    this._shownAge = 0;
    this._plant.reset();
    this._skin.reset();
    if (stage === S_BUSH) {
      // Start beat 3 from the plant beat 2 leaves: tip pinched, five branches out.
      this._plant.pinch();
      this._week();
    }
    this._shown = this._read();
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (id === 'run' || id === 'prune') return st === S_LENS || st === S_SKIN;
    if (id === 'wound' || id === 'mend') return st !== S_SKIN;
    return true;
  }

  isControlDisabled(id) {
    if (id === 'run') return this._plant.running;
    if (id === 'prune') return this._plant.running || !this._plant.leader();
    if (id === 'wound') return this._skin.cutCol >= 0;
    if (id === 'mend') return this._skin.cutCol < 0 || this._skin.running;
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'run') this._plant.run();
    else if (id === 'prune') this._plant.pinch();
    else if (id === 'wound') this._skin.cut();
    else if (id === 'mend') { this._skin.running = true; this._skin.busy = true; }
    this.requestUiUpdate?.();
  }

  // -- Model ------------------------------------------------------------------

  busy() { return this._plant.running || this._skin.running; }

  update(d) {
    const wasPlant = this._plant.running;
    const wasSkin = this._skin.running;
    this._plant.step(d / DAY_S);
    this._skin.step(d / DAY_S);
    if (this._wokeAge >= 0) this._wokeAge += d;
    if (this._doneAge >= 0) this._doneAge += d;
    if (this._plant.firstAwake >= 0 && this._wokeAge < 0 && this.stage >= S_PINCH) {
      this._wokeAge = 0;
      const s = this._plant.leader();
      const q = s ? this._plant.tipOf(s) : { x: POT.x, y: 240 };
      this.celebrate(q.x, q.y, 22);
    }
    if (wasPlant && !this._plant.running) {
      this._doneAge = 0;
      this.celebrate(POT.x, 250, 26);
    } else if (wasSkin && !this._skin.running) {
      this._doneAge = 0;
      this.celebrate(PANEL.x + PANEL.w / 2, PANEL.y + 140, 26);
    }
    // The readouts are held, not redrawn: a live number that changes every
    // frame is a legibility failure (and the growth is sub-pixel anyway).
    if (this.clock - this._shownAge > 0.45) {
      this._shownAge = this.clock;
      this._shown = this._read();
    }
  }

  /** Fast-forward a week, so beat 3 can start from the plant beat 2 leaves. */
  _week() {
    this._plant.run();
    let g = 0;
    while (this._plant.running && g < 4000) {
      this._plant.step(0.02);
      g += 1;
    }
  }

  _read() {
    const p = this._plant;
    const sk = this._skin;
    return {
      day: Math.min(RUN_DAYS, Math.floor(p.day)),
      height: cm(p.heightCm()),
      branches: String(p.branches()),
      awake: `${p.awakeBuds()} of ${p.buds.length}`,
      signal: pct(p.signalPct()),
      signalFrac: p.signalFrac(),
      dividing: String(sk.dividing),
      gap: sk.cutCol < 0 ? 'none' : `${sk.left()} cells`,
    };
  }

  // -- Draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    const st = this.stage;
    const animal = st === S_SKIN;
    drawRoom(ctx, c, t, { beamX0: POT.x });
    drawPot(ctx, c, POT.x, { dim: animal });
    drawPlant(ctx, c, this._plant, t, { dim: animal, tipPulse: 0.5 + 0.5 * Math.sin(t * 3) });
    if (!animal) drawBeads(ctx, c, this._plant, t);
    if (st === S_PINCH || st === S_BUSH) this._refLine(ctx, c);
    if (animal) this._skinPanel(ctx, c, t);
    else this._readout(ctx, c, t);
    if (st === S_LENS) return;
    if (animal) this._skinChips(ctx, c, t);
    else this._plantChips(ctx, c, t);
  }

  _label(ctx, c, text, x, y, align, big, col) {
    ctx.save();
    ctx.font = font(c, big ? 800 : 700, big ? 19 : 15, !!big);
    ctx.fillStyle = col ?? c.label;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  /** The height the same plant reaches when its tip is left alone. */
  _refLine(ctx, c) {
    const y = SOIL_Y - this._refCm * PX_CM;
    ctx.save();
    ctx.strokeStyle = alpha(c.labelMuted, 0.65);
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(190, y);
    ctx.lineTo(398, y);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, `tip left alone: ${cm(this._refCm)}`, 396, y - 16, { bg: c.labelMuted, size: 14, align: 'right' });
  }

  _readout(ctx, c, t) {
    const p = this._plant;
    const s = this._shown;
    const sub = p.running
      ? { text: 'running', bg: c.warning }
      : p.day >= RUN_DAYS - 1e-6 ? { text: 'a week', bg: c.good } : { text: 'waiting', bg: c.accent };
    drawReadout(ctx, c, PANEL, 'your week', { text: `day ${s.day}`, sub }, [
      { label: 'height', value: s.height },
      { label: 'branches', value: s.branches },
      { label: 'buds awake', value: s.awake },
    ]);
    const gy = PANEL.y + 216;
    this._label(ctx, c, 'tip hormone', PANEL.x + 16, gy - 16, 'left');
    this._label(ctx, c, s.signal, PANEL.x + PANEL.w - 16, gy - 16, 'right', true);
    drawGauge(ctx, c, PANEL.x + 16, gy, PANEL.w - 32, 15, s.signalFrac, hornCol(c), { mark: SLEEP_NM / TIP_NM });
    this._label(ctx, c, 'above the mark: asleep', PANEL.x + 16, gy + 32, 'left', false, c.labelMuted);
    // the week, day by day
    this._label(ctx, c, 'the week', PANEL.x + 16, PANEL.y + 288, 'left', false, c.labelMuted);
    for (let i = 0; i < RUN_DAYS; i += 1) {
      const x = PANEL.x + 16 + i * 27;
      rr(ctx, x, PANEL.y + 302, 22, 15, 5);
      ctx.fillStyle = i < s.day ? mix(c.bgDeep, c.s3, 0.5) : mix(c.bgDeep, c.labelMuted, 0.22);
      ctx.fill();
    }
  }

  _skinPanel(ctx, c, t) {
    const sk = this._skin;
    const s = this._shown;
    drawCardAt(ctx, c, PANEL);
    this._label(ctx, c, 'the animal', PANEL.x + 14, PANEL.y + 20, 'left', false, c.labelMuted);
    setSkinOrigin(PANEL.x + 16, PANEL.y + GRID_Y);
    drawSkin(ctx, c, sk, t);
    // which cell divides, and where the daughters come from. The chip sits under
    // the grid, never on it: a chip must not cover the evidence it names.
    const chipY = PANEL.y + 182;
    if (sk.cutCol < 0) {
      const b = sk.cellXY(4, 3);
      pill(ctx, c, 'stem cell', PANEL.x + 60, chipY, { bg: c.s2, size: 14 });
      leader(ctx, PANEL.x + 60, chipY - 14, b.x, b.y + 12, c.s2, 0.9);
    } else if (sk.running && sk.woken) {
      const a = sk.cellXY(sk.cutCol, 0);
      const b = sk.cellXY(sk.woken.c, sk.woken.r);
      pill(ctx, c, 'divides from here', PANEL.x + PANEL.w / 2, chipY, { bg: c.s2, size: 14 });
      leader(ctx, PANEL.x + PANEL.w / 2, chipY - 14, b.x, b.y + 12, c.s2, 0.9);
      leader(ctx, b.x, b.y + 12, a.x, a.y + 10, c.s2, 0.6);
    }
    this._label(ctx, c, 'cells dividing', PANEL.x + 16, PANEL.y + ROW_Y, 'left');
    this._label(ctx, c, s.dividing, PANEL.x + PANEL.w - 16, PANEL.y + ROW_Y, 'right', true);
    this._label(ctx, c, 'gap left', PANEL.x + 16, PANEL.y + ROW_Y + 34, 'left');
    this._label(ctx, c, s.gap, PANEL.x + PANEL.w - 16, PANEL.y + ROW_Y + 34, 'right', true);
  }

  _plantChips(ctx, c, t) {
    const p = this._plant;
    const st = this.stage;
    const pulse = { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) };
    if (st === S_STALK) {
      if (this._doneAge >= 0) {
        const pop = popAt(this._doneAge, 0);
        if (pop) pill(ctx, c, 'no side bud woke', PANEL.x + PANEL.w / 2, CHIP_Y, { bg: c.good, size: 15, ...pop });
        return;
      }
      // the two things this beat asks the learner to watch
      const top = p.topShoot();
      if (top) {
        const q = p.tipOf(top);
        pill(ctx, c, 'tip', q.x, q.y - 30, { bg: c.good, size: 14 });
        leader(ctx, q.x, q.y - 18, q.x, q.y - 6, c.good, 0.8);
      }
      const bud = p.highestBud();
      if (bud) {
        const bq = p.budPoint(bud);
        const right = bq.x < 250;
        const bx = bq.x + (right ? 34 : -34);
        pill(ctx, c, 'side bud', bx, bq.y - 20, { bg: c.s5, size: 14, align: right ? 'left' : 'right' });
        pill(ctx, c, 'asleep', bx, bq.y + 4, { bg: c.labelMuted, size: 14, align: right ? 'left' : 'right' });
        leader(ctx, right ? bx + 2 : bx - 2, bq.y - 20, bq.x, bq.y - 4, c.s5, 0.8);
      }
      pill(ctx, c, 'run the week', 212, 494, pulse);
      return;
    }
    if (st === S_PINCH) {
      if (this._doneAge >= 0) {
        const pop = popAt(this._doneAge, 0);
        if (pop) pill(ctx, c, `${p.branches()} branches`, PANEL.x + PANEL.w / 2, CHIP_Y, { bg: c.good, size: 15, ...pop });
        return;
      }
      if (this._wokeAge >= 0) return;
      const top = p.topShoot();
      if (top) {
        const q = p.tipOf(top);
        pill(ctx, c, 'pinch the tip', q.x, q.y - 28, { bg: c.good, size: 14 });
      }
      pill(ctx, c, 'then run the week', 212, 494, pulse);
      return;
    }
    // S_BUSH
    const left = p.shoots.filter((s) => !s.pruned).length;
    if (this._doneAge >= 0) {
      const pop = popAt(this._doneAge, 0);
      const txt = p.branches() >= 12 ? 'a bush' : `${p.branches()} branches`;
      if (pop) pill(ctx, c, txt, PANEL.x + PANEL.w / 2, CHIP_Y, { bg: c.good, size: 15, ...pop });
      return;
    }
    if (left > 0) pill(ctx, c, left === 1 ? 'pinch the last tip' : `pinch ${left} tips`, 212, 494, pulse);
    else pill(ctx, c, 'run the week', 212, 494, pulse);
  }

  _skinChips(ctx, c, t) {
    const sk = this._skin;
    const x = PANEL.x + PANEL.w / 2;
    const pulse = { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) };
    if (sk.cutCol < 0) {
      pill(ctx, c, 'make a wound', x, CHIP_Y, pulse);
      return;
    }
    if (this._doneAge >= 0) {
      const pop = popAt(this._doneAge, 0);
      if (pop) pill(ctx, c, `closed on day ${Math.max(1, Math.round(sk.closedDay))}`, x, CHIP_Y, { bg: c.good, size: 15, ...pop });
      return;
    }
    if (!sk.running) pill(ctx, c, 'run the mending', x, CHIP_Y, pulse);
  }
}
