/**
 * HelixZipperScene-mispair - blk-l04-08-05-s02 (observe) and -s03 (what-if).
 * Force a pair the molecule would never make and read the width it leaves at
 * that rung, then zip a helix with three mispairs in it and let the heat find
 * them.
 *
 * Beats (splitSteps() counts 5 on s02, 3 on s03, so BEAT_MAPS carries both):
 *   0 Lens   - the width readout at every rung, and the sim's cheat said out loud
 *   1 Big    - A forced across from G: big with big, the rails bulge, 2.6 nm
 *   2 Small  - C forced across from T: small with small, the rails pinch, 1.4 nm
 *   3 Right  - G-C at the same rung: 2.0 nm again, and the rule is found
 *   4 Zip    - seven rungs, three forced: heat it, and the mispairs let go first
 *   what-if: setup (predict the width), run (the OFF/ON dial), nails (the mark)
 *
 * Canvas: the rails flex, the strain glows and the zip comes apart rung by
 * rung; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, leader, font, rr, darken, alpha, drawLensCard,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Helix, helixGeo, rungAt, drawHelixStretch, drawCaliper, drawRungMark, drawWidthBars,
  drawBondDots, drawThermo, drawRecordCard, drawPairTray, trayLayout, drawDNABackdrop,
  pairText, pairTag, pairShape, bondCount, widthLabel, isRightPair, drawGapBench,
  HEAT_START, HEAT_MAX, FORCEABLE,
} from './HelixZipperKit.js';

const S_LENS = 0, S_BIG = 1, S_SMALL = 2, S_RIGHT = 3, S_ZIP = 4;
const S_WSETUP = 5, S_WRUN = 6, S_WNAILS = 7;

const MAP_WHATIF = [
  [{ idx: S_WSETUP, dwellMs: null }],
  [{ idx: S_WRUN, dwellMs: null }],
  [{ idx: S_WNAILS, dwellMs: null }],
];

/** One helix for every beat: seven rungs, big tokens, a real twist. */
const GEO = { n: 7, dy: 40, rBig: 20, tilt: 8, x: 150, yTop: 58 };
const STRAND = 'ATGCTAG';
/** The pair each observe beat asks for, at the rung the caliper reads. */
const AT_BEAT = { [S_BIG]: { 3: 'A-G' }, [S_SMALL]: { 3: 'C-T' }, [S_RIGHT]: { 3: 'G-C' } };
/** Three forced mispairs for the zip, and for the what-if's run. */
const ZIP_PAIRS = { 1: 'A-G', 3: 'C-T', 5: 'A-A' };

const PANEL = { x: 300, y: 46, w: 356, h: 290 };
const TRAY_BOX = { x: 24, y: 344, w: 356, h: 132 };
const REC_BOX = { x: 396, y: 344, w: 260, h: 132 };
const TRAY_PAIRS = ['A-G', 'C-T', 'A-T', 'G-C'];
const TRAY_INNER = { x: TRAY_BOX.x, y: TRAY_BOX.y + 38, w: TRAY_BOX.w, h: TRAY_BOX.h, pairs: TRAY_PAIRS };

const TAG = {
  [S_BIG]: 'big with big',
  [S_SMALL]: 'small with small',
  [S_RIGHT]: 'one big + one small',
  [S_ZIP]: 'the gentle heat',
  [S_WSETUP]: 'predict first',
  [S_WRUN]: "Kabir's rule",
  [S_WNAILS]: 'the mark it leaves',
};
const SHAPE_CHIP = { right: 'good', big: 'bad', small: 'bad' };
const SHAKE_S = 0.55;

