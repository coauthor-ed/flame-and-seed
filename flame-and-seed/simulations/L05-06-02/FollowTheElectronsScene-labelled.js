/**
 * FollowTheElectronsScene-labelled - blk-l05-06-02-s03 (explain). The carrier,
 * named part by part: two nucleotides joined by their phosphates, a ring on one
 * end that holds two electrons and a hydrogen, empty it is NAD+ with a plus
 * charge and full it is NADH. Then the strip, replayed with the carbon's score
 * going up; then the rule that decides who the carrier hands to, on the Hill;
 * then the line that nails it; and the three characters the Book III scoreboard
 * has become.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Parts  - the bucket, big, with its parts named; "Fill the ring" empties
 *              and fills it so the two names can be compared.
 *   1 Strip  - the same strip with the score going up by 2, and what the
 *              electrons do not do; "Watch the strip" replays it.
 *   2 Rule   - the pullers on the Hill: carbon took them, the carrier hands
 *              them on to a better puller, water is not one, oxygen is but
 *              not face to face, and a step of the staircase takes them.
 *   3 Nails  - the summary as three chips, one at a time; confetti.
 *   4 Three  - the carbon that loses, the carrier that holds, the staircase
 *              that hands them to oxygen.
 *
 * Canvas: the ring filling, the electrons crossing and the pair stepping down
 * are the thing being explained, so the board is the same drawn cell rather
 * than a table of cards. Every beat that shows a moving moment has the one
 * control that replays it; the two summary beats are stills and take none.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, alpha, mix, darken, lighten, rr, ellipse, W, drawShelf } from '../shared/StoryKit.js';
import {
  L, CARBONS, chainPt, drawRoom, drawChain, drawScore, drawBucket, drawHill, hillTrack,
  drawElectron, Strip, chipRow, hintPill, HILL_X, STEPS,
} from './ElectronKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_PARTS = 0, S_STRIP = 1, S_RULE = 2, S_NAILS = 3, S_THREE = 4;

const BIG = { x: 250, y: 290, s: 2.1 };
const PARK = { x: HILL_X.nadh, y: hillTrack().y(HILL_X.nadh) - 32, s: 0.95 };

// the three characters of the last beat, left to right
const CAST = [
  { name: 'the carbon', does: 'loses the pair', col: c0 => c0.waste, x: 148, kind: 'carbon' },
  { name: 'the carrier', does: 'holds the pair', col: c0 => c0.s4, x: 340, kind: 'carrier' },
  { name: 'the staircase', does: 'hands them to oxygen', col: c0 => c0.warning, x: 534, kind: 'stair' },
];

export class FollowTheElectronsSceneLabelled extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The electron carrier, drawn as a bucket with a nucleotide handle: two nucleotides joined by their phosphates, ' +
    'with a ring on one end that holds two electrons and a hydrogen. Empty it is NAD+, carrying a plus charge; full, ' +
    'carrying two electrons, it is NADH. A carrier docks beside a carbon of glucose, takes two electrons and a ' +
    'hydrogen ion, and leaves, and the carbon\'s score rises by two. On the Hill, the carrier took the electrons from ' +
    'carbon, a poor puller, and will hand them on only to something that pulls harder: not water, and oxygen only ' +
    'step by step down a staircase, never in one drop. The scoreboard is now a story with three characters: ' +
    'the carbon that loses, the carrier that holds, and the staircase that hands them to oxygen.';

  static CONTROLS = [
    { type: 'button', id: 'fill', label: 'Fill the ring' },
    { type: 'button', id: 'strip', label: 'Watch the strip' },
    { type: 'button', id: 'hand', label: 'Try the hand-on' },
  ];

  constructor(container, config) {
    super(container, config);
    this._s = new Strip();
    this._full = false;
    this._fillAge = -1;
    this._stripAge = -1;
    this._handAge = -1;
    this._stepU = 0;
    this._seen = { strip: false, hand: false };
  }

  enter(stage) {
    this._s = new Strip();
    this._full = false;
    this._fillAge = -1;
    this._stripAge = -1;
    this._handAge = -1;
    this._stepU = 0;
    this._seen = { strip: stage > S_PARTS, hand: stage > S_RULE };
    this._nailed = false;
    // the rule beat is about a full carrier, so it opens with the strip already
    // done and the bucket parked on the Hill
    if (stage === S_RULE) { this._s.jumpToParked(); this._stripAge = 0; }
  }

  isControlHidden(id) {
    // Each control drives something only the beat that draws it can show: 'fill'
    // is read by _parts(), 'strip' and 'hand' by _bench(). Nails and Three are
    // summary beats and take no controls.
    const st = this.stage;
    if (id === 'fill') return st !== S_PARTS;
    if (id === 'strip') return st !== S_STRIP && st !== S_RULE;
    if (id === 'hand') return st !== S_RULE;
    return false;
  }

  isControlDisabled() { return this._s.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'fill') { this._full = !this._full; this._fillAge = 0; }
    else if (id === 'strip') { this._s.run(); this._stripAge = 0; this._seen.strip = false; }
    else if (id === 'hand') { this._seen.hand = false; this._handAge = 0; this._stepU = 0; }
    this.requestUiUpdate?.();
  }

  busy() {
    if (this._s.busy) return true;
    if (this._fillAge >= 0 && this._fillAge < 0.7) return true;
    return this._handAge >= 0;
  }

  update(d) {
    const ended = this._s.step(d);
    if (ended === 'score') this.celebrate(chainPt(this._s.watch).x, L.plate.y, 10);
    if (ended === 'walk') this._seen.strip = true;
    if (this.stage === S_NAILS && !this._nailed && this.age >= 2.6) {
      this._nailed = true;
      this.celebrate(W / 2, 150, 30);
    }
    if (this._fillAge >= 0 && this._fillAge < 0.7) this._fillAge += d;
    if (this._stripAge >= 0 && this._stripAge < 1.2) this._stripAge += d;
    if (this._handAge >= 0) {
      this._handAge += d;
      this._stepU = Math.max(0, Math.min(1, (this._handAge - 0.4) / 1.1));
      if (this._handAge >= 2.6) { this._seen.hand = true; this._handAge = -1; }
    }
  }

  draw(ctx, c, t) {
    drawRoom(ctx, c, t);
    const st = this.stage;
    if (st === S_PARTS) { this._parts(ctx, c, t); return; }
    if (st === S_NAILS) { this._nails(ctx, c, t); return; }
    if (st === S_THREE) { this._three(ctx, c, t); return; }
    this._bench(ctx, c, t);
  }

  // -- beat 0: the bucket, named ---------------------------------------------------------

  _parts(ctx, c, t) {
    const plus = [BIG.x + 48 * BIG.s, BIG.y + 4 * BIG.s];
    drawBucket(ctx, c, BIG.x, BIG.y, BIG.s, t, {
      n: this._full ? 2 : 0, proton: this._full, bob: true,
      mood: this._full ? 'happy' : 'flat', label: false, charge: false,
    });
    if (!this._full) pill(ctx, c, '+', plus[0], plus[1], { bg: c.s6, size: 15 });
    // each part gets its own tag, in a clear lane beside the carrier
    const parts = [
      { at: 0.2, x: 380, y: 150, align: 'left', to: [BIG.x + 26 * BIG.s, BIG.y - 24 * BIG.s - 6], tag: 'the ring: 2 electrons', col: c.s1 },
      { at: 0.7, x: 380, y: 200, align: 'left', to: [BIG.x + 26 * BIG.s, BIG.y - 12 * BIG.s], tag: 'and one hydrogen', col: c.glass },
      { at: 1.2, x: 186, y: 146, align: 'right', to: [BIG.x + 6 * BIG.s, BIG.y - 30 * BIG.s + 4], tag: 'their phosphates', col: c.warning },
      { at: 1.7, x: 186, y: 300, align: 'right', to: [BIG.x - 52, BIG.y + 10], tag: 'two nucleotides', col: c.s4 },
      { at: 2.2, x: 390, y: 300, align: 'left', to: [plus[0] - 8, plus[1]], tag: 'one charge', col: c.s6 },
    ];
    for (const p of parts) {
      const pop = popAt(this.age, p.at);
      if (!pop) continue;
      const r = pill(ctx, c, p.tag, p.x, p.y, { bg: p.col, size: 15, align: p.align, ...pop });
      const ex = p.align === 'left' ? r.x0 : r.x0 + r.w;
      leader(ctx, ex, r.y0 + r.h / 2, p.to[0], p.to[1], alpha(p.col, 0.8));
    }
    const q = popAt(this.age, 1.4);
    if (q) pill(ctx, c, 'holds exactly two', BIG.x, 452, { bg: c.accent, size: 16, display: true, ...q });
    const name = popAt(this.age, 2.0);
    if (name) {
      pill(ctx, c, this._full ? 'NADH' : 'NAD+', BIG.x, 496, {
        bg: this._full ? c.s4 : c.s5, size: 20, display: true, ...name,
      });
    }
    const r = this._fillAge >= 0 ? popAt(this._fillAge, 0) : popAt(this.age, 2.6);
    pill(ctx, c, this._full ? 'full: NADH, no charge' : 'empty: NAD+, one charge', 528, 496, {
      bg: this._full ? c.s4 : c.s5, size: 15, ...(r || {}),
    });
  }

  // -- beats 1 and 2: the same bench --------------------------------------------------------

  _bench(ctx, c, t) {
    const s = this._s, st = this.stage;
    const rule = st === S_RULE;
    drawHill(ctx, c, {
      t,
      big: rule && this._seen.hand,
      nadhThing: !s.onHill,
      nadhTag: s.onHill ? false : (s.full ? 'NADH' : 'NAD+'),
      nadhN: s.full ? 2 : 0,
      lit: this._stepU > 0 ? Math.min(STEPS - 1, Math.floor(this._stepU * STEPS)) : -1,
      stair: rule,
      tag: false,
    });
    drawShelf(ctx, c, 18, 392, 172);
    pill(ctx, c, 'glucose', 60, 150, { bg: c.s2, size: 14 });
    const p = chainPt(s.watch);
    drawChain(ctx, c, { t, watch: s.watch, hot: s.busy && !s.full ? 1 : 0 });
    drawScore(ctx, c, p.x, L.plate.y, s.score, {
      bg: s.done ? c.s6 : c.labelMuted,
      pop: this._stripAge >= 0 ? popAt(this._stripAge, 0) : null,
    });
    pill(ctx, c, CARBONS[s.watch].id, p.x + 58, L.plate.y, { bg: c.labelMuted, size: 14 });
    leader(ctx, p.x, L.plate.y + 19, p.x, p.y - L.chainR - 4, alpha(c.accent, 0.75));
    if (s.onHill) {
      drawBucket(ctx, c, PARK.x, PARK.y, PARK.s, t, { n: 2, label: false, charge: false, bob: !s.busy, mood: 'happy' });
      pill(ctx, c, 'NADH', PARK.x - 68, PARK.y + 8, { bg: c.s4, size: 15 });
      leader(ctx, PARK.x - 40, PARK.y + 8, PARK.x - 22, PARK.y, alpha(c.s4, 0.8));
    } else {
      drawBucket(ctx, c, s.x, s.y, 1, t, { n: s.n, proton: s.proton, label: false, bob: !s.busy, mood: s.full ? 'happy' : 'flat' });
      this._flight(ctx, c, t, p);
    }
    const ox = CARBONS[s.watch].ox;
    chipRow(ctx, c, 200, L.recY, [
      { text: s.full ? 'NADH: 2 electrons' : 'NAD+: empty bucket', bg: s.full ? c.s4 : c.s5 },
      { text: `${CARBONS[s.watch].id}: ${ox > 0 ? '+' : ox < 0 ? '\\u2212' : ''}${Math.abs(ox)}`, bg: c.labelMuted },
      { text: s.done ? `${CARBONS[s.watch].id}: +${s.score}` : 'score: not yet', bg: s.done ? c.s6 : c.labelMuted },
    ], { size: 14 });
    if (st === S_STRIP) this._stripChips(ctx, c, t, s);
    if (st === S_RULE) this._ruleChips(ctx, c, t, s);
  }

  _flight(ctx, c, t, p) {
    const s = this._s;
    if (!s.docked || s.done) return;
    const ring = { x: s.x + 26, y: s.y - 24 };
    const from = { x: p.x + L.chainR + 4, y: p.y + 2 };
    const take = s.takeU, pu = s.protonU;
    for (let i = 0; i < 2; i++) {
      const u = Math.max(0, Math.min(1, take * 1.7 - i * 0.3));
      if (u <= 0) continue;
      const e = 0.5 - 0.5 * Math.cos(Math.PI * u);
      drawElectron(ctx, c, from.x + (ring.x - 6 + i * 12 - from.x) * e,
        from.y + (ring.y - from.y) * e - Math.sin(u * Math.PI) * 26, 7, t);
    }
    if (pu > 0 && pu < 1) {
      const e = 0.5 - 0.5 * Math.cos(Math.PI * pu);
      drawElectron(ctx, c, from.x + (ring.x - from.x) * e, from.y + (ring.y + 11 - from.y) * e, 5, t, { col: c.glass });
    }
  }

  _stripChips(ctx, c, t, s) {
    if (s.busy) return;
    const rows = [
      { at: 0.3, y: 300, text: 'score up: oxidised', col: c.s6 },
      { at: 0.9, y: 336, text: 'not to oxygen', col: c.labelMuted },
      { at: 1.5, y: 372, text: 'into an NAD+', col: c.s4 },
      { at: 2.1, y: 408, text: 'NADH floats away', col: c.s1 },
      { at: 2.7, y: 444, text: 'it carries electrons', col: c.accent },
    ];
    for (const r of rows) {
      const pop = popAt(this.age, r.at);
      if (pop) pill(ctx, c, r.text, W - 20, r.y, { bg: r.col, size: 15, align: 'right', ...pop });
    }
    if (!s.done) hintPill(ctx, c, 'watch the strip', W / 2, L.hintY, t);
  }

  _ruleChips(ctx, c, t, s) {
    if (this._handAge < 0 && this._seen.hand) {
      const rows = [
        { y: 408, a: 'from carbon: a poor puller', b: 'to a better puller only' },
        { y: 442, a: 'water is not: they stay', b: 'oxygen: not face to face' },
      ];
      for (const r of rows) {
        const p1 = popAt(this.age, 0.2 + (r.y - 408) / 68);
        const p2 = popAt(this.age, 0.5 + (r.y - 408) / 68);
        if (p1) pill(ctx, c, r.a, W / 2 - 8, r.y, { bg: c.labelMuted, size: 15, align: 'right', ...p1 });
        if (p2) pill(ctx, c, r.b, W / 2 + 8, r.y, { bg: c.s1, size: 15, align: 'left', ...p2 });
      }
      pill(ctx, c, 'one step at a time, never one drop', W / 2, 490, { bg: c.good, size: 15 });
      return;
    }
    if (this._stepU > 0) {
      const rung = Math.min(STEPS - 1, Math.floor(this._stepU * STEPS));
      for (let i = 0; i <= rung; i++) {
        const sx = HILL_X.stair0 + (HILL_X.stairN - HILL_X.stair0) * ((i + 1) / STEPS);
        drawElectron(ctx, c, sx - 6, hillTrack().y(sx) - 22, 6.5, t, { mark: false });
      }
      const p = popAt(this._handAge, 0.4);
      if (p) pill(ctx, c, 'one step down, then the next', 512, 286, { bg: c.good, size: 15, ...p });
      return;
    }
    hintPill(ctx, c, 'try the hand-on', W / 2, L.hintY, t);
  }

  // -- beat 3: the line that nails it -------------------------------------------------------

  _nails(ctx, c, t) {
    drawBucket(ctx, c, W / 2, 150, 1.15, t, { n: 2, proton: true, label: false, bob: true, mood: 'happy' });
    pill(ctx, c, 'NADH', W / 2, 216, { bg: c.s4, size: 16 });
    const rows = [
      { at: 0.4, y: 300, text: 'NAD+ is an empty bucket for two electrons', col: c.s5 },
      { at: 1.5, y: 368, text: 'a carbon stripped fills it into NADH', col: c.s4 },
      { at: 2.6, y: 436, text: 'NADH carries them a bare step down the Hill', col: c.s1 },
    ];
    for (const r of rows) {
      const pop = popAt(this.age, r.at);
      if (pop) pill(ctx, c, r.text, W / 2, r.y, { bg: r.col, size: 16, ...pop });
    }
    const q = popAt(this.age, 3.4);
    if (q) pill(ctx, c, 'to where the staircase begins', W / 2, 490, { bg: c.accent, size: 16, display: true, ...q });
  }

  // -- beat 4: three characters ---------------------------------------------------------------

  _three(ctx, c, t) {
    drawShelf(ctx, c, 18, 662, 452);
    const base = 430;
    drawCarbonBig(ctx, c, CAST[0].x, base);
    drawBucket(ctx, c, CAST[1].x, base - 54, 1.5, t, { n: 2, label: false, charge: false, bob: true, mood: 'happy' });
    drawStairBig(ctx, c, CAST[2].x, base, t);
    // the pair's road: carbon to carrier to staircase
    const path = [[CAST[0].x + 42, base - 34], [CAST[0].x + 108, base - 34],
      [CAST[1].x + 39, base - 90], [CAST[2].x - 46, base - 86]];
    for (let i = 0; i < path.length - 1; i++) {
      ctx.strokeStyle = alpha(c.s1, 0.5);
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(path[i][0], path[i][1]);
      ctx.lineTo(path[i + 1][0], path[i + 1][1]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    for (const [x, y] of path) drawElectron(ctx, c, x, y, 7.5, t, { mark: false });
    CAST.forEach((k, i) => {
      const pop = popAt(this.age, 0.4 + i * 0.5);
      if (!pop) return;
      pill(ctx, c, k.name, k.x, 462, { bg: k.col(c), size: 16, ...pop });
      const q = popAt(this.age, 1.0 + i * 0.5);
      if (q) pill(ctx, c, k.does, k.x, 496, { bg: c.labelMuted, size: 15, ...q });
    });
    const f = popAt(this.age, 2.4);
    if (f) pill(ctx, c, 'one story, three parts', W / 2, 40, { bg: c.accent, size: 16, display: true, ...f });
  }
}

/** The carbon of the last beat, big and rueful: it has let the pair go. */
function drawCarbonBig(g, c, x, base) {
  const col = mix(c.waste, c.labelMuted, 0.25);
  const r = 34;
  const y = base - 36;
  g.save();
  g.beginPath();
  g.arc(x, y + r * 0.12, r, 0, Math.PI * 2);
  g.fillStyle = darken(col, 0.35);
  g.fill();
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = col;
  g.fill();
  ellipse(g, x - r * 0.34, y - r * 0.42, r * 0.3, r * 0.17, -0.5);
  g.fillStyle = lighten(col, 0.55);
  g.fill();
  const ink = darken(col, 0.72);
  for (const sg of [-1, 1]) {
    g.beginPath();
    g.moveTo(x + sg * r * 0.44, y - r * 0.2);
    g.lineTo(x + sg * r * 0.2, y - r * 0.06);
    g.strokeStyle = ink;
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.stroke();
  }
  g.beginPath();
  g.arc(x, y + r * 0.46, r * 0.22, 1.15 * Math.PI, 1.85 * Math.PI);
  g.strokeStyle = ink;
  g.lineWidth = 3;
  g.stroke();
  g.restore();
}

