/**
 * KinkPackerScene-labelled - blk-l04-03-03-s04 (explain). The same fat as the
 * observe scene, now named. Two combs side by side: straight tails lying like
 * pencils in a box, and kinked tails that cannot lie flat. Each of the slide's
 * six paragraphs gets a beat, and the part it names is the part that is lit up
 * while it is on screen.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Pencils  - straight tails lie side by side, every tail touches its
 *                neighbours along its whole length, the pulls add up, and the
 *                box locks solid at room temperature. Ghee.
 *   1 The kink - a cis double bond locks a 30 degree bend; the bent tails hold
 *                their neighbours apart, so fewer atoms touch and the pulls are
 *                weaker, so the fat melts lower. One kink is not enough (40 C,
 *                still solid on a 25 C table), two of the three is (18 C, it
 *                pours). Mustard oil is the fat with nearly every tail bent.
 *   2 Hydrogen - saturated means full up with hydrogen; unsaturated means some
 *                carbons gave a hydrogen up to double-bond a neighbour.
 *   3 The packet - the words mean exactly this: saturated is straight and
 *                solid, ghee and butter; unsaturated is kinked and liquid,
 *                most plant oils.
 *   4 The rule  - straight tails pack close, so the fat sets; kinked tails
 *                cannot pack, so it melts lower; how many are kinked, and not
 *                whether, decides whether the fat is a solid or a pour. The
 *                second chip follows the picture, and at one kink reads
 *                "sets too".
 *   5 The Crowd - II.4 said state follows stickiness; here one bond in a tail
 *                eighteen carbons long sets it.
 *
 * Canvas: two combs pack and refuse to pack, and the pull lines blink on as
 * each paragraph names them. Labels are chips only. The model, the fat and the
 * props live in L04-03-03/KinkKit.js.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, mix, alpha, darken, lighten, font, ellipse, drawCard, leader } from '../shared/StoryKit.js';
import {
  Comb, drawBench, drawFatSurface, drawGheeTin, drawOilBottle,
  ROOM_C, DEG, MIDDOT, ARROW, CHAIN, TAIL_LEN, MP, COL_P,
} from './KinkKit.js';
import { drawReadout } from '../shared/CrowdKit.js';

const S_PENCILS = 0, S_KINK = 1, S_HYDROGEN = 2, S_PACKET = 3, S_RULE = 4, S_CROWD = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_PENCILS, dwellMs: null }],
  [{ idx: S_KINK, dwellMs: null }],
  [{ idx: S_HYDROGEN, dwellMs: null }],
  [{ idx: S_PACKET, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
  [{ idx: S_CROWD, dwellMs: null }],
];

// Two combs, one per panel, each six fat molecules in a single row.
const SCALE = 0.9;
const MOL_N = 6;
const MOL_DX = COL_P * SCALE;
const COMB_DX = MOL_DX * (MOL_N - 1);
/** Room for a bent tail to flare sideways at either end of the row. */
const FLARE = TAIL_LEN * 0.25;
const PANEL = [
  { x: 24, y: 112, w: 302, h: 150, col: 's2', side: 'left' },
  { x: 354, y: 112, w: 302, h: 150, col: 's8', side: 'right' },
];
/** The hydrogen tally of beat 2. */
const H_TALLY = { x: 168, y: 380, w: 344, h: 74 };
/** The packet card of beat 3. */
const PACKET = { x: 168, y: 386, w: 344, h: 96 };
/** The two takeaway chips on beat 4. */
const RULE = [{ x: 210, y: 404 }, { x: 470, y: 404 }];
/** The Crowd of II.4 on beat 5, and the long tail it is standing next to. */
const CROWD = { x0: 172, y0: 402, x1: 348, y1: 470 };
const TAIL_CHAIN = { x: 380, y: 438 };
/** The bench, and where the two props stand at its two ends. */
const PROPS = [{ x: 72, y: 498 }, { x: 612, y: 498 }];
/** The record card, spanning the full width above the props. */
const RECORD = { x: 24, y: 300, w: 632, h: 68 };
/** How long a comb takes to set or come loose, and the cool run's length. */
const PACK_S = 1.5;
const COOL_S = 5.4;
const HOT_C = 90;

