/**
 * FlameColourScene-matched - blk-l01-03-01-s03 (explain). The flame test
 * results, one paragraph at a time: the five colours, a pinch vs a spoonful vs
 * a hotter flame (the same yellow every time), three sodium powders all
 * yellow, five fixed flame characters, and the held question.
 *
 * Beats (splitSteps counts 5):
 *   0 Reel    - the five labelled jars sprinkled one after another; a chain of
 *               colour chips builds up.
 *   1 Dose    - a pinch and a spoonful: both yellow; the flame turned up:
 *               still the same yellow. "a fingerprint".
 *   2 Sodium  - kitchen salt, eno, washing soda: three packets, all yellow.
 *   3 Claim   - five flame characters with faces, one fixed colour each;
 *               confetti when the claim lands. Tap a flame to bounce it.
 *   4 Hold    - the sodium flame alone with a "?": why yellow? Hold that.
 *
 * Canvas: sprinkling grains, a flame that swells when it is turned up, five
 * bobbing flame characters. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, alpha } from '../shared/StoryKit.js';
import {
  ELEMENT_ORDER, ELEMENTS, elCol, powderCol, drawDiya, drawFlameCol, drawSaucer,
  drawShelfJar, drawPacket, drawFlameChar, drawEmbers, Bench,
} from './FlameKit.js';

const S_REPLAY = 0, S_DOSE = 1, S_SOURCES = 2, S_CLAIM = 3, S_HOLD = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_REPLAY, dwellMs: null }],
  [{ idx: S_DOSE, dwellMs: null }],
  [{ idx: S_SOURCES, dwellMs: null }],
  [{ idx: S_CLAIM, dwellMs: null }],
  [{ idx: S_HOLD, dwellMs: null }],
];

const COUNTER_Y = 452, DX = 420, DY = COUNTER_Y, FY = 438;
const RJAR_X = (i) => 130 + i * 95;                 // the reel's five jars
const SEQ_PACE = 1.9, SEQ_SHOW = 1.1, SEQ_TOTAL = 5 * SEQ_PACE + 1.0;
const DOSE_X = { pinch: 130, spoonful: 260 };
const PACK_X = [90, 200, 310];
const SOURCES = ['kitchen salt', 'eno', 'washing soda'];
const FCH_X = (i) => 100 + i * 120, FCH_Y = 388;

export class FlameColourSceneMatched extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Five labelled jars sprinkled one by one: kitchen salt burns yellow, the potassium salt lilac, chuna brick ' +
    'red, copper sulphate blue-green, boric powder apple green. A tiny pinch and a spoonful give the same ' +
    'yellow, the spoonful brighter and longer-lasting, and a hotter flame does not change the colour: the ' +
    'colour is a fingerprint. Kitchen salt, eno and washing soda are all sodium, and all burn yellow: ' +
    'each element has its own fixed flame colour.';

  static CONTROLS = [
    {
      type: 'select', id: 'dose', label: 'Amount:',
      options: [{ value: 'pinch', label: 'a pinch' }, { value: 'spoonful', label: 'a spoonful' }],
    },
    { type: 'select', id: 'source', label: 'Sodium in:', options: SOURCES.map((s) => ({ value: s, label: s })) },
    { type: 'button', id: 'sprinkle', label: 'Sprinkle' },
    { type: 'button', id: 'hot', label: 'Turn the flame up' },
    { type: 'button', id: 'again', label: 'Sprinkle again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bench = new Bench();
    this._replayT = 0;
    this._seq = -1;
    this._reelChips = [];        // element ids whose chips have landed
    this._chipAt = {};           // chip key -> clock when it popped
    this._doseDone = {};
    this._lastDose = 'pinch';
    this._srcDone = {};
    this._lastSrc = 0;
    this._sameAt = -1;
    this._srcAllAt = -1;
    this._pending = null;
    this._hotUntil = -1;
    this._hotScale = 2.0;
    this._tapped = false;
    this._bounce = [0, 0, 0, 0, 0];
  }

  enter(stage) {
    // Each beat owns its own bench, reel and tally. A sprinkle launched on an
    // earlier beat must not survive into this one: a resumed lesson can arrive
    // at any beat, and the learner would see another beat's grains, flame
    // colour or record chips.
    if (stage === S_REPLAY) this._resetReel();
    else {
      this._bench.reset();
      this._pending = null;
      this._reelChips = [];
      this._chipAt = {};
      this._doseDone = {};
      this._srcDone = {};
      this._sameAt = -1;
      this._srcAllAt = -1;
      this._hotUntil = -1;
    }
    this._seq = -1;
    this._replayT = 0;
    this._celebrated = false;
  }

  _resetReel() {
    this._replayT = 0;
    this._seq = -1;
    this._reelChips = [];
    this._chipAt = {};
    this._bench.reset();
  }

  isControlHidden(id) {
    const st = this.stage;
    if (id === 'dose') return st !== S_DOSE;
    if (id === 'source') return st !== S_SOURCES;
    if (id === 'sprinkle') return st !== S_DOSE && st !== S_SOURCES;
    if (id === 'hot') return st !== S_DOSE;
    if (id === 'again') return st !== S_REPLAY;
    return false;
  }
  isControlDisabled() { return this._bench.busy; }
  getControlValue(id) {
    if (id === 'dose') return this._lastDose;
    if (id === 'source') return SOURCES[this._lastSrc];
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'dose') this._lastDose = value;
    else if (id === 'source') this._lastSrc = Math.max(0, SOURCES.indexOf(value));
    else if (id === 'sprinkle') this._sprinkleSel();
    else if (id === 'hot') this._hotUntil = this.clock + 2.6;
    else if (id === 'again') this._resetReel();
    this.requestUiUpdate?.();
  }

  _sprinkleSel() {
    if (this.stage === S_DOSE) {
      const big = this._lastDose === 'spoonful';
      this._bench.pick('sodium');
      this._bench.sprinkle(DOSE_X[this._lastDose], COUNTER_Y - 4, DX, FY, null, big ? 1.1 : 0.9);
      this._pending = { kind: 'dose', key: this._lastDose };
    } else if (this.stage === S_SOURCES) {
      this._bench.pick('sodium');
      this._bench.sprinkle(PACK_X[this._lastSrc], COUNTER_Y - 70, DX, FY, null);
      this._pending = { kind: 'source', key: this._lastSrc };
    }
  }

  pointerUp(p) {
    const st = this.stage;
    if (st === S_REPLAY && !this._bench.busy) {
      for (let i = 0; i < 5; i++) {
        if (Math.abs(p.x - RJAR_X(i)) < 40 && p.y > 70 && p.y < 140) {
          this._bench.pick(ELEMENT_ORDER[i]);
          this._bench.sprinkle(RJAR_X(i), 92, DX, FY, null, SEQ_SHOW);
          this._pending = { kind: 'reel', key: ELEMENT_ORDER[i] };
          return;
        }
      }
    }
    if (st === S_SOURCES && !this._bench.busy) {
      for (let i = 0; i < 3; i++) {
        if (Math.abs(p.x - PACK_X[i]) < 40 && p.y > COUNTER_Y - 96 && p.y < COUNTER_Y) {
          this._lastSrc = i;
          this._sprinkleSel();
          return;
        }
      }
    }
    if (st === S_CLAIM || st === S_HOLD) {
      let hit = -1;
      if (st === S_HOLD) {
        if (Math.abs(p.x - FCH_X(0)) < 90 && Math.abs(p.y - 328) < 105) hit = 0;
      } else {
        hit = ELEMENT_ORDER.findIndex((el, i) => Math.abs(p.x - FCH_X(i)) < 50 && Math.abs(p.y - (FCH_Y - 8)) < 95);
      }
      if (hit >= 0) {
        this._bounce[hit] = -220;
        this._tapped = true;
      }
    }
  }

  update(d) {
    const ev = this._bench.step(d);
    if (ev === 'colour') {
      // Credit the sprinkle that was started, whatever beat the learner is on now.
      const p = this._pending;
      this._pending = null;
      if (p?.kind === 'reel' && !this._reelChips.includes(p.key)) {
        this._reelChips.push(p.key);
        this._chipAt[p.key] = this.clock;
      } else if (p?.kind === 'dose') {
        this._doseDone[p.key] = true;
        this._chipAt[p.key] = this.clock;
        if (this._doseDone.pinch && this._doseDone.spoonful && this._sameAt < 0) this._sameAt = this.clock;
      } else if (p?.kind === 'source') {
        this._srcDone[p.key] = true;
        this._chipAt[p.key] = this.clock;
        if (Object.keys(this._srcDone).length === 3 && this._srcAllAt < 0) this._srcAllAt = this.clock;
      }
      this.requestUiUpdate?.();
    }
    if (this.stage === S_REPLAY && this._replayT < SEQ_TOTAL) {
      this._replayT += d;
      const k = Math.floor(this._replayT / SEQ_PACE);
      if (k < 5 && k !== this._seq) {
        this._seq = k;
        this._bench.pick(ELEMENT_ORDER[k]);
        this._bench.sprinkle(RJAR_X(k), 92, DX, FY, null, SEQ_SHOW);
        this._pending = { kind: 'reel', key: ELEMENT_ORDER[k] };
      }
    }
    if (this.stage === S_CLAIM && this.age > 1.6 && !this._celebrated) {
      this._celebrated = true;
      this.celebrate(340, 260, 30);
    }
    // The turned-up flame eases up, then back down.
    const target = this.clock < this._hotUntil ? 3.1 : 2.3;
    this._hotScale += (target - this._hotScale) * Math.min(1, d * 4);
    // Claim-beat taps: a small jump with gravity.
    for (let i = 0; i < 5; i++) {
      if (this._bounce[i] < 0) {
        this._bounce[i] = Math.min(0, this._bounce[i] + 640 * d);
      }
    }
  }

  busy() {
    if (this._bench.busy) return true;
    if (this.stage === S_REPLAY && this._replayT < SEQ_TOTAL) return true;
    if (Math.abs(this._hotScale - (this.clock < this._hotUntil ? 3.1 : 2.3)) > 0.01) return true;
    return this._bounce.some((v) => v !== 0);
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const st = this.stage;
    const age = this.age;
    if (st === S_REPLAY) this._drawReel(ctx, c, t, age);
    if (st === S_DOSE || st === S_SOURCES) this._drawBenchBeat(ctx, c, t, age);
    if (st >= S_CLAIM) {
      this._drawChain(ctx, c, 56, false);
      this._drawClaim(ctx, c, t, age);
    }
    this._drawHints(ctx, c, t);
  }

  /** The five-colour chain: popped in as the reel runs, a static record after. */
  _drawChain(ctx, c, y, pop) {
    let px = 130;
    for (const el of ELEMENT_ORDER) {
      const landed = this._reelChips.includes(el);
      if (pop && !landed) break;
      const q = pop ? popAt(this.clock - (this._chipAt[el] ?? 0), 0) : { scale: 1, alpha: 1 };
      if (!q) break;
      const r = pill(ctx, c, ELEMENTS[el].name, px, y, { bg: elCol(c, el), size: 15, align: 'left', ...q });
      px = r.x0 + r.w + 10;
    }
  }

  _drawReel(ctx, c, t, age) {
    drawShelf(ctx, c, 80, 640, 130);
    ELEMENT_ORDER.forEach((el, i) => {
      drawShelfJar(ctx, c, RJAR_X(i), 130, { powder: powderCol(c, i === 3 ? 'copper' : ELEMENT_ORDER[i]) });
      pill(ctx, c, ELEMENTS[el].name, RJAR_X(i), 166, { bg: c.labelMuted, size: 14 });
    });
    this._drawChain(ctx, c, 252, true);
    drawShelf(ctx, c, 12, 668, COUNTER_Y);
    drawDiya(ctx, c, DX, DY, t, { scale: 1.1 });
    drawFlameCol(ctx, c, DX, FY, 2.3, t, this._bench.flameCols(c)[0] ?? c.flame, { core: c.warning });
    drawEmbers(ctx, c, DX, FY - 40, 2.0, t, 4);
    this._bench.draw(ctx, c);
  }

  _drawBenchBeat(ctx, c, t, age) {
    const st = this.stage;
    this._drawChain(ctx, c, 56, false);
    drawShelf(ctx, c, 12, 668, COUNTER_Y);
    drawDiya(ctx, c, DX, DY, t, { scale: 1.1 });
    drawFlameCol(ctx, c, DX, FY, this._hotScale, t, this._bench.flameCols(c)[0] ?? c.flame, { core: c.warning });
    drawEmbers(ctx, c, DX, FY - 40, 2.0, t, 4);
    this._bench.draw(ctx, c);
    if (st === S_DOSE) {
      drawSaucer(ctx, c, DOSE_X.pinch, COUNTER_Y - 2, null, { ph: 1 });
      drawSaucer(ctx, c, DOSE_X.spoonful, COUNTER_Y - 2, null, { big: true, ph: 3 });
      pill(ctx, c, 'a pinch', DOSE_X.pinch, COUNTER_Y + 40, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, 'a spoonful', DOSE_X.spoonful, COUNTER_Y + 40, { bg: c.labelMuted, size: 14 });
      if (this._doseDone.pinch) {
        const q = popAt(this.clock - this._chipAt.pinch, 0);
        if (q) pill(ctx, c, 'pinch: yellow', 644, 268, { bg: c.warning, size: 14, align: 'right', ...q });
      }
      if (this._doseDone.spoonful) {
        const q = popAt(this.clock - this._chipAt.spoonful, 0);
        if (q) pill(ctx, c, 'spoonful: yellow', 644, 306, { bg: c.warning, size: 14, align: 'right', ...q });
      }
      if (this._sameAt >= 0) {
        const q = popAt(this.clock - this._sameAt, 0.3);
        if (q) pill(ctx, c, 'same yellow: a fingerprint', 644, 344, { bg: c.good, size: 15, align: 'right', ...q });
      }
      if (this.clock < this._hotUntil) {
        const q = popAt(this.clock - (this._hotUntil - 2.6), 0.3);
        if (q) pill(ctx, c, 'hotter: same colour', 644, 232, { bg: c.good, size: 14, align: 'right', ...q });
      }
      const q2 = popAt(age, 1.0);
      if (q2) pill(ctx, c, 'a fingerprint', 644, 196, { bg: c.warning, size: 15, align: 'right', ...q2 });
      return;
    }
    const tags = SOURCES;
    const bq = popAt(age, 0.5);
    if (bq) pill(ctx, c, 'Bunsen & Kirchhoff, 1860-61: 2 new elements', 644, 214, { bg: c.s5, size: 14, align: 'right', ...bq });
    PACK_X.forEach((x, i) => {
      drawPacket(ctx, c, x, COUNTER_Y);
      pill(ctx, c, tags[i], x, COUNTER_Y + 40, { bg: c.labelMuted, size: 14 });
      if (this._srcDone[i]) {
        const q = popAt(this.clock - this._chipAt[i], 0);
        if (q) pill(ctx, c, `${tags[i]}: yellow`, 644, 252 + i * 40, { bg: c.warning, size: 14, align: 'right', ...q });
      }
    });
    if (this._srcAllAt >= 0) {
      const q = popAt(this.clock - this._srcAllAt, 0.3);
      if (q) pill(ctx, c, 'sodium: all yellow', 644, 374, { bg: c.good, size: 15, align: 'right', ...q });
    }
  }

  _drawClaim(ctx, c, t, age) {
    const st = this.stage;
    drawShelf(ctx, c, 12, 668, 452);
    if (st === S_CLAIM) {
      ELEMENT_ORDER.forEach((el, i) => {
        const q = popAt(age, 0.2 + i * 0.22);
        if (!q) return;
        const x = FCH_X(i);
        ctx.save();
        ctx.globalAlpha *= q.alpha;
        drawDiya(ctx, c, x, 452, t, { scale: 0.8 });
        drawFlameChar(ctx, c, x, FCH_Y - 8 + this._bounce[i], Math.min(1.4, q.scale), t, elCol(c, el), { ph: i * 1.3 });
        ctx.restore();
        const wq = popAt(age, 0.5 + i * 0.22);
        if (wq) pill(ctx, c, ELEMENTS[el].word, x, 494, { bg: elCol(c, el), size: 14, ...wq });
      });
      const q1 = popAt(age, 1.5);
      if (q1) pill(ctx, c, 'fixed colour', 340, 130, { bg: c.good, size: 16, ...q1 });
      const q2 = popAt(age, 2.0);
      if (q2) pill(ctx, c, 'chosen inside the atom', 340, 250, { bg: c.s5, size: 15, ...q2 });
      return;
    }
    // S_HOLD: the row dims, a ring zooms in on the sodium flame alone.
    ELEMENT_ORDER.forEach((el, i) => {
      ctx.save();
      ctx.globalAlpha *= i === 0 ? 1 : 0.3;   // sodium's diya stays lit: it is the one in the ring
      drawDiya(ctx, c, FCH_X(i), 452, t, { scale: 0.8 });
      if (i !== 0) drawFlameChar(ctx, c, FCH_X(i), 380 + this._bounce[i], 0.9, t, elCol(c, el), { ph: i * 1.3 });
      ctx.restore();
    });
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(FCH_X(0), 328, 92, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.accent, 0.12);
    ctx.fill();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    drawFlameChar(ctx, c, FCH_X(0), 330 + this._bounce[0], 1.9, t, elCol(c, 'sodium'), { ph: 0.4 });
    const q = popAt(age, 0.4);
    if (q) pill(ctx, c, 'why yellow?', 340, 140, { bg: c.warning, size: 16, ...q });
    const q3 = popAt(age, 0.6);
    if (q3) pill(ctx, c, 'hold that question', 340, 190, { bg: c.accent, size: 15, ...q3 });
  }

  _drawHints(ctx, c, t) {
    const st = this.stage;
    if (st === S_REPLAY && !this._reelChips.length) {
      pill(ctx, c, 'watch the five salts', 340, 60, { bg: c.accent, size: 15 });
    }
    if (st === S_DOSE && !Object.keys(this._doseDone).length && this.clock >= this._hotUntil) {
      pill(ctx, c, 'sprinkle a pinch, then a spoonful', 340, 130, { bg: c.accent, size: 14, scale: 1 + 0.04 * Math.sin(t * 5) });
    }
    if (st === S_SOURCES && !Object.keys(this._srcDone).length) {
      pill(ctx, c, 'tap a packet', 340, 130, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (st === S_CLAIM && this.age > 2.6 && !this._tapped) {
      pill(ctx, c, 'tap a flame', 340, 215, { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (st === S_HOLD && !this._tapped) {
      pill(ctx, c, 'tap the sodium flame', 340, 300, { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }
}