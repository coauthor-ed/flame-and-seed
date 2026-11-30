/**
 * ChargeTrafficScene-labelled - blk-l01-04-02-s03 (explain). The same three
 * carriers under the Lens, one paragraph at a time: the copper lattice with its
 * free electrons, the two ways the ions cross the salt water, the sugar
 * molecules that carry nothing, and what the battery's push is called. The
 * three carriers fill a record along the bottom as the beats go by.
 *
 * Beats (splitSteps counts 6; the scene mounts from beat 1, see BEAT_STEP_MAP):
 *   0 Stadium - a GIF, no scene: a cheer goes round a crowd without anyone
 *               walking. This is the concrete version of what the next beat
 *               says about a wire.
 *   1 Wire    - copper atoms in rows; one outer electron each is free. A front
 *               runs the whole wire, waking each electron as it passes; the
 *               electrons creep a measurable hair, leaving a mark behind them,
 *               and two tallies count the charge that got past. Two speeds,
 *               wildly different.
 *   0 Wire    - copper atoms in rows; one outer electron each is free. A front
 *               runs the whole wire, waking each electron as it passes; the
 *               electrons creep a measurable hair, leaving a mark behind them.
 *               Two speeds, wildly different.
 *   2 Salt    - sodium ions one way, chlorine ions the other; both carry the
 *               current. Two plates, one + and one -.
 *   3 Sugar   - whole molecules, no charge, floating about.
 *   4 Voltage - the push has a name; more of it, more current, brighter lamp.
 *   5 Nails   - the three carriers side by side, live: change the glass and the
 *               lamp answers.
 *
 * Canvas: a magnified window with a wavefront crossing the lattice and the
 * electrons barely shifting inside it, crossing ions and floating molecules;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix, darken, alpha, rr, drawCard, font } from '../shared/StoryKit.js';
import {
  Rig, GLASSES, GLASS_IDS, PUSH_MAX,
  drawBench, drawCell, drawLed, drawIon, drawMolecule, drawElectron, chargeMark,
  drawLattice, drawPlate, noChargeMark, drawKnob, drawWindow, drawConduction, PULSE_S, PULSE_EVERY, PULSE_RUN,
} from './ChargeKit.js';

const S_WIRE = 0, S_SALT = 1, S_SUGAR = 2, S_PUSH = 3, S_NAILS = 4;
// Six beats, but the scene only mounts from beat 1: beat 0 is the stadium GIF
// (image + mediaStep 0 / simulationStep 1 on the block), so the first entry is
// never reached. It maps to the wire anyway, so a mount that did happen there
// would still show something sensible.
const BEAT_STEP_MAP = [
  [{ idx: S_WIRE, dwellMs: null }],
  [{ idx: S_WIRE, dwellMs: null }],
  [{ idx: S_SALT, dwellMs: null }],
  [{ idx: S_SUGAR, dwellMs: null }],
  [{ idx: S_PUSH, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const WIN = { x: 44, y: 84, w: 592, h: 266 };
const IB = WIN.y + WIN.h - 26;   // the baseline for chips along the window's floor
const IM = WIN.y + WIN.h - 56;   // one line above that
const RECORD = [
  { x: 44, key: 'wire', title: 'the wire', value: 'electrons' },
  { x: 247, key: 'salt', title: 'salt water', value: 'ions' },
  { x: 450, key: 'sugar', title: 'sugar water', value: 'neither' },
];
const REVEALED = [S_WIRE, S_SALT, S_SUGAR];

export class ChargeTrafficSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() (nothing on this board times out)
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The carriers under the Lens. In the copper wire the atoms sit still in rows and one outer electron each is ' +
    'free. A wavefront runs the whole length of the wire repeatedly, the way a cheer travels round a stadium, ' +
    'waking each electron as it reaches it and handing the push on; the electrons themselves only creep, each one ' +
    'leaving a small mark on the wire where it started, and that creeping gap is the current. In salt water there are no ' +
    'free electrons: charged atoms called ions carry it, sodium one way and chlorine the other, and there the ions ' +
    'really do travel. Sugar dissolves into whole molecules with no charge, so it carries nothing. The battery ' +
    'push is voltage: more of it gives more current and a brighter lamp, until the carriers in the liquid run ' +
    'out.';

  static CONTROLS = [
    { type: 'slider', id: 'push', label: 'Battery push', min: 0, max: PUSH_MAX, step: 0.25, value: 1, suffix: ' V' },
    { type: 'select', id: 'glass', label: 'In the glass:', value: 'salt', options: GLASS_IDS.map((g) => ({ value: g, label: GLASSES[g].name })) },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new Rig(1, 'salt', 4, 'thin');
    this._pushAt = -1;    // when the last front left
    this._runUntil = -1;  // when the battery stops sending it, and the scene rests
  }

  enter(stage) {
    // The voltage beat needs a thin wire: then the push, not the carriers, is
    // what limits the current, so raising it visibly raises the light.
    if (stage === S_WIRE) this._rig = new Rig(1, 'salt', 4, 'normal');
    else if (stage === S_SALT) this._rig = new Rig(1.5, 'salt', 4, 'normal');
    else if (stage === S_SUGAR) this._rig = new Rig(1.5, 'sugar', 0, 'normal');
    else if (stage === S_PUSH) this._rig = new Rig(1, 'salt', 4, 'thin');
    else this._rig = new Rig(1.5, 'salt', 4, 'normal');
    // The wire beat opens with the push arriving, so the front is something
    // the learner watches happen rather than something they find already over.
    this._pushAt = stage === S_WIRE ? this.clock : -1;
    this._runUntil = stage === S_WIRE ? this.clock + PULSE_EVERY * PULSE_RUN : -1;
  }

  isControlHidden(id) {
    if (id === 'push') return this.stage === S_NAILS;
    if (id === 'glass') return !(this.stage === S_SALT || this.stage === S_SUGAR || this.stage === S_NAILS);
    return false;
  }

  getControlValue(id) {
    if (id === 'push') return this._rig.push;
    if (id === 'glass') return this._rig.liquid;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'push') { this._rig.set(Number(value), null, null, null); this._sendPush(); }
    else if (id === 'glass') this._rig.set(null, value, null, null);
    this.requestUiUpdate?.();
  }

  // While the circuit is closed the wire keeps pulsing, so the scene keeps
  // running. A connected battery does not push once and stop.
  busy() { return this.clock < this._runUntil; }

  get _pushing() {
    if (!((this._rig?.I ?? 0) > 0.001) || this._pushAt < 0) return false;
    const p = (((this.clock - this._pushAt) % PULSE_EVERY) + PULSE_EVERY) % PULSE_EVERY;
    return p < PULSE_S;
  }

  /** A tap anywhere on the magnified window sends the push down the wire
   *  again, so the front can be watched as many times as it takes. */
  pointerUp(p) {
    if (this.stage !== S_WIRE) return;
    if (p.x > WIN.x && p.x < WIN.x + WIN.w && p.y > WIN.y && p.y < WIN.y + WIN.h) this._sendPush();
  }

  /** Each change of the push buys a short run of fronts rather than one sweep. */
  _sendPush() {
    this._pushAt = this.clock;
    this._runUntil = this.clock + PULSE_EVERY * PULSE_RUN;
    this.requestUiUpdate?.();
  }

  draw(ctx, c, t) {
    drawBench(ctx, c);
    const r = this._rig;
    const st = this.stage;
    const age = this.age;
    const title = ['the wire, magnified', 'the salt water', 'the sugar water', 'the battery push', 'the three carriers'][st];

    drawWindow(ctx, c, WIN.x, WIN.y, WIN.w, WIN.h);
    pill(ctx, c, title, WIN.x + 20, WIN.y + 16, { bg: c.warning, size: 14, align: 'left' });

    ctx.save();
    rr(ctx, WIN.x + 6, WIN.y + 28, WIN.w - 12, WIN.h - 34, 10);
    ctx.clip();
    if (st === S_WIRE) this._drawWire(ctx, c, r, t, age);
    if (st === S_SALT) this._drawSalt(ctx, c, r, t, age);
    if (st === S_SUGAR) this._drawSugar(ctx, c, r, t, age);
    if (st === S_PUSH) this._drawPush(ctx, c, r, t, age);
    if (st === S_NAILS) this._drawNails(ctx, c, r, t, age);
    ctx.restore();

    this._drawRecord(ctx, c, t);
  }

  // Beat 0: the lattice, the few electrons that are free of it, and the two
  // speeds. What runs the length of the wire is the push, not the electrons.
  _drawWire(ctx, c, r, t, age) {
    drawLattice(ctx, c, WIN.x + 40, WIN.y + 44, WIN.w - 80, 100, 20, t, { faces: true });
    const x0 = WIN.x + 44, x1 = WIN.x + WIN.w - 44;
    const rows = [WIN.y + 76, WIN.y + 114];
    const past = drawConduction(ctx, c, {
      x0, x1, rows, rig: r, t, age, n: 6, r: 8, drift: 3.4, pulseAt: this._pushAt,
      band: [x0, WIN.y + 56, x1, WIN.y + 136],
    });
    const q = popAt(age, 0.4);
    if (q) pill(ctx, c, 'copper: sits still', 178, IB, { bg: c.labelMuted, size: 15, ...q });
    if (r.I <= 0.001) {
        pill(ctx, c, 'raise the push', 340, IM, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    // labels for what is drawn, not the argument - that is the slide's job
    if (q) pill(ctx, c, 'the push', 512, IB, { bg: c.accent, size: 15, ...q });
    pill(ctx, c, 'charge gone past', 344, IM, { bg: c.warning, size: 15 });
    this._drawTally(ctx, c, past);
  }

  /**
   * The counting gate. A current is how much charge goes past one point each
   * second, so the wire carries a marked point and two tallies under it: what
   * the wandering has delivered, and what the shift has delivered. The first
   * jitters about nothing, because a wanderer going one way is matched by one
   * going the other. The second climbs. The scene only draws and counts - the
   * slide is where the argument lives.
   */
  _drawTally(ctx, c, past) {
    const y0 = WIN.y + WIN.h - 104, y1 = y0 + 22;
    const mid = WIN.x + 300, step = 13, cap = 16;
    // the marked point on the wire that the charge is counted going past
    ctx.beginPath();
    ctx.moveTo(mid, WIN.y + 62);
    ctx.lineTo(mid, y0 - 6);
    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = alpha(c.labelMuted, 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    for (const [n, col, yv, name] of [[past.ghostPast, c.labelMuted, y0, 'no push'],
      [past.realPast, c.s1, y1, 'with the push']]) {
      pill(ctx, c, name, WIN.x + 46, yv, { bg: col, size: 13, align: 'left' });
      const dir = n < 0 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(mid, yv - 5);
      ctx.lineTo(mid, yv + 5);
      ctx.strokeStyle = alpha(c.stroke, 0.9);
      ctx.lineWidth = 2;
      ctx.stroke();
      for (let i = 0; i < cap; i++) {
        if (i >= Math.abs(n)) break;
        ctx.beginPath();
        ctx.arc(mid + (i + 1) * step * dir, yv, 5, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
      }
    }

  }

  // Beat 1: the ions, and the two directions they take.
  _drawSalt(ctx, c, r, t, age) {
    drawPlate(ctx, c, WIN.x + 24, WIN.y + 96, 30, 150, '+', c.waste);
    drawPlate(ctx, c, WIN.x + WIN.w - 54, WIN.y + 96, 30, 150, '-', c.waste);
    const x0 = WIN.x + 76, span = WIN.w - 152;
    // Deliberately a crawl. These really are the things doing the travelling -
    // the opposite of the wire, where the front travels and the charge stays -
    // so they must not be drawn at anything like the front's speed, or the one
    // difference the two beats are there to show disappears.
    const spd = r.I <= 0.001 ? 0 : 9 + 34 * r.I;
    for (let i = 0; i < 3; i++) {
      const base = x0 + i * (span / 2.4);
      const y = WIN.y + 116 + i * 56;
      const na = x0 + (((base - x0 + t * spd) % span) + span) % span;
      const cl = x0 + (((base - x0 - t * spd) % span) + span) % span;
      drawIon(ctx, c, 'Na', '+', na, y, 20, t, { badge: true });
      drawIon(ctx, c, 'Cl', '-', cl, y, 20, t, { badge: true });
    }
    const q = popAt(age, 0.35);
    if (q) pill(ctx, c, 'Na+ one way', 210, IB, { bg: c.warning, size: 15, ...q });
    if (q) pill(ctx, c, 'Cl- the other', 460, IB, { bg: c.s6, size: 15, ...q });
    if (r.I > 0.001) pill(ctx, c, 'the ions themselves', 335, IM, { bg: c.accent, size: 15 });
    else pill(ctx, c, 'raise the push', 335, IM, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  // Beat 2: whole molecules, nothing charged.
  _drawSugar(ctx, c, r, t, age) {
    const slots = [[0.2, 0.3], [0.5, 0.2], [0.78, 0.4], [0.34, 0.7], [0.64, 0.75]];
    for (let i = 0; i < 5; i++) {
      const x = WIN.x + 70 + slots[i][0] * (WIN.w - 150) + 6 * Math.sin(t * 0.7 + i * 1.3);
      const y = WIN.y + 62 + slots[i][1] * 150;
      drawMolecule(ctx, c, x, y, 30, t, { ph: i * 1.7 });
      noChargeMark(ctx, c, x + 34, y - 26, 13);
    }
    const q = popAt(age, 0.35);
    if (q) pill(ctx, c, 'whole molecules', 210, IB, { bg: c.labelMuted, size: 15, ...q });
    if (q) pill(ctx, c, 'no charge to carry', 460, IB, { bg: c.s6, size: 15, ...q });
    pill(ctx, c, 'the lamp stays dark', 335, IM, { bg: c.labelMuted, size: 15 });
  }

  // Beat 3: the push has a name, and more of it gives more current.
  _drawPush(ctx, c, r, t, age) {
    const kx = 160, ky = WIN.y + 112;
    drawKnob(ctx, c, kx, ky, 48, r.push / PUSH_MAX, t, { glow: r.push <= 0 });
    pill(ctx, c, 'voltage', kx, WIN.y + 184, { bg: c.warning, size: 15 });
    if (r.push <= 0) {
      pill(ctx, c, 'raise the push', kx, WIN.y + 228, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      pill(ctx, c, `lamp: ${r.brightWord}`, kx, WIN.y + 228, { bg: r.lit ? c.good : c.s6, size: 15 });
    }
    pill(ctx, c, 'more push, more light', 500, WIN.y + 46, { bg: c.accent, size: 15 });
    // Three static readings, one per push step, with the live one picked out.
    [1, 2, 3].forEach((v, i) => {
      const probe = new Rig(v, 'salt', 4, 'thin');
      const bx = 330 + i * 90, by = WIN.y + 202;
      const hgt = 20 + probe.bright * 110;
      rr(ctx, bx, by - hgt, 52, hgt, 7);
      ctx.fillStyle = darken(c.raised, 0.25);
      ctx.fill();
      rr(ctx, bx, by - hgt, 52, hgt, 7);
      ctx.fillStyle = v === r.push ? mix(c.raised, c.warning, 0.8) : mix(c.raised, c.labelMuted, 0.3);
      ctx.fill();
      pill(ctx, c, `push ${v}`, bx + 26, WIN.y + 222, { bg: v === r.push ? c.warning : c.labelMuted, size: 14 });
    });
  }

  // Beat 4: all three carriers, live, with the glass as a dial.
  _drawNails(ctx, c, r, t, age) {
    const gx = WIN.x + 44, gy = WIN.y + 86, gw = 190, gh = 130;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.scale(gw / 200, gh / 120);
    drawCell(ctx, c, r, t, { box: { x: 0, y: 0, w: 200, h: 120 }, badges: false, density: 0.55 });
    ctx.restore();
    pill(ctx, c, r.glass.name, gx + gw / 2, WIN.y + 42, { bg: c.s4, size: 14 });
    pill(ctx, c, `carriers: ${r.carrierWord}`, gx + gw / 2, WIN.y + 68, { bg: c.labelMuted, size: 14 });
    // The same circuit's lamp, answering whatever is in the glass.
    drawLed(ctx, c, gx + 18, WIN.y + 238, 16, r.bright, t);
    pill(ctx, c, `lamp: ${r.brightWord}`, gx + 152, WIN.y + 238, { bg: r.lit ? c.good : c.s6, size: 14 });
    // Three carrier cards.
    const items = [
      { y: 66, tag: 'wire', val: 'electrons', col: c.s1, icon: (g2, x, y2) => drawElectron(g2, c, x, y2, 9) },
      { y: 132, tag: 'salt water', val: 'ions', col: c.s5, icon: (g2, x, y2) => { drawIon(g2, c, 'Na', '+', x, y2, 13, t, { badge: false }); chargeMark(g2, c, '+', x + 17, y2 - 13, 8); } },
      { y: 198, tag: 'sugar water', val: 'neither', col: c.labelMuted, icon: (g2, x, y2) => { drawMolecule(g2, c, x, y2, 20, t, {}); noChargeMark(g2, c, x + 24, y2 - 18, 10); } },
    ];
    for (const it of items) {
      const cx2 = WIN.x + 300, cy2 = WIN.y + it.y;
      rr(ctx, cx2, cy2 - 22, 250, 44, 9);
      ctx.fillStyle = darken(c.bgSurface, 0.25);
      ctx.fill();
      rr(ctx, cx2, cy2 - 24, 250, 44, 9);
      ctx.fillStyle = mix(c.bgSurface, c.raised, 0.55);
      ctx.fill();
      it.icon(ctx, cx2 + 26, cy2 - 2);
      pill(ctx, c, it.tag, cx2 + 56, cy2 - 12, { bg: it.col, size: 14, align: 'left' });
      pill(ctx, c, it.val, cx2 + 56, cy2 + 12, { bg: mix(c.bgSurface, c.labelMuted, 0.78), size: 14, align: 'left' });
    }
    pill(ctx, c, 'current = moving charge', WIN.x + 425, IB, { bg: c.accent, size: 15 });
  }

  // The record: what each liquid carries, filled in as the beats go by.
  _drawRecord(ctx, c, t) {
    RECORD.forEach((rec, i) => {
      const done = this.stage >= REVEALED[i] || this.stage === S_NAILS;
      drawCard(ctx, c, rec.x, 360, 186, 82);
      ctx.beginPath();
      ctx.arc(rec.x + 30, 401, 16, 0, Math.PI * 2);
      ctx.fillStyle = done ? c.s4 : mix(c.raised, c.labelMuted, 0.6);
      ctx.fill();
      ctx.font = font(c, 800, 20, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.label;
      ctx.fillText(String(i + 1), rec.x + 30, 402);
      pill(ctx, c, rec.title, rec.x + 58, 384, { bg: c.labelMuted, size: 14, align: 'left' });
      pill(ctx, c, done ? rec.value : '?', rec.x + 58, 418, { bg: done ? c.s3 : mix(c.raised, c.labelMuted, 0.78), size: 15, align: 'left' });
    });
  }
}
