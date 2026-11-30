/**
 * BuildABodyScene-gut - blk-l07-05-03-s02 (observe). Staff a gut: put a tissue
 * in the wall, run a meal, and read what that tissue does. Lining, connective
 * tissue with its vessels, two muscle layers, a nerve net between them, then
 * the four organs chained mouth to end.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Lens    - the wall in cross-section at a hundred times, four tissues in
 *               the bin, the organs as a diagram. What the readouts judge.
 *   1 Lining  - place the epithelial sheet on the inside face. Run a meal: the
 *               food sits still, but nutrients cross the sheet and pile in the
 *               wall. Read absorption.
 *   2 Connect - connective tissue with a blood vessel goes in beneath it. Run:
 *               the beads that crossed now reach blood, and glucose climbs.
 *   3 Muscle  - two muscle layers outside that. Run: the food starts moving,
 *               and watch whether it moves in any order.
 *   4 Nerve   - the nerve net between the muscle layers. Run: the squeezes now
 *               run in order and the meal gets to the end.
 *   5 Organs  - the four tissues layered into the stomach and the small gut, and
 *               the four organs chained. Run the meal through the whole system.
 *
 * Canvas: a peristaltic wave running along a tube, beads crossing into a blood
 * vessel, and a meal walking the organ chain. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, rr, mix, drawCard, leader, drawClockIcon } from '../shared/StoryKit.js';
import {
  GutWall, Digest, TISSUES, tissueOf, WALL, BIN, RUN_S, MEAL_G, SLOW,
  colEpi, colConn, colMuscle, colNerve, colFood,
  drawBench, drawGutWall, drawBinCard, drawReadouts, drawLog, drawOrganChain, drawTorso,
  drawMark, bead, chainPoint,
} from './GutKit.js';

const S_LENS = 0, S_LINING = 1, S_CONNECT = 2, S_MUSCLE = 3, S_NERVE = 4, S_ORGANS = 5;
/** How long confetti and the verdict chips keep the loop awake after a run. */
const TAIL_S = 1.6;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_LINING, dwellMs: null }],
  [{ idx: S_CONNECT, dwellMs: null }],
  [{ idx: S_MUSCLE, dwellMs: null }],
  [{ idx: S_NERVE, dwellMs: null }],
  [{ idx: S_ORGANS, dwellMs: null }],
];

/** The tissue each building beat puts in the wall. */
const BEAT_TISSUE = {
  [S_LINING]: 'lining', [S_CONNECT]: 'connective', [S_MUSCLE]: 'muscle', [S_NERVE]: 'nerve',
};
/** The organs beat is its own view: no wall, no bin. */
const isOrganBeat = (st) => st === S_ORGANS;

export class BuildABodySceneGut extends StoryScene {
  static CONTINUOUS = false;        // every run is covered by busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Staff a gut wall one tissue at a time. Place the epithelial lining: a meal sits in the lumen and eight of its ' +
    'ten nutrients cross the sheet, but with no blood vessel they only pile in the wall. Add connective tissue ' +
    'with a vessel: the same beads now arrive in blood and glucose rises from 90 to 125 milligrams per decilitre. ' +
    'Add two muscle layers: the food moves, but out of step, pushed back as often as forward. Add a nerve ' +
    'net between them: the squeezes run in order and the meal reaches the end. Layered together the four tissues ' +
    'make the stomach and the small gut, and mouth to large gut is the digestive system.';

