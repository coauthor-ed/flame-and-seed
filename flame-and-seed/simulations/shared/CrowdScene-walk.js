/**
 * CrowdScene (preset: walk) - blk-l03-05-03-s02 (run the machine). One tagged
 * particle in the Crowd: count its bumps to cross the box. Then a thousand
 * released at one side spread until both halves hold the same number. Dials:
 * temperature, box width, particle size.
 *
 * Beats (five blocks, splitSteps() counts 5):
 *   0 Lens     - one particle tagged red; the walker slowed, the thousand sped up; walls.
 *   1 Tag one  - watch its path; count bumps to the right wall; run it three times.
 *   2 Double   - double the box width; count again.
 *   3 Thousand - release a thousand at the left; time until the halves are even.
 *   4 Dials    - hotter, then bigger particles: repeat.
 *
 * Canvas: a random walk and a spreading cloud; labels are chips only.
 */
import { StoryScene } from './StoryScene.js';
import {
  pill, rr, drawHillBackdrop, drawBox, drawReadout, drawClockIcon, drawNeighbours, Walker, DotCloud, walkSpeed,
  walkStep, meanWalkBumps, meanCloudEven,
} from './CrowdKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_LENS = 0, S_TAG = 1, S_DOUBLE = 2, S_THOUSAND = 3, S_DIALS = 4;
const WIDTHS = { normal: 300, double: 600 };
const TEMPS = { cold: 0, room: 25, hot: 100 };
/**
 * The walk is played at three times its natural speed. A random walk covers its box in
 * a time that goes as width squared, so the doubled box took a median of 31 s and a
 * tail past two minutes - long enough that the loop was still running when the freeze
 * probe gave up, and long enough that "count again" was three minutes of watching one
 * dot. Speed sets how long a leg takes on screen; the step length sets how many legs,
 * so the bump counts the slide reads off - and the fourfold gap between one width and
 * two - are exactly what they were.
 */
const WALK_FAST = 3;
/**
 * How many walks and clouds the two averages are taken over.
 *
 * One walk cannot carry the comparison the slide asks of it. The bump count a single
 * walker needs scatters from about a tenth of the mean to about eight tenths above it
 * - a p90/p10 of eight - so a learner who doubles the box can read anything from half
 * to five times as many bumps, and "doubling the distance takes four times as many
 * steps" never lands. 128 walks bring the fourfold in to 3.6-4.6 across session seeds,
 * for about 20 ms. The clouds need far less: 12 runs of 250 dots resolve the
 * temperature dial (a seventh either way, against a spread of a twentieth) in 18 ms.
 */
const MEAN_RUNS = 128, CLOUD_RUNS = 12, CLOUD_N = 250;

