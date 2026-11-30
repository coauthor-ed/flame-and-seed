/**
 * EnzymeGalleryScene - blk-l05-04-04-s02 (observe). Three folded enzymes sit on
 * the dial lab's bench with their names hidden. Test them, find each one's
 * substrate, its best pH and where on the body map it lives, then commit the
 * three names.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens card   - three enzymes at a hundred million times; the tests are the
 *                    dial lab's; the body map is a cartoon; names stay hidden.
 *   1 Enzyme 1    - tap a substrate tile, test it, sweep the pH, tap its home.
 *   2 Enzyme 2    - the same three tests, and the tail still folded over its
 *                    pocket. Add acid and watch the tail.
 *   3 Enzyme 3    - the same tests, and a second substrate it will not work without.
 *   4 Commit      - name the three, one by one; a tick each, confetti at three.
 *
 * Canvas: a pocket closing on a substrate, a bead chain breaking, a phosphate
 * flying across and a tail being cut away all move; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  drawWall, drawShelf, drawCard, drawClockIcon, leader, pill, mix, darken, font, rr, ellipse,
} from '../shared/StoryKit.js';
import {
  DialLab, drawEnzyme, drawPlinth, drawDish, drawAcid, drawSubstrate, drawSubIcon, drawPairing,
  drawPHStrip, phX, phY, drawBodyMap, BODY_CARD, SPOT_BOX, SPOT_LABEL,
  ENZ, SUBS, ATP, TILES, NAMES, BLANK, enzCol, findRows, findValue, rateUnit, rateNoun,
} from './EnzymeGalleryKit.js';

const S_LENS = 0, S_E1 = 1, S_E2 = 2, S_E3 = 3, S_COMMIT = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_E1, dwellMs: null }],
  [{ idx: S_E2, dwellMs: null }],
  [{ idx: S_E3, dwellMs: null }],
  [{ idx: S_COMMIT, dwellMs: null }],
];
const STAGE_ENZ = { [S_E1]: 1, [S_E2]: 2, [S_E3]: 3 };

const MAIN = { x: 18, y: 58, w: 400, h: 236 };
const BINS = { x: 18, y: 304, w: 400, h: 92 };
const PHC = { x: 18, y: 406, w: 400, h: 100 };
const FIND = { x: 430, y: 336, w: 232, h: 170 };
const PLATE = { x: 250, y: 72, w: 152, h: 70 };
const TRAY = { x0: 60, y0: 198, x1: 400, h: 46 };
const EZ = { x: 116, y: 178, s: 0.78 };
const IN_X = 192, IN_Y = 186;                    // a substrate seated in the pocket
const HOME_X = 330, HOME_Y = 210;
const TILE = { w: 88, h: 54, y: 334, gap: 8 };
const SUB_OPTS = [{ value: 'none', label: 'none yet' }, ...SUBS.map((k) => ({ value: k, label: k }))];
const NAME_OPTS = [{ value: BLANK, label: 'choose a name' }, ...NAMES.map((k) => ({ value: k, label: k }))];

export class EnzymeGalleryScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Three unnamed enzymes on a dial-lab bench. Tap a substrate tile and test it, sweep the pH, then tap where on ' +
    'the body map the enzyme lives. Enzyme one cuts starch and works best near pH 7, in the mouth and the gut. ' +
    'Enzyme two is a protein cutter with a tail folded over its pocket: nothing gets in until acid cuts the tail, ' +
    'and it works best near pH 2 in the stomach. Enzyme three takes glucose and ATP together and moves the end ' +
    'phosphate onto the glucose, tagging it; it works best near pH 7 in every cell. Name all three to finish.';

  static CONTROLS = [
    { type: 'select', id: 'sub', label: 'Substrate:', options: SUB_OPTS },
    { type: 'button', id: 'test', label: 'Test it' },
    { type: 'button', id: 'sweep', label: 'Sweep pH' },
    { type: 'button', id: 'acid', label: 'Add acid' },
    { type: 'button', id: 'atp', label: 'Add ATP' },
    { type: 'select', id: 'n1', label: 'Enzyme 1:', options: NAME_OPTS },
    { type: 'select', id: 'n2', label: 'Enzyme 2:', options: NAME_OPTS },
    { type: 'select', id: 'n3', label: 'Enzyme 3:', options: NAME_OPTS },
  ];

  constructor(container, config) {
    super(container, config);
    this._lab = new DialLab(1);
    this._pick = { 1: BLANK, 2: BLANK, 3: BLANK };
    this._verdict = { 1: null, 2: null, 3: null };
    this._read = null;
    this._note = null;
    this._foundAll = false;
    this._wonAt = -1;
    this._tileX = [];
    this._tileKeys = SUBS;
  }

  // -- beats ----------------------------------------------------------------------------

  enter(stage) {
    const n = STAGE_ENZ[stage] ?? 1;
    this._lab = new DialLab(n);
    this._read = null;
    this._note = null;
    this._foundAll = false;
    this._wonAt = -1;
    const keys = n === 3 ? TILES : SUBS;
    const span = keys.length * TILE.w + (keys.length - 1) * TILE.gap;
    const x0 = BINS.x + (BINS.w - span) / 2;
    this._tileX = keys.map((_, i) => x0 + i * (TILE.w + TILE.gap));
    this._tileKeys = keys;
  }

  // -- the Lens ------------------------------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t), text: 'three enzymes, 100 million \u00d7' },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.ellipse(x, y + 4, 17, 11, 0, 0, Math.PI * 2);
          g.fillStyle = c.glass;
          g.fill();
          g.beginPath();
          g.ellipse(x, y + 2, 11, 6, 0, 0, Math.PI * 2);
          g.fillStyle = mix(c.bgDeep, c.glass, 0.25);
          g.fill();
        },
        text: "the tests are the dial lab's",
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y - 7, 9, 0, Math.PI * 2);
          g.fillStyle = c.s5;
          g.fill();
          rr(g, x - 11, y + 3, 22, 15, 6);
          g.fillStyle = c.s5;
          g.fill();
          ellipse(g, x - 4, y - 10, 3.4, 2, -0.4);
          g.fillStyle = mix(c.s5, c.label, 0.5);
          g.fill();
        },
        text: 'the body map is a cartoon',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 14, 0, Math.PI * 2);
          g.fillStyle = c.warning;
          g.fill();
          g.fillStyle = c.bgDeep;
          g.font = font(c, 800, 18);
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(BLANK, x, y + 1);
        },
        text: 'names hidden until you commit',
      },
    ];
  }

  // -- controls ------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_COMMIT) return !(id === 'n1' || id === 'n2' || id === 'n3');
    if (id === 'n1' || id === 'n2' || id === 'n3') return true;
    if (id === 'acid') return !this._lab.e.tail;
    if (id === 'atp') return !this._lab.e.pair;
    return false;
  }

  isControlDisabled(id) {
    if (this.stage === S_COMMIT) return false;
    if (this._lab.busy) return true;
    if (id === 'test' || id === 'sweep') return !this._lab.sub;
    return false;
  }

  getControlValue(id) {
    if (id === 'sub') return this._lab.sub ?? 'none';
    const m = { n1: 1, n2: 2, n3: 3 }[id];
    return m ? this._pick[m] : undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    this.animateFor();
    if (id === 'sub') this._lab.pick(value === 'none' ? null : value);
    else if (id === 'test') this._lab.test();
    else if (id === 'sweep') this._lab.sweep();
    else if (id === 'acid') this._lab.addAcid();
    else if (id === 'atp') this._lab.atp = !this._lab.atp;
    else {
      const n = { n1: 1, n2: 2, n3: 3 }[id];
      this._pick[n] = value;
      this._verdict[n] = value === BLANK ? null : (value === ENZ[n - 1].name ? 'y' : 'n');
      if (this._verdict[1] === 'y' && this._verdict[2] === 'y' && this._verdict[3] === 'y' && this._wonAt < 0) {
        this._wonAt = 0;
        this.celebrate(340, 250, 34);
      }
    }
    this.requestUiUpdate?.();
  }

  // -- pointer -------------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS || this.stage === S_COMMIT) return;
    if (this._lab.busy) return;
    const tile = this._hitTile(p);
    if (tile) { this._lab.pick(tile); this.requestUiUpdate?.(); return; }
    const spot = this._hitSpot(p);
    if (spot) { this._lab.guess(spot); this.requestUiUpdate?.(); }
  }

  _hitTile(p) {
    if (p.y < TILE.y - 6 || p.y > TILE.y + TILE.h + 6) return null;
    for (let i = 0; i < this._tileX.length; i++) {
      const x = this._tileX[i];
      if (p.x >= x - 5 && p.x <= x + TILE.w + 5) return this._tileKeys[i];
    }
    return null;
  }

  _hitSpot(p) {
    const ctx = this._ctx;
    for (const b of SPOT_BOX) {
      ctx.font = font(this.colors, 800, 14);
      const w = ctx.measureText(SPOT_LABEL[b.key]).width + 24;
      if (p.x >= b.x - 5 && p.x <= b.x + w + 5 && Math.abs(p.y - b.y) < 16) return b.key;
    }
    return null;
  }

  // -- the loop -------------------------------------------------------------------------

  update(d) {
    const ev = this._lab.step(d);
    if (ev === 'test') {
      this._read = this._lab.result;
      this._note = this._lab.works
        ? `${this._lab.sub} \u00b7 ${this._lab.result} ${rateNoun(this._lab.e)}`
        : (this._lab.pocketShut ? 'the tail is shut' : `${this._lab.sub} \u00b7 nothing`);
    } else if (ev === 'sweep') {
      this._read = this._lab.peakCuts;
      this._note = `best at pH ${this._lab.peakPh}`;
    } else if (ev === 'acid') {
      this._note = `acid: pH ${this._lab.ph.toFixed(0)}`;
    }
    const f = this._lab.found;
    if (!this._foundAll && f.sub && f.ph && f.home && this.stage >= S_E1 && this.stage <= S_E3) {
      this._foundAll = true;
      this.celebrate(MAIN.x + MAIN.w / 2, 150, 30);
    }
  }

  busy() { return this._lab.busy; }

  // -- drawing -------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_COMMIT) { this._drawCommit(ctx, c, t); return; }
    this._drawHeader(ctx, c, t);
    this._drawMain(ctx, c, t);
    this._drawBins(ctx, c, t);
    this._drawPH(ctx, c, t);
    this._drawBody(ctx, c, t);
    this._drawFindings(ctx, c, t);
    if (this.stage === S_LENS) return;
    this._drawHint(ctx, c, t);
  }

  _drawHeader(ctx, c, t) {
    const lab = this._lab;
    tag(ctx, c, `enzyme ${lab.e.n} \u00b7 name hidden`, 16, 30, c.labelMuted, 14, 1, 'left');
    if (!lab.sweeping) tag(ctx, c, `pH ${lab.ph.toFixed(0)}`, 128, 76, c.s7, 14, 1, 'left');
    if (lab.miss > 0) tag(ctx, c, 'not here', 326, 186, c.bad, 14, 1 + 0.06 * Math.sin(t * 8));
  }

  _drawMain(ctx, c, t) {
    const lab = this._lab;
    const e = lab.e;
    const col = enzCol(c, e);
    drawCard(ctx, c, MAIN.x, MAIN.y, MAIN.w, MAIN.h);
    tag(ctx, c, 'the test', 30, 76, c.labelMuted, 14, 1, 'left');
    drawShelf(ctx, c, 30, 406, 250);
    drawDish(ctx, c, TRAY.x0, TRAY.y0, TRAY.x1, TRAY.h, col);
    if (lab.phase === 'acid') drawAcid(ctx, c, TRAY.x0 + 168, TRAY.y0, lab.acidU);

    if (lab.sub) {
      const homeX = e.pair ? 252 : HOME_X;
      const sx = homeX + (IN_X - homeX) * lab.travel;
      const sy = HOME_Y + (IN_Y - HOME_Y) * lab.travel;
      const away = lab.works ? Math.max(lab.cut * 0.25, lab.out) : 0;
      ctx.save();
      ctx.globalAlpha *= Math.max(0, 1 - away * 0.9);
      if (e.pair) {
        drawPairing(ctx, c, sx + away * 40, sy - away * 14, sx + 84 + away * 40, sy + 8 - away * 14, lab.cut);
      } else {
        drawSubstrate(ctx, c, lab.sub, sx + away * 40, sy - away * 14, 1, { cut: lab.cut });
      }
      ctx.restore();
    }

    drawEnzyme(ctx, c, EZ.x, EZ.y, EZ.s, {
      col, t, close: lab.close, tailFly: e.tail ? lab.tailFly : 1, mood: lab.mood,
    });

    drawCard(ctx, c, PLATE.x, PLATE.y, PLATE.w, PLATE.h);
    ctx.fillStyle = this._read ? col : c.labelMuted;
    ctx.font = font(c, 800, 30, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this._read == null ? BLANK : `${this._read}`, PLATE.x + PLATE.w / 2, PLATE.y + 22);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText('at this pH', PLATE.x + PLATE.w / 2, PLATE.y + 54);

    const note = lab.phase === 'test' ? 'testing'
      : lab.phase === 'sweep' ? 'sweeping pH'
        : lab.phase === 'acid' ? 'adding acid' : this._note;
    if (note) {
      tag(ctx, c, note, 326, 158,
        lab.phase === 'idle' ? (this._read ? c.good : c.labelMuted) : c.warning, 14);
    }
  }

  _drawBins(ctx, c, t) {
    const lab = this._lab;
    drawCard(ctx, c, BINS.x, BINS.y, BINS.w, BINS.h);
    tag(ctx, c, 'try it', 30, 322, c.labelMuted, 14, 1, 'left');
    this._tileKeys.forEach((k, i) => {
      const x = this._tileX[i];
      const on = k === ATP ? lab.atp : lab.sub === k;
      const mark = lab.marks[k];
      rr(ctx, x + 3, TILE.y + 5, TILE.w, TILE.h, 10);
      ctx.fillStyle = darken(c.bgDeep, 0.3);
      ctx.fill();
      rr(ctx, x, TILE.y, TILE.w, TILE.h, 10);
      ctx.fillStyle = on ? mix(c.bgSurface, c.accent, 0.22) : mix(c.bgSurface, c.raised, 0.5);
      ctx.fill();
      ctx.strokeStyle = on ? c.accent : c.stroke;
      ctx.lineWidth = on ? 4 : 2;
      ctx.stroke();
      drawSubIcon(ctx, c, k, x + TILE.w / 2, TILE.y + 17, 1);
      tag(ctx, c, k, x + TILE.w / 2, TILE.y + 40, on ? c.accent : c.labelMuted, 14);
      if (mark) badge(ctx, c, x + TILE.w - 14, TILE.y + 13, mark === 'y' ? c.good : c.bad, mark === 'y');
    });
    void t;
  }

  _drawPH(ctx, c, t) {
    const lab = this._lab;
    drawCard(ctx, c, PHC.x, PHC.y, PHC.w, PHC.h);
    tag(ctx, c, rateUnit(lab.e), 30, 424, c.labelMuted, 14, 1, 'left');
    drawPHStrip(ctx, c, lab);
    if (lab.peakPh != null) {
      if (lab.peakCuts > 0) {
        const px = phX(lab.peakPh), py = phY(lab.peakCuts, lab.e.peak);
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fillStyle = c.warning;
        ctx.fill();
        const chip = pill(ctx, c, `best: pH ${lab.peakPh}`, 196, 424, { bg: c.good, size: 14, align: 'left' });
        leader(ctx, chip.x0 - 4, chip.y0 + chip.h / 2, px + 5, py - 7, c.good, 0.8);
      } else {
        pill(ctx, c, 'nothing at any pH', 196, 424, { bg: c.bad, size: 14, align: 'left' });
      }
    }
    void t;
  }

  _drawBody(ctx, c, t) {
    const lab = this._lab;
    drawCard(ctx, c, BODY_CARD.x, BODY_CARD.y, BODY_CARD.w, BODY_CARD.h);
    tag(ctx, c, 'where it lives', 438, 76, c.labelMuted, 14, 1, 'left');
    drawBodyMap(ctx, c, { lit: lab.found.home ? lab.home : null, t });
    for (const b of SPOT_BOX) {
      const chosen = lab.found.home && lab.home === b.key;
      tag(ctx, c, SPOT_LABEL[b.key], b.x, b.y,
        chosen ? enzCol(c, lab.e) : c.labelMuted, 14, 1, 'left');
      if (chosen) badge(ctx, c, b.x - 11, b.y, c.good, true);
    }
  }

  _drawFindings(ctx, c, t) {
    const lab = this._lab;
    drawCard(ctx, c, FIND.x, FIND.y, FIND.w, FIND.h);
    tag(ctx, c, 'your findings', 438, 354, c.labelMuted, 14, 1, 'left');
    findRows(lab.e).forEach(([label, key], i) => {
      const y = 386 + i * 30;
      const got = !!lab.found[key];
      badge(ctx, c, 445, y, got ? c.good : c.stroke, got);
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.fillText(label, 459, y);
      ctx.fillStyle = got ? enzCol(c, lab.e) : c.labelMuted;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'right';
      const none = key === 'ph' && lab.peakCuts === 0;
      ctx.fillText(got && !none ? `${findValue(lab.e, key, lab)}` : BLANK, 650, y);
    });
    void t;
  }

  _drawHint(ctx, c, t) {
    const lab = this._lab;
    const f = lab.found;
    if (lab.busy) return;
    let text = ['tap a tile, then test it', c.accent];
    // A shut pocket outranks every finding: until the tail is cut there is nothing to find.
    if (lab.pocketShut) text = ['the tail is shut: add acid', c.accent];
    else if (f.sub && f.ph && f.home) text = ['all three found', c.good];
    else if (f.ph && !f.home) text = ['tap where it lives', c.accent];
    else if (f.sub && !f.ph) text = ['sweep the pH', c.accent];
    else if (lab.e.pair && lab.sub === 'glucose' && !f.atp) text = ['it needs a second substrate', c.accent];
    else if (f.sub) text = ['sweep the pH, then a home', c.accent];
    tag(ctx, c, text[0], MAIN.x + MAIN.w / 2, 278, text[1], 15,
      text[1] === c.accent ? 1 + 0.045 * Math.sin(t * 5) : 1);
  }

  // -- beat 4: commit the three names ---------------------------------------------------

  _drawCommit(ctx, c, t) {
    tag(ctx, c, 'name the three', 16, 30, c.labelMuted, 14, 1, 'left');
    drawCard(ctx, c, 18, 58, 644, 320);
    for (let i = 0; i < 3; i++) {
      const n = i + 1;
      const e = ENZ[i];
      const px = 32 + i * 212;
      drawCard(ctx, c, px, 76, 196, 292);
      tag(ctx, c, `enzyme ${n}`, px + 98, 96, c.labelMuted, 14);
      drawEnzyme(ctx, c, px + 98, 162, 0.55, {
        col: enzCol(c, e), t, mood: this._verdict[n] === 'y' ? 'happy' : 'idle',
      });
      drawPlinth(ctx, c, px + 98, 198, 88);
      const rows = [[e.sub], [e.pair ? 'ATP' : null, `best pH ${e.opt}`], [e.note]];
      rows.forEach((row, ri) => {
        const words = row.filter(Boolean);
        ctx.font = font(c, 800, 14);
        let total = -8;
        for (const s of words) total += ctx.measureText(s).width + 24;
        let x = px + 98 - total / 2;
        for (const s of words) { x += tag(ctx, c, s, x, 222 + ri * 28, enzCol(c, e), 14, 1, 'left').w + 8; }
      });
      const v = this._verdict[n];
      const pick = this._pick[n];
      drawCard(ctx, c, px + 16, 296, 164, 44);
      ctx.fillStyle = v === 'y' ? c.good : v === 'n' ? c.bad : c.label;
      ctx.font = font(c, 800, 17, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pick === BLANK ? 'choose a name' : pick, px + 98, 318);
      tag(ctx, c, v === 'y' ? 'right' : v === 'n' ? 'not this one' : 'not named yet',
        px + 98, 352, v === 'y' ? c.good : v === 'n' ? c.bad : c.labelMuted, 14);
    }
    const won = [1, 2, 3].filter((n) => this._verdict[n] === 'y').length;
    drawCard(ctx, c, 18, 392, 644, 58);
    ctx.fillStyle = won === 3 ? c.good : c.labelMuted;
    ctx.font = font(c, 800, 17, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${won} of 3 named`, 340, 421);
    if (won < 3) {
      tag(ctx, c, 'pick a name for each enzyme', 340, 480, c.accent, 15, 1 + 0.045 * Math.sin(t * 5));
    } else {
      tag(ctx, c, 'amylase, pepsin, hexokinase', 340, 480, c.good, 15);
    }
  }
}

// -- small canvas helpers -------------------------------------------------------------------

/** StoryKit's pill, called with the few options this scene ever uses. */
function tag(ctx, c, text, x, y, bg, size, scale = 1, align = 'center') {
  return pill(ctx, c, text, x, y, { bg, size, scale, align });
}
function badge(ctx, c, x, y, col, on) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fillStyle = on ? col : mix(c.bgSurface, c.stroke, 0.6);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  if (on) {
    ctx.strokeStyle = c.bgDeep;
    ctx.beginPath();
    ctx.moveTo(x - 3.6, y);
    ctx.lineTo(x - 1, y + 3.2);
    ctx.lineTo(x + 4, y - 3.4);
    ctx.stroke();
  } else {
    ctx.strokeStyle = col;
    ctx.stroke();
  }
  ctx.restore();
}
