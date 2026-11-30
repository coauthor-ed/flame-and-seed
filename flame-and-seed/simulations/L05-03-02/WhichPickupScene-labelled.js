/**
 * WhichPickupScene-labelled - blk-l05-03-02-s03 (explain). The same wall, one
 * paragraph at a time: a bubble that forms anywhere takes a gulp of the bath
 * and makes a vesicle; a bubble that forms at a pit is lined with pockets that
 * fit one thing, and what it pinches off is almost only that thing; a pocket
 * with a shape is a receptor, and it is how the cell gets the packets it needs.
 *
 * Beats (splitSteps() counts 5):
 *   0 Drink   - the left panel buds anywhere on the wall and pinches off a
 *               vesicle holding the bath's own mix. Chips inside the panel:
 *               "the bath's proportions", "vesicle".
 *   1 Pick    - the right panel's pit fills with packets, deepens and pinches.
 *               The ledger card fills in the two shares side by side: 1 in 100
 *               in the bath, 8 of 9 in a pit bubble, about 90x more.
 *   2 Pocket  - one receptor, drawn big. The learner offers it a packet, a
 *               sugar or a salt: the packet sits in the pocket, the other two
 *               bounce off. This is the live control on this beat.
 *   3 Need    - the packets the cell cannot make for itself come in with the
 *               blood, and the pits collect them; the tally counts them in.
 *   4 Nails   - both results stay up and two chips land: "both make a vesicle",
 *               "only the second chooses".
 *
 * Canvas: a dimple deepening, packets dropping into a pocket and a vesicle
 * sinking are all motion; each beat plays one sequence and then comes to rest.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, popAt, leader, mulberry32 } from '../shared/StoryKit.js';
import {
  Surface, drawThing, drawShareBar, drawReceptor, drawWallStub, cardText, makeBath,
} from './WhichPickKit.js';

const S_DRINK = 0, S_PICK = 1, S_POCKET = 2, S_NEED = 3, S_NAILS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_DRINK, dwellMs: null }],
  [{ idx: S_PICK, dwellMs: null }],
  [{ idx: S_POCKET, dwellMs: null }],
  [{ idx: S_NEED, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The two panels, side by side: the same wall, two kinds of bubble. */
const PAN = { y: 58, w: 306, h: 210, gap: 20, x0: 24, bathH: 46, wallThick: 16, restY: 214 };
const bar = { x: 24, y: 292, w: 632, h: 104 };
/** The big receptor on beat 2. */
const PK = { x: 340, y: 372, w: 96, h: 76 };
/** How long the offered thing takes to reach the pocket. */
const DROP_S = 1.1;

const panelX = (i) => PAN.x0 + i * (PAN.w + PAN.gap);

function makePanel(i, pits, packets) {
  const px = panelX(i);
  const bath = { x: px + 4, y: PAN.y, w: PAN.w - 8, h: PAN.bathH };
  const wall = { x0: px, x1: px + PAN.w, top: PAN.y + PAN.bathH, thick: PAN.wallThick };
  const s = new Surface(mulberry32(3300 + i * 17), {
    seed: 3300 + i * 17,
    wall,
    bath,
    bathItems: makeBath(mulberry32(5100 + i * 23), bath, 11, 2, { packetAt: packets ? 4 + i * 5 : -1 }),
    pits: pits ? [px + PAN.w / 2] : [],
    dimpleW: 34,
    dimpleD: 16,
    vesR: 19,
    restY: PAN.restY,
    inside: { x: px, y: wall.top + PAN.wallThick, w: PAN.w, h: PAN.h - PAN.bathH - PAN.wallThick },
  });
  s.live = false;
  s.hold = true;
  s.ring = false;
  return s;
}