export class KinkPackerSceneLabelled extends StoryScene {
  static CONTINUOUS = true;    // two combs of fat: the settling IS the model
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two combs of fat side by side, six fat molecules in each, every fat a small head with three tails. On the left the ' +
    'tails are straight and lie side by side like pencils in a box: every tail touches its neighbours along its whole ' +
    'length, faint dispersion pulls appear between the touching tails, and the box locks solid at room temperature, ' +
    'which is ghee. On the right the tails carry a cis double bond, which holds its two carbons on one side and bends ' +
    'the chain about thirty degrees, a corner it can never straighten out of. A bent tail holds its neighbours apart, so ' +
    'fewer atoms touch and the pulls are weaker, and the fat melts lower. The kinks control sets how many of the three ' +
    'tails are bent: one melts at 40 degrees and is still solid at 25, two melt at 18 and pour, three melt at minus 17. ' +
    'A straight tail is saturated, full up with hydrogen; a kinked one is unsaturated, having given up two hydrogens to ' +
    'double-bond a neighbour. Saturated fat is straight and solid, ghee and butter; unsaturated fat is kinked and ' +
    'liquid, most plant oils. How many tails are kinked, and not whether, is what decides whether a fat sets or pours.';

  static CONTROLS = [
    { type: 'button', id: 'pack', label: 'Pack them again' },
    { type: 'select', id: 'kinks', label: 'Kinks in the oil:', value: 3, options: [
      { value: 1, label: '1 kink' },
      { value: 2, label: '2 kinks' },
      { value: 3, label: '3 kinks (mustard oil)' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this._oilKinks = 3;
    this._combs = PANEL.map((p, i) => {
      const comb = new Comb({
        n: MOL_N,
        x0: p.x + (p.w - COMB_DX) / 2 + FLARE,
        x1: p.x + p.w - FLARE,
        y: p.y + p.h - 44,
        kinks: i === 0 ? 0 : this._oilKinks,
        seed: 5 + i * 3,
      });
      return { p, i, comb, molten: true, lock: 0 };
    });
    this._t = 0;
    this._cool = -1;
    this._cheered = false;
  }

  // -- beats ---------------------------------------------------------------------

  enter() {
    this._t = 0;
    this._cheered = false;
    for (const q of this._combs) {
      q.molten = true;
      q.lock = 0;
      q.comb.setKinks(q.i === 0 ? 0 : this._oilKinks);
    }
    // The cooling plays on arrival, on every beat. It is the same run each
    // time, and it is the only thing in the slide that shows the two combs
    // parting company: the straight one locks as the mercury drops past 72 C,
    // the kinked one does not lock at all by 25 C.
    this._cool = 0;
  }

  // -- controls ------------------------------------------------------------------

  isControlHidden() { return false; }

  isControlDisabled() { return this._cooling; }

  getControlValue(id) { return id === 'kinks' ? this._oilKinks : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'pack') {
      this._restart();
    } else if (id === 'kinks') {
      this._oilKinks = Number(value);
      this._combs[1].comb.setKinks(this._oilKinks);
      this._restart();
    }
    this.requestUiUpdate?.();
  }

  get _cooling() { return this._cool >= 0 && this._cool < 1; }

  /** Back to 90 C, and run the cooling again. */
  _restart() {
    for (const q of this._combs) { q.molten = true; q.lock = 0; }
    this._cool = 0;
    this._t = 0;
    this._cheered = false;
  }

  /** Tap a comb to run the cooling again from that comb alone. */
  pointerUp(p) {
    if (this._cooling) return;
    for (const q of this._combs) {
      const r = q.p;
      if (p.x < r.x - 10 || p.x > r.x + r.w + 10 || p.y < r.y - 12 || p.y > r.y + r.h + 12) continue;
      this._restart();
      this.requestUiUpdate?.();
      return;
    }
  }

  // -- the run -------------------------------------------------------------------

  update(d) {
    this._t += d;
    if (this._cool >= 0) {
      // One cooling run at 90 C down to room. Each comb sets at its own melting
      // point, so the two part company part way down - which is exactly what the
      // second paragraph describes.
      this._cool = Math.min(1, this._cool + d / COOL_S);
      const C = HOT_C + (ROOM_C - HOT_C) * this._cool;
      for (const q of this._combs) {
        q.lock = Math.max(0, Math.min(1, (MP[q.comb.kinks] - C) / 4));
      }
      if (this._cool >= 1) {
        this._cool = -1;
        for (const q of this._combs) q.molten = q.lock < 0.5;
        this.requestUiUpdate?.();
      }
    } else {
      for (const q of this._combs) {
        const want = q.molten ? 0 : 1;
        q.lock += (want - q.lock) * Math.min(1, d / PACK_S);
      }
    }
    for (const q of this._combs) q.comb.lock = q.lock;
    for (const q of this._combs) q.comb.step(d, this._t);
    // the resolve: the rule, stated
    if (!this._cheered && this._stage === S_RULE && this._t > COOL_S + 0.2) {
      this._cheered = true;
      this.celebrate(340, 250, 28);
    }
  }

  busy() { return this._cooling; }

  // -- the picture ---------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, 502);
    for (const q of this._combs) this._panel(ctx, c, q, t);
    if (this._stage === S_HYDROGEN) this._hydrogens(ctx, c);
    else if (this._stage === S_PACKET) this._packet(ctx, c);
    else if (this._stage === S_RULE) this._rule(ctx, c);
    else if (this._stage === S_CROWD) this._crowd(ctx, c, t);
    else this._record(ctx, c);
    this._props(ctx, c, t);
    this._beatChip(ctx, c, t);
  }

  /** One comb: the fat, the pulls, and the sentence the panel is making. */
  _panel(ctx, c, q, t) {
    const p = q.p;
    const fatCol = c[p.col];
    const lock = q.lock;
    drawCard(ctx, c, p.x, p.y, p.w, p.h);
    q.comb.draw(ctx, c, {
      s: SCALE,
      col: fatCol,
      face: 2,
      mood: lock > 0.5 ? 'calm' : 'strain',
      pulls: this._pullsFor(q),
      pullAlpha: 0.65,
    });
    drawFatSurface(ctx, c, t, lock, { x0: p.x + 12, x1: p.x + p.w - 12, y: p.y + 34, alpha: 0.85 });
    pill(ctx, c, p.side === 'left' ? 'straight tails' : 'kinked tails', p.x + p.w / 2, p.y + p.h + 22,
      { bg: fatCol, size: 14 });
    pill(ctx, c, lock > 0.5 ? 'solid at ' + ROOM_C + ' ' + DEG + 'C' : 'liquid at ' + ROOM_C + ' ' + DEG + 'C',
      p.x + p.w / 2, p.y - 16, { bg: lock > 0.5 ? c.good : c.water, size: 14 });
    // The one tail this paragraph is about gets named.
    if (this._stage === S_KINK && q.i === 1 && q.comb.kinks > 0) {
      const k = q.comb.kinkPoint(2);
      const bx = k.x;
      const by = k.y;
      pill(ctx, c, 'one double bond', bx + 4, p.y + 62, { bg: c.warning, size: 13 });
      leader(ctx, bx + 4, p.y + 74, bx, by, alpha(c.warning, 0.85));
    }
  }

  /** Which beats draw the pulls on which comb. */
  _pullsFor(q) {
    const s = this._stage;
    if (s === S_PENCILS) return q.i === 0;
    if (s === S_KINK) return true;
    if (s === S_CROWD) return true;
    if (s === S_RULE) return true;
    return false;
  }

  /**
   * Beat 2: the hydrogen tally, tail by tail. One straight chain of four
   * carbons, every carbon carrying its two hydrogens, and the same four
   * carbons with the double bond in the middle: the two carbons either side of
   * it carry one hydrogen each, because a carbon can only make four bonds and
   * it has made three.
   */
  _hydrogens(ctx, c) {
    const H = H_TALLY;
    drawCard(ctx, c, H.x, H.y, H.w, H.h);
    // Two rows: the same four carbons, counted the same way both times. On the
    // straight chain every carbon carries two hydrogens; on the kinked one the
    // two carbons either side of the double bond carry one each, because a
    // carbon makes four bonds and it has made three.
    const rows = [
      { y: H.y + 32, col: c.s2, name: 'full of H', lost: -1 },
      { y: H.y + 68, col: c.s8, name: 'gave up 2 H', lost: 1 },
    ];
    for (const r of rows) {
      for (let i = 0; i < 4; i++) {
        const x = H.x + 22 + i * 30;
        if (i < 3) {
          ctx.beginPath();
          ctx.moveTo(x + 8, r.y);
          ctx.lineTo(x + 22, r.y);
          ctx.strokeStyle = darken(r.col, 0.3);
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(x, r.y, 8, 0, Math.PI * 2);
        ctx.fillStyle = r.col;
        ctx.fill();
        ellipse(ctx, x - 2.6, r.y - 2.6, 2.6, 1.6, -0.5);
        ctx.fillStyle = lighten(r.col, 0.55);
        ctx.fill();
        const sides = r.lost === i || r.lost === i - 1 ? [1] : [-1, 1];
        for (const sgn of sides) {
          ctx.beginPath();
          ctx.arc(x + sgn * 17, r.y - (sgn < 0 ? 13 : 0), 5, 0, Math.PI * 2);
          ctx.fillStyle = c.glass;
          ctx.fill();
        }
      }
      pill(ctx, c, r.name, H.x + H.w - 14, r.y, { bg: r.col, size: 14, align: 'right' });
    }
    pill(ctx, c, 'saturated', H.x + 14, H.y + H.h + 18, { bg: c.s2, size: 13, align: 'left' });
    pill(ctx, c, 'unsaturated', H.x + H.w - 14, H.y + H.h + 18, { bg: c.s8, size: 13, align: 'right' });
  }

  /** Beat 3: the words on the packet. */
  _packet(ctx, c) {
    const P = PACKET;
    drawCard(ctx, c, P.x, P.y, P.w, P.h);
    pill(ctx, c, 'the words on the packet', P.x + P.w / 2, P.y + 18, { bg: c.labelMuted, size: 14 });
    const rows = [
      { y: P.y + 44, col: c.s2, head: 'saturated fat', sub: 'straight, solid' },
      { y: P.y + 74, col: c.s8, head: 'unsaturated fat', sub: 'kinked, liquid' },
    ];
    for (const r of rows) {
      rr(ctx, P.x + 14, r.y - 13, P.w - 28, 26, 8);
      ctx.fillStyle = mix(c.bgSurface, r.col, 0.26);
      ctx.fill();
      ctx.fillStyle = r.col;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.head, P.x + 26, r.y);
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'right';
      ctx.fillText(r.sub, P.x + P.w - 26, r.y);
    }
  }

  /**
   * Beat 4: the slide's bold line, as the two verdicts it states. They wait for
   * the cooling to finish, because a verdict that appears while the straight
   * comb is still visibly liquid would say the opposite of the picture. The
   * right-hand verdict follows the picture too: at one kink the kinked comb
   * melts at 40 C and sets on a 25 C table, so it must not read "pours".
   */
  _rule(ctx, c) {
    const p = popAt(this._t, COOL_S + 0.2);
    if (!p) return;
    const right = this._combs[1].lock > 0.5;
    pill(ctx, c, 'straight tails ' + ARROW + ' sets solid', RULE[0].x, RULE[0].y, { bg: c.good, size: 15, ...p });
    pill(ctx, c, right ? 'kinked tails ' + ARROW + ' sets too' : 'kinked tails ' + ARROW + ' pours', RULE[1].x, RULE[1].y,
      { bg: right ? c.warning : c.water, size: 15, ...popAt(this._t, COOL_S + 0.5) });
  }

  /** Beat 5: the Crowd of II.4, which said state follows stickiness. */
  _crowd(ctx, c, t) {
    const b = CROWD;
    drawCard(ctx, c, b.x0 - 12, b.y0 - 24, b.x1 - b.x0 + 24, b.y1 - b.y0 + 46);
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 4;
    ctx.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    ctx.restore();
    const pts = [[16, 20], [34, 13], [48, 28], [70, 17], [88, 31], [106, 20], [124, 32], [142, 18], [160, 27]];
    for (const [dx, dy] of pts) {
      const x = b.x0 + dx + Math.sin(t * 1.4 + dx) * 2;
      const y = b.y0 + dy + Math.cos(t * 1.7 + dy) * 2;
      ctx.beginPath();
      ctx.arc(x, y + 2, 9, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s5, 0.4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fillStyle = c.s5;
      ctx.fill();
      ellipse(ctx, x - 3, y - 3.4, 2.8, 1.7, -0.5);
      ctx.fillStyle = lighten(c.s5, 0.6);
      ctx.fill();
    }
    pill(ctx, c, 'the Crowd', (b.x0 + b.x1) / 2, b.y0 - 12, { bg: c.labelMuted, size: 13 });
    // The one long tail, on the right of the crowd, with the single bond that
    // decides how sticky the whole thing is. Eighteen carbons is the slide's
    // own count for a C18 tail; the carbon beads are drawn at a readable size.
    const tx = TAIL_CHAIN.x;
    const ty = TAIL_CHAIN.y;
    ctx.beginPath();
    for (let i = 0; i < 15; i++) {
      const x = tx + i * 12;
      const y = ty + (i > 7 ? 15 : 0);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = c.s2;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    for (let i = 0; i < 15; i++) {
      ctx.beginPath();
      ctx.arc(tx + i * 12, ty + (i > 7 ? 15 : 0), 4, 0, Math.PI * 2);
      ctx.fillStyle = c.s2;
      ctx.fill();
    }
    // the double bond itself, across carbons 7 and 8
    const bx = tx + 7 * 12;
    for (const off of [-4, 4]) {
      ctx.beginPath();
      ctx.moveTo(bx - 4, ty + off);
      ctx.lineTo(bx + 14, ty + 15 + off);
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    pill(ctx, c, 'one bond, 18 carbons', tx + 90, ty - 34, { bg: c.warning, size: 14 });
    leader(ctx, tx + 90, ty - 22, bx + 4, ty + 4, alpha(c.warning, 0.85));
  }

  /** The running record: what each comb did at room temperature. */
  _record(ctx, c) {
    const rows = this._combs.map((q) => ({
      label: q.p.side === 'left' ? 'straight' : 'kinked',
      text: (q.comb.kinks === 0 ? 'saturated' : 'unsaturated') + ' ' + MIDDOT + ' '
        + (q.lock > 0.5 ? 'set' : 'poured') + ' ' + MIDDOT + ' melts ' + MP[q.comb.kinks] + ' ' + DEG + 'C',
      col: q.lock > 0.5 ? c.good : c.water,
    }));
    drawReadout(ctx, c, RECORD.x, RECORD.y, RECORD.w, rows, 'at room temperature, ' + ROOM_C + ' ' + DEG + 'C');
  }

  /** Ghee's tin and mustard oil's bottle: the two names the slide ends on. */
  _props(ctx, c, t) {
    drawGheeTin(ctx, c, PROPS[0].x, PROPS[0].y, 0.86);
    pill(ctx, c, 'ghee', PROPS[0].x, PROPS[0].y - 6, { bg: c.labelMuted, size: 14 });
    const oil = this._combs[1];
    drawOilBottle(ctx, c, PROPS[1].x, PROPS[1].y, 0.9, { t, level: 0.3 + 0.22 * (1 - oil.lock) });
    pill(ctx, c, 'mustard oil', PROPS[1].x, PROPS[1].y - 6,
      { bg: oil.lock > 0.5 ? c.s2 : c.s8, size: 14 });
  }

  /** The one chip that changes per beat: the part of the sentence on screen. */
  _beatChip(ctx, c, t) {
    const pulse = { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) };
    const chips = {
      [S_PENCILS]: ['touches along its whole length', c.s2, 200],
      [S_KINK]: ['a double bond cannot turn', c.warning, 190],
      [S_HYDROGEN]: ['how many hydrogens each tail holds', c.s3, 230],
      [S_PACKET]: ['the words mean exactly this', c.s4, 200],
      [S_RULE]: ['how many kinks: sets or pours', c.good, 210],
      [S_CROWD]: ['state follows stickiness', c.s5, 190],
    };
    const [text, bg, x] = chips[this._stage] ?? ['kinked tails', c.s8, 180];
    pill(ctx, c, text, x, 44, this._stage === S_PENCILS || this._stage === S_PACKET ? { bg, size: 15 } : pulse);
    pill(ctx, c, 'a fat: one head, three tails', 656, 44, { bg: c.labelMuted, size: 13, align: 'right' });
  }
}
