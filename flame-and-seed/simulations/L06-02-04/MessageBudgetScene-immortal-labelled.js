/**
 * MessageBudgetScene-immortal-labelled - blk-l06-02-04-s04 (explain). The same
 * lesson in three pictures, one per paragraph: a staircase with a pawl, which
 * is what "every level ratchets up and never down" looks like; the one oxygen
 * that decides which of the two molecules can cut itself, with the other way
 * round shown as its own world; and the cell again, small, with the three words
 * the whole thing comes down to.
 *
 * Beats (the slide's three paragraphs, splitSteps() counts 3):
 *   0 Ratchet - a ball on a stair follows a demand that rises and falls. With
 *               the pawl out it follows it down as well as up; with the pawl in
 *               it can only climb, and the stair keeps the highest it reached.
 *   1 Oxygen  - two sugars. The one with the hydroxyl has its backbone cut and
 *               the message falls apart; the one oxygen fewer cannot be cut.
 *               Turn the dial and the chemist's rule goes the other way: now it
 *               is the master that rots and the message that lasts.
 *   2 Nails   - the cell again, and a message whose copies either die on their
 *               own or never do. No off switch, copies that die on their own,
 *               one oxygen and two jobs.
 *
 * Canvas: a demand that moves and a ball that can only climb, shears closing on
 * a bond, and copies fading out of a cell are all motion, so the scene needs a
 * frame loop on every beat. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, alpha, mix, darken, ellipse } from '../shared/StoryKit.js';
import {
  ImmortalCell, RATCHET, Ratchet, GENES, drawMark,
  drawField, drawCellBody, drawCytoplasm, drawNucleus, drawBench, drawRibosome, drawCopy,
  drawChain, drawSugar, drawBackbone, drawShears, drawRatchet, drawCard,
} from './MessageBudgetKit.js';

const S_RATCHET = 0, S_OXYGEN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_RATCHET, dwellMs: null }],
  [{ idx: S_OXYGEN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const SMALL = { x: 196, y: 300, rx: 128, ry: 140 };
const RING = [
  { key: 'rna', x: 176, card: { x: 24, y: 122, w: 300, h: 252 } },
  { key: 'dna', x: 504, card: { x: 356, y: 122, w: 300, h: 252 } },
];
const RING_Y = 214;
const BACK_Y = 306;
const BACK_W = 190;
const NAILS_RATE = 8;               // copies an hour, on the small cell

export class MessageBudgetSceneImmortalLabelled extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The lesson in three pictures. First a staircase with a ball on it and a flag showing what the cell wants: the '
    + 'ball follows the demand up and down while the pawl is out, and with the pawl in it can only climb, so every '
    + 'level it ever reached is one it keeps and the demand flag is ignored on the way down. Second, two sugar '
    + 'rings: the one carrying a hydroxyl has its own backbone cut, so a copy of a message falls apart within the '
    + 'hour, while the sugar one oxygen fewer has nothing to cut and lasts, which is what a master needs. Turn that '
    + 'dial the other way and the master rots instead while the messages last for years, and neither works. Third, '
    + 'the cell again: with copies that die on their own the enzyme rises for the meal and falls after it, and with '
    + 'immortal copies it rises and stays risen, because a message that never fades is a tap that cannot be shut.';

  static CONTROLS = [
    { type: 'button', id: 'pawloff', label: 'The pawl: OUT', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'pawlon', label: 'The pawl: IN', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Run the day again' },
    { type: 'button', id: 'otheroff', label: 'The other way round: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'otheron', label: 'The other way round: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'cut', label: 'Cut it again' },
    { type: 'button', id: 'fade', label: 'Copies fade', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'immortal', label: 'Copies immortal', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rt = new Ratchet();
    this._m = new ImmortalCell({ cx: SMALL.x, cy: SMALL.y, rx: SMALL.rx, ry: SMALL.ry, simple: true });
    this._cutT = -1;              // the shears' own short sequence, -1: at rest
    this._found = -1;
    this._other = false;
    this._fate = 'fade';
    this.mode = '';
  }

  // -- beats ---------------------------------------------------------------------

  enter(stage) {
    this._rt.reset();
    this._cutT = -1;
    this._found = -1;
    this._other = false;
    this._fate = 'fade';
    this.mode = '';
    if (stage === S_RATCHET) {
      this.mode = 'pawlon';
      this._rt.setPawl(true);
      this._rt.run();
    } else if (stage === S_OXYGEN) {
      this._cutT = 0;
    } else if (stage === S_NAILS) {
      this._m.reset();
      this._m.setFate(false);
      this._m.setRate('B', NAILS_RATE);
      this._m.run('fade');
    }
  }

  // -- controls -----------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_RATCHET) return id !== 'pawloff' && id !== 'pawlon' && id !== 'again';
    if (this.stage === S_OXYGEN) return id !== 'otheroff' && id !== 'otheron' && id !== 'cut';
    return id !== 'fade' && id !== 'immortal' && id !== 'again';
  }

  isControlDisabled() { return this._rt.busy || (this._cutT >= 0 && this._cutT < CUT_END); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'pawloff' || id === 'pawlon') {
      this.mode = id;
      this._rt.setPawl(id === 'pawlon');
      this._rt.run();
    } else if (id === 'again') this._again();
    else if (id === 'otheroff' || id === 'otheron') {
      this._other = id === 'otheron';
      this.mode = this._other ? '' : id;
      this._cutT = 0;
    } else if (id === 'cut') this._cutT = 0;
    else if (id === 'fade' || id === 'immortal') {
      this._fate = id;
      this.mode = id;
      this._m.setFate(id === 'immortal');
      this._m.run('fade');
    }
    this.requestUiUpdate?.();
  }

  _again() {
    if (this.stage === S_RATCHET) { this._rt.run(); return; }
    this._m.setFate(this._fate === 'immortal');
    this._m.run('fade');
  }

  pointerUp(p) {
    if (this.stage === S_RATCHET) {
      // a tap on the pawl itself puts it in or takes it out
      const px = RATCHET.x0 + (RATCHET.n - 1) * RATCHET.stepW + RATCHET.stepW + 5;
      const py = RATCHET.base - RATCHET.n * RATCHET.rise - 6;
      if (Math.hypot(p.x - px, p.y - py) < 40) this.onControlChange(this._rt.pawl ? 'pawloff' : 'pawlon');
    } else if (this.stage === S_OXYGEN) {
      this._cutT = 0;
    } else if (this.stage === S_NAILS) {
      this._again();
    }
  }

  // -- the Lens honesty card (this stub has none: LENS_STAGE stays -1) -----------

  // -- frame --------------------------------------------------------------------

  update(d) {
    this._rt.step(d);
    for (const e of this._rt.events) {
      if (e === 'up' && this._rt.pawl && this._rt.level >= this._rt.top && this._found < 0) {
        this._found = 0;
        this.celebrate(RATCHET.x0 + this._rt.level * RATCHET.stepW + RATCHET.stepW / 2,
          RATCHET.base - (this._rt.level + 1) * RATCHET.rise - 40, 26);
      }
    }
    this._rt.events.length = 0;
    if (this._cutT >= 0 && this._cutT < CUT_END) this._cutT += d;
    if (this._found >= 0 && this._found < 4) this._found += d;
    this._m.step(d);
  }

  busy() {
    if (this._rt.busy) return true;
    if (this._cutT >= 0 && this._cutT < CUT_END) return true;
    return this._m.busy;
  }

  // -- drawing ------------------------------------------------------------------

  draw(ctx, c, t) {
    drawField(ctx, c, { plain: this.stage === S_RATCHET });
    if (this.stage === S_RATCHET) this._drawRatchet(ctx, c, t);
    else if (this.stage === S_OXYGEN) this._drawOxygen(ctx, c, t);
    else this._drawNails(ctx, c, t);
  }

  // -- beat 0: the staircase ------------------------------------------------------

  _drawRatchet(ctx, c, t) {
    drawRatchet(ctx, c, this._rt, t);
    const R = RATCHET;
    const busy = this._rt.busy;
    pill(ctx, c, busy ? "the cell's output" : 'turn the pawl', 16, 40, {
      bg: busy ? c.labelMuted : c.accent, size: 15, align: 'left',
      scale: busy ? 1 : 1 + 0.05 * Math.sin(t * 5),
    });
    pill(ctx, c, 'what the cell wants', 664, 40, { bg: c.labelMuted, size: 14, align: 'right' });
    // the three names, each with a leader to the thing it names
    const bx = R.x0 + this._rt.level * R.stepW + R.stepW / 2;
    const by = R.base - (this._rt.level + 1) * R.rise - R.ballR;
    const a = pill(ctx, c, 'protein made', 16, 470, {
      bg: this._rt.pawl ? c.s4 : c.s3, size: 15, align: 'left', ...(popAt(this.age, 0.2) || {}),
    });
    leader(ctx, a.x0 + a.w / 2, a.y0, bx, by + R.ballR, alpha(c.s4, 0.8));
    const wx = R.x0 + R.n * R.stepW + 46;
    const b = pill(ctx, c, 'demand', 664, 470, { bg: c.warning, size: 15, align: 'right', ...(popAt(this.age, 0.35) || {}) });
    leader(ctx, b.x0, 470, wx, R.base - (this._rt.want + 1) * R.rise, alpha(c.warning, 0.8));
    const px = R.x0 + (R.n - 1) * R.stepW + R.stepW + 5;
    const cch = pill(ctx, c, 'the pawl', 664, 130, {
      bg: this._rt.pawl ? c.s6 : c.labelMuted, size: 15, align: 'right', ...(popAt(this.age, 0.5) || {}),
    });
    leader(ctx, cch.x0, 130, px + 26, R.base - R.n * R.rise - 6, alpha(c[this._rt.pawl ? 's6' : 'labelMuted'], 0.8));
    // the claim this beat makes
    if (this._rt.pawl && this._rt.level >= this._rt.top && this._found >= 0) {
      const p = popAt(this._found, 0.1);
      if (p) pill(ctx, c, 'every level ratchets up', 340, 96, { bg: c.bad, size: 18, display: true, ...p });
      const q = popAt(this._found, 0.7);
      if (q) pill(ctx, c, 'and never comes down', 340, 132, { bg: c.warning, size: 15, ...q });
    } else if (!this._rt.pawl) {
      const p = popAt(this.age, 0.3);
      if (p) pill(ctx, c, 'the level follows the demand', 340, 96, { bg: c.good, size: 18, display: true, ...p });
    }
  }

  // -- beat 1: the one oxygen ------------------------------------------------------

  _drawOxygen(ctx, c, t) {
    const u = this._cutU();
    for (const ring of RING) {
      const cut = (ring.key === 'rna') !== this._other;    // which one has the -OH now
      this._ring(ctx, c, ring, cut, u, t);
    }
    pill(ctx, c, 'the sugar in the backbone', 16, 40, {
      bg: c.labelMuted, size: 15, align: 'left', ...(popAt(this.age, 0.2) || {}),
    });
    const cutRing = this._other ? RING[1] : RING[0];
    const keepRing = this._other ? RING[0] : RING[1];
    const age = this._cutT < 0 ? this.age : this._cutT;
    const q = popAt(age, 0.5);
    if (q) pill(ctx, c, 'the hydroxyl cuts it', cutRing.x, 452, { bg: c.s6, size: 15, ...q });
    const r = popAt(age, 0.9);
    if (r) pill(ctx, c, 'nothing to cut', keepRing.x, 452, { bg: c.good, size: 15, ...r });
    if (this._cutT >= CUT_S) {
      const p = popAt(this._cutT, CUT_S + 0.1);
      if (p) pill(ctx, c, 'one oxygen, two jobs', 340, 96, { bg: c.warning, size: 18, display: true, ...p });
    } else {
      pill(ctx, c, 'watch the cut', 340, 96, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** One panel: the ring, the group on it, the backbone, and the shears. */
  _ring(ctx, c, ring, cut, u, t) {
    const card = ring.card;
    drawCard(ctx, c, card.x, card.y, card.w, card.h);
    const g = drawSugar(ctx, c, ring.x, RING_Y, { oh: cut });
    const name = ring.key === 'rna' ? 'RNA' : 'DNA';
    pill(ctx, c, name, card.x + card.w / 2, card.y + 26, {
      bg: cut ? c.s6 : c.good, size: 16, display: true, ...(popAt(this.age, ring.key === 'rna' ? 0.3 : 0.45) || {}),
    });
    pill(ctx, c, g.label, g.gx + 26, g.gy - 26, { bg: cut ? c.s6 : c.labelMuted, size: 14, ...(popAt(this.age, 0.6) || {}) });
    const x0 = ring.x - BACK_W / 2;
    if (cut) {
      drawBackbone(ctx, c, x0, BACK_Y, BACK_W, u.left, { cut: true, drop: u.drop });
      drawShears(ctx, c, x0 + 34, BACK_Y - 20, u.close, t);
    } else {
      drawBackbone(ctx, c, x0, BACK_Y, BACK_W, 1, {});
      drawShears(ctx, c, x0 + 34, BACK_Y - 20, u.bounce, t);
    }
    // the two lines the slide gives each molecule
    const role = (ring.key === 'rna') !== this._other;
    const say = ring.key === 'rna'
      ? (role ? 'the message' : 'the message, made to last')
      : (role ? 'the master, made to rot' : 'the master');
    const p = popAt(this.age, 0.8);
    if (p) pill(ctx, c, say, card.x + card.w / 2, card.y + card.h - 22, { bg: c.labelMuted, size: 14, ...p });
  }

  /** The shears' own three seconds, as one number per thing that moves. */
  _cutU() {
    const t = this._cutT < 0 ? 99 : this._cutT;
    const close = t < 0.8 ? ease(t / 0.8) : Math.max(0, 1 - (t - 0.8) / 0.5);
    const fall = Math.max(0, t - 0.9);
    return {
      close: t < 0.8 ? 0.15 * ease(t / 0.8) : close,
      bounce: t < 0.8 ? 0.15 * ease(t / 0.8) : Math.max(0, 0.9 - (t - 0.8) * 1.4),
      left: fall > 0 ? Math.max(0.45, 1 - fall * 0.6) : 1,
      drop: Math.min(1, fall * 0.5),
      snapped: fall > 0.04,
    };
  }

  // -- beat 2: the three words ------------------------------------------------------

  _drawNails(ctx, c, t) {
    const m = this._m;
    drawCellBody(ctx, c, m, t);
    drawCytoplasm(ctx, c, m, t);
    drawBench(ctx, c, m);
    drawNucleus(ctx, c, m, t);
    for (const rib of m.ribs) {
      const gene = GENES.find((x) => x.id === rib.id);
      const g = m.m[rib.id];
      const work = g.copies > 0.5;
      drawRibosome(ctx, c, rib.x, rib.y, m.rx / 138, work, t);
      if (work) {
        const n = Math.max(2, Math.min(5, Math.round(1 + g.copies / 4)));
        drawChain(ctx, c, rib.x, rib.y - 4, c[gene.col], n, t, { a: rib.x > m.cx ? 0.1 : -0.1 });
      }
    }
    for (const s of m.strips) drawCopy(ctx, c, s, t, { imm: !!m.m[s.gene].imm });
    for (const g of m.gone) drawCopy(ctx, c, g, t, { imm: !!m.m[g.gene].imm, fade: Math.max(0, g.fade) });
    const imm = this._fate === 'immortal';
    const idle = !m.busy;
    pill(ctx, c, idle ? 'run it again' : (imm ? 'never fade' : 'fade in an hour'),
      16, 40, {
        bg: idle ? c.accent : imm ? c.bad : c.good, size: 15, align: 'left',
        scale: idle ? 1 + 0.05 * Math.sin(t * 5) : 1,
      });
    // the same two sugars, small, with what each one is for
    this._miniRing(ctx, c, 480, 190, true);
    this._miniRing(ctx, c, 480, 320, false);
    pill(ctx, c, 'the message goes', 480, 138, { bg: c.s6, size: 15, ...(popAt(this.age, 0.5) || {}) });
    pill(ctx, c, 'the master stays', 480, 268, { bg: c.good, size: 15, ...(popAt(this.age, 0.65) || {}) });
    const words = [
      ['no off switch', c.bad, 0.8],
      ['copies that die on their own', c.warning, 1.1],
      ['one oxygen, two jobs', c.accent, 1.4],
    ];
    words.forEach(([txt, col, at], i) => {
      const p = popAt(this.age, at);
      if (p) pill(ctx, c, txt, 508, 398 + i * 36, { bg: col, size: 15, ...p });
    });
  }

  /** A sugar ring at reading size, with its one group. */
  _miniRing(ctx, c, x, y, oh) {
    const R = 24;
    const col = mix(c.s2, c.bgSurface, 0.24);
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      pts.push([x + Math.cos(a) * R, y + Math.sin(a) * R * 0.94]);
    }
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.strokeStyle = darken(col, 0.4);
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.stroke();
    const gx = x + R + 16, gy = y + 2;
    const gc = oh ? c.s6 : mix(c.bgSurface, c.s7, 0.4);
    ctx.beginPath();
    ctx.moveTo(x + R * 0.7, y - R * 0.2);
    ctx.lineTo(gx, gy);
    ctx.strokeStyle = darken(gc, 0.3);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    ellipse(ctx, gx, gy, 10, 9);
    ctx.fillStyle = darken(gc, 0.3);
    ctx.fill();
    ellipse(ctx, gx, gy - 1, 10, 9);
    ctx.fillStyle = gc;
    ctx.fill();
    pill(ctx, c, oh ? '-OH' : '-H', gx, gy + 26, { bg: oh ? c.s6 : c.labelMuted, size: 14 });
  }
}

/** How long the shears' sequence takes, and how long the chips need after it. */
const CUT_S = 2.6;
const CUT_END = CUT_S + 1.9;
const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