/** The staircase of the last beat, as a small stepped character with a face. */
function drawStairBig(g, c, x, base) {
  const col = c.warning;
  for (let i = 0; i < 4; i++) {
    const w = 30 - i * 5, h = 20 + i * 16;
    rr(g, x - 44 + i * 20, base + 6 - h, w, h, 4);
    g.fillStyle = i % 2 ? col : darken(col, 0.3);
    g.fill();
  }
  const hx = x - 24, hy = base - 88;
  g.beginPath();
  g.arc(hx, hy + 3, 19, 0, Math.PI * 2);
  g.fillStyle = darken(col, 0.35);
  g.fill();
  g.beginPath();
  g.arc(hx, hy, 19, 0, Math.PI * 2);
  g.fillStyle = col;
  g.fill();
  ellipse(g, hx - 6, hy - 6, 5.5, 3.2, -0.5);
  g.fillStyle = mix(col, c.label, 0.55);
  g.fill();
  for (const sg of [-1, 1]) {
    ellipse(g, hx + sg * 7, hy - 1, 2.9, 3.8);
    g.fillStyle = darken(col, 0.75);
    g.fill();
  }
  g.beginPath();
  g.arc(hx, hy + 5, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  g.strokeStyle = darken(col, 0.75);
  g.lineWidth = 2.5;
  g.lineCap = 'round';
  g.stroke();
}
