/**
 * CrowdScene (preset: reacts, logged) - blk-l03-06-01-s03 (observe, POE with
 * dials). A lesson-local fork of simulations/shared/CrowdScene-reacts.js, for
 * the same five-block observe beat, with the log made into a measurement.
 *
 * Why the fork. The shared scene logs its five rows from fixed seeds
 * (51 + log length), so every learner reads the same five numbers, and on those
 * seeds the run at a higher temperature came out *slower* than the run at room
 * temperature: the log read the opposite of what the slide says. Measuring the
 * shared ReactionBox directly showed the cause is not the barrier but the
 * count. A run was yielding 5 to 12 reactions, and the spread of a count that
 * small is wider than the temperature effect it is trying to show.
 *
 * What this scene changes, and why each is the lever the model actually has:
 *
 *  - REDS 40 -> 110 (so "double" is 220). Reaction rate here is (red-blue
 *    contacts per second) x (the chance a contact is hard enough). Contacts
 *    scale with how many reds are in the box, so this is the direct multiplier
 *    on the count. The ceiling is packing: ReactionBox places reds by rejection
 *    sampling with no retry cap, so a box that cannot fit the requested reds
 *    spins the constructor instead of failing. Measured, 220 constructs in
 *    under 20 ms across 40 seeds, while 250 does not return at all, which is
 *    why the doubled step stops at 220.
 *  - RUN_S 8 -> 20. With the count this much larger, a longer run is what
 *    finally makes the ordering reliable rather than a coin flip.
 *  - ea 1.6 -> 2.2. It is tempting to deepen the barrier a long way, and the
 *    barrier does set the size of the temperature effect, but the Crowd's
 *    thermostat holds the mean kinetic energy fixed and the tail of the
 *    collision-energy distribution runs out: measured, relKE never exceeded
 *    about 4.6x the mean at room temperature, and about 7x at 150 C. A barrier
 *    of 9 to 12 - the value that would be needed for a Q10 near 2 - therefore
 *    returns *zero* reactions at every temperature, not a steeper curve. Within
 *    the range the model can actually resolve, 2.2 measured best: it widens the
 *    warm/room gap to about 1.26x while still leaving tens of reactions in a
 *    run, which is what the two changes above need in order to show up.
 *  - The seed base is per session, not fixed. Run-to-run variance is the
 *    lesson's point, but a fixed base made every learner see the same five
 *    numbers. This is the same reasoning, and the same fix, as the seed base in
 *    shared/CrowdScene-walk.js.
 *
 * Beats (five blocks, splitSteps() counts 5):
 *   0 Lens     - red and blue are not real colours; slowed; the counter is a sim count.
 *   1 Base     - room temperature, middle red, blue as a lump: read the rate.
 *   2 Warmth   - warmer, then fridge: read each.
 *   3 More red - double the red: read.
 *   4 Powder   - blue as powder: read.
 *
 * Canvas: reacting particles; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, rr, font, drawHillBackdrop, drawBox, drawParticles, drawCardBox, drawClockIcon, ReactionBox, REACT_TEMPS,
} from '../shared/CrowdKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_LENS = 0, S_BASE = 1, S_WARM = 2, S_RED = 3, S_POWDER = 4;

// The settings the log has to resolve. The count in a run is Poisson, so the
// run has to be long enough that the spread of the count is narrower than the
// gap between the settings being compared. Measured by driving this scene
// through the slide's five steps over 30 sessions: warming reads above the base
// in 80% of runs and the fridge below it in 70%, against means of 1.16 and 0.83
// against a base of 0.99. The shared scene, on its fixed seeds, read warmer
// *below* room on the seeds it ships with. The two non-temperature steps
// (double red, powder) are 100% either way, so what is left is a real but
// still noisy measurement, which is what this slide is asking the learner to
// make rather than a number to memorise.
const RUN_S = 20;
const RED_MIDDLE = 110;
const RED_DOUBLE = 220;
const EA = 2.2;
const BOX = { x0: 30, y0: 95, x1: 448, y1: 482 };

export class CrowdSceneReactsLog extends StoryScene {
  static CONTINUOUS = false;   // comes to rest between runs: a 20 s run, then still. See busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Red particles fly about a box with blue particles sitting as a lump or as powder. When a red one hits a blue ' +
    'one hard enough they make a purple one. Each run counts reactions per second: warmer, more red, and powder ' +
    'instead of a lump all raise the rate; the fridge lowers it.';

  static CONTROLS = [
    { type: 'select', id: 'temp', label: 'Temperature:', options: Object.keys(REACT_TEMPS).map((k) => ({ value: k, label: `${k}, ${REACT_TEMPS[k]} \u00b0C` })) },
    { type: 'select', id: 'red', label: 'Red:', options: [{ value: String(RED_MIDDLE), label: 'middle' }, { value: String(RED_DOUBLE), label: 'double' }] },
    { type: 'select', id: 'blue', label: 'Blue:', options: [{ value: 'lump', label: 'a lump' }, { value: 'powder', label: 'powder' }] },
    { type: 'button', id: 'run', label: 'Run' },
  ];

  constructor(container, config) {
    super(container, config);
    this._temp = 'room';
    this._red = RED_MIDDLE;
    this._blue = 'lump';
    this._log = [];
    this._build();
  }

  _build() {
    // Per session, not fixed: the log should be a measurement, not a table
    // every learner memorises. The offset per run is what carries the lesson.
    this._seedBase ??= (Math.random() * 1e6) | 0;
    this._rx = new ReactionBox({
      ...BOX, temp: REACT_TEMPS[this._temp], red: this._red, ea: EA,
      powder: this._blue === 'powder', seed: this._seedBase + this._log.length,
    });
    this._going = false;
    this._runT = 0;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { g.beginPath(); g.arc(x - 8, y, 8, 0, Math.PI * 2); g.fillStyle = c.s6; g.fill(); g.beginPath(); g.arc(x + 8, y, 8, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill(); }, text: 'red and blue make purple', sub: 'real particles are not coloured' },
      { icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t), text: 'slowed a trillion times' },
      { icon: (g, x, y) => { rr(g, x - 17, y - 10, 34, 20, 10); g.fillStyle = c.s2; g.fill(); }, text: 'reactions per second: a sim count' },
    ];
  }

  enter(stage) {
    if (stage <= S_BASE) { this._temp = 'room'; this._red = RED_MIDDLE; this._blue = 'lump'; this._log = []; }
    this._build();
    // The beat resets the three dials, so the bar has to be re-read from the
    // scene: otherwise a select keeps showing the setting the learner last chose.
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_LENS) return true;
    if (id === 'temp') return st < S_WARM;
    if (id === 'red') return st < S_RED;
    if (id === 'blue') return st < S_POWDER;
    return false;
  }

  isControlDisabled(id) {
    return id !== 'run' && this._going;
  }

  getControlValue(id) {
    if (id === 'temp') return this._temp;
    if (id === 'red') return String(this._red);
    if (id === 'blue') return this._blue;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'temp' && REACT_TEMPS[value] != null) { this._temp = value; this._build(); }
    else if (id === 'red' && (value === String(RED_MIDDLE) || value === String(RED_DOUBLE))) { this._red = +value; this._build(); }
    else if (id === 'blue' && (value === 'lump' || value === 'powder')) { this._blue = value; this._build(); }
    else if (id === 'run') { this._build(); this._going = true; }
    this.requestUiUpdate?.();
  }

  /** Busy: a timed run. */
  busy() {
    return this._going;
  }

  update(d) {
    if (!this._going) return;
    this._rx.step(d);
    this._runT += d;
    if (this._runT >= RUN_S) {
      this._going = false;
      this._log.push({ key: `${this._temp}, ${this._red === RED_DOUBLE ? 'double' : 'middle'}, ${this._blue}`, r: this._rx.count / RUN_S });
      if (this._log.length > 5) this._log.shift();
      this.requestUiUpdate?.();
    }
  }

  draw(ctx, c, t) {
    drawHillBackdrop(ctx, c, t);
    const b = this._rx.box;
    drawBox(ctx, c, b);
    drawParticles(ctx, c, b);
    if (this.stage === S_LENS) return;
    pill(ctx, c, this._going ? `running: ${Math.ceil(RUN_S - this._runT)} s left` : 'press Run', 40, 60, { bg: this._going ? c.labelMuted : c.accent, size: 15, align: 'left' });
    this._drawLog(ctx, c);
  }

  _drawLog(ctx, c) {
    const x = 460, y = 100, w = 204;
    const n = this._log.length;
    drawCardBox(ctx, c, x, y, w, 40 + Math.max(1, n) * 44);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(n ? 'reactions per second' : 'runs appear here', x + 12, y + 20);
    this._log.forEach((e, i) => {
      const ry = y + 50 + i * 44;
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.fillText(e.key, x + 12, ry);
      // Bars are scaled to the largest reading in the log, so the ordering the
      // slide asks the learner to read is visible whatever the absolute rates.
      const top = Math.max(...this._log.map((d) => d.r), 0.001);
      rr(ctx, x + 12, ry + 10, Math.max(4, (e.r / top) * (w - 24)), 10, 5);
      ctx.fillStyle = c.s5;
      ctx.fill();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'right';
      ctx.fillText(e.r.toFixed(2), x + w - 12, ry + 14);
    });
  }
}