  static CONTROLS = [
    { type: 'button', id: 'place', label: 'Place the tissue' },
    { type: 'button', id: 'run', label: 'Run a meal' },
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._wall = new GutWall();
    this._digest = new Digest();
    this._log = [];
    this._fedAt = -1;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t), text: `a wave crosses the gut in ${RUN_S} seconds`,
        sub: `real gut: about ${SLOW}x slower` },
      { icon: (g, x, y) => { g.fillStyle = colEpi(c); g.fillRect(x - 15, y - 10, 30, 5); g.fillStyle = colConn(c); g.fillRect(x - 15, y - 2, 30, 5); g.fillStyle = colMuscle(c); g.fillRect(x - 15, y + 6, 30, 5); },
        text: 'four tissues, one wall', sub: 'real guts have all four' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fillStyle = colFood(c); g.fill(); },
        text: `a ${MEAL_G} g meal in view`, sub: 'readouts: food, nutrients, glucose' },
    ];
  }

  // -- setup ---------------------------------------------------------------------

  enter(stage) {
    this._log = [];
    this._fedAt = -1;
    // The wall is reset on every beat, the organ beat included: it is not drawn
    // there, but it still decides isControlDisabled() and the "run it again"
    // button, so a beat reached directly must not find it half-built.
    this._wall.reset();
    if (isOrganBeat(stage)) {
      this._digest.reset();
      return;
    }
    // Reaching a beat directly, a resumed lesson, still shows the wall built up
    // to that point: the tissues the earlier paragraphs named are in place, and
    // this beat's own tissue is not, so the learner still has to place it.
    const order = ['lining', 'connective', 'muscle', 'nerve'];
    const upTo = order.indexOf(BEAT_TISSUE[stage]);
    if (upTo >= 0) for (let i = 0; i < upTo; i++) this._wall.place(order[i]);
    if (stage > S_LENS) this._log.push(`${MEAL_G} g meal, no run yet`);
    this.requestUiUpdate?.();
  }

  // -- controls -----------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_LENS) return true;
    if (isOrganBeat(st)) return id === 'place';
    if (id === 'place') return this._wall.has(BEAT_TISSUE[st] ?? 'lining');
    if (id === 'again') return !this._wall.done && !(this._digest.fed);
    return false;
  }

  isControlDisabled() { return this._wall.busy || this._digest.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'place') this._place();
    else if (id === 'run' || id === 'again') this._run();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || isOrganBeat(this.stage)) return;
    if (this._wall.busy) return;
    const key = BEAT_TISSUE[this.stage];
    if (!key || this._wall.has(key)) return;
    const b = binRect(key);
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) this._place();
  }

  _place() {
    const key = BEAT_TISSUE[this.stage];
    if (!key || !this._wall.place(key)) return;
    const names = { lining: 'epithelial lining in', connective: 'connective tissue in', muscle: 'two muscle layers in', nerve: 'nerve net in' };
    this._log.push(`${names[key]} the wall`);
  }

  _run() {
    if (isOrganBeat(this.stage)) {
      this._digest.run();
      this._log = ['meal through the system'];
      return;
    }
    this._wall.run();
    this._log = ['meal in the lumen'];
  }

  // -- frame --------------------------------------------------------------------

  update(d) {
    if (this._fedAt >= 0) this._fedAt = Math.min(TAIL_S, this._fedAt + d);
    if (isOrganBeat(this.stage)) {
      if (this._digest.busy && this._digest.step(d) === 'done') {
        this._log.push('reached the large gut');
        this._fedAt = 0;
        this.celebrate(300, 150);
        this.requestUiUpdate?.();
      }
      return;
    }
    if (!this._wall.busy) return;
    const ended = this._wall.step(d);
    if (ended !== 'done') return;
    const w = this._wall;
    this._log.push(`food at the end: ${w.timed ? 'yes' : 'no'}`);
    this._log.push(`glucose: ${w.glucose} mg/dL`);
    if (w.timed) {
      this._fedAt = 0;
      this.celebrate(W / 2, 250);
    }
    this.requestUiUpdate?.();
  }

  busy() {
    if (this._fedAt >= 0) return this._fedAt < TAIL_S;
    return isOrganBeat(this.stage) ? this._digest.busy : this._wall.busy;
  }

  // -- draw ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c);
    if (this.stage === S_LENS) return;              // the card is the picture here
    if (isOrganBeat(this.stage)) { this._drawOrgans(ctx, c, t); return; }
    const st = this.stage;
    const key = BEAT_TISSUE[st];
    drawGutWall(ctx, c, this._wall, { t, dim: this._wall.done ? null : key });
    this._drawTags(ctx, c, t, key);
    this._drawBin(ctx, c, t, key);
    drawReadouts(ctx, c, this._wall);
    drawLog(ctx, c, this._log, 'nothing yet');
  }

  /** The part names, one chip per staffed layer, chained so they never collide. */
  _drawTags(ctx, c, t, key) {
    pill(ctx, c, 'gut wall, cross-section', 16, 30, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, '100\u00d7', 664, 30, { bg: c.labelMuted, size: 14, align: 'right' });
    const staffed = TISSUES.filter((x) => this._wall.has(x.key));
    if (!staffed.length) return;
    const last = staffed[staffed.length - 1];
    const y = 92;
    const band = last.key === 'nerve' ? WALL.bands[3] : last.key === 'muscle' ? WALL.bands[2] : WALL.bands[last.key === 'connective' ? 1 : 0];
    const q = popAt(this.age, 0.3);
    pill(ctx, c, last.name, WALL.x1 - 4, y, { bg: last.col(c), size: 14, align: 'right', ...(q ?? {}) });
    leader(ctx, WALL.x1 - 26, y + 8, WALL.x1 - 14, band.y + 2, last.col(c), 0.75);
  }

  _drawBin(ctx, c, t, key) {
    pill(ctx, c, 'the bin', 16, BIN.y - 16, { bg: c.labelMuted, size: 14, align: 'left' });
    TISSUES.forEach((x, i) => {
      const b = binRect(x.key);
      drawBinCard(ctx, c, x, this._wall.has(x.key), { x: b.x, y: b.y, w: b.w, h: b.h, t });
    });
    if (key && !this._wall.has(key) && !this._wall.busy) {
      pill(ctx, c, 'tap a tissue in the bin', 250, BIN.y - 16,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (this._wall.busy) {
      pill(ctx, c, this._wall.timed ? 'squeezes in order' : 'the run is playing', 330, BIN.y - 16,
        { bg: c.accent, size: 15 });
      return;
    }
    if (this._wall.done) {
      const ok = this._wall.timed;
      pill(ctx, c, ok ? 'the meal reached the end' : 'it never got there', 330, BIN.y - 16,
        { bg: ok ? c.good : c.bad, size: 15 });
      return;
    }
    pill(ctx, c, this._wall.has('lining') ? 'run a meal' : 'place the lining first', 330, BIN.y - 16,
      { bg: c.accent, size: 15, scale: this._wall.has('lining') ? 1 + 0.05 * Math.sin(t * 5) : 1 });
  }

  _drawOrgans(ctx, c, t) {
    const d = this._digest;
    const at = d.t < 0 ? null : d.i;
    drawTorso(ctx, c, t, { mood: d.fed ? 'happy' : d.busy ? 'ok' : 'ok' });
    drawOrganChain(ctx, c, { t, here: at });
    if (d.t >= 0) {
      const p = chainPoint(d.reached);
      bead(ctx, c, p.x, p.y, 9, colFood(c));
    }
    pill(ctx, c, 'the digestive system', 16, 30, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, `${MEAL_G} g meal`, 664, 30, { bg: c.labelMuted, size: 14, align: 'right' });
    this._drawProgress(ctx, c, d);
    drawLog(ctx, c, this._log, 'nothing yet', 150);
    if (d.fed) {
      const q = popAt(this._fedAt, 0.2);
      pill(ctx, c, 'mouth to large gut: one task', 236, 476, { bg: c.good, size: 15, ...(q ?? {}) });
    } else {
      pill(ctx, c, 'run the meal through', 236, 476, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** How far the meal has got: one bar and one number, read at a glance. */
  _drawProgress(ctx, c, d) {
    const x = 468, y = 76, w = 196;
    drawCard(ctx, c, x, y, w, 116);
    pill(ctx, c, 'the meal', x + w / 2, y + 2, { bg: c.labelMuted, size: 14 });
    const reached = d.reached;
    rr(ctx, x + 20, y + 46, w - 40, 14, 7);
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.6);
    ctx.fill();
    if (reached > 0) {
      rr(ctx, x + 20, y + 46, (w - 40) * reached, 14, 7);
      ctx.fillStyle = colFood(c);
      ctx.fill();
    }
    if (d.fed) {
      const p = popAt(d.doneAt >= 0 ? d.doneAt : this.age, 0.1);
      if (p) pill(ctx, c, 'all the way through', x + w / 2, y + 88, { bg: c.good, size: 15, ...p });
    } else if (d.t >= 0) {
      pill(ctx, c, 'one organ at a time', x + w / 2, y + 88, { bg: c.labelMuted, size: 14 });
    }
  }
}

/** The bin card's box, in design coordinates, for hit testing. */
function binRect(key) {
  const i = TISSUES.findIndex((x) => x.key === key);
  return { x: BIN.x0 + i * (BIN.cw + BIN.gap), y: BIN.y, w: BIN.cw, h: BIN.h };
}
