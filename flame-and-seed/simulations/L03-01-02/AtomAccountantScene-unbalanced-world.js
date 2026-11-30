/**
 * AtomAccountantScene-unbalanced-world - blk-l03-01-02-s05 (what-if). Kabir's
 * world lets the pans fail to level: H2 + O2 gives H2O written unbalanced, so
 * every water molecule loses its oxygen as it forms and the sealed bottle from
 * last night gets lighter with the lid still on. The real balance from I.1 says
 * no, and the sim flags it.
 *
 * Beats (splitSteps() counts 3, the STEP sentinels):
 *   0 setup - the sealed bottle on Ajji's balance and Kabir's claim. Every
 *             control stays hidden, so the prediction is committed by tapping
 *             one of the three guesses.
 *   1 run   - the dial. In his world the oxygens thin out of the water one by
 *             one and the reading walks down 408.0 to 216.0 g with the stopper
 *             on, which is 47 per cent of the bottle gone. Real world: the
 *             reading never moves. The learner's guess is marked against the
 *             unbalanced world, and the flag goes up.
 *   2 nails - the dial stays live, the result stays on screen, and the two
 *             takeaway chips take the header.
 *
 * Canvas: molecules form inside a sealed jar, oxygens wink out, and the balance
 * reading walks. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, pill, popAt, mix, leader } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawBenchCard } from '../shared/CarbonKit.js';
import { drawBalance, jarBox, drawJar } from '../shared/LabKit.js';
import { BOTTLE, Vanish, drawJarContents, markTick, markCross } from './AccountantKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const PICKS = [
  { id: 'heavier', label: 'heavier' },
  { id: 'same', label: 'the same' },
  { id: 'lighter', label: 'lighter' },
];
const CX = 250, PLAT = 340;
const CARD = { x: 386, y: 112, w: 278 };
const PICK_Y = 474;

export class AtomAccountantSceneUnbalancedWorld extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Kabir's world lets the pans fail to level, so hydrogen plus oxygen gives water written unbalanced and every " +
    'water molecule loses its oxygen as it forms. The sealed jar holds twelve hydrogen pairs and twelve oxygen pairs, ' +
    'a one-to-one mixture, and weighs 408 grams. Twelve waters form, 216 grams of them, and 192 grams of that is ' +
    'oxygen; six oxygen pairs are more than the twelve waters can take, and they stay in the jar. With the ' +
    'dial off, the balance stays at 408.0 grams, because nothing left the bottle. With the dial on, every oxygen ' +
    'winks out of its water, 192 grams of it, and the reading walks down to 216.0 grams with the stopper still ' +
    'on, and the scene flags it: atoms cannot vanish. An unbalanced equation predicts exactly that, a lighter ' +
    'bottle with nothing leaving, and the real balance says no.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Pans must level: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's pans: ON", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run it' },
  ];

  constructor(container, config) {
    super(container, config);
    this._v = new Vanish();
    this.mode = 'off';
    this._pick = null;
    this._hits = [];
    this._fired = false;
  }

  enter() {
    this._v.reset();
    this.mode = 'off';
    this._dialled = false;
    this._fired = false;
    if (this.stage !== S_SETUP) this._v.run();   // the run beat is never an empty picture
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._v.running; }
  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._v.setMode(id);
      this._dialled = true;
      this._fired = false;
      this._v.run();
    } else if (id === 'run') {
      this._v.run();
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) {
      for (const h of this._hits) {
        if (p.x >= h.x0 && p.x <= h.x0 + h.w && p.y >= h.y0 && p.y <= h.y0 + h.h) {
          this._pick = h.id;
          this.requestUiUpdate?.();
          return;
        }
      }
      return;
    }
    const box = jarBox(CX, PLAT, 190, 200);
    if (p.x > box.x0 && p.x < box.x1 && p.y > box.y0 - 30 && p.y < box.y1) this._v.run();
  }

  update(d) {
    this._v.step(d);
    if (this._v.phase === 'done' && !this._fired) this._fired = true;
  }

  busy() { return this._v.running; }

  draw(ctx, c, t) {
    const v = this._v;
    const on = v.mode === 'on';
    const box = jarBox(CX, PLAT, 190, 200);
    const nails = this.stage === S_NAILS;
    this._hits = [];

    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 514);

    // -- Kabir and the header ----------------------------------------------------------
    drawKabir(ctx, c, 62, 300, 0.5, on ? 'oops' : this._pick ? 'proud' : 'think', t);
    pill(ctx, c, "Kabir's unbalanced world", 152, 32, { bg: c.flame, size: 16, display: true, align: 'left' });
    if (nails) {
      const p1 = popAt(this.age, 0.2);
      const p2 = popAt(this.age, 0.6);
      pill(ctx, c, 'count in = count out', 152, 66, { bg: c.good, size: 15, align: 'left', ...(p1 ?? {}) });
      pill(ctx, c, 'the balance never lied', 152, 98, { bg: mix(c.bgDeep, c.raised, 0.5), ink: c.label, size: 15, align: 'left', ...(p2 ?? {}) });
    } else {
      pill(ctx, c, 'every water loses an oxygen', 152, 66, { bg: mix(c.bgDeep, c.raised, 0.5), ink: c.labelMuted, size: 14, align: 'left' });
    }
    pill(ctx, c, on ? "his pans ON" : 'real world', 664, 32, { bg: on ? c.flame : c.good, size: 15, align: 'right' });
    // This beat opens on the real world already run (see enter()), so "then run"
    // was stale the moment the learner saw it. The one action still open is the
    // dial, and turning it runs whichever world they pick, so say that, and only
    // once the bottle has come to rest and they can read the card.
    if (this.stage === S_RUN && !this._dialled && v.phase !== 'form') {
      pill(ctx, c, 'turn the dial', 344, 96, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }

    // -- the sealed bottle on Ajji's balance ---------------------------------------------
    drawBalance(ctx, c, CX, PLAT, v.shownReading(), { s: 0.92, flash: on && v.phase === 'done' ? c.bad : undefined });
    drawJarContents(ctx, c, box, v, t);
    drawJar(ctx, c, box, 0, { neck: true, open: 0 });
    pill(ctx, c, 'sealed', 146, 160, { bg: mix(c.bgDeep, c.raised, 0.5), ink: c.labelMuted, size: 14, align: 'right' });
    leader(ctx, 152, 160, 250, 132, c.labelMuted, 0.7);

    // -- the ledger card --------------------------------------------------------------------
    // What it held, what went missing, what is on the balance now: 408 - 192 = 216,
    // the 47 per cent the slide calls half empty.
    const after = v.phase === 'idle' ? null : Math.round(v.readG * 10) / 10;
    const rows = [
      { label: 'the jar, sealed', text: `${BOTTLE.startG.toFixed(1)} g`, col: c.good },
      on
        ? { label: 'oxygen gone', text: `${BOTTLE.oxygenG.toFixed(1)} g`, col: c.bad }
        : { label: 'oxygen gone', text: '0.0 g', col: c.labelMuted },
      after == null
        ? { label: 'after the run', text: 'not yet', col: c.labelMuted }
        : { label: 'after the run', text: `${after.toFixed(1)} g`, col: on ? c.bad : c.good },
    ];
    const h = drawBenchCard(ctx, c, CARD.x, CARD.y, CARD.w, rows, 'the sealed bottle');
    pill(ctx, c, `${BOTTLE.shown} H2 and ${BOTTLE.shown} O2 drawn`, CARD.x + CARD.w / 2, CARD.y + h + 24, {
      bg: mix(c.bgDeep, c.raised, 0.5), ink: c.labelMuted, size: 13,
    });

    // -- what the run shows, and the flag ----------------------------------------------------
    const y = CARD.y + h + 58;
    if (v.phase === 'idle') {
      pill(ctx, c, 'nobody has run it yet', CARD.x + CARD.w / 2, y, { bg: mix(c.bgDeep, c.raised, 0.5), ink: c.labelMuted, size: 14 });
    } else {
      const running = v.phase === 'form';
      const settled = `${(BOTTLE.startG - BOTTLE.lostG).toFixed(1)} g`;
      pill(ctx, c, running ? 'the oxygens are leaving' : on ? `lighter: ${settled}` : `the same: ${BOTTLE.startG.toFixed(1)} g`, CARD.x + CARD.w / 2, y, {
        bg: running ? mix(c.bgDeep, c.raised, 0.5) : on ? c.bad : c.good, ink: running ? c.labelMuted : c.label, size: 15,
      });
      pill(ctx, c, 'nothing left the bottle', CARD.x + CARD.w / 2, y + 36, { bg: mix(c.bgDeep, c.raised, 0.5), ink: c.labelMuted, size: 14 });
      pill(ctx, c, on ? 'atoms cannot vanish' : 'every atom still here', CARD.x + CARD.w / 2, y + 72, { bg: on ? c.bad : c.good, size: 16 });
      if (this._pick) {
        pill(ctx, c, 'the unbalanced world says lighter', CARD.x + CARD.w / 2, y + 108, {
          bg: mix(c.bgDeep, c.raised, 0.5), ink: c.labelMuted, size: 14,
        });
      }
    }

    // -- the forced prediction, and how it was marked -------------------------------------------
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict first: the sealed bottle', 344, 436, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
    }
    let x = 68;
    for (const p of PICKS) {
      const chosen = this._pick === p.id;
      const right = p.id === 'lighter';                 // what the unbalanced world predicts
      const b = pill(ctx, c, p.label, x, PICK_Y, {
        bg: !this._pick ? mix(c.bgSurface, c.raised, 0.5) : chosen ? (right ? c.good : c.bad) : mix(c.bgDeep, c.raised, 0.3),
        ink: !this._pick || chosen ? c.label : c.labelMuted,
        size: 15, align: 'left',
      });
      if (chosen) {
        if (right) markTick(ctx, c, b.x0 - 18, PICK_Y, 9, c.good);
        else markCross(ctx, c, b.x0 - 18, PICK_Y, 9, c.bad);
      }
      this._hits.push({ id: p.id, x0: b.x0, y0: b.y0, w: b.w, h: b.h });
      x = b.x0 + b.w + 44;
    }
  }
}
