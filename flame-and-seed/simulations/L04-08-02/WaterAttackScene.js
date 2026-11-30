/**
 * WaterAttackScene - blk-l04-08-02-s03 (observe). Ajji's incubator bench: an
 * RNA strand and a DNA strand side by side, a clock that runs from an hour to
 * a century in three seconds, and a magnifying cut-away that opens on one of
 * the gaps the RNA strand has made.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens    - the two strands are drawn 100 million times too big, only the
 *               first 40 links are drawn, and a day runs in about 3 s.
 *   1 One day - run RNA at body temperature for a day. The strand is in
 *               pieces; DNA has not moved.
 *   2 A year  - run DNA at body temperature for a day, for a year, for a
 *               hundred years. Two cuts in a thousand, and the tape is whole.
 *   3 Cut-away- open the cut-away on an RNA break and watch the hydroxyl take
 *               the link beside it. The backbone snaps; water finishes the job.
 *   4 Hot/cold- run both hot, then both in the fridge. Hot finishes RNA in
 *               minutes; the fridge only slows it; DNA survives either.
 *
 * Canvas: the clock running, gaps opening, the hydroxyl swinging in and the
 * fragment flying off are all continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, drawClockIcon, rr, darken, font } from '../shared/StoryKit.js';
import { drawTempBar } from '../shared/CrowdKit.js';
import {
  LINKS, DRAWN, RUN_S, CUT_S, Tape, ATTACK_KEY, SAFE_KEY,
  tempOf, tempChip, stepOf, stepHours, breaksPerThousand, runHours, timeStr, cutWord,
  strandCol, drawTape, drawTray, tapePoints, drawCutaway, drawCutVerdicts,
  rule, cardText,
} from './TapeKit.js';

const S_LENS = 0, S_RNA = 1, S_DNA = 2, S_CUT = 3, S_TEMP = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_RNA, dwellMs: null }],
  [{ idx: S_DNA, dwellMs: null }],
  [{ idx: S_CUT, dwellMs: null }],
  [{ idx: S_TEMP, dwellMs: null }],
];

/** Where the observe scene puts everything, and where the cut-away's link sits. */
const LAY = {
  stripY: 42,
  thermo: { x: 494, y: 12, w: 166, h: 58, tx: 522, ty: 20, th: 32 },
  log: { x: 20, y: 74, w: 414, h: 208 },
  read: { x: 446, y: 74, w: 214, h: 208 },
  logY: [142, 170, 198, 226, 254],
  shelfHi: 372, shelfLo: 486,
  rna: { x: 30, y: 296, w: 620, h: 76 },
  dna: { x: 30, y: 410, w: 620, h: 76 },
  tape: { x: 48, w: 564, dy: 54 },
  laneY: 401,
  cut: { card: { x: 20, y: 74, w: 640, h: 440 }, cx: 340, cy: 336, s: 0.82, locY: 132, verdictY: 496 },
};
/** The phosphate the hydroxyl attacks, in canvas coordinates. */
const CUT_LINK = { x: LAY.cut.cx - 98 * LAY.cut.s, y: LAY.cut.cy - 40 * LAY.cut.s };

