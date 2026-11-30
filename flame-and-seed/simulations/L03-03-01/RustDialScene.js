/**
 * RustDialScene - blk-l03-03-01-s03 (observe). Run the month on four iron nails
 * and rank them, then take one nail to a bench of oxygen / moisture / salt dials
 * and show that neither oxygen alone nor water alone rusts anything. Finish on
 * the apple: cut it with air on, and cut it with air off.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens card  - thirty days in ten seconds; rust drawn brighter orange than
 *                  life; the cut-away magnified a hundred million times.
 *   1 Four nails - press run and watch rust creep up each shaft, then tap the
 *                  nails in order, most rust first, and see a tick or a cross.
 *   2 One nail   - oxygen / moisture / salt dials; every run goes into the log
 *                  on the right, and the cut-away follows the nail.
 *   3 The apple  - cut it with air on and watch the face brown, then turn the
 *                  air off: under the cover the face stays pale.
 *
 * Canvas: rust creeping along a shaft, oxygen drifting onto the metal and a cut
 * face browning are continuous, so all of it is covered by busy(). Labels are
 * chips only; the why stays in the slide's markdown.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, drawCard } from '../shared/StoryKit.js';
import { drawTile } from '../shared/LabKit.js';
import {
  NAILS, MOISTURES, MOISTURE_TAG, BIG, RustRun, RankTape, Browning, Readout,
  dialNail, nail, drawStation, drawCutaway, drawAppleHalf, drawCloche,
  drawKnife, drawRustGauge, drawTick, brownCol,
} from './RustKit.js';

const S_LENS = 0, S_FOUR = 1, S_DIALS = 2, S_APPLE = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_FOUR, dwellMs: null }],
  [{ idx: S_DIALS, dwellMs: null }],
  [{ idx: S_APPLE, dwellMs: null }],
];

const L = {
  headY: 30,
  lens: { x: 606, y: 96, r: 44 },
  shelfY: 380,
  xs: [84, 244, 404, 564],          // the four nails of the bench
  rustY: 196,
  tagY: 404,
  orderY: 448,
  slotX: [96, 260, 424, 588],
  one: { x: 190, w: 150, h: 180, nailH: 148 },
  gauge: { x: 386, y: 170, w: 274, h: 170 },
  log: { x: 386, y: 356, w: 274, h: 144 },
  apple: { xs: [170, 372], y: 350, r: 76 },
  bigLens: { x: 566, y: 160, r: 78 },
  appleGauge: { x: 476, y: 282, w: 194, h: 176 },
};
const ORD = ['1st', '2nd', '3rd', '4th'];

export class RustDialScene extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Four iron nails on a bench: one in dry air, one under still water in a lidded jar, one half in and half out of ' +
    'water, and one in salt water. Running thirty days in ten seconds, the dry nail stays almost clean, the ' +
    'submerged one rusts a little, the half-wet one rusts a lot and the salt-water one rusts the most and fastest, ' +
    'so that is the ranking to tap. On the single-nail bench, air with no water and water with no air both make ' +
    'nothing; only a nail that is wet and in air rusts, and salt water makes it faster. Cut the apple with air on ' +
    'and its face goes brown in minutes; cut it with air off and it stays pale under the cover.';

  static CONTROLS = [
    { type: 'select', id: 'oxygen', label: 'Oxygen:', options: [{ value: 'none', label: 'none' }, { value: 'air', label: 'air' }] },
    { type: 'select', id: 'moisture', label: 'Moisture:', options: MOISTURES },
    { type: 'select', id: 'salt', label: 'Salt:', options: [{ value: 'none', label: 'none' }, { value: 'some', label: 'some' }] },
    { type: 'button', id: 'run', label: 'Run 30 days' },
    { type: 'button', id: 'airOff', label: 'Apple air: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'airOn', label: 'Apple air: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'cut', label: 'Cut it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._four = new RustRun(NAILS);
    this._tape = new RankTape();
    this._one = new RustRun([dialNail({ oxygen: 'air', moisture: 'half', salt: 'none' })]);
    this._log = [];
    this._apple = new Browning();
    this._q = [0, 1, 2, 3].map(() => new Readout(0.01, 0.5));
    this._qOne = new Readout(0.01, 0.5);
    this._qDay = new Readout(1 / 6, 0.6);
    this._qBrown = new Readout(0.1, 0.5);
    this._qMin = new Readout(0.25, 0.6);
    this._oxygen = 'air';
    this._moisture = 'half';
    this._salt = 'none';
    this._verdictAge = -1;
    this._firedKey = '';
    this.mode = 'on';
  }

  lensRows(c) {
    return [
      { icon: (g, x, y, tt) => {
          g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(tt * 6) * 9, y + Math.sin(tt * 6) * 9);
          g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round'; g.stroke();
        }, text: 'thirty days in ten seconds' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fillStyle = c.s8; g.fill(); },
        text: 'rust drawn brighter than life', sub: 'real rust is a dull brown' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.strokeStyle = c.accent; g.lineWidth = 3; g.stroke();
          g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill(); },
        text: `the cut-away: ${BIG}`, sub: 'a few nanometres of iron and oxygen' },
    ];
  }

  enter(stage) {
    if (stage === S_FOUR) {
      this._four.reset(NAILS);
      this._tape.reset();
      this._verdictAge = -1;
      this._firedKey = '';
      this._q.forEach((q) => q.set(0));
    } else if (stage === S_DIALS) {
      this._log = [];
      this._one.reset([dialNail(this._dial())]);
      this._qOne.set(0);
      this._qDay.set(0);
      this._verdictAge = -1;
    } else if (stage === S_APPLE) {
      this._apple.reset();
      this._qBrown.set(0);
      this._qMin.set(0);
      this._verdictAge = -1;
      this._cut();
    }
    // Ask the bar to re-read every control on arrival. Without this the selects
    // keep whatever value they held at mount, so the dials beat opens claiming
    // "no oxygen, dry" over a bench that is half wet and in air.
    this.requestUiUpdate?.();
  }

  _dial() { return { oxygen: this._oxygen, moisture: this._moisture, salt: this._salt }; }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_FOUR) return id !== 'run';
    if (this.stage === S_DIALS) return !['oxygen', 'moisture', 'salt', 'run'].includes(id);
    return !['airOn', 'airOff', 'cut'].includes(id);
  }
  isControlDisabled(id) {
    if (id === 'run') return this.stage === S_FOUR ? this._four.busy() : this._one.busy();
    if (id === 'cut') return this._apple.busy();
    return false;
  }
  getControlValue(id) {
    if (id === 'oxygen') return this._oxygen;
    if (id === 'moisture') return this._moisture;
    if (id === 'salt') return this._salt;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'oxygen') this._oxygen = value;
    else if (id === 'moisture') this._moisture = value;
    else if (id === 'salt') this._salt = value;
    else if (id === 'run') { if (this.stage === S_FOUR) this._runFour(); else this._runOne(); }
    // the two dial buttons are ids 'airOn' / 'airOff', but everything else in
    // the scene (and the sibling oxygen-only scene's controls) calls these two
    // states 'on' / 'off' - mode is what _setAir, _cut, busy, _hint and the
    // verdict chip test, so the control id has to be translated into it here
    else if (id === 'airOn' || id === 'airOff') { this.mode = id === 'airOn' ? 'on' : 'off'; this._setAir(); }
    else if (id === 'cut') this._cut();
    if (id === 'oxygen' || id === 'moisture' || id === 'salt') this._one.reset([dialNail(this._dial())]);
    this.requestUiUpdate?.();
  }

  _runFour() {
    this._four.start();
    this._q.forEach((q) => q.set(0));
    this._qDay.set(0);
  }

  _runOne() {
    this._one.models = [dialNail(this._dial())];
    this._one.start();
    this._qOne.set(0);
    this._qDay.set(0);
    this._verdictAge = -1;
  }

  _setAir() {
    const on = this.mode === 'on';
    if (on) { this._apple.start(); this._qBrown.set(0); this._qMin.set(0); }
    else { this._apple.reset(); this._qBrown.set(0); this._qMin.set(0); }
    this._verdictAge = -1;
  }

  _cut() {
    this._apple.reset();
    this._qBrown.set(0);
    this._qMin.set(0);
    this._verdictAge = -1;
    if (this.mode === 'on') this._apple.start();
  }

  pointerUp(p) {
    if (this.stage !== S_FOUR) return;
    for (let i = 0; i < 4; i++) {
      const x = L.xs[i];
      if (p.x > x - 58 && p.x < x + 58 && p.y > 226 && p.y < 396) {
        this._tape.tap(NAILS[i].id);
        this._verdictAge = -1;
        return;
      }
    }
  }

  update(d) {
    if (this._verdictAge >= 0 && this._verdictAge < 3) this._verdictAge += d;
    if (this.stage === S_FOUR) {
      this._four.step(d);
      this._qDay.push(this._four.u, d);
      for (let i = 0; i < 4; i++) this._q[i].push(this._four.frac(i), d);
      const key = this._tape.pick.join(',');
      if (this._tape.right() && key !== this._firedKey) {
        this._firedKey = key;
        this._verdictAge = 0;
        this.celebrate(L.xs[3], 250, 34);
      }
    } else if (this.stage === S_DIALS) {
      const ended = this._one.step(d);
      this._qDay.push(this._one.u, d);
      this._qOne.push(this._one.frac(0), d);
      if (ended === 'done') this._logRun();
    } else if (this.stage === S_APPLE) {
      const ended = this._apple.step(d);
      this._qBrown.push(this._apple.u, d);
      this._qMin.push(this._apple.u, d);
      if (ended === 'done' && this.mode === 'on') {
        this._verdictAge = 0;
        this.celebrate(L.apple.xs[0], 300, 30);
      }
    }
  }

  _logRun() {
    const pct = Math.round(this._one.frac(0) * 100);
    const bits = [this._oxygen === 'air' ? 'air' : 'no air', MOISTURE_TAG[this._moisture]];
    if (this._salt === 'some') bits.push('salt');
    this._log.push({ text: `${bits.join(', ')}: ${pct}%`, level: pct >= 40 ? 'good' : pct >= 5 ? 'warn' : 'bad' });
    if (this._log.length > 4) this._log.shift();
    this._verdictAge = 0;
    if (pct >= 40) this.celebrate(L.one.x, 240, 28);
    this.requestUiUpdate?.();
  }

  busy() {
    if (this.stage === S_FOUR) return this._four.busy();
    if (this.stage === S_DIALS) return this._one.busy();
    if (this.stage === S_APPLE) return this._apple.busy() && this.mode === 'on';
    return false;
  }

  // -- the frame ------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_APPLE) this._drawApple(ctx, c, t);
    else if (this.stage === S_DIALS) this._drawDials(ctx, c, t);
    else this._drawBench(ctx, c, t);
    if (this.stage === S_LENS) return;
    this._drawHead(ctx, c, t);
  }

  _drawHead(ctx, c, t) {
    const tag = ['four iron nails', 'one nail, dials', 'the apple'][this.stage - 1] ?? 'the bench';
    pill(ctx, c, tag, 20, L.headY, { bg: c.labelMuted, size: 15, align: 'left' });
    const h = this._hint(c, t);
    if (h) pill(ctx, c, h.text, 664, L.headY, { bg: h.bg, size: 14, align: 'right', ...(h.pop ?? {}) });
  }

  _hint(c, t) {
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    if (this.stage === S_FOUR) {
      if (this._four.busy()) return null;
      if (!this._four.done) return { text: 'run the month', bg: c.accent, pop: pulse };
      if (!this._tape.pick.length) return { text: 'now rank them', bg: c.accent, pop: pulse };
      if (!this._tape.done) return { text: 'tap a nail, most first', bg: c.accent, pop: pulse };
      if (this._tape.right()) return { text: 'salt, half, under, dry', bg: c.good };
      return { text: `${this._tape.hits} of 4 right`, bg: c.warning, pop: pulse };
    }
    if (this.stage === S_DIALS) {
      if (this._one.busy()) return null;
      if (!this._log.length) return { text: 'set the dials, then run', bg: c.accent, pop: pulse };
      return { text: 'change a dial, then run again', bg: c.accent, pop: pulse };
    }
    if (this._apple.busy()) return null;
    if (this.mode === 'off') return { text: 'turn the air on, then cut', bg: c.accent, pop: pulse };
    return { text: 'cut it again any time', bg: c.accent, pop: pulse };
  }

  _dayChip(ctx, c, run) {
    if (!run.running) return;
    const d = Math.round(this._qDay.v * 30);
    pill(ctx, c, `day ${d} of 30`, 340, L.headY, { bg: c.s1, size: 14 });
  }

  // -- beats 0 and 1: the four nails on the bench -------------------------------------------

  _drawBench(ctx, c, t) {
    const playing = this.stage === S_FOUR;
    drawShelf(ctx, c, 8, 672, L.shelfY);
    for (let i = 0; i < 4; i++) {
      const n = NAILS[i];
      const x = L.xs[i];
      const rust = playing ? this._q[i].v : 0;
      if (!n.jar) drawTile(ctx, c, x, L.shelfY, 62);
      drawStation(ctx, c, x, L.shelfY, { nail: n, rust, t, jw: 104, jh: 150, nailH: 118, nw: 12, seed: 3 + i * 4 });
      if (!playing) continue;
      const pct = Math.round(rust * 100);
      pill(ctx, c, `${pct}% rust`, x, L.rustY, {
        bg: pct >= 35 ? c.s8 : pct >= 5 ? c.warning : c.labelMuted, size: 14,
      });
      pill(ctx, c, n.tag, x, L.tagY, { bg: c.labelMuted, size: 14 });
    }
    if (!playing) return;
    this._dayChip(ctx, c, this._four);
    // the magnified view, top right, on whichever nail is rusting most
    let lead = 0;
    for (let i = 1; i < 4; i++) if (this._q[i].v > this._q[lead].v) lead = i;
    drawCutaway(ctx, c, L.lens.x, L.lens.y, L.lens.r, {
      kind: 'iron',
      bond: Math.max(0.15, this._q[lead].v * 1.15),
    });
    pill(ctx, c, BIG, L.lens.x, L.lens.y + L.lens.r + 16, { bg: c.accent, size: 14 });
    // the ranking tape
    for (let i = 0; i < 4; i++) {
      const id = this._tape.pick[i];
      const q = popAt(this.age, 0.2 + i * 0.12);
      const bg = !id ? c.labelMuted : this._tape.done ? (this._tape.mark(i) ? c.good : c.bad) : c.s1;
      if (id && this._tape.done) drawTick(ctx, c, L.slotX[i] - 52, L.orderY, this._tape.mark(i), 10);
      pill(ctx, c, `${ORD[i]}  ${id ? nail(id).short : '?'}`, L.slotX[i] - 36, L.orderY,
        { bg, size: 14, align: 'left', ...(q ?? {}) });
    }
  }

  // -- beat 2: the one-nail dial bench ---------------------------------------------------------

  _drawDials(ctx, c, t) {
    const n = this._one.models[0];
    drawShelf(ctx, c, 60, 320, L.shelfY);
    drawStation(ctx, c, L.one.x, L.shelfY, { nail: n, rust: this._qOne.v, t, jw: L.one.w, jh: L.one.h, nailH: L.one.nailH, nw: 13, seed: 11 });
    const bits = [this._oxygen === 'air' ? 'air' : 'no air', MOISTURE_TAG[this._moisture]];
    if (this._salt === 'some') bits.push('salt');
    pill(ctx, c, bits.join(' \u00b7 '), L.one.x, 414, { bg: c.s1, size: 14 });
    if (this._oxygen !== 'air') pill(ctx, c, 'air pumped out', L.one.x, 244, { bg: c.warning, size: 14 });
    this._dayChip(ctx, c, this._one);

    // the bar tracks the month while it runs; it only claims to be the
    // thirty-day figure once the run is done and the number has stopped moving
    drawRustGauge(ctx, c, L.gauge.x, L.gauge.y, L.gauge.w, L.gauge.h, this._qOne.v, {
      label: this._one.done ? 'rust after 30 days' : 'rust so far',
    });

    // the log card
    const lg = L.log;
    drawCard(ctx, c, lg.x, lg.y, lg.w, lg.h);
    pill(ctx, c, 'your runs', lg.x + lg.w / 2, lg.y + 22, { bg: c.labelMuted, size: 14 });
    if (!this._log.length) {
      pill(ctx, c, 'no run yet', lg.x + lg.w / 2, lg.y + 88, { bg: c.labelMuted, size: 14 });
    } else {
      for (let i = 0; i < this._log.length; i++) {
        const row = this._log[i];
        const age = this.clock - (i === this._log.length - 1 ? this._verdictAge : 9);
        const p = i === this._log.length - 1 ? popAt(Math.max(0, age), 0) : null;
        const col = row.level === 'good' ? c.good : row.level === 'warn' ? c.warning : c.bad;
        pill(ctx, c, row.text, lg.x + 16, lg.y + 54 + i * 28, {
          bg: col, size: 14, align: 'left', ...(p ?? {}),
        });
      }
    }

    // the cut-away, top right, following the nail
    drawCutaway(ctx, c, L.lens.x, L.lens.y, L.lens.r, { kind: 'iron', bond: Math.max(0.1, this._qOne.v * 1.2) });
    pill(ctx, c, BIG, L.lens.x, L.lens.y + L.lens.r + 16, { bg: c.accent, size: 14 });

    // the verdict under the bench
    const p = this._verdictAge >= 0 ? popAt(this._verdictAge, 0.2) : null;
    if (p && this._log.length) {
      const last = this._log[this._log.length - 1];
      const both = this._log.some((r) => r.level === 'bad') && this._log.some((r) => r.level === 'good');
      pill(ctx, c, both ? 'neither alone rusts anything' : last.level === 'bad' ? 'nothing happens' : 'now it rusts',
        L.one.x, 468, { bg: both ? c.warning : last.level === 'bad' ? c.bad : c.good, size: 15, ...p });
    }
  }

  // -- beat 3: the apple ------------------------------------------------------------------------

  _drawApple(ctx, c, t) {
    drawShelf(ctx, c, 8, 472, 400);
    const on = this.mode === 'on';
    const brown = on ? this._qBrown.v : 0;
    const [ax, bx] = L.apple.xs;
    drawAppleHalf(ctx, c, ax, L.apple.y, L.apple.r, brown, { t });
    drawAppleHalf(ctx, c, bx, L.apple.y, L.apple.r, 0, { t });
    // the right half is the control: it stays under its cover whatever the dial says
    drawCloche(ctx, c, bx, 404, 62);
    if (!on) drawCloche(ctx, c, ax, 404, 62);
    drawKnife(ctx, c, ax - 10, 258, 1.25, -0.5);
    pill(ctx, c, brown > 0.35 ? 'cut face: brown' : 'cut face: pale', ax, 212, {
      bg: brown > 0.35 ? c.s8 : c.labelMuted, size: 15,
    });
    pill(ctx, c, 'cut face: pale', bx, 212, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, on ? 'in the air' : 'under a cover', ax, 430, { bg: on ? c.s1 : c.labelMuted, size: 14 });
    pill(ctx, c, 'under a cover', bx, 430, { bg: c.labelMuted, size: 14 });
    if (this._apple.running || this._apple.done) {
      pill(ctx, c, `minute ${Math.max(1, Math.round(this._qMin.v * 4))}`, ax, 176, { bg: c.s1, size: 14 });
    }
    drawRustGauge(ctx, c, L.appleGauge.x, L.appleGauge.y, L.appleGauge.w, L.appleGauge.h, brown, {
      label: 'the open cut face', col: brownCol(c),
    });
    drawCutaway(ctx, c, L.bigLens.x, L.bigLens.y, L.bigLens.r, { kind: 'apple', bond: on ? brown * 1.05 : 0 });
    pill(ctx, c, BIG, L.bigLens.x, L.bigLens.y + L.bigLens.r + 18, { bg: c.accent, size: 14 });
    if (this._verdictAge >= 0 && this.mode === 'on') {
      const p = popAt(this._verdictAge, 0.15);
      if (p) pill(ctx, c, 'air browns it', 260, 486, { bg: c.s8, size: 15, ...p });
    }
  }
}
