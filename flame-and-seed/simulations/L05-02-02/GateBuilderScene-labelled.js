/**
 * GateBuilderScene-labelled - blk-l05-02-02-s03 (explain). The two designs laid
 * out with the words on: the belt that decides whether a protein sits in the
 * wall at all, the pore that chooses by width and by lining, the road-not-a-
 * pump rule, the carrier that flips on the fit, the summary, and cholera's
 * held-open chloride channel losing litres a day.
 *
 * Beats (six paragraphs, splitSteps() counts 6):
 *   0 Belt     - oily belt: it sits. Polar all over: water squeezes it out.
 *   1 Pore     - a polar tube; choose the width and the lining; the tightest
 *                pore is a filter whose cage takes potassium and not the
 *                smaller sodium.
 *   2 Road     - a road, not a pump: what goes through goes downhill.
 *   3 Carrier  - a pocket that fits one molecule; the fit bends it; it flips.
 *   4 Both     - a shaped tube, a shaped pocket: both choosy, both downhill.
 *   5 Gut      - cholera's toxin holds a chloride channel open: litres a day.
 *
 * Canvas: the same apparatus as the builder scene, replayed one claim at a
 * time; labels are chips and short rows only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, drawCard, leader, font, alpha, mix, darken, lighten, ellipse, rr, drawWall,
} from '../shared/StoryKit.js';
import {
  BOX, WALLX, WALLT, WALL_R, GATE, TUBES, LININGS, VERDICT, passage, GateRig, MAX_IN, bodyWidth, drawGate, drawPush, drawBall,
} from './GateKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
];
const S_BELT = 0, S_PORE = 1, S_ROAD = 2, S_CARRIER = 3, S_BOTH = 4, S_GUT = 5;
const CARD = { x: 456, y: 84, w: 200, h: 324 };
const RUN_S = 6;

export class GateBuilderSceneLabelled extends StoryScene {
  static CONTINUOUS = false;      // every run is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two designs for crossing a membrane wall. A protein with an oily belt sits in the wall; a polar one is squeezed ' +
    'out by water. A channel protein has a polar tube: a charged lining lets the opposite ions through and turns the ' +
    'rest away, and the narrowest pore is a filter whose oxygens close on the bare potassium ion, which is why potassium ' +
    'and not the smaller sodium goes through. What goes through a channel goes downhill, from crowded to not crowded, ' +
    'and a channel can never push uphill. A carrier instead has a pocket that fits one molecule: the fit bends the ' +
    'protein and it flips, dropping the molecule off on the far side. Cholera toxin holds a chloride channel open, so ' +
    'chloride and then water pour into the gut and litres are lost.';

  static CONTROLS = [
    { type: 'select', id: 'width', label: 'Pore:', options: [
      { value: 'roomy', label: 'roomy, 430 pm' }, { value: 'narrow', label: 'narrow, 380 pm' },
      { value: 'tight', label: 'tight filter, 345 pm' },
    ] },
    { type: 'select', id: 'lining', label: 'Lining:', options: [
      { value: 'polar', label: 'polar' }, { value: 'minus', label: 'minus (-)' }, { value: 'plus', label: 'plus (+)' },
    ] },
    { type: 'button', id: 'uphill', label: 'Try to push it uphill' },
    { type: 'button', id: 'again', label: 'Run the flip again' },
    { type: 'button', id: 'toxin', label: 'Let the toxin in' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new GateRig();
    this._found = false;
    this._tried = false;
    this._flip = -1;
    this._shownIn = 0;
    this._shownL = 0;
    this._readT = -1;
  }

  // -- beats -------------------------------------------------------------------

  enter(stage) {
    const carrier = stage === S_CARRIER;
    this._rig = new GateRig({
      mode: carrier ? 'carrier' : 'channel',
      seated: true,
      outside: stage === S_ROAD ? ['na'] : stage === S_PORE ? ['na', 'k', 'cl'] : stage === S_GUT ? [] : ['glu'],
      tube: stage === S_BELT || stage === S_GUT ? 'roomy' : 'narrow',
      // the gut pore is plain: on that beat the toxin is what makes it flow,
      // so it must not wear the minus marks that turn chloride away
      lining: stage === S_BELT || stage === S_GUT ? 'polar' : 'minus',
      cap: stage === S_ROAD ? 3 : 0,
      toxin: stage === S_GUT,
    });
    if (stage === S_ROAD) this._rig.inN.na = 2;   // two already inside: there is a gradient
    this._found = false;
    this._tried = false;
    this._flip = stage === S_BOTH ? 0 : -1;
    this._shownIn = 0;
    this._shownL = 0;
    this._readT = -1;
    if (stage === S_PORE || stage === S_ROAD || stage === S_CARRIER) this._rig.startRun(stage === S_CARRIER ? 9 : RUN_S);
  }

  isControlHidden(id) {
    const st = this.stage;
    if (id === 'width' || id === 'lining') return st !== S_PORE && st !== S_BOTH;
    if (id === 'uphill') return st !== S_ROAD;
    if (id === 'again') return st !== S_CARRIER && st !== S_BOTH;
    if (id === 'toxin') return st !== S_GUT;
    return true;
  }

  isControlDisabled() { return !!this._rig.run; }

  getControlValue(id) {
    if (id === 'width') return this._rig.tube;
    if (id === 'lining') return this._rig.lining;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const r = this._rig;
    if (id === 'width' && TUBES[value]) { r.tube = value; r.startRun(RUN_S); }
    else if (id === 'lining' && LININGS[value]) { r.lining = value; r.startRun(RUN_S); }
    else if (id === 'uphill') { r.pump = 1; this._tried = true; }
    else if (id === 'again') {
      if (this.stage === S_BOTH) this._flip = 0;
      else { r.startRun(9); this._found = false; }
    } else if (id === 'toxin') { r.open = true; r.startRun(5); }
    this.requestUiUpdate?.();
  }

  // -- the runs ----------------------------------------------------------------

  update(d) {
    const r = this._rig;
    if (this._flip >= 0) {
      this._flip += d / 2.4;
      if (this._flip > 1.4) this._flip = -1;
    }
    r.step(d);
    if (this._tried && !this._found && r.pump <= 0) {
      this._found = true;
      this.celebrate(WALLX + 30, 250, 22);
    }
    // the read-outs move at most twice a second, so the numbers never crawl
    if (this.clock - this._readT > 0.5) {
      this._readT = this.clock;
      this._shownIn = r.inN.glu;
      this._shownL = Math.floor(r.litres * 10) / 10;
    }
  }

  busy() { return this._flip >= 0 || this._rig.busy; }

  // -- drawing -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const r = this._rig;
    if (this.stage === S_BOTH) this._drawBoth(ctx, c);
    else {
      r.draw(ctx, c, t);
      this._drawSides(ctx, c);
      if (this.stage === S_BELT) this._drawBeltPair(ctx, c, t);
      if (this.stage === S_ROAD && r.pump > 0) this._drawPump(ctx, c);
      this._drawBeatChips(ctx, c, t);
    }
    this._drawCard(ctx, c);
  }

  _drawSides(ctx, c) {
    const gut = this.stage === S_GUT;
    pill(ctx, c, gut ? 'blood' : 'outside', BOX.x0 + 4, BOX.y0 - 16, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, gut ? 'gut' : 'inside the cell', BOX.x1 - 4, BOX.y0 - 16, { bg: c.labelMuted, size: 14, align: 'right' });
    const cy = 250;
    pill(ctx, c, 'oily tails', WALL_R + 14, cy, { bg: c.warning, size: 14, align: 'left' });
    leader(ctx, WALL_R + 12, cy, WALL_R + 2, cy, alpha(c.label, 0.4));
  }

  /** beat 0: the same wall, one protein in it and one on the bench */
  _drawBeltPair(ctx, c, t) {
    drawGate(ctx, c, 62 + Math.sin(t * 7) * 2.5, GATE.y, {
      w: bodyWidth(TUBES.roomy.gap), mode: 'channel', gap: TUBES.roomy.gap, lining: 'polar', belt: 'polar', t,
    });
    drawPush(ctx, c, WALLX - 30, 250, (t * 0.5) % 1);
    const q = popAt(this.age, 0.4);
    if (q) {
      pill(ctx, c, 'sits in the wall', WALLX - WALLT / 2 - 14, BOX.y0 + 34, { bg: c.good, size: 15, align: 'right', ...q });
      pill(ctx, c, 'squeezed out', 116, BOX.y1 - 24, { bg: c.bad, size: 15, ...q });
      leader(ctx, WALLX - WALLT / 2 - 16, BOX.y0 + 34, WALLX - WALLT / 2 - 2, GATE.y + 16, alpha(c.label, 0.4));
    }
  }

  /** beat 2: the learner pushes; the channel refuses */
  _drawPump(ctx, c) {
    const a = Math.min(1, this._rig.pump / 0.4);
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 3; i++) {
      const px = WALL_R + 40 + i * 26;
      for (const dy of [-13, 0, 13]) {
        ctx.beginPath();
        ctx.moveTo(px + 11, 250 + dy - 9);
        ctx.lineTo(px, 250 + dy);
        ctx.lineTo(px + 11, 250 + dy + 9);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /** the one or two labels that belong to this beat */
  _drawBeatChips(ctx, c, t) {
    const r = this._rig;
    const st = this.stage;
    const pop = (at, text, bg, x, y, size = 15) => {
      const q = popAt(this.age, at);
      if (q) pill(ctx, c, text, x, y, { bg, size, ...q });
    };
    if (st === S_PORE) {
      pop(0.5, 'water and small ions go straight down', c.s1, W / 2, 442);
      pop(1.6, r.lining === 'polar' ? 'a polar pore: not choosy' : 'the lining chooses', c.accent, W / 2, 478);
    }
    if (st === S_ROAD) {
      pop(0.5, 'downhill, by diffusion', c.s1, W / 2, 442);
      if (!this._tried) pill(ctx, c, 'try to push it uphill', W / 2, 478, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      else pop(0.1, 'a channel cannot push uphill', c.warning, W / 2, 478);
    }
    if (st === S_CARRIER) {
      const step = {
        wait: 'the pocket waits, open outside', bind: 'one glucose fits',
        bend: 'the fit bends the piece', flip: 'it flips to face inside',
        open: 'the glucose falls out', back: 'and it flips back',
      }[r.car.phase];
      if (step) pill(ctx, c, step, W / 2, 442, { bg: c.accent, size: 15 });
      pop(0.4, 'a pocket, not a tube', c.s5, W / 2, 478);
    }
    if (st === S_GUT) {
      const q = popAt(this.age, 0.3);
      if (q) pill(ctx, c, 'the toxin', WALLX, BOX.y0 + 32, { bg: c.s6, size: 14, ...q });
      leader(ctx, WALLX, BOX.y0 + 46, WALLX, GATE.y + 16, alpha(c.label, 0.5));
      if (!r.open) pill(ctx, c, 'the toxin holds it open', W / 2, 442, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      else pill(ctx, c, 'held open: it never shuts', W / 2, 442, { bg: c.s6, size: 15 });
    }
  }

  // -- beat 4: the two designs side by side -------------------------------------

  _drawBoth(ctx, c) {
    const u = this._flip < 0 ? 0 : Math.max(0, Math.min(1, this._flip / 0.7));
    const back = this._flip < 0 ? 0 : Math.max(0, Math.min(1, (this._flip - 0.7) / 0.7));
    const two = [
      { x: 26, title: 'channel', sub: 'a shaped tube', kind: 'channel', pick: 'width, lining' },
      { x: 240, title: 'carrier', sub: 'a shaped pocket', kind: 'carrier', pick: 'the fit' },
    ];
    for (const p of two) {
      drawCard(ctx, c, p.x, 96, 200, 214);
      pill(ctx, c, p.title, p.x + 100, 122, { bg: c.s5, size: 15 });
      this._miniGate(ctx, c, p.x + 100, 182, p.kind, u, back);
      this._text(ctx, c, p.sub, p.x + 100, 244, c.label, 14, 'center');
      this._text(ctx, c, 'chooses', p.x + 12, 274, c.labelMuted, 14, 'left');
      this._text(ctx, c, p.pick, p.x + 188, 274, c.label, 14, 'right');
      this._text(ctx, c, 'goes', p.x + 12, 296, c.labelMuted, 14, 'left');
      this._text(ctx, c, 'downhill', p.x + 188, 296, c.good, 14, 'right');
    }
    const q = popAt(this.age, 0.3);
    if (q) pill(ctx, c, 'both choosy', W / 2, 346, { bg: c.s1, size: 15, ...q });
    const q2 = popAt(this.age, 0.9);
    if (q2) pill(ctx, c, 'both only downhill', W / 2, 386, { bg: c.s5, size: 15, ...q2 });
  }

  _miniGate(ctx, c, cx, cy, kind, u, back) {
    const near = Math.max(0, Math.min(1, u - back));
    const col = c.s5;
    for (let i = 0; i < 4; i++) {
      for (const s of [-1, 1]) {
        const by = cy - 33 + i * 22;
        const bx = cx + s * (kind === 'carrier' ? 30 - 14 * near : 26);
        ctx.beginPath();
        ctx.arc(bx, by + 1, 8, 0, Math.PI * 2);
        ctx.fillStyle = darken(col, 0.4);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bx, by, 8, 0, Math.PI * 2);
        ctx.fillStyle = i > 0 && i < 3 ? c.warning : col;
        ctx.fill();
        ellipse(ctx, bx - 2.4, by - 2.6, 2.4, 1.5, -0.5);
        ctx.fillStyle = lighten(col, 0.6);
        ctx.fill();
      }
    }
    if (kind === 'channel') {
      rr(ctx, cx - 8, cy - 40, 16, 80, 8);
      ctx.fillStyle = mix(c.bgSurface, c.water, 0.35);
      ctx.fill();
      for (let i = 0; i < 3; i++) drawBall(ctx, c, i === 1 ? 'cl' : 'na', cx, cy - 22 + i * 22, { alpha: 0.95 });
    } else {
      const px = cx - 30 + 60 * near;
      ctx.beginPath();
      ctx.arc(px, cy, 17, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgDeep, c.s5, 0.2);
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.stroke();
      if (near > 0.12 && near < 0.88) drawBall(ctx, c, 'glu', px, cy, {});
    }
  }

  // -- the read-out card ---------------------------------------------------------

  _drawCard(ctx, c) {
    const r = this._rig;
    const st = this.stage;
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    this._text(ctx, c, {
      [S_BELT]: 'the belt decides', [S_PORE]: 'the pore chooses', [S_ROAD]: 'a road, not a pump',
      [S_CARRIER]: 'the carrier', [S_BOTH]: 'both downhill', [S_GUT]: 'the gut',
    }[st], CARD.x + 14, CARD.y + 26, c.labelMuted, 14, 'left');

    if (st === S_BELT) {
      [['oily belt', 'sits', c.good], ['polar belt', 'out', c.bad], ['at the tails', 'oily', c.label],
        ['all over', 'polar', c.label]].forEach((row, i) => this._row(ctx, c, row[0], row[1], CARD.y + 76 + i * 34, row[2]));
      const q = popAt(this.age, 1.2);
      if (q) pill(ctx, c, 'water squeezes it out', CARD.x + CARD.w / 2, CARD.y + 250, { bg: c.accent, size: 14, ...q });
      return;
    }
    if (st === S_PORE) {
      // every row is read off the rig, so the card can never disagree with
      // the animation beside it, whatever the Pore and Lining controls say
      const tb = TUBES[r.tube];
      this._row(ctx, c, 'pore', `${tb.pm} pm`, CARD.y + 76, c.label);
      this._row(ctx, c, 'lining', LININGS[r.lining].label, CARD.y + 110, c.label);
      this._text(ctx, c, tb.cage ? 'a cage, not a sieve' : `at ${tb.pm} pm`,
        CARD.x + 14, CARD.y + 156, c.labelMuted, 14, 'left');
      ['k', 'na', 'cl'].forEach((key, i) => {
        const v = passage(key, r.tube, r.lining);
        const y = CARD.y + 190 + i * 40;
        drawBall(ctx, c, key, CARD.x + 22, y, { scale: 0.9 });
        this._text(ctx, c, VERDICT[v].text, CARD.x + 38, y, c[VERDICT[v].col], 14, 'left');
      });
      // the pill names the reason sodium is out, and only when that is the reason
      const q = popAt(this.age, 2.2);
      if (q && passage('na', r.tube, r.lining) === 'no grip') {
        pill(ctx, c, 'sodium is too small to hold', CARD.x + CARD.w / 2, CARD.y + 298, { bg: c.warning, size: 14, ...q });
      }
      return;
    }
    if (st === S_ROAD) {
      this._row(ctx, c, 'goes', 'downhill', CARD.y + 76, c.good);
      this._row(ctx, c, 'from', 'crowded', CARD.y + 110, c.label);
      this._row(ctx, c, 'to', 'not crowded', CARD.y + 144, c.label);
      this._row(ctx, c, 'a pump', 'never', CARD.y + 178, c.bad);
      this._row(ctx, c, 'across', String(Math.max(0, r.totalIn() - 2)), CARD.y + 240, c.label);
      if (this._tried) {
        const q2 = popAt(this.age, 0.1);
        if (q2) pill(ctx, c, 'nothing moved', CARD.x + CARD.w / 2, CARD.y + 300, { bg: c.warning, size: 15, ...q2 });
      }
      return;
    }
    if (st === S_CARRIER) {
      const n = this._shownIn;
      this._row(ctx, c, 'pocket', '1 glucose', CARD.y + 76, c.label);
      this._row(ctx, c, 'came in', `${n} of ${MAX_IN}`, CARD.y + 110, n ? c.good : c.labelMuted);
      this._row(ctx, c, 'the fit', 'bends it', CARD.y + 144, c.label);
      this._row(ctx, c, 'downhill', n >= MAX_IN ? 'level now' : 'yes', CARD.y + 178, n >= MAX_IN ? c.warning : c.good);
      const q = popAt(this.age, 1.6);
      if (q) pill(ctx, c, 'then it flips back', CARD.x + CARD.w / 2, CARD.y + 240, { bg: c.s5, size: 15, ...q });
      return;
    }
    if (st === S_BOTH) {
      [['channel', 'a tube', c.label], ['carrier', 'a pocket', c.label], ['choosy', 'both', c.good],
        ['downhill', 'both', c.good], ['a pump', 'neither', c.bad]].forEach((row, i) => this._row(ctx, c, row[0], row[1], CARD.y + 76 + i * 36, row[2]));
      const q = popAt(this.age, 1.2);
      if (q) pill(ctx, c, 'the pump comes next', CARD.x + CARD.w / 2, CARD.y + 288, { bg: c.accent, size: 14, ...q });
      return;
    }
    // the gut
    this._row(ctx, c, 'channel', r.open ? 'held open' : 'shut', CARD.y + 76, r.open ? c.bad : c.good);
    this._row(ctx, c, 'chloride', r.open ? 'pouring in' : 'outside', CARD.y + 110, c.s6);
    this._row(ctx, c, 'water', r.open ? 'follows' : 'outside', CARD.y + 144, c.s1);
    this._row(ctx, c, 'the gut', r.open ? 'filling' : 'dry', CARD.y + 178, c.label);
    this._text(ctx, c, 'lost', CARD.x + 14, CARD.y + 232, c.labelMuted, 14, 'left');
    this._text(ctx, c, `${this._shownL.toFixed(1)} L`, CARD.x + 14, CARD.y + 270, c.bad, 34, 'left', true);
    const q = popAt(this.age, 0.6);
    if (q) pill(ctx, c, '1 s here = 8 hours', CARD.x + CARD.w / 2, CARD.y + 302, { bg: c.labelMuted, size: 14, ...q });
  }

  _text(ctx, c, text, x, y, col, size, align, display) {
    ctx.fillStyle = col;
    ctx.font = font(c, 800, size, display);
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }

  _row(ctx, c, label, value, y, col) {
    this._text(ctx, c, label, CARD.x + 14, y, c.labelMuted, 14, 'left');
    this._text(ctx, c, value, CARD.x + CARD.w - 14, y, col, 15, 'right');
  }
}
