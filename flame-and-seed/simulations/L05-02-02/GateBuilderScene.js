/**
 * GateBuilderScene - blk-l05-02-02-s02 (observe, builder). Build a protein gate
 * and set it in the membrane wall: an oily belt with a polar tube sits in the
 * wall, a polar belt gets squeezed out, a narrow tube with a minus lining lets
 * sodium through and turns chloride away, a plus lining swaps them, and a
 * carrier with a pocket that fits glucose flips it in one at a time.
 *
 * Beats (splitSteps() counts 6):
 *   0 Lens      - the folded chain, the bilayer as the V.1 wall, balls with
 *                 their charges, times scaled.
 *   1 Oily      - belt: oily. Set it in the wall: it sits.
 *   2 Polar     - belt: polar. Set it in the wall: water squeezes it out.
 *   3 Selective - back to the oily belt, a narrow tube, a minus lining; add what
 *                 is outside and watch what passes. The tight filter takes
 *                 potassium and turns the smaller sodium away.
 *   4 Plus      - the lining becomes plus: the other ion comes through.
 *   5 Carrier   - carrier mode: a pocket that fits glucose, and flips when it is
 *                 full.
 *
 * Canvas: balls moving down a pore, a pocket travelling across the wall, water
 * shoving a loose protein out; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, drawCard, leader, font, alpha, mix, drawWall,
} from '../shared/StoryKit.js';
import {
  BOX, WALLX, GATE, SPECIES, TUBES, LININGS, ADD_SETS, VERDICT, MAX_IN,
  GateRig, drawBall, drawPush, drawPips,
} from './GateKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
];
const S_LENS = 0, S_OILY = 1, S_POLAR = 2, S_SEL = 3, S_PLUS = 4, S_CARRIER = 5;
const CARD = { x: 456, y: 84, w: 200, h: 198 };
const LOG = { x: 456, y: 296, w: 200, h: 112 };

export class GateBuilderScene extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A membrane wall with a protein gate you build. An oily belt sits in the wall; a polar belt is squeezed out by ' +
    'water. A narrow tube with a minus lining lets sodium through and turns chloride away, a plus lining swaps them, ' +
    'and the narrowest pore is a filter whose oxygens close on the bare potassium ion, which is why potassium and not ' +
    'the smaller sodium goes through. Switch to a carrier and glucose ' +
    'comes in one molecule at a time, only while there is more outside than in.';

  static CONTROLS = [
    { type: 'select', id: 'mode', label: 'Design:', options: [
      { value: 'channel', label: 'channel: a tube through' },
      { value: 'carrier', label: 'carrier: a pocket that flips' },
    ] },
    { type: 'select', id: 'belt', label: 'Belt:', options: [
      { value: 'oily', label: 'oily' }, { value: 'polar', label: 'polar' },
    ] },
    { type: 'select', id: 'tube', label: 'Tube:', options: [
      { value: 'roomy', label: 'roomy' }, { value: 'narrow', label: 'narrow' }, { value: 'tight', label: 'tight filter' },
    ] },
    { type: 'select', id: 'lining', label: 'Lining:', options: [
      { value: 'polar', label: 'polar' }, { value: 'minus', label: 'minus (-)' }, { value: 'plus', label: 'plus (+)' },
    ] },
    { type: 'select', id: 'add', label: 'Outside:', options: [
      { value: 'none', label: 'nothing' }, { value: 'sodium', label: 'sodium +' },
      { value: 'chloride', label: 'chloride -' }, { value: 'sugar', label: 'glucose' },
      { value: 'all', label: 'all three' },
    ] },
    { type: 'button', id: 'set', label: 'Set it in the wall' },
    { type: 'button', id: 'watch', label: 'Watch' },
  ];

  constructor(container, config) {
    super(container, config);
    this._log = [];
    this._shownIn = 0;
    this._verdict = null;
    this._results = null;
    this._won = false;
    this._readT = -1;
    this._rig = new GateRig();
  }

  // -- the Lens ----------------------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        for (let i = 0; i < 5; i++) {
          g.beginPath();
          g.arc(x - 22 + i * 11, y - (i % 2) * 9, 5, 0, Math.PI * 2);
          g.fillStyle = i % 2 ? c.s5 : c.s3;
          g.fill();
        }
      }, text: 'a folded bead chain', sub: '100 million \u00d7 up' },
      { icon: (g, x, y) => {
        g.fillStyle = mix(c.bgDeep, c.warning, 0.25);
        g.fillRect(x - 8, y - 13, 16, 26);
        for (const dx of [-11, 11]) for (const dy of [-8, 0, 8]) {
          g.beginPath();
          g.arc(x + dx, y + dy, 4.5, 0, Math.PI * 2);
          g.fillStyle = mix(c.s1, c.label, 0.4);
          g.fill();
        }
      }, text: 'the bilayer is the wall', sub: 'oily tails inside' },
      { icon: (g, x, y) => { g.save(); g.translate(x, y); g.scale(1.15, 1.15); drawBall(g, c, 'na', 0, 0, {}); g.restore(); },
        text: 'ions and sugars: marked balls', sub: 'times are scaled' },
    ];
  }

  // -- beats -------------------------------------------------------------------

  enter(stage) {
    const carrier = stage === S_CARRIER;
    this._rig = new GateRig({
      mode: carrier ? 'carrier' : 'channel',
      seated: stage > S_POLAR,
      outside: ADD_SETS[stage === S_CARRIER ? 'sugar' : stage >= S_SEL ? 'sodium' : 'none'],
      belt: 'oily',
      tube: stage === S_SEL || stage === S_PLUS ? 'narrow' : 'roomy',
      lining: stage === S_PLUS ? 'plus' : 'minus',
    });
    this._shownIn = 0;
    this._readT = -1;
    this._verdict = null;
    this._results = null;
    this._logging = false;
    this._won = false;
  }

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_LENS) return true;
    if (id === 'mode') return st < S_CARRIER;
    if (id === 'set') return st > S_POLAR;
    if (id === 'belt') return st === S_CARRIER;
    if (id === 'tube' || id === 'lining') return st < S_SEL || st > S_PLUS;
    if (id === 'add') return st < S_SEL;
    if (id === 'watch') return st < S_SEL;
    return false;
  }

  isControlDisabled() { return !!this._rig.run || this._rig.seatBusy; }

  getControlValue(id) {
    const r = this._rig;
    if (id === 'mode') return r.mode;
    if (id === 'belt') return r.belt;
    if (id === 'tube') return r.tube;
    if (id === 'lining') return r.lining;
    if (id === 'add') return Object.keys(ADD_SETS).find((k) => ADD_SETS[k].join() === r.outside.join()) ?? 'none';
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const r = this._rig;
    if (id === 'mode' && (value === 'channel' || value === 'carrier')) {
      r.mode = value;
      r.car.phase = null;
      r.car.held = null;
      r.seatU = 1;
      r.pushU = 0;
      r.seatPh = 'idle';
    } else if (id === 'belt' && r.belt !== value) {
      if (this.stage >= S_SEL) r.seat(value);
      else { r.belt = value; r.seatU = 0; r.pushU = 0; r.seatPh = 'idle'; }
    } else if (id === 'tube' && TUBES[value]) r.tube = value;
    else if (id === 'lining' && LININGS[value]) r.lining = value;
    else if (id === 'add' && ADD_SETS[value]) r.setOutside(ADD_SETS[value]);
    else if (id === 'set') r.seat(r.belt);
    else if (id === 'watch') {
      r.startRun(6);
      this._results = null;
      this._logging = false;
      this._verdict = null;
      this._shownIn = 0;
      this._readT = this.clock;
    }
    this.requestUiUpdate?.();
  }

  // -- the run -----------------------------------------------------------------

  update(d) {
    const r = this._rig;
    const ev = r.step(d);
    if (ev === 'sits') this._verdict = { ok: true, text: 'sits in the wall' };
    if (ev === 'squeezed') this._verdict = { ok: false, text: 'squeezed out' };
    if (ev === 'delivered' && !this._won && this.stage === S_CARRIER) {
      this._won = true;
      this.celebrate(BOX.x1 - 92, 252, 24);
    }
    // balls still in the water keep arriving after the watch stops, so the
    // running totals and the log line both wait for the last one to land
    if (ev === 'runEnd') this._logging = true;
    if (r.outside.length && (r.run || r.trav.length)) this._results = this._readResults();
    if (this._logging && !r.run && !r.trav.length) { this._logging = false; this._logRun(); }
    if (this.clock - this._readT > 0.6) {
      this._readT = this.clock;
      this._shownIn = r.inN.glu;
    }
  }

  _readResults() {
    const r = this._rig;
    return r.outside.map((k) => ({ key: k, v: r.verdict(k), n: r.passN[k] + r.repN[k] + r.bigN[k] }));
  }

  _logRun() {
    const r = this._rig;
    if (r.mode === 'carrier') this._push(`carrier: ${r.inN.glu} glucose in`);
    else this._push(`${TUBES[r.tube].label}, ${LININGS[r.lining].label.split(' ')[0]}: ${r.totalIn()} in`);
    this._results = this._readResults();
  }

  _push(line) {
    this._log.push(line);
    if (this._log.length > 3) this._log.shift();
  }

  busy() { return this._rig.busy; }

  // -- drawing -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const r = this._rig;
    r.draw(ctx, c, t);
    if (this.stage === S_LENS) return;

    pill(ctx, c, 'outside', BOX.x0 + 4, BOX.y0 - 16, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'inside the cell', BOX.x1 - 4, BOX.y0 - 16, { bg: c.labelMuted, size: 14, align: 'right' });
    let px = 18;
    if (this.stage < S_CARRIER) {
      px += pill(ctx, c, `${TUBES[r.tube].label} tube`, px, 32, { bg: c.s5, size: 14, align: 'left' }).w + 8;
      px += pill(ctx, c, LININGS[r.lining].label, px, 32, { bg: c.s1, size: 14, align: 'left' }).w;
    } else {
      pill(ctx, c, 'carrier: a pocket that flips', px, 32, { bg: c.s5, size: 14, align: 'left' });
    }
    // the belt label rides with the gate, wherever it is
    const gx = r.x + r.w / 2;
    const q = popAt(this.age, 0.3);
    if (q) pill(ctx, c, r.belt === 'oily' ? 'oily belt' : 'polar belt', gx, BOX.y0 + 34, { bg: r.belt === 'oily' ? c.warning : c.s1, size: 14, ...q });
    leader(ctx, gx, BOX.y0 + 48, gx, GATE.y + 8, alpha(c.label, 0.5));
    if (r.pushU > 0) drawPush(ctx, c, WALLX - 24, 250, r.pushU);

    this._drawCard(ctx, c);
    this._drawLog(ctx, c);
    if (this.stage === S_CARRIER) this._drawCarrier(ctx, c);
    else this._drawVerdict(ctx, c, t);
  }

  _drawVerdict(ctx, c, t) {
    const r = this._rig;
    if (this._verdict) {
      const q = popAt(this.age, 0.1);
      if (q) pill(ctx, c, this._verdict.text, W / 2, 442, { bg: this._verdict.ok ? c.good : c.bad, size: 15, ...q });
    }
    if (this._results) {
      let x = 22;
      for (const res of this._results) {
        x += pill(ctx, c, SPECIES[res.key].label, x, 478, { bg: c.s5, size: 14, align: 'left' }).w + 6;
        x += pill(ctx, c, `${res.n} ${VERDICT[res.v].text}`, x, 478, { bg: c[VERDICT[res.v].col], size: 14, align: 'left' }).w + 16;
      }
      return;
    }
    if (r.busy) return;
    const hint = this._verdict ? 'set it in again to check'
      : {
        [S_OILY]: 'press Set it in the wall',
        [S_POLAR]: r.belt === 'polar' ? 'now set it in the wall' : 'pick a polar belt, then set it in',
        [S_SEL]: r.outside.length ? 'press Watch to see what passes' : 'add what is outside, then Watch',
        [S_PLUS]: r.lining === 'plus' ? 'press Watch to see it' : 'change the lining to plus, then Watch',
      }[this.stage];
    if (hint) pill(ctx, c, hint, W / 2, this._verdict ? 478 : 450, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  _drawCarrier(ctx, c) {
    const r = this._rig;
    const u = popAt(this.age, 0.4);
    if (u) pill(ctx, c, 'a pocket that fits one glucose', W / 2, 442, { bg: c.s5, size: 15, ...u });
    const n = this._shownIn;
    pill(ctx, c, `glucose inside: ${n}`, BOX.x1 - 4, BOX.y1 - 44, { bg: c.s2, size: 15, align: 'right' });
    drawPips(ctx, c, BOX.x1 - 116, BOX.y1 - 20, MAX_IN, MAX_IN - n, c.s2);
    const step = {
      wait: 'pocket open, waiting', bind: 'the glucose fits', bend: 'the fit bends the piece',
      flip: 'it flips to face inside', open: 'the glucose falls out', back: 'and it flips back',
    }[r.car.phase];
    if (step) pill(ctx, c, step, W / 2, 478, { bg: c.accent, size: 15 });
    else if (n >= MAX_IN) pill(ctx, c, 'inside as full as outside', W / 2, 478, { bg: c.labelMuted, size: 15 });
    else pill(ctx, c, r.outside.includes('glu') ? 'press Watch to see it flip' : 'add glucose outside, then Watch', W / 2, 478, { bg: c.accent, size: 15 });
  }

  _drawCard(ctx, c) {
    const r = this._rig;
    const st = this.stage;
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    this._head(ctx, c, st <= S_POLAR ? 'your design' : st <= S_PLUS ? 'what passes' : 'the carrier', CARD.x + 14, CARD.y + 24);
    if (st <= S_POLAR) {
      const rows = [
        ['shape', r.mode === 'carrier' ? 'pocket' : 'tube'],
        ['belt', r.belt],
        ['tube', st >= S_SEL ? `${TUBES[r.tube].pm} pm` : 'polar'],
        ['lining', LININGS[r.lining].label.split(' ')[0]],
        ['in wall', r.seated ? 'yes' : r.pushU > 0 ? 'no' : 'not yet'],
      ];
      rows.forEach((row, i) => this._row(ctx, c, row[0], row[1], CARD.x + 14, CARD.y + 62 + i * 28, CARD.w - 28, i === 4 && r.seated ? c.good : c.label));
      return;
    }
    if (st <= S_PLUS) {
      const keys = r.outside.length ? r.outside : ['none'];
      if (keys[0] === 'none') {
        this._row(ctx, c, 'nothing outside', 'add some', CARD.x + 14, CARD.y + 78, CARD.w - 28, c.labelMuted);
        return;
      }
      keys.forEach((k, i) => {
        const y = CARD.y + 64 + i * 44;
        const v = r.verdict(k);
        const col = c[VERDICT[v].col];
        drawBall(ctx, c, k, CARD.x + 24, y - 8, { scale: 0.9 });
        this._text(ctx, c, SPECIES[k].label, CARD.x + 40, y - 9, c.label, 15, 'left');
        this._text(ctx, c, String(r.passN[k]), CARD.x + CARD.w - 14, y - 9, r.passN[k] ? col : c.labelMuted, 18, 'right', true);
        this._text(ctx, c, VERDICT[v].text, CARD.x + CARD.w - 14, y + 12, col, 14, 'right');
      });
      return;
    }
    const n = this._shownIn;
    const rows = [
      ['pocket', '1 glucose'],
      ['came in', `${n} of ${MAX_IN}`],
      ['one by one', n > 0 ? 'yes' : 'no'],
      ['downhill', n >= MAX_IN ? 'level' : 'yes'],
    ];
    rows.forEach((row, i) => this._row(ctx, c, row[0], row[1], CARD.x + 14, CARD.y + 62 + i * 30, CARD.w - 28, i === 3 && n >= MAX_IN ? c.warning : c.label));
  }

  _drawLog(ctx, c) {
    drawCard(ctx, c, LOG.x, LOG.y, LOG.w, LOG.h);
    this._head(ctx, c, 'your runs', LOG.x + 14, LOG.y + 24);
    if (!this._log.length) this._text(ctx, c, 'nothing yet', LOG.x + 14, LOG.y + 60, c.labelMuted, 14, 'left');
    this._log.forEach((line, i) => {
      this._text(ctx, c, line, LOG.x + 14, LOG.y + 54 + i * 24, i === this._log.length - 1 ? c.label : c.labelMuted, 14, 'left');
    });
  }

  _head(ctx, c, text, x, y) {
    this._text(ctx, c, text, x, y, c.labelMuted, 14, 'left');
  }

  _text(ctx, c, text, x, y, col, size, align, display) {
    ctx.fillStyle = col;
    ctx.font = font(c, 800, size, display);
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }

  _row(ctx, c, label, value, x, y, w, col) {
    this._text(ctx, c, label, x, y, c.labelMuted, 14, 'left');
    this._text(ctx, c, value, x + w, y, col, 15, 'right');
  }
}
