/**
 * HersheyChaseScene-labelled - blk-l06-01-02-s03 (explain). One beat per
 * paragraph, each with the picture its own paragraph is making: a virus marked
 * with sulphur beside one marked with phosphorus, a bacteriophage landing by
 * its tail and injecting, the two tubes after blending and spinning, the
 * two-label summary, and the course's four isotope cases in a row. Every beat
 * names its claim as chips, and the key moment is always live - the injection
 * and both runs can be replayed on the beat that shows them.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Labels  - 2 of the coat's 20 amino acids carry S and none carry P; all
 *               4 of the core's nucleotides carry P and none carry S.
 *   1 Phage   - a virus that infects bacteria is a bacteriophage; it attaches
 *               by its tail and injects.
 *   2 Sulphur - after blending and spinning the glow is in the liquid, with
 *               the knocked-off coats; almost none is inside the cells.
 *   3 Phosphor- the glow is in the pellet, inside the cells; then the cell
 *               bursts on its own and the new viruses that come out of it
 *               carry some of the label.
 *   4 Nail    - the bold sentence: label the protein and it stays outside;
 *               label the DNA and it goes in and comes out in the children.
 *   5 Case    - the fourth isotope case of the course, and the end of the
 *               argument.
 *
 * Canvas: the tail going in, the coats coming off, the pellet dropping and the
 * cell bursting are the motion; every label is a chip, the why is in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, drawCard } from '../shared/StoryKit.js';
import { drawBench } from '../L05-01-04/GrowCellKit.js';
import {
  Chase, S_LAB, P_LAB, drawRun, drawBurst, drawPhage, drawPips, drawCaseRow, labelCol,
} from './HersheyKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
];
const S_LABELS = 0, S_PHAGE = 1, S_SULPHUR = 2, S_PHOSPHORUS = 3, S_NAIL = 4, S_CASE = 5;

const STAGE = { x: 18, y: 78, w: 330, h: 330 };
const CLAIM = { x: 364, y: 52, w: 300, h: 172 };
const ROWS = { x: 364, y: 236, w: 300, h: 202 };
const SHELF = 452;
const POOL = 0.8;

export class HersheyChaseSceneLabelled extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'What the two labels mark. A protein coat is built from twenty kinds of amino acid, and only two of them carry ' +
    'sulphur while none carry phosphorus. DNA is built from four kinds of nucleotide and every one carries ' +
    'phosphorus in its phosphate, while none carry sulphur. So sulphur labels the coat and phosphorus labels the ' +
    'core, and never the other way round. A virus that infects bacteria is a bacteriophage: it attaches by its ' +
    'tail and injects. With sulphur-labelled viruses, blending knocks the coats off, and after spinning the glow is ' +
    'in the liquid with almost none inside the cells. With phosphorus-labelled viruses the glow is in the pellet, ' +
    'inside the cells, and the new viruses that burst out of an infected cell carry some of the phosphorus label. ' +
    'Label the protein and it stays outside; label the DNA and it goes in and comes out in the children. The ' +
    'instructions are DNA. This was the fourth isotope case in the course, in 1952, and it ended the argument.';

  static CONTROLS = [
    { type: 'button', id: 'play', label: 'Watch it again' },
    { type: 'button', id: 'run', label: 'Blend and spin again' },
    { type: 'button', id: 'burst', label: 'Burst it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._app = new Chase();
    this._app2 = new Chase();
    this._pop = -1;
    this._burstAged = -1;
  }

  enter(stage) {
    this._pop = -1;
    this._burstAged = -1;
    // The second tube is only drawn on the nail beat, but it is reset on every
    // beat: left alone it kept whatever the learner saw on an earlier beat, and
    // a beat mounted cold (a resumed lesson) then started from a different model.
    this._app2.reset({ label: S_LAB, phase: 'idle', result: 'liquid' });
    if (stage === S_LABELS) this._app.reset({ label: S_LAB, phase: 'idle', result: 'liquid' });
    else if (stage === S_PHAGE) this._inject();
    else if (stage === S_SULPHUR) this._app.reset({ label: S_LAB, phase: 'idle', result: 'liquid' });
    else if (stage === S_PHOSPHORUS) {
      // This beat's last claim is the burst, so the beat runs it: the pellet
      // stands for a moment, then the cell opens and the children come out
      // carrying the label. Waiting for a click left the claim standing alone.
      this._app.reset({ label: P_LAB, phase: 'idle', result: 'pellet' });
      this._app.burst();
      this._burstAged = 0;
    } else if (stage === S_NAIL) {
      this._app.reset({ label: P_LAB, phase: 'idle', result: 'pellet' });
    } else this._app.reset({ label: P_LAB, phase: 'idle', result: 'pellet' });
    this.requestUiUpdate?.();
  }

  /** The bacteriophage beat: run the injection and hold there. */
  _inject() {
    this._app.reset({ label: S_LAB, phase: 'grown' });
    this._app.hold = 'infect';
    this._app.run();
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LABELS || this.stage === S_NAIL) return true;
    if (id === 'play') return this.stage !== S_PHAGE;
    if (id === 'run') return this.stage !== S_SULPHUR && this.stage !== S_PHOSPHORUS;
    return this.stage !== S_CASE;
  }

  isControlDisabled() { return this._app.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'play') this._inject();
    else if (id === 'run') { this._app.hold = null; this._app.run(); }
    else if (id === 'burst') {
      this._app.reset({ label: P_LAB, phase: 'idle', result: 'pellet' });
      this._app.burst();
      this._burstAged = 0;
    }
    this.requestUiUpdate?.();
  }

  /** A tap on the apparatus replays what this beat's button does. */
  pointerUp(p) {
    if (p.y > SHELF - 8 || p.x > STAGE.x + STAGE.w) return;
    const id = this.stage === S_PHAGE ? 'play'
      : (this.stage === S_SULPHUR || this.stage === S_PHOSPHORUS) ? 'run'
        : this.stage === S_CASE ? 'burst' : null;
    if (id) this.onControlChange(id);
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    if (this._pop >= 0 && this._pop < POOL) this._pop = Math.min(POOL, this._pop + d);
    if (this._burstAged >= 0 && this._burstAged < POOL) this._burstAged = Math.min(POOL, this._burstAged + d);
    const ended = this._app.step(d);
    if (this.stage === S_PHAGE && ended) this._pop = 0;
    if (this.stage === S_SULPHUR && ended === 'read') { this._pop = 0; this.requestUiUpdate?.(); }
    if (this.stage === S_PHOSPHORUS && ended === 'read') {
      this._pop = 0;
      this._app.burst();          // the beat always ends in the burst, replayed or not
      this._burstAged = 0;
      this.requestUiUpdate?.();
    }
    if (this.stage === S_PHOSPHORUS && ended === 'burst') {
      this._pop = 0;
      this._burstAged = 0;
      this.requestUiUpdate?.();
    }
    if (this.stage === S_CASE && ended === 'burst') this._burstAged = 0;
    if (this.stage === S_NAIL && this._pop < 0) {
      this._pop = 0;
      this.celebrate(STAGE.x + STAGE.w / 2, 150, 34);
    }
  }

  busy() {
    return this._app.busy
      || (this._pop >= 0 && this._pop < POOL)
      || (this._burstAged >= 0 && this._burstAged < POOL);
  }

  // -- Draw --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, t, SHELF, null, { sprout: 30, book: 630 });
    if (this.stage === S_LABELS) this._whatIsIn(ctx, c, t);
    else if (this.stage === S_PHAGE) this._phageBeat(ctx, c, t);
    else if (this.stage === S_NAIL) this._nailBeat(ctx, c, t);
    else if (this.stage === S_CASE) this._caseBeat(ctx, c, t);
    else this._runBeat(ctx, c, t);
    this._claim(ctx, c);
    this._rows(ctx, c);
  }

  /** Beat 0: one virus marked with S, one with P, and what each mark sits on. */
  _whatIsIn(ctx, c, t) {
    const left = 118, right = 278;
    drawPhage(ctx, c, left, 186, 0.76, { t, coreK: 1, coatGlow: 1, face: true, mood: 'calm' });
    drawPhage(ctx, c, right, 186, 0.76, { t, coreK: 1, coreGlow: 1, face: true, mood: 'calm' });
    pill(ctx, c, 'sulphur', left, 116, { bg: c.s2, size: 15 });
    pill(ctx, c, 'phosphorus', right, 116, { bg: c.s1, size: 15 });
    pill(ctx, c, 'the coat', left, 278, { bg: c.meat, size: 15 });
    pill(ctx, c, 'the core', right, 278, { bg: c.water, size: 15 });
    drawPips(ctx, c, left, 324, 10, { cols: 5, hot: 2, col: c.s2 });
    drawPips(ctx, c, right, 324, 4, { cols: 2, hot: 4, col: c.s1 });
    pill(ctx, c, 'amino acids', left, 374, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'nucleotides', right, 374, { bg: c.labelMuted, size: 14 });
  }

  /** Beat 1: the bacteriophage, landing by its tail and injecting. */
  _phageBeat(ctx, c, t) {
    drawRun(ctx, c, t, this._app, STAGE);
    const p = popAt(this._pop >= 0 ? this._pop : this.age, 0);
    const cx = STAGE.x + STAGE.w / 2;
    pill(ctx, c, 'on a bacterium', STAGE.x + 6, 100, { bg: c.mold, size: 15, align: 'left' });
    pill(ctx, c, this._app.phase === 'run' ? 'injecting' : 'injected', STAGE.x + STAGE.w - 6, 100,
      { bg: c.labelMuted, size: 15, align: 'right' });
    if (this._app.phase === 'idle') {
      pill(ctx, c, 'the core is in the cell', cx, 398, { bg: c.good, size: 15, ...(p || {}) });
      pill(ctx, c, 'the coat stays on the cell', cx, 428, { bg: c.labelMuted, size: 14 });
    } else {
      pill(ctx, c, 'attaches by its tail', cx, 398,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** Beats 2 and 3: one run, the tube, and the glow where it landed. */
  _runBeat(ctx, c, t) {
    const a = this._app;
    const s = this.stage === S_PHOSPHORUS;
    const label = s ? P_LAB : S_LAB;
    if (s && a.burstU > 0) drawBurst(ctx, c, t, a, STAGE);
    else drawRun(ctx, c, t, a, STAGE);
    pill(ctx, c, label === S_LAB ? 'radioactive S' : 'radioactive P', STAGE.x + 6, 100,
      { bg: labelCol(c, label), size: 15, align: 'left' });
    // The status chip follows the apparatus: it says the cell is bursting while
    // it is, rather than claiming a run that is already read.
    const step = { infect: 'infecting', blend: 'blending', spin: 'spinning', read: 'reading' }[a.subName];
    const word = a.burstU > 0 ? (a.phase === 'burst' ? 'burst' : 'bursting') : step;
    pill(ctx, c, a.phase === 'run' || a.burstU > 0 ? word : 'read', STAGE.x + STAGE.w - 6, 100,
      { bg: c.labelMuted, size: 15, align: 'right' });
    const cx = STAGE.x + STAGE.w / 2;
    const p = popAt(this._pop >= 0 ? this._pop : this.age, 0);
    if (a.burstU > 0) {
      pill(ctx, c, 'the new viruses carry it', cx, 398, { bg: c.good, size: 15, ...(p || {}) });
    } else if (a.result) {
      pill(ctx, c, `the glow is in the ${a.result}`, cx, 398, { bg: c.good, size: 15, ...(p || {}) });
      // The coats are what the liquid holds. The phosphorus batch's second line
      // is its burst, so it waits for the burst rather than claiming it.
      if (!s) pill(ctx, c, 'the coats are in there', cx, 428, { bg: c.labelMuted, size: 14 });
    } else {
      pill(ctx, c, 'blend and spin again', cx, 428,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** Beat 4: the two tubes, one label each, and what they add up to. */
  _nailBeat(ctx, c, t) {
    drawRun(ctx, c, t, this._app2, { x: STAGE.x, y: 78, w: 162, h: 296 });
    drawRun(ctx, c, t, this._app, { x: 186, y: 78, w: 162, h: 296 });
    pill(ctx, c, 'sulphur', 99, 392, { bg: c.s2, size: 15 });
    pill(ctx, c, 'in the liquid', 99, 420, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'phosphorus', 267, 392, { bg: c.s1, size: 15 });
    pill(ctx, c, 'in the pellet', 267, 420, { bg: c.good, size: 15 });
  }

  /** Beat 5: the course's four isotope cases, and this one ending the argument. */
  _caseBeat(ctx, c, t) {
    drawCaseRow(ctx, c, STAGE.x, 106, STAGE.w, 78, { lit: 3 });
    pill(ctx, c, '1952', STAGE.x + STAGE.w / 2, 216, { bg: c.s2, size: 22, display: true });
    drawBurst(ctx, c, t, this._app, { x: STAGE.x, y: 206, w: STAGE.w, h: 170 });
    if (this._app.burstU === 0) {
      pill(ctx, c, 'burst the cell again', STAGE.x + STAGE.w / 2, 398,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** The paragraph's own claim, as three short chips. */
  _claim(ctx, c) {
    const b = CLAIM;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    const title = ['what each label marks', 'a virus that eats bacteria', 'marked with sulphur',
      'marked with phosphorus', 'the two labels together', 'the end of the argument'][this.stage];
    pill(ctx, c, title, b.x + 12, b.y + 22, { bg: c.accent, size: 14, align: 'left' });
    this._claimRows(c).forEach(([txt, bg], i) => {
      const p = popAt(this._pop >= 0 ? this._pop : this.age, 0.12 + i * 0.16);
      pill(ctx, c, txt, b.x + b.w / 2, b.y + 60 + i * 38, { bg, size: 15, ...(p || {}) });
    });
  }

  _claimRows(c) {
    switch (this.stage) {
      case S_LABELS: return [
        ['sulphur marks the coat', c.s2],
        ['phosphorus marks the core', c.s1],
        ['never the other way', c.labelMuted],
      ];
      case S_PHAGE: return [
        ['a bacteriophage', c.s4],
        ['it lands on the cell', c.s1],
        ['and puts the core in', c.s3],
      ];
      case S_SULPHUR: return [
        ['the glow is in the liquid', c.s2],
        ['the coats are in there', c.meat],
        ['almost none inside the cell', c.labelMuted],
      ];
      case S_PHOSPHORUS: return [
        ['the glow is in the pellet', c.s1],
        ['the core went in', c.water],
        ['and out in the new viruses', c.s3],
      ];
      case S_NAIL: return [
        ['label the protein: outside', c.s2],
        ['label the DNA: in, and out', c.s1],
        ['the instructions are DNA', c.good],
      ];
      default: return [
        ['the fourth isotope case', c.s2],
        ['and the one that settled it', c.good],
        ['nobody called DNA boring', c.labelMuted],
      ];
    }
  }

  /** The beat's own five lines, label left and value right. */
  _rows(ctx, c) {
    const b = ROWS;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    const title = ['the two halves of a virus', 'what goes in and out', 'sulphur: in the liquid',
      'phosphorus: in the pellet', 'the two labels together', 'the four cases'][this.stage];
    pill(ctx, c, title, b.x + 12, b.y + 22, { bg: c.labelMuted, size: 14, align: 'left' });
    this._rowList().forEach(([lab, val], i) => {
      const y = b.y + 60 + i * 30;
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(lab, b.x + 14, y);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'right';
      ctx.fillText(val, b.x + b.w - 14, y);
    });
  }

  _rowList() {
    switch (this.stage) {
      case S_LABELS: return [
        ['kinds of amino acid', '20'],
        ['of those, carrying S', '2'],
        ['of those, carrying P', '0'],
        ['kinds of nucleotide', '4'],
        ['of those, carrying P', '4'],
      ];
      case S_PHAGE: return [
        ['attaches by', 'its tail'],
        ['puts into the cell', 'the core'],
        ['leaves on the cell', 'the coat'],
        ['the coat is', 'protein'],
        ['the core is', 'DNA'],
      ];
      case S_SULPHUR: return [
        ['the liquid', 'glows'],
        ['in it', 'the coats'],
        ['the cells', 'almost none'],
        ['the coat is', 'protein'],
        ['the label was', 'sulphur'],
      ];
      case S_PHOSPHORUS: return [
        ['the pellet', 'glows'],
        ['in it', 'the cells'],
        ['the new viruses', 'carry it'],
        ['the label was', 'phosphorus'],
        ['in the core', 'DNA'],
      ];
      case S_NAIL: return [
        ['sulphur marks', 'the coat'],
        ['phosphorus marks', 'the core'],
        ['the coat went', 'outside'],
        ['the core went', 'in'],
        ['and came out in', 'the children'],
      ];
      default: return [
        ['the first case', 'heavy oxygen'],
        ['the second', 'the breathed-out fat'],
        ['the third', 'labelled carbon'],
        ['this one', 'two labels'],
        ['the argument was', 'over by then'],
      ];
    }
  }
}