export class WhichPickupSceneLabelled extends StoryScene {
  static CONTINUOUS = false;    // one sequence per beat, then it rests: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two panels on the same cell wall. On the left a bubble forms anywhere along the wall, pinches off, and the ' +
    'vesicle holds nine things in the same proportions as the bath: mostly sugar and salt, with no cholesterol ' +
    'packet out of nine. On the right a pit lined with pockets fills with packets, deepens and pinches off, and ' +
    'its vesicle holds eight packets out of nine - about ninety times more concentrated than the one packet in a ' +
    'hundred out in the bath. Offered a packet, a sugar or a salt, a receptor pocket keeps the packet and turns ' +
    'the other two away. A protein on the surface with a pocket shaped for one molecule is a receptor.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'One more bubble' },
    { type: 'select', id: 'try', label: 'Offer the pocket:', options: [
      { value: 'packet', label: 'a packet' }, { value: 'sugar', label: 'a sugar' }, { value: 'salt', label: 'a salt' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this._left = makePanel(0, false, false);
    this._right = makePanel(1, true, true);
    this._try = 'packet';
    this._drop = null;          // { k, t, stuck } - the thing on its way to the pocket
    this._got = 0;              // packets the cell has taken in on the need beat
    this._refused = 0;          // things the pocket turned away
    this._verdict = -1;         // seconds since the takeaway chips began
  }

  // -- Beats ----------------------------------------------------------------------

  enter(stage) {
    // Every beat starts from the same two walls and the same tallies. Left to
    // carry state, a beat reached by walking through the ones before it showed
    // bubbles and counts the learner had already been shown once.
    this._got = 0;
    this._refused = 0;
    this._drop = null;
    this._verdict = -1;
    this._left.clear(true);
    this._left.one('anywhere');
    this._right.clear(true);
    this._right.one('pit');
    if (stage === S_POCKET) this._offer(this._try);
    else if (stage === S_NAILS) {
      this._verdict = 0;
      this.celebrate(340, 420, 26);
    }
    this.requestUiUpdate?.();
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'again') return this.stage === S_POCKET;
    if (id === 'try') return this.stage !== S_POCKET;
    return true;
  }

  isControlDisabled(id) {
    // the pocket takes an offering the moment one is made, even mid-drop
    return id === 'again' && this.busy();
  }

  getControlValue(id) {
    return id === 'try' ? this._try : undefined;
  }

  onControlChange(id, value) {
    this.animateFor?.();
    if (!this._guard(id)) return;
    if (id === 'try') { this._offer(value); return; }
    if (id === 'again') {
      this._left.clear();
      this._left.one('anywhere');
      this._right.clear();
      this._right.one('pit');
    }
    this.requestUiUpdate?.();
  }

  /** Offer a thing to the big pocket: the packet sits, anything else bounces. */
  _offer(kind) {
    this._try = kind;
    this._drop = { k: kind, t: 0, stuck: kind === 'packet' };
    this.requestUiUpdate?.();
  }

  // -- Frame ----------------------------------------------------------------------

  update(d) {
    const count = (e) => e.contents.filter((k) => k === 'packet').length;
    for (const e of this._left.advance(d)) if (e.type === 'pinch' && this.stage === S_NEED) this._got += count(e);
    for (const e of this._right.advance(d)) if (e.type === 'pinch' && this.stage === S_NEED) this._got += count(e);
    if (this._drop) {
      this._drop.t += d;
      if (this._drop.t > DROP_S) {
        // the packet is sitting in the pocket; anything else has bounced off
        if (!this._drop.stuck) this._refused += 1;
        this._drop = null;
        this.requestUiUpdate?.();
      }
    }
    if (this._verdict >= 0 && this._verdict < 1.2) this._verdict += d;
  }

  busy() {
    return this._left.busy || this._right.busy || !!this._drop;
  }

  // -- Drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 500);
    this._panels(ctx, c, t);
    if (this.stage === S_POCKET) this._pocket(ctx, c, t);
    else this._bars(ctx, c, t);
    this._chips(ctx, c, t);
  }

  /** The two panels, and what each one is doing on this beat. */
  _panels(ctx, c, t) {
    const names = ['anywhere on the wall', 'at a pit'];
    for (let i = 0; i < 2; i++) {
      const px = panelX(i);
      const s = i === 0 ? this._left : this._right;
      const live = this.stage !== S_POCKET && (i === 0 || this.stage >= S_PICK);
      if (live) s.draw(ctx, c, t);
      else s.drawStill(ctx, c, t);
      ctx.save();
      if (!live) ctx.globalAlpha = 0.5;
      pill(ctx, c, names[i], px + 4, 36, { bg: i ? c.s5 : c.s1, size: 15, align: 'left' });
      ctx.restore();
    }
  }

  /** The ledger card: what the bath holds against what a pit bubble holds. */
  _bars(ctx, c) {
    const both = this.stage >= S_PICK;
    drawCard(ctx, c, bar.x, bar.y, bar.w, bar.h);
    cardText(ctx, c, bar.x + 20, bar.y + 30, 'in the bath', { size: 15, col: c.labelMuted });
    drawShareBar(ctx, c, bar.x + 170, bar.y + 20, 300, 18, 0.01, c.s2);
    cardText(ctx, c, bar.x + bar.w - 20, bar.y + 30, '1 in 100', { size: 15, align: 'right' });
    cardText(ctx, c, bar.x + 20, bar.y + 76, 'in a pit bubble', { size: 15, col: both ? c.label : c.labelMuted });
    drawShareBar(ctx, c, bar.x + 170, bar.y + 66, 300, 18, both ? 8 / 9 : 0, c.s2);
    cardText(ctx, c, bar.x + bar.w - 20, bar.y + 76, both ? '8 of 9' : 'not yet', {
      size: 15, align: 'right', col: both ? c.label : c.labelMuted,
    });
  }