export class HelixZipperSceneMispair extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = [
    [{ idx: S_LENS, dwellMs: null }],
    [{ idx: S_BIG, dwellMs: null }],
    [{ idx: S_SMALL, dwellMs: null }],
    [{ idx: S_RIGHT, dwellMs: null }],
    [{ idx: S_ZIP, dwellMs: null }],
  ];
  /** s03 has three beats of its own; the same scene plays the what-if on them. */
  static BEAT_MAPS = { 5: this.BEAT_STEP_MAP, 3: MAP_WHATIF };
  static ARIA_LABEL =
    'A double helix with a width readout at every rung. Forcing A against G makes a pair that is too long, so the ' +
    'rails bulge and the rung reads 2.6 nanometres; forcing C against T makes one too short, so the rails pinch and ' +
    'it reads 1.4. Neither makes the Watson-Crick set of hydrogen bonds. Forcing G-C puts it back to 2.0 nanometres, so a correct rung is ' +
    'always one big base and one small. Zipped with three mispairs and heated, the mispaired rungs let go first, ' +
    'then the A-T rungs, and the G-C rungs hold on longest.';

  static CONTROLS = [
    { type: 'select', id: 'pair', label: 'Force at this rung:', options: FORCEABLE.map((p) => ({ value: p, label: pairText(p) })) },
    { type: 'button', id: 'straight', label: 'Straighten it' },
    { type: 'button', id: 'heat', label: 'Heat it gently' },
    { type: 'button', id: 'off', label: "Kabir's rule: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's rule: ON", inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._hx = new Helix({ n: GEO.n, strand: STRAND, sel: 3 });
    this._mode = 'on';
    this._dialled = false;
    this._pair = 'G-C';
    this._tried = new Set();
    this._shake = 0;
    this._refusedAge = -1;
    this._found = false;
    this._foundAge = 0;
    this._helped = false;
    this._readout = true;
  }

  // -- The Lens ------------------------------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.save();
        g.strokeStyle = c.accent; g.lineWidth = 2.5; g.setLineDash([4, 4]);
        g.beginPath(); g.moveTo(x - 17, y); g.lineTo(x + 17, y); g.stroke();
        g.setLineDash([]);
        for (const s of [-1, 1]) { rr(g, x + s * 17 - 2, y - 8, 4, 16, 2); g.fillStyle = c.accent; g.fill(); }
        g.restore();
      }, text: 'a width readout at every rung', sub: 'widths in nanometres' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
        g.beginPath(); g.arc(x, y, 17, 0, Math.PI * 2);
        g.strokeStyle = c.bad; g.lineWidth = 3; g.stroke();
      }, text: 'forcing a mispair is a cheat', sub: 'the real molecule resists' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x, y, 14, 0, Math.PI * 2); g.fillStyle = alpha(c.bad, 0.3); g.fill();
        g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fillStyle = c.bad; g.fill();
      }, text: 'strain is drawn as red glow' },
      { icon: (g, x, y) => {
        g.beginPath(); g.moveTo(x - 17, y); g.lineTo(x, y - 7); g.lineTo(x + 17, y);
        g.strokeStyle = c.labelMuted; g.lineWidth = 3; g.lineCap = 'round'; g.stroke();
        rr(g, x - 2, y - 9, 4, 18, 2); g.fillStyle = c.s3; g.fill();
      }, text: 'the nanometre figures are the sim\u2019s own',
        sub: 'a real mispair moves a rung by about a tenth' },
    ];
  }

  // -- Model ---------------------------------------------------------------------------

  /** The pairs this stage opens with. */
  _stagePairs(stage) {
    if (AT_BEAT[stage]) return AT_BEAT[stage];
    if (stage === S_ZIP || stage === S_WRUN || stage === S_WNAILS) return ZIP_PAIRS;
    if (stage === S_WSETUP) return { 3: 'A-G' };
    return {};
  }

  enter(stage) {
    const pairs = this._stagePairs(stage);
    const h = new Helix({ n: GEO.n, strand: STRAND, sel: 3 });
    this._hx = h;
    this._mode = 'on';
    this._dialled = false;
    this._pair = pairs[3] ?? 'A-G';
    this._shake = 0;
    this._refusedAge = -1;
    this._found = false;
    this._foundAge = 0;
    this._helped = false;
    this._readout = stage !== S_LENS && stage !== S_WSETUP;
    // the record has to read right the moment the beat is reached directly:
    // what the molecule would really make, then what the cheat holds open
    if (stage === S_BIG || stage === S_SMALL || stage === S_RIGHT) this._note(h.pairAt(3));
    for (const k of Object.keys(pairs)) h.force(+k, pairs[k]);
    for (const k of Object.keys(pairs)) this._note(pairs[k]);
    // enter() changes the pair, and the mounted select does not re-read
    // getControlValue() on its own: ask for it, or the bar names another pair.
    this.requestUiUpdate?.();
  }

  _note(pair) {
    const [a, b] = pair.split('-');
    // The record card's middle column is narrow, so it carries the count only;
    // which set it is comes from the shape column and the card's own colours.
    this._hx.note(pairText(pair), widthLabel(a, b), bondCount(a, b));
  }

  /** The discovery: tried all three shapes and is holding a correct rung. */
  _checkFound() {
    if (this._found) return;
    const h = this._hx;
    if (this._tried.has('big') && this._tried.has('small') && this._tried.has('right') && h.right(h.sel)) {
      this._found = true;
      this._foundAge = 0;
      this.celebrate(GEO.x, 150, 30);
    }
  }

  _applyPair(pair) {
    const h = this._hx;
    if (this._mode === 'off') {
      // the real molecule: the pair simply cannot be held, and the rails spring back
      this._shake = SHAKE_S;
      this._refusedAge = this.age;
      h.straighten(h.sel);
      h.note(pairText(pair), 'refused', 'resists');
      return;
    }
    h.force(h.sel, pair);
    const [a, b] = pair.split('-');
    this._tried.add(pairShape(a, b));
    this._note(pair);
    this._checkFound();
  }

  _setMode(id) {
    this._mode = id;
    this._dialled = true;
    const pairs = this._stagePairs(this.stage);
    if (id === 'off') {
      for (const i of [...this._hx.forced.keys()]) {
        this._hx.note(pairText(this._hx.pairAt(i)), 'refused', 'resists');
        this._hx.straighten(i);
      }
      this._refusedAge = this.age;
      this._shake = SHAKE_S;
    } else {
      for (const k of Object.keys(pairs)) this._hx.force(+k, pairs[k]);
    }
  }

  update(d) {
    if (this._shake > 0) this._shake = Math.max(0, this._shake - d);
    if (this._hx.heatOn && this._hx.stepHeat(d) === 'heat') this._onHeatDone();
    if (this._found) this._foundAge += d;
  }

  _onHeatDone() {
    if (!this._helped) {
      this._helped = true;
      if (this._hx.misOpenedFirst) {
        this._found = true;
        this._foundAge = 0;
        this.celebrate(GEO.x, 170, 30);
      }
    }
    this.requestUiUpdate?.();
  }

  busy() {
    return this._shake > 0 || this._hx.heatOn || (this._found && this._foundAge < 1.4);
  }

  // -- Controls -----------------------------------------------------------------------

  isControlHidden(id) {
    const s = this.stage;
    if (id === 'off' || id === 'on') return !(s === S_WRUN || s === S_WNAILS);
    if (id === 'pair') return s === S_LENS || s === S_WSETUP || s === S_WNAILS;
    if (id === 'heat') return !(s === S_ZIP || s === S_WRUN || s === S_WNAILS);
    if (id === 'straight') return s === S_LENS || s === S_WSETUP;
    return false;
  }
  isControlDisabled(id) {
    if (id === 'off' || id === 'on') return false;
    return this._shake > 0 || this._hx.heatOn;
  }
  getControlValue(id) { return id === 'pair' ? this._pair : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') this._setMode(id);
    else if (id === 'pair') { this._pair = value; this._applyPair(value); }
    else if (id === 'straight') {
      this._hx.straightenAll();
      this._hx.readings = [];
      this._shake = SHAKE_S;
    } else if (id === 'heat') {
      this._helped = false;
      this._hx.startHeat();
    }
    this.requestUiUpdate?.();
  }

  // -- Pointer ------------------------------------------------------------------------

  pointerUp(p) {
    if (this._shake > 0 || this._hx.heatOn) return;
    if (this.stage === S_LENS || this.stage === S_WSETUP || this.stage === S_WNAILS) return;
    // a rung: read this one instead
    const g = helixGeo(GEO);
    for (let i = 0; i < this._hx.n; i++) {
      const r = rungAt(this._hx, g, i);
      if (Math.abs(p.y - g.yAt(i)) > g.dy / 2) continue;
      if (Math.abs(p.x - g.x) <= r.p + g.rBig + 6) { this._hx.sel = i; return; }
    }
    // a pair card: force that pair at the rung already picked
    for (const rect of trayLayout(TRAY_INNER)) {
      if (p.x >= rect.x && p.x <= rect.x + rect.w && p.y >= rect.y && p.y <= rect.y + rect.h) {
        this._pair = rect.pair;
        this._applyPair(rect.pair);
        return;
      }
    }
  }

  // -- Draw ---------------------------------------------------------------------------

  draw(ctx, c, t) {
    const h = this._hx;
    const g = helixGeo({ ...GEO, x: GEO.x + this._shakeX() });
    drawDNABackdrop(ctx, c, t);
    // The frame the beat begins on is already hidden under StoryScene's own
    // fade, so nothing is lost by leaving it as the bare bench - and the
    // Letter-free helix under the Lens card is drawn by hand for the same
    // reason: the two maps open on different beats, and no label should be
    // painted twice in one beat.
    if (this._fade === 0) return;
    this._drawHelix(ctx, c, g, t);
    if (this.stage === S_LENS) {
      const bench = drawGapBench(ctx, c, {
        cx: 340, y0: 404, n: 2, step: 48, beadR: 22,
        top: 'A', bot: 'T', drop: 1, t,
      });
      leader(ctx, 196, 404, bench.lx - 30, 404, c.labelMuted, 0.8);
      pill(ctx, c, '2.0 nm', 152, 404, { bg: c.good, size: 15 });
      leader(ctx, 434, 404, bench.rx + 18, 404, c.labelMuted, 0.8);
      pill(ctx, c, 'one big + one small', 528, 404, { bg: c.accent, size: 15 });
      drawLensCard(ctx, c, { age: this.age, t, dim: true, rows: this.lensRows(c) });
      return;
    }
    this._drawPanel(ctx, c, g, t);
    if (this.stage === S_WNAILS) this._drawNails(ctx, c, t);
    else this._drawTray(ctx, c, t);
    this._drawHint(ctx, c, t);
    this._drawTopChips(ctx, c, t);
    if (this.stage === S_WSETUP || this.stage === S_WRUN) this._drawCast(ctx, c, t);
  }

  _shakeX() {
    if (this._shake <= 0) return 0;
    return Math.sin((SHAKE_S - this._shake) * 46) * 5 * (this._shake / SHAKE_S);
  }

  _drawHelix(ctx, c, g, t) {
    const h = this._hx;
    drawHelixStretch(ctx, c, h, g, { t, strainRing: true, plain: this.stage === S_LENS });
    const r = rungAt(h, g, h.sel);
    if (this.stage === S_ZIP && h.heatOn) return;
    drawRungMark(ctx, c, h, g, h.sel, c.accent);
    if (!this._readout) return;
    drawCaliper(ctx, c, g.x, r.ly + 24, r.p, isRightPair(h.top(h.sel), h.bot(h.sel)) ? c.good : c.bad);
    const yMid = (r.ly + r.ry) / 2;
    leader(ctx, 240, yMid, g.x + r.p + 20, yMid, c.labelMuted, 0.8);
    const w = pill(ctx, c, widthLabel(h.top(h.sel), h.bot(h.sel)), 248, yMid, {
      bg: isRightPair(h.top(h.sel), h.bot(h.sel)) ? c.good : c.bad, size: 15,
    });
    if (this._refusedAge >= 0 && this._mode === 'off') {
      const q = popAt(this.age, this._refusedAge);
      if (q) pill(ctx, c, 'the pair cannot be held', 202, 500, { bg: c.warning, size: 15, ...q });
    }
    return w;
  }

  _drawPanel(ctx, c, g, t) {
    const h = this._hx;
    const sel = h.sel;
    const shape = h.shape(sel);
    const strained = shape !== 'right';
    rr(ctx, PANEL.x, PANEL.y + 4, PANEL.w, PANEL.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();

    const x = PANEL.x + 18;
    pill(ctx, c, 'the width here', x, PANEL.y + 26, { bg: c.labelMuted, size: 14, align: 'left' });
    ctx.fillStyle = strained ? c.bad : c.good;
    ctx.font = font(c, 800, 30, true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(widthLabel(h.top(sel), h.bot(sel)), x, PANEL.y + 64);
    const tag = pill(ctx, c, shape === 'right' ? 'one big + one small' : pairTag(this._pairAt(sel)), x, PANEL.y + 96, {
      bg: c[SHAPE_CHIP[shape]], size: 14, align: 'left',
    });
    drawBondDots(ctx, c, x + 10, PANEL.y + 126, h.bonds(sel));
    pill(ctx, c, 'bonds', x + 78, PANEL.y + 126, { bg: c.labelMuted, size: 14, align: 'left' });

    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.5);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, PANEL.y + 146);
    ctx.lineTo(PANEL.x + PANEL.w - 18, PANEL.y + 146);
    ctx.stroke();
    ctx.restore();

    pill(ctx, c, 'widths, every rung', x, PANEL.y + 166, { bg: c.s5, size: 14, align: 'left' });
    pill(ctx, c, 'line = 2.0 nm', PANEL.x + PANEL.w - 18, PANEL.y + 166, { bg: c.s5, size: 14, align: 'right' });
    drawWidthBars(ctx, c, h, g, { x, y: PANEL.y + 182, w: PANEL.w - 36, hgt: 44 });

    if (this.stage === S_ZIP || this.stage === S_WRUN || this.stage === S_WNAILS) {
      const first = h.heat && h.heat.opened.length ? h.heat.opened[0] : -1;
      pill(ctx, c, h.heatOn ? 'heating' : (h.heatDone ? 'first open: 46\u00b0C' : 'not heated yet'),
        PANEL.x + PANEL.w - 18, PANEL.y + 242, {
          bg: h.heatOn ? c.warning : h.heatDone ? c.good : c.labelMuted, size: 14, align: 'right',
        });
      drawThermo(ctx, c, {
        x, y: PANEL.y + 256, w: PANEL.w - 36,
        hgt: 32, frac: (h.heat ? h.heat.temp : HEAT_START) / HEAT_MAX,
      });
    }
    return tag;
  }

  _pairAt(i) {
    const h = this._hx;
    return h.pairAt(i);
  }

  _drawTray(ctx, c, t) {
    const rects = trayLayout(TRAY_INNER);
    rr(ctx, TRAY_BOX.x, TRAY_BOX.y + 4, TRAY_BOX.w, TRAY_BOX.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, TRAY_BOX.x, TRAY_BOX.y, TRAY_BOX.w, TRAY_BOX.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'force a pair at this rung', TRAY_BOX.x + TRAY_BOX.w / 2, TRAY_BOX.y + 20, { bg: c.labelMuted, size: 14 });
    drawPairTray(ctx, c, rects, this._pair, t);
    this._drawRecord(ctx, c);
    if ((this.stage === S_ZIP || this.stage === S_WRUN) && this._hx.heatDone && this._hx.misOpenedFirst) {
      const q = popAt(this._foundAge, 0);
      if (q) pill(ctx, c, 'mispairs open first', 202, 500, { bg: c.good, size: 15, ...q });
    }
  }

  _drawRecord(ctx, c) {
    const h = this._hx;
    const lines = h.heat
      ? h.heat.opened.slice(0, 3).map((i) => ({
        left: pairText(h.pairAt(i)),
        mid: h.right(i) ? 'paired' : 'forced',
        right: `${h.openTemp(i)}\u00b0C`,
        col: h.right(i) ? c.label : c.bad,
      }))
      : h.readings;
    drawRecordCard(ctx, c, { x: REC_BOX.x, y: REC_BOX.y, w: REC_BOX.w, h: REC_BOX.h, lines });
    pill(ctx, c, h.heat ? 'which opened first' : 'your readings', REC_BOX.x + REC_BOX.w / 2, REC_BOX.y + 20, {
      bg: h.heat ? c.s5 : c.labelMuted, size: 14,
    });
  }

  _drawNails(ctx, c, t) {
    const h = this._hx;
    const q1 = popAt(this.age, 0.25);
    if (q1) pill(ctx, c, 'one big + one small', 202, 388, { bg: c.good, size: 15, ...q1 });
    const q2 = popAt(this.age, 0.6);
    if (q2) pill(ctx, c, 'wrong pair: bulge or pinch', 202, 424, { bg: c.warning, size: 15, ...q2 });
    const q3 = popAt(this.age, 0.95);
    if (q3) pill(ctx, c, '2.0 nm, all the way along', 202, 460, { bg: c.accent, size: 15, ...q3 });
    this._drawRecord(ctx, c);
  }

  _drawHint(ctx, c, t) {
    const s = this.stage;
    let text = null, col = c.accent;
    if (s === S_BIG || s === S_SMALL || s === S_RIGHT) text = 'tap a rung, then a pair';
    else if (s === S_ZIP && !this._helped) text = 'heat it gently';
    else if (s === S_WSETUP) { text = 'width at a big-big rung: ?'; col = c.warning; }
    else if (s === S_WRUN && !this._dialled) text = 'turn the dial';
    if (!text) return;
    pill(ctx, c, text, 340, 500, { bg: col, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  _drawTopChips(ctx, c, t) {
    let px = 20;
    px += pill(ctx, c, TAG[this.stage] ?? 'the width', px, 26, { bg: c.s5, size: 15, align: 'left' }).w + 8;
    if (this._readout) px += pill(ctx, c, 'width readout on', px, 26, { bg: c.accent, size: 14, align: 'left' }).w + 8;
    if (this.stage === S_WRUN || this.stage === S_WNAILS) {
      pill(ctx, c, this._mode === 'on' ? 'forced pairs hold' : 'the molecule resists', px, 26, {
        bg: this._mode === 'on' ? c.good : c.bad, size: 14, align: 'left',
      });
    }
  }

  _drawCast(ctx, c, t) {
    const mood = this.stage === S_WSETUP ? 'proud' : this._mode === 'on' ? 'proud' : 'think';
    drawKabir(ctx, c, 48, 338, 0.62, mood, t);
  }
}
