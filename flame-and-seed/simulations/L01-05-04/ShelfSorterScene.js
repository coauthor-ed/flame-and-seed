/**
 * ShelfSorterScene - blk-l01-05-04-s02 (observe). Twelve samples sit on the
 * strip under the bench. Run the three tests on one (a press that bends or
 * crumbles it, a scratch that leaves a bright streak, a wired LED that lights if
 * the sample carries a current), then put it on the table's left, its right, or
 * the stone staircase between them. You win when all twelve sit where the tests
 * say they should.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens    - the samples are real-sized; the bend is exaggerated; the readout
 *                is the LED from I.4.
 *   1 Shelf   - the twelve samples, named, on the strip; the tests are still dark.
 *   2 Table   - the three tests light up and the table's three places are named.
 *   3 Play    - the learner runs the tests and places; ticks, crosses and a
 *                running count; confetti when the placement matches for all twelve.
 *
 * Canvas: a press closing, a stylus dragging a streak, charge running along the
 * wires to the LED, tiles flying onto the table and crumbs off a brittle sample
 * are all continuous drawn motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, font, drawWall, drawCard, drawBenchTop, drawPressFrame, drawPressJaws, drawSample, drawSampleTile, drawBits,
  drawTable, drawTestCard, drawStylus, drawWireRig, cardY, zoneHit, moodOf, shineWord,
  SAMPLES, TESTS, ZONES, ZONE_CHIP, LAY, TABLE, Sorter, byName } from './ShelfSorterKit.js';

const S_LENS = 0, S_SHELF = 1, S_TABLE = 2, S_PLAY = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SHELF, dwellMs: null }],
  [{ idx: S_TABLE, dwellMs: null }],
  [{ idx: S_PLAY, dwellMs: null }],
];

const TEXT = {
  bend: (s) => (s.bend === 'bends' ? 'bends' : s.bend === 'a gas' ? 'a gas' : s.bend === 'shatters' ? 'shatters' : 'crumbles'),
  bendBg: (c, s) => (s.bend === 'bends' ? c.good : s.bend === 'a gas' ? c.labelMuted : c.warning),
  shine: (s) => shineWord(s, 'shines', 'dull'),
  shineBg: (c, s) => (s.shine ? c.good : c.labelMuted),
  wire: (s) => (s.wire === 0 ? 'no current' : s.wire >= 0.5 ? 'LED bright' : 'LED dim'),
  wireBg: (c, s) => (s.wire >= 0.5 ? c.good : s.wire > 0 ? c.warning : c.labelMuted),
};
const RUNNING = { bend: 'bending it', shine: 'scratching it', wire: 'wiring it up' };

export class ShelfSorterScene extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = true;         // the learner taps tiles and places on the table
  static ARIA_LABEL =
    'Ajji\'s sorting table. Twelve samples and three tests: a press that bends or crumbles them, a scratch ' +
    'that leaves a bright streak, and a wired LED that only lights if the sample carries a current. Put each ' +
    'sample on the table\'s left, its right, or the stone staircase between them. Copper, iron, aluminium, ' +
    'magnesium, sodium and tin bend, shine and light the LED. Sulphur and charcoal crumble and stay dull; ' +
    'iodine crumbles too, but it gleams all the same; argon is a gas, so there is no surface to scratch. ' +
    'None of those four carries a current. Silicon and boron sit in between.';

  static CONTROLS = [
    {
      type: 'select', id: 'sample', label: 'Sample:',
      options: SAMPLES.map((s) => ({ value: s.name, label: s.name })),
    },
    { type: 'button', id: 'go', label: 'Run the three tests' },
  ];

  constructor(container, config) {
    super(container, config);
    this._sorter = new Sorter();
    this._wonAt = -1;
    this._nudgeAt = -99;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { rr(g, x - 18, y - 9, 36, 18, 5); g.fillStyle = c.s4; g.fill(); },
        text: 'samples are real-sized' },
      { icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 16, y - 10);
          g.quadraticCurveTo(x, y + 14, x + 16, y - 10);
          g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = c.good; g.stroke();
        },
        text: 'the bend is exaggerated', sub: 'so you can see it happen' },
      { icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y - 4, 9, Math.PI, 0); g.closePath();
          g.fillStyle = c.warning; g.fill();
          g.beginPath(); g.moveTo(x - 11, y + 4); g.lineTo(x + 11, y + 4);
          g.lineWidth = 4; g.lineCap = 'round'; g.strokeStyle = c.warning; g.stroke();
        },
        text: 'the readout is the LED', sub: 'from the kitchen circuit' },
    ];
  }

  enter(stage) {
    this._sorter.reset();
    this._wonAt = -1;
    this._nudgeAt = -99;
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    return id === 'go' && this.stage < S_TABLE;
  }

  isControlDisabled() { return this._sorter.busy; }

  getControlValue(id) { return id === 'sample' ? this._sorter.sample.name : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'sample') {
      const i = byName(value);
      if (i >= 0) this._sorter.select(i);
    } else if (id === 'go') this._sorter.runTests();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage < S_SHELF) return;
    const z = this._sorter;
    if (z.phase !== 'idle' || z.queue.length) return;
    const i = z.hit(p);
    if (i >= 0) {
      if (z.zone[i]) z.place(null);
      z.select(i);
      this._nudgeAt = -99;
      this.requestUiUpdate?.();
      return;
    }
    if (this.stage < S_TABLE) return;
    const zone = zoneHit(p, TABLE);
    if (!zone) return;
    if (z.tests[z.sel].bend == null) {
      z.nudgeText = 'run the three tests first';
      this._nudgeAt = this.clock;
    } else {
      z.place(zone);
      this._nudgeAt = z.nudgeText ? this.clock : -99;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._sorter.step(d, this.colors);
    if (this._sorter.won && this._wonAt < 0 && this.stage >= S_PLAY) {
      this._wonAt = this.clock;
      this.celebrate(340, 250, 34);
    }
  }

  busy() { return this._sorter.busy; }

  draw(ctx, c, t) {
    const z = this._sorter;
    drawWall(ctx, c);

    // -- the bench: one sample, big, with a name ---------------------------------
    drawCard(ctx, c, LAY.bench.x, LAY.bench.y, LAY.bench.w, LAY.bench.h);
    pill(ctx, c, z.sample.name, LAY.sample.x, LAY.nameY, { bg: c.accent, size: 16, display: true });
    drawBenchTop(ctx, c, LAY.bench.x + 14, LAY.bench.x + LAY.bench.w - 14, LAY.bench.y + LAY.bench.h - 18);
    drawPressFrame(ctx, c, LAY.sample.x, LAY.sample.y);
    drawSample(ctx, c, z.sample, LAY.sample.x, LAY.sample.y, LAY.sample.r, t, {
      bend: z.view.bend, broke: z.view.broke, shine: z.view.shine,
      mood: moodOf(z.sample, z.tests[z.sel]),
    });
    drawBits(ctx, z.bits);

    // -- the three tests ----------------------------------------------------------
    drawPressJaws(ctx, c, LAY.sample.x, LAY.sample.y, z.view.pressK);
    drawStylus(ctx, c, LAY.sample.x, LAY.sample.y, z.view.stylK, z.sample.col(c));
    for (const name of TESTS) {
      const k = TESTS.indexOf(name);
      const y = cardY(k);
      const done = z.tests[z.sel][name] != null;
      drawTestCard(ctx, c, k, name, { result: done, hot: z.phase === name });
      if (done) {
        pill(ctx, c, TEXT[name](z.sample), LAY.slot.x1, y + LAY.slot.dy,
          { bg: TEXT[name + 'Bg'](c, z.sample), size: 17, display: true, align: 'right' });
      }
    }
    // the circuit: a battery and an LED in the third card, two wires out to the sample
    drawWireRig(ctx, c, LAY.sample.x, LAY.sample.y, z.view.lit, z.view.wireK);

    // -- the table and the twelve tiles -------------------------------------------
    drawTable(ctx, c, TABLE, { labels: this.stage >= S_TABLE });
    for (let i = 0; i < SAMPLES.length; i++) {
      const tl = z.tiles[i];
      const s = SAMPLES[i];
      const ts = z.tests[i];
      drawSampleTile(ctx, c, s, tl.x, tl.y, {
        size: z.zone[i] ? TABLE.tile : LAY.strip.s,
        scale: tl.fly < 1 ? 0.84 + 0.16 * tl.fly : 1,
        selected: this.stage >= S_TABLE && i === z.sel && !z.zone[i],
        tests: z.zone[i] ? null : ts,
        zone: z.zone[i],
        right: z.zone[i] === s.cls,
        bend: ts.bend != null ? 1 : 0,
        broke: ts.bend != null ? 1 : 0,
        shine: ts.shine ?? 0,
        mood: moodOf(s, ts),
        t,
      });
    }
    // the running count of each place, on the plank under its own tiles
    for (const zone of ZONES) {
      const r = TABLE[zone];
      const count = z.zone.filter((v) => v === zone).length;
      const total = SAMPLES.filter((s) => s.cls === zone).length;
      pill(ctx, c, `${ZONE_CHIP[zone]} ${count}/${total}`, (r.x0 + r.x1) / 2, TABLE.plank + 7,
        { bg: count === total ? c.good : c.labelMuted, size: 13 });
    }

    // -- header: the count, the hint, how many are right --------------------------
    drawCard(ctx, c, LAY.prog.x, LAY.prog.y, LAY.prog.w, LAY.prog.h);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 13);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('placed', 28, 30);
    const n = z.placedCount;
    ctx.fillStyle = n === SAMPLES.length ? c.good : c.label;
    ctx.font = font(c, 800, 22, true);
    ctx.fillText(`${n} / ${SAMPLES.length}`, 80, 29);
    const right = z.rightCount;
    pill(ctx, c, `right ${right}`, LAY.tallyX, LAY.hintY, { bg: right ? c.good : c.labelMuted, size: 15, align: 'right' });

    const hint = this.hint(c, t);
    if (hint) pill(ctx, c, hint.text, LAY.hintX, LAY.hintY, { bg: hint.bg, size: 15, ...hint.pop });

    pill(ctx, c, "Ajji's table", 340, 506, { bg: c.labelMuted, size: 13 });
  }

  /** What the scene is asking for right now: one chip, centre top. */
  hint(c, t) {
    const z = this._sorter;
    if (this.stage < S_TABLE) return null;
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    if (z.phase !== 'idle') {
      const name = RUNNING[z.phase];
      return name ? { text: name, bg: c.labelMuted } : null;
    }
    if (z.zone[z.sel] && z.placedCount < SAMPLES.length) return { text: 'tap the next sample', bg: c.accent, pop: pulse };
    if (z.zone[z.sel]) return null;
    if (z.tests[z.sel].bend == null) return { text: 'run the three tests', bg: c.accent, pop: pulse };
    if (z.nudgeText) {
      const age = this.clock - this._nudgeAt;
      if (age < 2.6) return { text: z.nudgeText, bg: c.warning, pop: { alpha: Math.min(1, (2.6 - age) * 1.6) } };
    }
    if (z.placedCount < SAMPLES.length) return { text: 'tap a place', bg: c.accent, pop: pulse };
    if (z.rightCount === SAMPLES.length) {
      return { text: 'all twelve right', bg: c.good, pop: popAt(this.clock - this._wonAt, 0) };
    }
    return { text: `${z.rightCount} of ${SAMPLES.length} right`, bg: c.warning };
  }
}
