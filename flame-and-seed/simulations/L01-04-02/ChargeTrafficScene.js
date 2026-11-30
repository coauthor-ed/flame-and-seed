/**
 * ChargeTrafficScene - blk-l01-04-02-s02 (observe). The Lens is put on the
 * kitchen circuit from II.0: a cut-open copper wire, a glass of liquid in the
 * loop, an LED and a battery with a push. Raise the push and watch the wire;
 * look into the salt water and watch the two ways the ions go; swap in sugar
 * water and watch nothing move; then hold the LED bright with a cool wire.
 *
 * Beats (splitSteps counts 6):
 *   0 Lens    - the wire is cut open and magnified a billion times, and
 *               the moving atoms are blown up by the same factor; the electrons
 *               are blue dots; the battery is a drawing.
 *   1 Job     - the whole rig, the LED dark, and the job: keep it lit.
 *   2 Wire    - the push starts at zero and nothing carries. Raise it, and a
 *               front runs the length of the wire again and again, waking each
 *               electron as it passes; the electrons creep a measurable hair
 *               and the LED comes up.
 *   3 Water   - the glass takes over: Na+ one way, Cl- the other.
 *   4 Sugar   - the salt comes out and the LED dies; sugar water goes in and
 *               the molecules float, carrying nothing.
 *   5 Manage  - push, salt and wire together: as bright as you can get with
 *               the wire still cool. Confetti when you hold it for 3 s.
 *
 * Canvas: a wavefront running the wire and electrons shifting a hair inside it,
 * ions crossing the glass, a lamp that lights; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, mix, darken, alpha, rr, drawCard } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  L, Rig, GLASSES, GLASS_IDS, WIRE_IDS, PUSH_MAX, GOAL_S, GOAL_BRIGHT,
  drawBench, drawRig, drawReadout, drawDialPanel, crossMark, PULSE_S, PULSE_EVERY, PULSE_RUN,
} from './ChargeKit.js';

const TOP_X = 552, TOP_Y = 30, SUB_Y = 88;   // the message band, clear of the electrode strips
const S_LENS = 0, S_JOB = 1, S_WIRE = 2, S_WATER = 3, S_SUGAR = 4, S_MANAGE = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_JOB, dwellMs: null }],
  [{ idx: S_WIRE, dwellMs: null }],
  [{ idx: S_WATER, dwellMs: null }],
  [{ idx: S_SUGAR, dwellMs: null }],
  [{ idx: S_MANAGE, dwellMs: null }],
];

export class ChargeTrafficScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() (the only timed thing is the held-light test)
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A kitchen circuit with the wire cut open. With the battery push at zero nothing carries. Raise it and a ' +
    'wavefront runs the whole length of the copper again and again, for as long as the battery is connected, ' +
    'waking each blue electron as it passes so the push is handed from one to the next. The electrons themselves ' +
    'only creep: each leaves a small mark on the wire where it was, and you can watch the gap between the mark and ' +
    'the electron grow by a hair over many seconds. What travels is the push, not the electrons. In salt water the ' +
    'moving things are ions: ' +
    'sodium ions drift one way, chlorine ions the other, and there the ions really do travel. Distilled water, ' +
    'sugar water and oil stay dark however hard the battery pushes, because they have no charge that can move; ' +
    'nimbu pani glows faintly and more salt makes the LED brighter. A thin wire carrying a big current glows red.';

  // The selects carry an explicit value as well as getControlValue(): a player that
  // renders the bar from the declaration alone would otherwise show the first
  // option (distilled water, a thin wire) while the rig is on salt water.
  static CONTROLS = [
    { type: 'slider', id: 'push', label: 'Battery push', min: 0, max: PUSH_MAX, step: 0.25, value: 0, suffix: ' V' },
    { type: 'select', id: 'glass', label: 'In the glass:', value: 'salt', options: GLASS_IDS.map((g) => ({ value: g, label: GLASSES[g].name })) },
    { type: 'button', id: 'salt', label: 'Add a spoon of salt' },
    { type: 'select', id: 'wire', label: 'Wire:', value: 'normal', options: WIRE_IDS.map((w) => ({ value: w, label: w })) },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new Rig();
    this._hold = 0;
    this._won = false;
    this._wonAt = -1;
    this._touched = false;
    this._lastChange = -9;
    this._pushAt = -1;    // when the last front left
    this._runUntil = -1;  // when the battery stops sending it, and the scene rests
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { rr(g, x - 18, y - 7, 36, 14, 7); g.fillStyle = mix(c.s8, c.s2, 0.45); g.fill(); },
        text: 'the wire is cut open', sub: 'and magnified a billion times' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x - 6, y, 8, 0, Math.PI * 2); g.fillStyle = c.s5; g.fill();
                             g.beginPath(); g.arc(x + 7, y, 8, 0, Math.PI * 2); g.fillStyle = c.s3; g.fill(); },
        text: 'the moving atoms too', sub: 'the same billion times' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill(); },
        text: 'electrons: blue dots' },
      { icon: (g, x, y) => { rr(g, x - 12, y - 12, 24, 24, 5); g.fillStyle = mix(c.bgSurface, c.raised, 0.5); g.fill(); },
        text: 'the battery is a drawing' },
    ];
  }

  enter(stage) {
    // Each beat sets the rig up so it can be reached directly from a fresh mount.
    if (stage === S_LENS || stage === S_JOB) this._rig = new Rig(0, 'salt', 2, 'normal');
    else if (stage === S_WIRE) this._rig = new Rig(0, 'salt', 2, 'normal');
    else if (stage === S_WATER) this._rig = new Rig(1.5, 'salt', 3, 'normal');
    else if (stage === S_SUGAR) this._rig = new Rig(1.5, 'sugar', 0, 'normal');
    else this._rig = new Rig(1.5, 'salt', 2, 'normal');
    this._hold = 0;
    this._won = false;
    this._wonAt = -1;
    this._lastChange = -9;
    this._pushAt = -1;
    this._runUntil = -1;
  }

  isControlHidden(id) {
    if (id === 'push') return this.stage < S_WIRE;
    if (id === 'glass') return this.stage < S_WATER;
    if (id === 'salt') return this.stage < S_WATER;
    if (id === 'wire') return this.stage < S_MANAGE;
    return false;
  }

  getControlValue(id) {
    if (id === 'push') return this._rig.push;
    if (id === 'glass') return this._rig.liquid;
    if (id === 'wire') return this._rig.wire;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'push') { this._rig.set(Number(value), null, null, null); this._sendPush(); }
    else if (id === 'glass') this._rig.set(null, value, null, null);
    else if (id === 'salt') this._rig.addSalt(1);
    else if (id === 'wire') this._rig.set(null, null, null, value);
    this._moved();
  }

  _moved() {
    this._touched = true;
    this._hold = 0;
    this._lastChange = this.clock;
    this.requestUiUpdate?.();
  }

  /** Send the push down the wire. Everything that changes the push does, and
   *  each one buys a short run of fronts rather than a single sweep - one
   *  sweep is a thing you miss. */
  _sendPush() {
    this._pushAt = this.clock;
    this._runUntil = this.clock + PULSE_EVERY * PULSE_RUN;
    this.requestUiUpdate?.();
  }

  /** True on the frame a front is running along the wire. */
  get _pushing() {
    if (!(this._rig.I > 0.001) || this._pushAt < 0) return false;
    const p = (((this.clock - this._pushAt) % PULSE_EVERY) + PULSE_EVERY) % PULSE_EVERY;
    return p < PULSE_S;
  }

  pointerUp(p) {
    if (this.stage < S_WATER) return;
    // A tap on the wire sends the push down it again, so the front can be
    // watched as many times as it takes to see it.
    if (p.x > L.chX0 - 10 && p.x < L.chX1 + 10 && p.y > L.chY0 - 22 && p.y < L.chY1 + 12) {
      if (this._rig.I > 0.001) { this._sendPush(); this._moved(); }
      return;
    }
    const k = L.panel;
    if (p.x > k.x - 26 && p.x < k.x + 92 && p.y > k.y + 6 && p.y < k.y + k.h) {
      this._rig.addSalt(1);
      this._moved();
      return;
    }
    if (p.x > k.x + 96 && p.x < k.x + k.w + 8 && p.y > k.y + 6 && p.y < k.y + k.h) {
      this._rig.cycleWire();
      this._moved();
    }
  }

  update(d) {
    if (this.stage !== S_MANAGE) return;
    const good = this._touched && this._rig.bright >= GOAL_BRIGHT && this._rig.heatKind === 'cool';
    if (good && !this._won) {
      this._hold += d;
      if (this._hold >= GOAL_S) {
        this._won = true;
        this._wonAt = this.clock;
        this.celebrate(L.led.x, L.led.y - 30, 32);
      }
    } else if (!good) {
      this._hold = 0;
    }
  }

  // While the circuit is closed the wire keeps pulsing, so the scene keeps
  // running. That is the one thing in this folder that does not come to rest,
  // and it is the point: a connected battery does not push once and stop.
  busy() { return (this._hold > 0 && !this._won) || this.clock < this._runUntil; }

  draw(ctx, c, t) {
    drawBench(ctx, c);
    const r = this._rig;
    const st = this.stage;
    const age = st === S_LENS ? 9 : this.age;

    if (st === S_MANAGE) {
      drawRig(ctx, c, r, t, { badges: true, age: this.age, pulseAt: this._pushAt });
      drawReadout(ctx, c, r, t, { popAt: this._won ? 0.4 : 0 });
      drawDialPanel(ctx, c, r, t);
    } else {
      drawRig(ctx, c, r, t, {
        channelLabel: st === S_WIRE, age, pulseAt: this._pushAt,
        batteryGlow: st === S_WIRE && r.push <= 0,
      });
    }
    if (st === S_LENS) return;

    // Kabir watches from behind the counter, and his face says what he thinks.
    const moods = { [S_JOB]: 'think', [S_WIRE]: 'proud', [S_WATER]: 'think', [S_SUGAR]: 'oops', [S_MANAGE]: 'think' };
    if (moods[st]) drawKabir(ctx, c, 186, 446, 0.82, moods[st], t);

    // The state chip, top left, on every beat that has a rig.
    pill(ctx, c, r.stateChip, 16, 30, { bg: c.s4, size: 15, align: 'left' });

    if (st === S_JOB) {
      const q = popAt(age, 0.3);
      if (q) pill(ctx, c, 'your job: keep the LED lit', TOP_X, TOP_Y, { bg: c.accent, size: 15, ...q });
      else this._hint(ctx, c, t, 'raise the push', TOP_X, TOP_Y);
    }
    if (st === S_WIRE) {
      // Point at the wire, then at the lamp.
      leader(ctx, 470, 52, L.chX1 - 70, L.chY0 + 8, alpha(c.accent, 0.9));
      if (r.I <= 0.001) this._hint(ctx, c, t, 'raise the push', TOP_X, TOP_Y);
      else {
        // steady wording, so the chips do not flicker with the pulse
        // labels for what is drawn; the argument belongs to the slide
        pill(ctx, c, 'the push', TOP_X, TOP_Y, { bg: c.accent, size: 15 });
        pill(ctx, c, 'the wandering, and the shift', TOP_X, SUB_Y, { bg: c.s1, size: 14 });
      }
    }
    if (st === S_WATER) {
      // Highlight the glass, and say which way each ion goes.
      ctx.save();
      ctx.globalAlpha = 0.14 + 0.07 * Math.sin(t * 3);
      rr(ctx, L.glass.x - 10, L.glass.y - 10, L.glass.w + 20, L.glass.h + 20, 14);
      ctx.fillStyle = c.accent;
      ctx.fill();
      ctx.restore();
      pill(ctx, c, '\u2190 Na+', 430, TOP_Y, { bg: c.warning, size: 15 });
      pill(ctx, c, 'Cl- \u2192', 556, TOP_Y, { bg: c.s6, size: 15 });
      const q = popAt(age, 0.5);
      if (q) pill(ctx, c, 'two ways, one current', TOP_X, SUB_Y, { bg: c.accent, size: 15, ...q });
    }
    if (st === S_SUGAR) {
      const q = popAt(age, 0.3);
      if (q) {
        ctx.save();
        ctx.translate(L.led.x, L.led.y);
        ctx.scale(q.scale, q.scale);
        ctx.translate(-L.led.x, -L.led.y);
        crossMark(ctx, c, L.led.x + 4, L.led.y - 2, 26);
        ctx.restore();
      }
      pill(ctx, c, 'sugar water: no charge', TOP_X, TOP_Y, { bg: c.labelMuted, size: 15 });
      const q2 = popAt(age, 0.6);
      if (q2) pill(ctx, c, 'molecules carry nothing', TOP_X, SUB_Y, { bg: c.labelMuted, size: 15, ...q2 });
    }
    if (st === S_MANAGE) this._drawManage(ctx, c, t, age);
  }

  _hint(ctx, c, t, text, x, y) {
    pill(ctx, c, text, x, y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  _drawManage(ctx, c, t, age) {
    const r = this._rig;
    const good = r.bright >= GOAL_BRIGHT && r.heatKind === 'cool';
    // The held-light meter: a row of pips, no live number on screen.
    const x0 = 494, y0 = 80;
    drawCard(ctx, c, 480, 60, 192, 78);
    pill(ctx, c, 'bright, wire cool', 576, 122, { bg: c.labelMuted, size: 14 });
    for (let i = 0; i < 6; i++) {
      const on = this._won || (good && this._hold > (i / 6) * GOAL_S);
      rr(ctx, x0 + i * 26, y0, 18, 18, 6);
      ctx.fillStyle = darken(c.bgSurface, 0.25);
      ctx.fill();
      rr(ctx, x0 + i * 26, y0 - 2, 18, 18, 6);
      ctx.fillStyle = on ? (good ? c.good : c.labelMuted) : mix(c.raised, c.label, 0.3);
      ctx.fill();
    }
    leader(ctx, 576, 108, L.led.x + 22, L.led.y - 28, alpha(c.labelMuted, 0.7));
    if (this._won) {
      const q = popAt(this.clock - this._wonAt, 0);
      if (q) pill(ctx, c, '3 s bright, wire cool', TOP_X, TOP_Y, { bg: c.good, size: 16, ...q });
    } else if (r.heatKind === 'red') {
      const q = popAt(age, 0.3);
      if (q) pill(ctx, c, 'wire red: go thicker', TOP_X, TOP_Y, { bg: c.s6, size: 15, ...q });
    } else if (!good && r.bright < GOAL_BRIGHT) {
      const q = popAt(age, 0.3);
      if (q) pill(ctx, c, r.carriers === 0 ? 'no carriers: no current' : 'more carriers, more light', TOP_X, TOP_Y, { bg: c.accent, size: 15, ...q });
    }
  }
}