export class CrowdSceneWalk extends StoryScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'One tagged particle bumps its way across a box in a random walk; the bumps to cross are counted. Doubling the ' +
    'box width takes about four times the bumps. A thousand particles released at one side spread out until both ' +
    'halves hold the same number, faster when hotter and slower when the particles are bigger.';

  static CONTROLS = [
    { type: 'button', id: 'tag', label: 'Tag one and go' },
    { type: 'button', id: 'thousand', label: 'Release a thousand' },
    { type: 'select', id: 'width', label: 'Box:', options: [{ value: 'normal', label: 'normal' }, { value: 'double', label: 'double width' }] },
    { type: 'select', id: 'temp', label: 'Temperature:', options: [
      { value: 'cold', label: 'cold, 0 \u00b0C' }, { value: 'room', label: 'room, 25 \u00b0C' }, { value: 'hot', label: 'hot, 100 \u00b0C' },
    ] },
    { type: 'select', id: 'size', label: 'Particles:', options: [{ value: 'small', label: 'small' }, { value: 'big', label: 'big' }] },
  ];

  constructor(container, config) {
    super(container, config);
    this._width = 'normal';
    this._temp = 'room';
    this._size = 'small';
    this._runs = [];
    this._evens = [];
    this._mode = 'walk';
    this._means = {};
    this._build();
  }

  _box() {
    return { x0: 40, y0: 150, x1: 40 + WIDTHS[this._width], y1: 430 };
  }

  _build() {
    const box = this._box();
    const speed = walkSpeed(TEMPS[this._temp]) * WALK_FAST, step = walkStep(this._size);
    // The seed base is per session, not fixed at 3. Run-to-run variance is the
    // lesson's point, but a fixed base made every learner see the same six
    // numbers, and run 4 (double width) came in below run 3 (normal), reading
    // backwards against the slide. The offset per run is what carries the lesson.
    this._seedBase ??= (Math.random() * 1e6) | 0;
    this._walker = new Walker(box, { step, speed, seed: this._seedBase + this._runs.length });
    // The collision rate a small particle would have at this temperature, pinned so
    // that the step length is free to set how far a dot spreads. Left to itself
    // DotCloud takes the rate as speed/step, which cancels the step out exactly: the
    // spread is then speed whatever the particles are, and the lesson's two claims -
    // a longer step is thrown further, a shorter one less far - cannot be said at all.
    // Pinning it to the small-particle rate leaves small dots spreading exactly as
    // before and lets the particle-size dial mean something.
    this._rate = speed / walkStep('small');
    this._cloud = new DotCloud(box, { step, speed, fast: 4, collisionRate: this._rate });
    this._logged = false;
  }

  /** Mean bumps over many headless walks. Cached, and keyed on the dials that change
   *  it: the bump count does not depend on the temperature, so that dial never
   *  recomputes it. */
  _meanBumps() {
    const k = `w:${this._width}|${this._size}`;
    this._means[k] ??= meanWalkBumps(this._box(), {
      step: walkStep(this._size), speed: walkSpeed(TEMPS[this._temp]) * WALK_FAST,
      runs: MEAN_RUNS, seed: this._seedBase + 7,
    });
    return this._means[k];
  }

  /** Mean even-out time over many headless clouds, cached per dial. */
  _meanEven() {
    const k = `c:${this._width}|${this._size}|${this._temp}`;
    this._means[k] ??= meanCloudEven(this._box(), {
      step: walkStep(this._size), speed: walkSpeed(TEMPS[this._temp]) * WALK_FAST, fast: 4,
      collisionRate: this._rate, runs: CLOUD_RUNS, n: CLOUD_N, seed: this._seedBase + 13,
    });
    return this._means[k];
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fillStyle = c.bad; g.fill(); }, text: 'one particle tagged red', sub: 'real particles are not tagged' },
      { icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t), text: 'slowed for one, sped up for a thousand' },
      { icon: (g, x, y) => { rr(g, x - 16, y - 12, 32, 24, 4); g.strokeStyle = c.glass; g.lineWidth = 3; g.stroke(); }, text: 'the box has walls; so does a jug' },
    ];
  }

  enter(stage) {
    // Every stage starts from the same dials, then applies its own. The old code only
    // reset them at stage <= S_TAG, so the Thousand and Dials beats inherited whatever
    // width the Double beat had left: a learner who walked 0..3 met a 600 px box where
    // one who opened on beat 3 met a 300 px one. The run lists are deliberately kept
    // across the beats that ask the learner to compare (Double counts again after Tag;
    // Dials repeats after Thousand), but a stage the learner arrives at cold must not
    // inherit them, so they are cleared whenever the mode flips.
    this._width = 'normal';
    this._temp = 'room';
    this._size = 'small';
    if (this._mode !== (stage >= S_THOUSAND ? 'cloud' : 'walk')) this._runs = [], this._evens = [];
    if (stage <= S_TAG) { this._runs = []; this._evens = []; }
    if (stage === S_DOUBLE) this._width = 'double';
    this._mode = stage >= S_THOUSAND ? 'cloud' : 'walk';
    this._build();
  }

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_LENS) return true;
    if (id === 'tag') return st >= S_THOUSAND;
    if (id === 'thousand') return st < S_THOUSAND;
    if (id === 'width') return st < S_DOUBLE;
    return st < S_DIALS;
  }

  getControlValue(id) {
    if (id === 'width') return this._width;
    if (id === 'temp') return this._temp;
    if (id === 'size') return this._size;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'tag') { this._build(); this._walker.running = true; }
    else if (id === 'thousand') { this._build(); this._cloud.running = true; }
    else if (id === 'width' && WIDTHS[value]) { this._width = value; this._build(); }
    else if (id === 'temp' && TEMPS[value] != null) { this._temp = value; this._build(); }
    else if (id === 'size' && (value === 'small' || value === 'big')) { this._size = value; this._build(); }
    this.requestUiUpdate?.();
  }

  /** Busy: the walker walking, or the cloud still spreading. */
  busy() {
    return this._mode === 'walk' ? this._walker.running && !this._walker.done : this._cloud.running;
  }

  update(d) {
    if (this._mode === 'walk') {
      this._walker.update(d);
      if (this._walker.done && !this._logged) {
        this._logged = true;
        this._runs.push({ w: this._width, n: this._walker.bumps });
        if (this._runs.length > 5) this._runs.shift();
        this.celebrate(this._walker.x, this._walker.y, 14);
        this.requestUiUpdate?.();
      }
    } else {
      this._cloud.update(d);
      if (this._cloud.evenAt >= 0 && !this._logged) {
        this._logged = true;
        this._evens.push({ key: `${this._temp}, ${this._size}, ${this._width}`, s: this._cloud.evenAt });
        if (this._evens.length > 4) this._evens.shift();
        this.requestUiUpdate?.();
      }
      // DotCloud keeps its `running` flag up for ever, so busy() never went false and
      // the loop never parked on the Thousand and Dials beats. The even split is the
      // reading, so the run is called done the moment it is reached and the settled
      // cloud is what stays on screen.
      if (this._cloud.evenAt >= 0) this._cloud.running = false;
    }
  }

  draw(ctx, c, t) {
    drawHillBackdrop(ctx, c, t);
    const box = this._box();
    drawBox(ctx, c, box);
    drawNeighbours(ctx, c, box, t, Math.round((WIDTHS[this._width] / 300) * 90), this._size === 'big' ? 7 : 5);
    if (this._mode === 'walk') this._drawWalk(ctx, c);
    else this._drawCloud(ctx, c);
    if (this.stage === S_LENS) return;
    if (this._mode === 'walk') {
      const rows = this._runs.length ? this._runs.map((r, i) => ({ label: `run ${i + 1} (${r.w})`, text: `${r.n} bumps` })) : [{ label: 'bumps to cross', text: '-' }];
      // The card's title carries the mean. The run rows stay, because the slide asks
      // for three runs and the spread between them is the point; the mean is what the
      // width comparison is read off, because one run cannot carry it.
      drawReadout(ctx, c, 380, 14, 284, rows.slice(-3), `mean of ${MEAN_RUNS}: ${Math.round(this._meanBumps())} bumps`);
      pill(ctx, c, `bumps: ${this._walker.bumps}`, 40, 110, { bg: c.bad, size: 15, align: 'left' });
    } else {
      const [l, r] = this._cloud.halves();
      pill(ctx, c, `left ${l}`, 40, 110, { bg: c.s1, size: 15, align: 'left' });
      pill(ctx, c, `right ${r}`, box.x1, 110, { bg: c.s1, size: 15, align: 'right' });
      const rows = this._evens.length ? this._evens.map((e) => ({ label: e.key, text: `${e.s.toFixed(1)} s` })) : [{ label: 'time to even out', text: '-' }];
      drawReadout(ctx, c, 380, 14, 284, rows.slice(-3), `mean of ${CLOUD_RUNS}: ${this._meanEven().toFixed(1)} s`);
    }
  }

  _drawWalk(ctx, c) {
    const w = this._walker;
    if (w.path.length > 1) {
      ctx.beginPath();
      w.path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.lineTo(w.x, w.y);
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.6;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.beginPath();
    ctx.arc(w.x, w.y, this._size === 'big' ? 9 : 7, 0, Math.PI * 2);
    ctx.fillStyle = c.bad;
    ctx.fill();
  }

  _drawCloud(ctx, c) {
    const b = this._box();
    const mid = (b.x0 + b.x1) / 2;
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mid, b.y0);
    ctx.lineTo(mid, b.y1);
    ctx.stroke();
    ctx.setLineDash([]);
    this._cloud.draw(ctx, c, c.s5);
  }
}
