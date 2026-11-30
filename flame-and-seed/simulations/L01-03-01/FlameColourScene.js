/**
 * FlameColourScene - blk-l01-03-01-s02 (observe). Ajji's flame test with the
 * labels hidden: sprinkle each of the six unknown saucers into the diya, write
 * down the colour, then match every unknown to the labelled shelf, and finally
 * crack the mixed jar (it shows two colours at once).
 *
 * Beats (splitSteps counts 4):
 *   0 Lens   - the flame is drawn larger and steadier than a real diya; the
 *              colours are real; what happens to the powders is not shown yet.
 *   1 Six    - six saucers a-f, labels hidden; tap one and watch the flame
 *              take its colour; the record card writes the colour down.
 *   2 Shelf  - the labelled jars pop in; tap a record row, then a jar to match
 *              by colour; confetti when all six are matched.
 *   3 Mixed  - the mixed jar burns two colours at once; tap the elements that
 *              are inside; solved: "sodium + copper".
 *   4 Catch  - the same mixed flame with the naming caveat: sodium's yellow is
 *              so strong it drowns out the rest; the test names an element.
 *
 * Canvas: grains falling through a flickering flame that changes colour;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, sparkle, leader, drawWall, drawShelf, drawCard, mix, alpha, lighten,
} from '../shared/StoryKit.js';
import {
  ELEMENT_ORDER, ELEMENTS, UNKNOWNS, MIXED_LIST, elCol, colourWord, powderCol,
  drawDiya, drawFlameCol, drawSaucer, drawShelfJar, drawEmbers, Bench,
} from './FlameKit.js';

const S_LENS = 0, S_SIX = 1, S_SHELF = 2, S_MIXED = 3, S_CATCH = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SIX, dwellMs: null }],
  [{ idx: S_SHELF, dwellMs: null }],
  [{ idx: S_MIXED, dwellMs: null }],
  [{ idx: S_CATCH, dwellMs: null }],
];

const SHELF_Y = 96;
const JAR_X = (i) => 84 + i * 98;                 // sodium..boron, then mixed
const REC = { x: 14, y: 168, w: 196 };
const ROW_Y = (i) => 216 + i * 30;
const COUNTER_Y = 448;
const SAUCER_X = (i) => 76 + i * 54;
const DX = 540, DY = COUNTER_Y, FY = 434;

export class FlameColourScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Six saucers of white powder with the labels hidden, a diya, and a shelf of jars marked sodium, potassium, ' +
    'calcium, copper, boron and mixed. Sprinkling each saucer gives its own colour - yellow, lilac, brick red, ' +
    'blue-green, apple green, yellow again - so two saucers match the same sodium jar. ' +
    'The mixed jar burns yellow and blue-green at once: it holds sodium and copper.';

  static CONTROLS = [
    {
      type: 'select', id: 'pick', label: 'Pick:',
      options: [
        ...UNKNOWNS.map((u) => ({ value: u.id, label: `saucer ${u.id}` })),
        ...ELEMENT_ORDER.map((el) => ({ value: el, label: ELEMENTS[el].name })),
        { value: 'mixed', label: 'mixed jar' },
      ],
    },
    { type: 'button', id: 'go', label: 'Sprinkle' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bench = new Bench();
    this._seen = {};        // unknown id -> element id, written down
    this._matches = {};     // unknown id -> element id, matched to the shelf
    this._inside = [];      // elements found in the mixed jar
    this._mixedSeen = false;
    this._rowPick = null;   // record row awaiting a jar tap
    this._wrong = null;     // { kind, at } for a wrong match or guess
    this._allSeenAt = -1;
    this._allAt = -1;
    this._solvedAt = -1;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y, t) => drawFlameCol(g, c, x, y + 12, 0.75, t, c.flame), text: 'flame: larger + steadier', sub: 'than a real diya' },
      {
        icon: (g, x, y) => {
          for (const [dx, dy, k] of [[-9, 0, c.s7], [0, -6, c.s3], [9, 3, c.warning]]) {
            g.beginPath(); g.arc(x + dx, y + dy, 5, 0, Math.PI * 2); g.fillStyle = k; g.fill();
          }
        },
        text: 'the colours are real',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y + 2, 10, 0, Math.PI * 2); g.fillStyle = lighten(c.glass, 0.5); g.fill();
        },
        text: 'the powders are real', sub: 'in the flame: not shown yet',
      },
    ];
  }

  enter() {}   // the record is the learner's own work: it survives stage changes

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return this._bench.busy; }
  getControlValue(id) { return id === 'pick' ? this._bench.sample : undefined; }

  _unlocked(id) {
    if (UNKNOWNS.some((u) => u.id === id)) return true;   // the six saucers, from beat 1
    return this.stage >= S_SHELF;                          // the shelf, from beat 2
  }

  _srcOf(id) {
    const ui = UNKNOWNS.findIndex((u) => u.id === id);
    if (ui >= 0) return { x: SAUCER_X(ui), y: COUNTER_Y - 16 };
    const ei = id === 'mixed' ? 5 : ELEMENT_ORDER.indexOf(id);
    return { x: JAR_X(ei), y: SHELF_Y - 34 };
  }

  _sprinkle(id) {
    if (!this._unlocked(id)) return;
    this._bench.pick(id);
    const s = this._srcOf(id);
    this._bench.sprinkle(s.x, s.y, DX, FY, null);   // Bench colours grains from the sample
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'pick') this._bench.pick(value);
    else if (id === 'go' && this._bench.sample) this._sprinkle(this._bench.sample);
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._bench.busy) return;
    // A saucer tap sprinkles the unknown straight away.
    for (let i = 0; i < UNKNOWNS.length; i++) {
      if (Math.abs(p.x - SAUCER_X(i)) < 26 && Math.abs(p.y - (COUNTER_Y - 26)) < 32) {
        this._bench.pick(UNKNOWNS[i].id);
        this._bench.sprinkle(SAUCER_X(i), COUNTER_Y - 16, DX, FY, null);
        this.requestUiUpdate?.();
        return;
      }
    }
    if (this.stage >= S_SHELF) {
      // A record-row tap arms the match; the next jar tap tries the match.
      if (p.x > REC.x && p.x < REC.x + REC.w) {
        for (let i = 0; i < UNKNOWNS.length; i++) {
          if (Math.abs(p.y - ROW_Y(i)) < 14) {
            const u = UNKNOWNS[i].id;
            this._rowPick = this._seen[u] && !this._matches[u] ? u : null;
            this.requestUiUpdate?.();
            return;
          }
        }
      }
      for (let i = 0; i < ELEMENT_ORDER.length; i++) {
        if (Math.abs(p.x - JAR_X(i)) < 42 && p.y > 40 && p.y < SHELF_Y + 20) {
          this._jarTap(ELEMENT_ORDER[i]);
          this.requestUiUpdate?.();
          return;
        }
      }
      if (this.stage >= S_MIXED && Math.abs(p.x - JAR_X(5)) < 42 && p.y > 40 && p.y < SHELF_Y + 20) {
        this._sprinkle('mixed');
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  _jarTap(el) {
    if (this.stage >= S_MIXED && this._mixedSeen && !this._rowPick) {
      // The mixed jar: tapping an element guesses whether it is inside.
      if (this._inside.includes(el)) return;
      if (MIXED_LIST.includes(el)) {
        this._inside.push(el);
        if (this._inside.length === MIXED_LIST.length && this._solvedAt < 0) {
          this._solvedAt = this.clock;
          this.celebrate(DX, 280, 30);
        }
      } else {
        this._wrong = { kind: 'guess', at: this.clock };
      }
      return;
    }
    if (this._rowPick) {
      const u = this._rowPick;
      this._rowPick = null;
      if (UNKNOWNS.find((v) => v.id === u).el === el) {
        this._matches[u] = el;
        if (Object.keys(this._matches).length === UNKNOWNS.length && this._allAt < 0) {
          this._allAt = this.clock;
          this.celebrate(REC.x + REC.w / 2 + 80, 300, 32);
        }
      } else {
        this._wrong = { kind: 'match', at: this.clock };
      }
      return;
    }
    this._sprinkle(el);
  }

  update(d) {
    const ev = this._bench.step(d);
    if (ev === 'colour') {
      const u = UNKNOWNS.find((v) => v.id === this._bench.sample);
      if (u) {
        this._seen[u.id] = u.el;
        if (Object.keys(this._seen).length === UNKNOWNS.length && this._allSeenAt < 0) this._allSeenAt = this.clock;
      }
      if (this._bench.sample === 'mixed') this._mixedSeen = true;
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._bench.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const st = this.stage;
    const age = st === S_LENS ? 9 : this.age;
    if (st >= S_SHELF) this._drawShelfJars(ctx, c, t, age);
    else if (st === S_SIX) {
      const q = popAt(age, 0.2);
      if (q) pill(ctx, c, 'six unknowns', 340, 40, { bg: c.s5, size: 15, ...q });
    }
    if (st !== S_LENS) this._drawRecord(ctx, c, t, age);
    drawShelf(ctx, c, 12, 668, COUNTER_Y);
    for (let i = 0; i < UNKNOWNS.length; i++) {
      drawSaucer(ctx, c, SAUCER_X(i), COUNTER_Y - 2, powderCol(c, UNKNOWNS[i].id), { ph: i * 1.7 });
      pill(ctx, c, UNKNOWNS[i].id, SAUCER_X(i), COUNTER_Y + 38, { bg: c.labelMuted, size: 14 });
    }
    drawDiya(ctx, c, DX, DY, t, { scale: 1.25 });
    this._drawFlame(ctx, c, t);
    drawEmbers(ctx, c, DX, FY - 40, 2.2, t, 5);
    this._bench.draw(ctx, c);
    if (st === S_LENS) return;
    this._drawHints(ctx, c, t);
  }

  _drawShelfJars(ctx, c, t, age) {
    drawShelf(ctx, c, 24, 660, SHELF_Y);
    const tags = [...ELEMENT_ORDER.map((el) => ELEMENTS[el].name), 'mixed'];
    for (let i = 0; i < 6; i++) {
      const x = JAR_X(i);
      const q = i === 5 ? popAt(age, 0.9) : popAt(age, 0.15 + i * 0.14);
      if (!q) continue;
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      drawShelfJar(ctx, c, x, SHELF_Y, {
        // index 3 is copper in ELEMENT_ORDER; boron's powder is white like the rest
        powder: i === 5 ? mix(c.glass, c.labelMuted, 0.4) : powderCol(c, i === 3 ? 'copper' : ELEMENT_ORDER[i]),
        mixed: i === 5,
        lid: i === 5 ? c.s4 : undefined,
      });
      ctx.restore();
      const guessed = this.stage >= S_MIXED && this._inside.includes(ELEMENT_ORDER[i]);
      pill(ctx, c, tags[i], x, SHELF_Y + 34, { bg: guessed ? c.good : c.labelMuted, size: 14, alpha: q.alpha });
    }
  }

  _drawFlame(ctx, c, t) {
    const cols = this._bench.flameCols(c);
    // The mixed jar burns ONE flame with both colours in it: the blue-green
    // outside, the yellow at the hot core (two tongues from one wick would be
    // impossible).
    if (this._solvedAt >= 0) {
      drawFlameCol(ctx, c, DX, FY, 2.6, t, elCol(c, 'copper'), { core: elCol(c, 'sodium') });
    } else if (cols.length === 2) {
      drawFlameCol(ctx, c, DX, FY, 2.5, t, cols[1], { core: cols[0] });
    } else if (cols.length === 1) {
      drawFlameCol(ctx, c, DX, FY, 2.6, t, cols[0]);
    } else {
      drawFlameCol(ctx, c, DX, FY, 2.3, t, c.flame, { core: c.warning });
    }
  }

  _drawRecord(ctx, c, t, age) {
    const q = popAt(age, 0.15);
    drawCard(ctx, c, REC.x, REC.y, REC.w, 236, q?.alpha ?? 1);
    ctx.save();
    ctx.globalAlpha *= q?.alpha ?? 1;
    pill(ctx, c, 'your colours', REC.x + 12, REC.y + 16, { bg: c.labelMuted, size: 14, align: 'left' });
    UNKNOWNS.forEach((u, i) => {
      const y = ROW_Y(i);
      const seen = this._seen[u.id];
      const sel = this._rowPick === u.id;
      pill(ctx, c, u.id, REC.x + 22, y, { bg: sel ? c.accent : c.labelMuted, size: 14 });
      pill(ctx, c, seen ? colourWord(seen) : '?', REC.x + 44, y, {
        bg: seen ? elCol(c, seen) : c.labelMuted, size: 14, align: 'left',
      });
      if (this._matches[u.id]) sparkle(ctx, REC.x + REC.w - 18, y, 6, c.good);
    });
    ctx.restore();
  }

  _drawHints(ctx, c, t) {
    const st = this.stage;
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    if (st === S_SIX) {
      const n = Object.keys(this._seen).length;
      if (!n) pill(ctx, c, 'tap a saucer', 420, 300, { bg: c.accent, size: 15, ...pulse });
      else if (n === UNKNOWNS.length && this._allSeenAt >= 0) {
        const q = popAt(this.clock - this._allSeenAt, 0.1);
        if (q) pill(ctx, c, '6 of 6 written down', 420, 262, { bg: c.good, size: 15, ...q });
      }
      return;
    }
    if (st === S_SHELF) {
      // Leader lines from matched rows to their jars.
      for (let i = 0; i < UNKNOWNS.length; i++) {
        const el = this._matches[UNKNOWNS[i].id];
        if (!el) continue;
        leader(ctx, REC.x + REC.w, ROW_Y(i), JAR_X(ELEMENT_ORDER.indexOf(el)), SHELF_Y + 6, mix(elCol(c, el), c.label, 0.25), 0.55);
      }
      if (!Object.keys(this._matches).length && !this._rowPick) {
        pill(ctx, c, 'tap a row, then a jar', 400, 300, { bg: c.accent, size: 15, ...pulse });
      }
      if (this._wrong?.kind === 'match' && this.clock - this._wrong.at < 1.4) {
        pill(ctx, c, 'different colour', 300, 428, { bg: c.bad, size: 14 });
      }
      if (this._allAt >= 0) {
        const q = popAt(this.clock - this._allAt, 0.3);
        if (q) pill(ctx, c, 'all 6 matched', REC.x + REC.w / 2 + 40, REC.y - 12, { bg: c.good, size: 15, ...q });
      }
      return;
    }
    // S_MIXED and S_CATCH
    if (st === S_CATCH) {
      // The naming caveat: the mixed flame still shows two colours, but one
      // is drowning the other - so the test names an element, not a compound.
      const q = popAt(this.age, 0.15), q2 = popAt(this.age, 0.45);
      if (q) pill(ctx, c, "sodium drowns the rest", 470, 210, { bg: c.warning, size: 15, ...q });
      if (q2) pill(ctx, c, 'names an element', 470, 244, { bg: c.labelMuted, size: 14, ...q2 });
      if (!this._mixedSeen) pill(ctx, c, 'tap the mixed jar', 470, 300, { bg: c.accent, size: 15, ...pulse });
      return;
    }
    if (this._solvedAt < 0) {
      if (!this._mixedSeen) pill(ctx, c, 'tap the mixed jar', 470, 250, { bg: c.accent, size: 15, ...pulse });
      else if (!this._inside.length) pill(ctx, c, 'tap what is inside', 470, 250, { bg: c.accent, size: 15, ...pulse });
    } else {
      const q = popAt(this.clock - this._solvedAt, 0.3);
      if (q) pill(ctx, c, 'sodium + copper', 470, 210, { bg: c.good, size: 15, ...q });
    }
    if (this._wrong?.kind === 'guess' && this.clock - this._wrong.at < 1.4) {
      pill(ctx, c, 'not in the flame', 400, 150, { bg: c.bad, size: 14 });
    }
  }
}