  /** Beat 2: one receptor, big, with the learner's offering dropping in. */
  _pocket(ctx, c, t) {
    drawWallStub(ctx, c, 16, 664, PK.y + 6, 38);
    drawReceptor(ctx, c, PK.x, PK.y, PK.w, PK.h, { phase: t });
    const k = this._drop;
    if (k) {
      const u = Math.min(1, k.t / DROP_S);
      const e = 1 - (1 - u) * (1 - u);
      let x = PK.x;
      let y = PK.y - PK.h * 0.42 - 120 * (1 - e);
      if (!k.stuck && u > 0.5) {
        const f = (u - 0.5) / 0.5;
        x = PK.x + f * f * 170;
        y = PK.y - PK.h * 0.42 - 120 * (1 - e) - Math.sin(f * Math.PI) * 52;
      }
      drawThing(ctx, c, k.k, x, y, 1.5, { rot: u * 1.3, phase: t });
    } else if (this._try === 'packet') {
      drawThing(ctx, c, 'packet', PK.x, PK.y - PK.h * 0.42, 1.5, { phase: t });
    } else {
      // turned away: it lies outside the pocket, and stays out
      drawThing(ctx, c, this._try, PK.x + 148, PK.y - 26, 1.4, { rot: 0.6, phase: t });
    }
  }

  _chips(ctx, c, t) {
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    const st = this.stage;
    const bandY = 424;
    if (st === S_DRINK) {
      const v = this._left.open[0];
      if (v) {
        tag(ctx, c, "the bath's proportions", panelX(0) + 12, 152, v.x, v.y - 22, c.s1);
        tag(ctx, c, 'vesicle', panelX(0) + 12, PAN.y + PAN.h - 22, v.x, v.y + 12, c.s1);
      } else pill(ctx, c, 'watch the wall', 340, bandY, { bg: c.accent, size: 15, scale: pulse });
    }
    if (st === S_PICK) {
      const v = this._right.open[0];
      if (v) {
        tag(ctx, c, 'a pocket fits one thing', panelX(1) + 12, 152, v.x, v.y - 22, c.s5);
        tag(ctx, c, 'only packets in', panelX(1) + 12, PAN.y + PAN.h - 22, v.x, v.y + 12, c.good);
      }
      if (this._left.open.length) pill(ctx, c, 'about 90x more', 340, bandY, { bg: c.good, size: 16 });
      else pill(ctx, c, 'watch the pit', 340, bandY, { bg: c.accent, size: 15, scale: pulse });
    }
    if (st === S_POCKET) {
      tag(ctx, c, 'a protein with a pocket', 24, 330, PK.x - 58, PK.y, c.s5);
      if (this._drop && this._drop.stuck) pill(ctx, c, 'it fits', PK.x + 168, 330, { bg: c.good, size: 15 });
      else if (this._drop) pill(ctx, c, 'bounces off', PK.x + 168, 330, { bg: c.warning, size: 15 });
      else if (this._try === 'packet') pill(ctx, c, 'the packet sits in it', 340, 470, { bg: c.good, size: 15 });
      else pill(ctx, c, 'it does not fit', 340, 470, { bg: c.warning, size: 15 });
      cardText(ctx, c, 24, 470, `turned away: ${this._refused}`, { size: 15, col: c.labelMuted });
    }
    if (st === S_NEED) {
      pill(ctx, c, 'the cell needs these', 24, bandY, { bg: c.warning, size: 15, align: 'left' });
      pill(ctx, c, `packets in: ${this._got}`, bar.x + bar.w, bandY, { bg: c.s2, size: 16, align: 'right' });
      pill(ctx, c, 'the blood carries them in packets', 24, bandY + 38, { bg: c.s1, size: 15, align: 'left' });
    }
    if (st === S_NAILS) {
      const q = this._verdict >= 0 ? popAt(this._verdict, 0) : null;
      pill(ctx, c, 'both make a vesicle', 190, 430, { bg: c.s1, size: 16, ...(q || {}) });
      pill(ctx, c, 'only the second chooses', 500, 430, { bg: c.s5, size: 16, ...(q || {}) });
      pill(ctx, c, 'later, the same pockets listen', 340, 472, { bg: c.labelMuted, size: 14 });
    }
  }
}

/** A chip with a dashed leader to the thing it names. */
function tag(ctx, c, text, x, y, tx, ty, col) {
  const p = pill(ctx, c, text, x, y, { bg: col, size: 15, align: 'left' });
  leader(ctx, p.x0 + p.w + 4, y, tx, ty, col, 0.85);
}