export class WaterAttackScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() - only a run and the cut-away move
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'An RNA strand and a DNA strand on the same incubator bench, with a clock that runs from one hour to ' +
    'one hundred years in about three seconds. Run one day at body temperature and the RNA strand is in ' +
    'pieces: every one of its thousand links is cut. DNA at the same temperature shows no cuts at all after ' +
    'a day or a year, and two cuts in a thousand after a hundred years. Open the cut-away on an RNA break ' +
    'and the hydroxyl on the sugar swings across to the phosphate link beside it, the backbone snaps, and a ' +
    'water molecule finishes the job. DNA carries a plain hydrogen there instead, so there is nothing to ' +
    'attack. Run both hot and RNA falls apart in minutes; run both in the fridge and RNA only slows down. ' +
    'DNA survives either.';

  static CONTROLS = [
    { type: 'button', id: 'fridge', label: 'Fridge 4 \u00b0C', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'body', label: 'Body 37 \u00b0C', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'hot', label: 'Hot 85 \u00b0C', inactiveBg: 'var(--bg-surface)' },
    {
      // The ORDER is load-bearing. The player seeds a <select> from its first
      // option and never re-reads getControlValue() (see fix-pass/ENGINE-ISSUES
      // E1), so the first entry has to be the model's default, or the bar reads
      // one time while the canvas chip and the run both use another. Measured
      // live: with "1 hour" first, a fresh load of this block showed the bar on
      // "1 hour" over a canvas chip reading "1 day". These are the three runs
      // the slide names, in the order it names them, then the finer step.
      type: 'select', id: 'time', label: 'Run for:', value: 'day', options: [
        { value: 'day', label: '1 day' },
        { value: 'year', label: '1 year' },
        { value: 'century', label: '100 years' },
        { value: 'hour', label: '1 hour' },
      ],
    },
    { type: 'button', id: 'run', label: 'Run it' },
    { type: 'button', id: 'open', label: 'Open the cut-away' },
    { type: 'button', id: 'replay', label: 'Watch it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rna = new Tape('rna');
    this._dna = new Tape('dna');
    this._temp = 'body';
    this._step = 'day';
    this.mode = 'body';
    this._log = [];
    this._runU = -1;        // 0..1 through a run; -1 when nothing is running
    this._cutAge = -1;      // seconds into the cut-away replay; -1 when shut
    this._cheered = false;
    this._gap = 0;          // which drawn gap the learner opened
    this._shownR = 0;
    this._shownD = 0;
    this._shownClock = null;
    this._shownHold = 0;   // seconds until the running readout may change again
  }

  // -- The Lens honesty card -----------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt), text: 'hours to years in seconds', sub: 'a day runs in about 3 s' },
      {
        icon: (g, x, y) => {
          rr(g, x - 17, y - 13, 34, 9, 4);
          g.fillStyle = c.s4;
          g.fill();
          rr(g, x - 17, y + 4, 34, 9, 4);
          g.fillStyle = c.s7;
          g.fill();
        },
        text: 'strands drawn 100 million x',
        sub: 'one tape is 1000 links long',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 18, y - 5, 13, 10, 3);
          g.fillStyle = c.s4;
          g.fill();
          rr(g, x + 5, y - 5, 13, 10, 3);
          g.fillStyle = c.s4;
          g.fill();
          g.beginPath();
          g.moveTo(x - 3, y - 4); g.lineTo(x - 1, y); g.lineTo(x - 3, y + 4);
          g.moveTo(x + 3, y - 4); g.lineTo(x + 1, y); g.lineTo(x + 3, y + 4);
          g.strokeStyle = darken(c.s4, 0.45);
          g.lineWidth = 2.5;
          g.lineCap = 'round';
          g.stroke();
        },
        text: `only the first ${DRAWN} links drawn`,
        sub: 'breaks are drawn as gaps',
      },
      {
        icon: (g, x, y) => {
          // Two beads with a torn link between them: the cue the row is about.
          for (const s of [-1, 1]) {
            rr(g, x + s * 9 - 4, y - 11, 8, 22, 3);
            g.fillStyle = s < 0 ? c.s4 : c.s7;
            g.fill();
          }
          g.fillStyle = c.warning;
          g.fillRect(x - 1.5, y - 13, 3, 5);
          g.fillRect(x - 1.5, y + 8, 3, 5);
        },
        text: `1 gap on the tape = ${LINKS / DRAWN} cuts`,
        sub: 'the count is over all 1000 links',
      },
      {
        icon: (g, x, y) => {
          // A warm tray, standing in for the cell the rate belongs to.
          rr(g, x - 15, y - 12, 30, 24, 5);
          g.fillStyle = c.bgDeep;
          g.fill();
          rr(g, x - 11, y - 8, 22, 16, 3);
          g.fillStyle = c.bgSurface;
          g.fill();
          g.beginPath();
          g.arc(x, y, 5, 0, Math.PI * 2);
          g.fillStyle = c.s4;
          g.fill();
        },
        text: 'the trays stand in for a cell',
        sub: "so the hour is a working cell's",
      },
    ];
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    this._rna.reset();
    this._dna.reset();
    this._log = [];
    this._runU = -1;
    this._cutAge = -1;
    this._cheered = false;
    this._gap = 0;
    this._shownR = 0;
    this._shownD = 0;
    this._shownClock = null;
    this._shownHold = 0;   // seconds until the running readout may change again
    this._temp = 'body';
    this.mode = 'body';
    // _step is deliberately NOT reset here. The player never writes a select's
    // value back from getControlValue(), so a beat that reset the model while
    // the bar kept the learner's choice left the two reading different times.
    // Holding the learner's choice across beats is also what the slide asks for:
    // "for a day. For a year. For a hundred years."
    // The cut-away beat needs a strand that has already been cut, so it runs
    // one day at body temperature by itself if the learner has not yet.
    if (stage === S_CUT) this._startRun();
    this.requestUiUpdate?.();
  }

  // -- Controls ------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'open') return this.stage !== S_CUT || this._cutAge >= 0;
    if (id === 'replay') return this.stage !== S_CUT || this._cutAge < 0;
    return false;
  }

  isControlDisabled() { return this.running(); }

  getControlValue(id) { return id === 'time' ? this._step : undefined; }

  onControlChange(id, value) {
    this.animateFor?.();          // the host grants 8 s too; a run must not wait for it
    if (!this._guard(id)) return;
    if (id === 'fridge' || id === 'body' || id === 'hot') {
      this._temp = id;
      this.mode = id;
      this._refresh();
    } else if (id === 'time') {
      this._step = value;
      this._runU = -1;
      this._refresh();
    } else if (id === 'run') this._startRun();
    else if (id === 'open' || id === 'replay') this._openCut();
    this.requestUiUpdate?.();
  }

  running() { return this._runU >= 0 && this._runU < 1; }

  _startRun() {
    this._runU = 0;
    this._rna.elapsed = 0;
    this._dna.elapsed = 0;
    this._shownR = 0;
    this._shownD = 0;
    this._shownClock = null;
  }

  _refresh() {
    const C = tempOf(this._temp);
    this._shownR = this._rna.count(C);
    this._shownD = this._dna.count(C);
  }

  _openCut(gap = 0) {
    this._gap = gap;
    this._cutAge = 0;
    this._cheered = false;
  }

  // -- Pointer: a tap on a gap in the RNA tape opens the cut-away on that gap ---

  pointerUp(p) {
    if (this.stage !== S_CUT) return;
    const box = LAY.rna;
    if (p.y < box.y + 34 || p.y > box.y + box.h) return;
    const pts = tapePoints({ x: LAY.tape.x, y: box.y + LAY.tape.dy, w: LAY.tape.w, cuts: this._cuts('rna') });
    let best = -1, bd = 15;
    pts.gaps.forEach((g, i) => {
      const d = Math.hypot(g.x - p.x, g.y - p.y);
      if (d < bd) { bd = d; best = i; }
    });
    if (best >= 0) this._openCut(best);
  }

  // -- Frame ---------------------------------------------------------------------

  update(d) {
    if (this.running()) {
      this._runU = Math.min(1, this._runU + d / RUN_S);
      const h = runHours(stepHours(this._step), this._runU);
      this._rna.elapsed = h;
      this._dna.elapsed = h;
      // Hold the shown reading between changes: a number that redraws every
      // frame reads as a pile of overlapping labels. The hold counts down in
      // run seconds, not off the wall clock, so a beat mounted late and a beat
      // walked to arrive at the same place on the same reading.
      this._shownHold -= d;
      if (this._shownHold <= 0) {
        this._shownHold = 0.5;
        this._shownR = breaksPerThousand('rna', tempOf(this._temp), h);
        this._shownD = breaksPerThousand('dna', tempOf(this._temp), h);
        this._shownClock = timeStr(h);
      }
      if (this._runU >= 1) {
        this._refresh();
        this._shownClock = stepOf(this._step).chip;
        this._rna.peak = this._rna.elapsed;
        this._dna.peak = this._dna.elapsed;
        this._log.push({ temp: this._temp, step: this._step, rna: this._shownR, dna: this._shownD });
        if (this._log.length > LAY.logY.length) this._log.shift();
        this.requestUiUpdate?.();
      }
    }
    if (this._cutAge >= 0) {
      const before = this._cutAge;
      this._cutAge = Math.min(CUT_S.end, this._cutAge + d);
      if (before < CUT_S.snap && this._cutAge >= CUT_S.snap && !this._cheered) {
        this._cheered = true;
        this.celebrate(CUT_LINK.x, CUT_LINK.y, 28);
      }
    }
  }

  busy() {
    if (this.running()) return true;
    return this._cutAge >= 0 && this._cutAge < CUT_S.end;
  }

  // -- Drawing -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, LAY.shelfHi);
    drawShelf(ctx, c, 8, 672, LAY.shelfLo);
    this._tray(ctx, c, 'rna', LAY.rna);
    this._tray(ctx, c, 'dna', LAY.dna);
    if (this.stage === S_LENS) return;       // the Lens card covers the rest
    if (this.stage === S_CUT && this._cutAge >= 0) { this._cutaway(ctx, c, t); return; }
    this._strip(ctx, c, t);
    this._logCard(ctx, c);
    this._readCard(ctx, c);
    this._lane(ctx, c, t);
  }

  _cuts(kind) {
    const tape = kind === 'rna' ? this._rna : this._dna;
    return tape.cuts(tempOf(this._temp));
  }

  _tray(ctx, c, kind, box) {
    const deoxy = kind === 'dna';
    drawTray(ctx, c, box);
    const col = strandCol(c, kind);
    pill(ctx, c, deoxy ? 'DNA' : 'RNA', box.x + 16, box.y + 22, {
      bg: col, size: 15, align: 'left',
    });
    pill(ctx, c, deoxy ? "2'-H: nothing to attack" : "2'-OH: the weak spot", box.x + box.w - 16, box.y + 22, {
      bg: deoxy ? c[SAFE_KEY] : c[ATTACK_KEY], size: 14, align: 'right',
    });
    const cuts = this._cuts(kind);
    const tape = { x: LAY.tape.x, y: box.y + LAY.tape.dy, w: LAY.tape.w, col, cuts, beadH: 15 };
    if (!deoxy && this.stage === S_CUT) tape.mark = this._gap;
    drawTape(ctx, c, tape);
    const n = deoxy ? this._shownD : this._shownR;
    if (n > 0) {
      pill(ctx, c, n === 1 ? '1 cut' : `${n} cuts`, box.x + 110, box.y + 22, {
        bg: n >= LINKS ? c[ATTACK_KEY] : c.warning, size: 14, align: 'left',
      });
    }
  }

  _cutaway(ctx, c, t) {
    const k = LAY.cut;
    drawCard(ctx, c, k.card.x, k.card.y, k.card.w, k.card.h);
    pill(ctx, c, 'the cut-away', k.card.x + 14, k.card.y + 20, { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, 'one RNA link, 100 million x', k.card.x + k.card.w - 14, k.card.y + 20, {
      bg: c.s5, size: 15, align: 'right',
    });
    // The locator: the same tape, the gap the learner opened, ringed.
    const cuts = this._cuts('rna');
    drawTape(ctx, c, {
      x: 44, y: k.locY, w: 440, col: strandCol(c, 'rna'), cuts, beadH: 13, mark: this._gap,
    });
    pill(ctx, c, 'this gap', 596, k.locY, { bg: c.warning, size: 15 });
    drawCutaway(ctx, c, { cx: k.cx, cy: k.cy, s: k.s, age: this._cutAge, t });
    drawCutVerdicts(ctx, c, this._cutAge, k.verdictY);
    if (this._cutAge < CUT_S.snap) {
      pill(ctx, c, 'the link beside it', 340, 196, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _strip(ctx, c, t) {
    const clock = this.running() && this._shownClock ? this._shownClock : stepOf(this._step).chip;
    let px = 20;
    px += pill(ctx, c, clock, px, LAY.stripY, { bg: c.warning, size: 16, align: 'left' }).w + 12;
    px += pill(ctx, c, `${DRAWN} links drawn`, px, LAY.stripY, {
      bg: c.labelMuted, size: 14, align: 'left', ink: c.bgDeep,
    }).w + 12;
    pill(ctx, c, this._stageChip(), px, LAY.stripY, { bg: c.s5, size: 15, align: 'left' });
    // The temperature dial, the Crowd's own thermometer in its own little panel.
    const k = LAY.thermo;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    drawTempBar(ctx, c, k.tx, k.ty, k.th, tempOf(this._temp));
    for (let i = 0; i <= 4; i++) {
      const ty = k.ty + (k.th * i) / 4;
      rule(ctx, c, k.tx + 9, k.tx + (i % 2 ? 15 : 21), ty);
    }
    cardText(ctx, c, k.x + k.w - 14, k.y + k.h / 2, tempChip(this._temp), {
      size: 15, align: 'right', col: c.label,
    });
  }

  /** What this beat is about, in three or four words. */
  _stageChip() {
    if (this.stage === S_RNA) return 'a day, at body heat';
    if (this.stage === S_DNA) return 'a day, then years';
    if (this.stage === S_CUT) return 'one link, close up';
    if (this.stage === S_TEMP) return 'hot, then cold';
    return 'two strands, side by side';
  }

  _logCard(ctx, c) {
    const k = LAY.log;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    pill(ctx, c, 'your runs', k.x + 14, k.y + 22, { bg: c.accent, size: 15, align: 'left' });
    rule(ctx, c, k.x + 16, k.x + k.w - 16, k.y + 44);
    if (!this._log.length) {
      cardText(ctx, c, k.x + 16, LAY.logY[0], 'set the clock, then run it', {
        size: 15, col: c.labelMuted,
      });
      return;
    }
    this._log.forEach((row, i) => {
      const y = LAY.logY[i];
      cardText(ctx, c, k.x + 16, y, `${tempChip(row.temp)} \u00b7 ${stepOf(row.step).chip}`, {
        size: 14, col: c.labelMuted,
      });
      cardText(ctx, c, k.x + 250, y, `RNA ${row.rna}`, { size: 15, col: strandCol(c, 'rna') });
      cardText(ctx, c, k.x + k.w - 16, y, `DNA ${row.dna}`, {
        size: 15, align: 'right', col: strandCol(c, 'dna'),
      });
    });
  }

  _readCard(ctx, c) {
    const k = LAY.read;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    pill(ctx, c, 'cuts per 1000 links', k.x + 14, k.y + 22, { bg: c.accent, size: 14, align: 'left' });
    rule(ctx, c, k.x + 14, k.x + k.w - 14, k.y + 46);
    this._readRow(ctx, c, k, 'rna', this._shownR, 78);
    rule(ctx, c, k.x + 14, k.x + k.w - 14, k.y + 118);
    this._readRow(ctx, c, k, 'dna', this._shownD, 150);
    pill(ctx, c, cutWord(Math.max(this._shownR, this._shownD)), k.x + k.w / 2, k.y + 186, {
      bg: this._shownR > this._shownD ? c[ATTACK_KEY] : c[SAFE_KEY], size: 15,
    });
  }

  _readRow(ctx, c, k, kind, n, dy) {
    const col = strandCol(c, kind);
    pill(ctx, c, kind === 'rna' ? 'RNA' : 'DNA', k.x + 14, k.y + dy, { bg: col, size: 15, align: 'left' });
    cardText(ctx, c, k.x + k.w - 14, k.y + dy, `${n}`, {
      size: 28, display: true, align: 'right', col: n > 0 ? col : c.labelMuted,
    });
  }

  /** The one permanent idea between the two shelves, and the one hint. */
  _lane(ctx, c, t) {
    const hint = this._hint();
    const w1 = this._w('one oxygen apart', 15);
    const w2 = hint ? this._w(hint, 15) : 0;
    const gap = hint ? 10 : 0;
    let px = 340 - (w1 + gap + w2) / 2;
    px += pill(ctx, c, 'one oxygen apart', px, LAY.laneY, { bg: c.warning, size: 15, align: 'left' }).w + gap;
    if (hint) {
      pill(ctx, c, hint, px, LAY.laneY, {
        bg: c.accent, size: 15, align: 'left', scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
  }

  _hint() {
    const log = this._log;
    if (this.stage === S_LENS) return null;
    if (this.stage === S_CUT) return this._cutAge >= 0 ? null : (this.running() ? 'let it run' : 'tap a gap');
    if (this.stage === S_RNA) return log.length ? null : 'run it';
    if (this.stage === S_DNA) {
      if (!log.some((r) => r.step === 'day')) return 'run a day';
      if (!log.some((r) => r.step === 'year')) return 'now a year';
      if (!log.some((r) => r.step === 'century')) return 'now 100 years';
      return null;
    }
    if (this.stage === S_TEMP) {
      if (!log.some((r) => r.temp === 'hot')) return 'run it hot';
      if (!log.some((r) => r.temp === 'fridge')) return 'now the fridge';
      return null;
    }
    return null;
  }

  /** Width a chip will take, so nothing on screen is placed at a guessed offset. */
  _w(text, size = 15) {
    const ctx = this._ctx;
    if (!ctx) return text.length * size * 0.55 + 24;
    ctx.save();
    ctx.font = font(this.colors, 800, size);
    const w = ctx.measureText(text).width + 24;
    ctx.restore();
    return w;
  }
}
