/**
 * BuildTheTreeScene (preset: habitat) - blk-l08-06-04-s02 (observe) and
 * blk-l08-06-04-s03 (what-if). File a card in a habitat drawer, read the
 * predictions the drawer makes, then check them against the animal; then file the
 * same card by inheritance and check again. Ends at the virus panel, where no key
 * will hold the card at all.
 *
 * Beats, observe (splitSteps() counts 5):
 *   0 Lens    - four drawers; the drawer predicts and the animal decides; a card that will not fit.
 *   1 Whale   - file the whale with the fish: breathing, young, skeleton, blood, tail. Check.
 *   2 Tricks  - the bat with the birds, the penguin with the fish. Check each.
 *   3 Family  - the same card in the mammal branch: lungs, milk, finger bones, warm blood, an up-down tail.
 *   4 Virus   - three keys for the virus card: cell type, metabolism, tape.
 *
 * Beats, what-if (three STEP beats):
 *   0 setup   - Kabir files by habitat. Predict first: how many hold?
 *   1 run     - the dial: file by habitat, or file by family. Five rows, then a mark on each.
 *   2 nails   - the drawer gets 0 of 5, the family gets 5 of 5.
 *
 * Canvas: cards fly between drawers, rows mark themselves one at a time, and the
 * whale walks onto the mammal branch. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, alpha, darken, drawWall, drawShelf, drawLensCard } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  L, CASES, CARDS, DRAWERS, VKEYS, caseIndex, Filing,
  mark, dot, drawWhale, drawFish, drawBat, drawBird, drawPenguin, drawCow, drawVirus,
  drawCabinet, drawerRect, drawTree, drawRows, drawSlots, filingHead,
} from './TreeKit.js';

const S_LENS = 0, S_WHALE = 1, S_TRICKS = 2, S_FAMILY = 3, S_VIRUS = 4;
const W_SETUP = 10, W_RUN = 11, W_NAILS = 12;
const WHATIF_BEATS = new Set([W_SETUP, W_RUN, W_NAILS]);

const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_WHALE, dwellMs: null }],
  [{ idx: S_TRICKS, dwellMs: null }],
  [{ idx: S_FAMILY, dwellMs: null }],
  [{ idx: S_VIRUS, dwellMs: null }],
];
const MAP_WHATIF = [
  [{ idx: W_SETUP, dwellMs: null }],
  [{ idx: W_RUN, dwellMs: null }],
  [{ idx: W_NAILS, dwellMs: null }],
];

/** The case whose rows the card shows on this beat. */
function roster(stage, card) {
  if (stage === S_WHALE) return ['whale/sea'];
  if (stage === S_TRICKS) return [`${card}/${CARDS[card].home}`];
  if (stage === S_FAMILY) return ['whale/family'];
  if (stage === W_SETUP) return ['whale/sea'];
  if (WHATIF_BEATS.has(stage)) return ['whale/sea', 'whale/family'];
  return [];
}

/** The cards on the shelf on this beat: the one being filed, and any other. */
function onShelf(stage, card) {
  if (stage === S_TRICKS) return ['bat', 'penguin'];
  return [card];
}

/** A filing's colour on every chip, dot and tally. */
function filingCol(c, id) {
  return id === 'sea' ? c.water : id === 'air' ? c.s7 : id === 'family' ? c.mold : c.warning;
}

const STATE = {
  [S_WHALE]: 'the habitat drawers',
  [S_TRICKS]: 'two more cards',
  [S_FAMILY]: 'the tree of descent',
  [S_VIRUS]: 'the virus panel',
  [W_SETUP]: "Kabir's filing",
  [W_RUN]: 'five predictions',
  [W_NAILS]: 'five predictions',
};

/** One chip per phase, at its own x, so no two labels ever share a place. */
const HINT = {
  [S_WHALE]: ['tap the sea drawer', 'tap the card to check', null],
  [S_TRICKS]: ['tap its home drawer', 'tap the card to check', null],
  [S_FAMILY]: ['tap the mammal branch', 'tap the card to check', null],
  [W_SETUP]: [null, 'predict: how many hold?', null],
  [W_RUN]: ['tap the card to check', 'turn the dial', null],
  [W_NAILS]: [null, null, null],
};

const VERDICT = {
  'whale/sea': 'sea: 0 of 5',
  'bat/air': 'birds: 1 of 4',
  'penguin/sea': 'fish: 1 of 4',
  'whale/family': 'mammals: 5 of 5',
};


const CASE_ANIMAL = { whale: 0, bat: 1, penguin: 2 };

const cardHTwo = (n, pad) => 34 + n * L.rowPitch + (pad || 0);

export class BuildTheTreeSceneHabitat extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 5: BEAT_STEP_MAP, 3: MAP_WHATIF };
  static LENS_STAGE = -1;   // the card is drawn in draw(), so the pre-beat frame stays wordless
  static ARIA_LABEL =
    'Four drawers labelled sea, air, land and underground. File the whale in the sea drawer and check it: gills, ' +
    'eggs, a bony fin, cold blood and a sideways-swimming tail are all wrong, so zero of five hold. The bat filed with the ' +
    'birds misses on bones, milk and teeth; the penguin filed with the fish misses on gills, on cold blood and on ' +
    'the bony fin, and holds on eggs and on its shape. File the whale beside the hippo instead and all five ' +
    'predictions hold: lungs, milk, finger bones in the front limb, warm blood and an up-down tail. The virus card fits no drawer: it ' +
    'has no cell of its own, no metabolism of its own, and a tape that has arisen many times, so it is filed off ' +
    'the tree.';

  static CONTROLS = [
    { type: 'select', id: 'animal', label: 'Card:', options: [
      { value: 'whale', label: 'whale' },
      { value: 'bat', label: 'bat' },
      { value: 'penguin', label: 'penguin' },
    ] },
    { type: 'button', id: 'file', label: 'File the card' },
    { type: 'button', id: 'check', label: 'Predict and check' },
    { type: 'button', id: 'sea', label: 'File by habitat', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'family', label: 'File by family', inactiveBg: 'var(--bg-surface)' },
    { type: 'select', id: 'vkey', label: 'Virus key:', options: VKEYS.map((k) => ({ value: k.id, label: k.label })) },
  ];

  constructor(container, config) {
    super(container, config);
    this._f = new Filing();
    this._card = 'whale';
    this._keys = new Set();
    this._keyAge = 0;
    this._celebrated = -1;
    this.mode = 'sea';
    this._dialled = false;
  }

  // -- Beats -----------------------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        rr(g, x - 21, y - 12, 42, 24, 6);
        g.fillStyle = c.bgSurface;
        g.fill();
        g.strokeStyle = c.stroke;
        g.lineWidth = 2;
        g.stroke();
      }, text: 'sea, air, land, underground', sub: 'a filing, not a tree' },
      { icon: (g, x, y) => { mark(g, c, x - 5, y, 9, 'no'); mark(g, c, x + 14, y, 9, 'yes'); },
        text: 'the drawer predicts', sub: 'the animal decides, row by row' },
      { icon: (g, x, y) => drawVirus(g, c, x, y, 12, 0), text: 'a card that will not fit', sub: 'the virus panel' },
    ];
  }

  enter(stage) {
    // The first frame is painted before the host says how many beats this slide
    // has, so it must not put words down that a later beat will contradict.
    this._wordless = !this._entered;
    this._entered = true;
    this._f.reset();
    this._keys.clear();
    this._keyAge = 0;
    this._celebrated = -1;
    this._card = stage === S_TRICKS ? 'bat' : 'whale';
    this.mode = 'sea';
    this._dialled = false;
    if (WHATIF_BEATS.has(stage)) this._f.file('whale/sea', false);
  }

  // -- Controls --------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (id === 'sea' || id === 'family') return st !== W_RUN && st !== W_NAILS;
    if (id === 'vkey') return st !== S_VIRUS;
    if (id === 'animal') return st !== S_TRICKS;
    if (id === 'file' || id === 'check') return !(st === S_WHALE || st === S_TRICKS || st === S_FAMILY);
    return true;
  }

  isControlDisabled(id) {
    if (id === 'check') return this._f.phase !== 'predict';
    return this._f.busy;
  }

  getControlValue(id) {
    if (id === 'animal') return this._card;
    if (id === 'vkey') return VKEYS.find((k) => this._keys.has(k.id))?.id ?? VKEYS[0].id;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'animal' && CARDS[value]) { this._card = value; this._f.reset(); }
    else if (id === 'file') this._file();
    else if (id === 'check') this._check();
    else if (id === 'sea' || id === 'family') {
      this.mode = id;
      this._dialled = true;
      this._f.file(`whale/${id}`, id === 'family');
      this._f.tap = null;
    } else if (id === 'vkey' && VKEYS.some((k) => k.id === value)) this._keys.add(value);
    this.requestUiUpdate?.();
  }

  _filing() { return this.stage === S_FAMILY ? 'family' : CARDS[this._card].home; }

  _file() {
    const key = `${this._card}/${this._filing()}`;
    this._f.tap = null;
    this._f.file(key, key.endsWith('/family'));
  }

  _check() { this._f.check(); }

  // -- Pointer ---------------------------------------------------------------

  pointerUp(p) {
    const st = this.stage;
    if (st === S_LENS || this._f.busy) return;
    if (st === S_VIRUS) { this._virusTap(p); return; }
    if (st === W_SETUP || st === W_RUN || st === W_NAILS) {
      if (p.y > L.cardY && this._f.phase === 'predict') this._check();
      return;
    }
    if (st === S_FAMILY) {
      if (p.x < 430) this._f.phase === 'predict' ? this._check() : this._file();
      return;
    }
    if (st !== S_WHALE && st !== S_TRICKS) return;
    for (let i = 0; i < DRAWERS.length; i++) {
      const r = drawerRect(i, false);
      if (p.x < r.x || p.x > r.x + r.w || p.y < r.y || p.y > r.y + r.h) continue;
      if (DRAWERS[i].id === CARDS[this._card].home) this._file();
      else this._f.miss(p.x, p.y);
      return;
    }
    if (p.y > L.cardY && this._f.phase === 'predict') this._check();
  }

  _virusTap(p) {
    if (p.x >= 340 && p.x <= 664 && p.y >= 320 && p.y <= 440) {
      const i = Math.floor((p.y - 340 + 19) / 38);
      if (VKEYS[i]) this._keys.add(VKEYS[i].id);
      return;
    }
    if (p.x < 360) this._keys.add('tape');   // the tree itself will not take the card
  }

  // -- Frame -----------------------------------------------------------------

  update(d) {
    this._wordless = false;
    if (this._f.step(d) === 'checked' && this._f.allHit && this._celebrated < 0) this._celebrated = 0;
    if (this._celebrated >= 0) {
      this._celebrated += d;
      if (this._celebrated < 0.02) this.celebrate(L.animX[0], L.worldBot - 40, 30);
    }
    if (this._keys.size) this._keyAge += d;
  }

  busy() { return this._f.busy; }

  // -- Draw ------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const st = this.stage;
    const keys = roster(st, this._card);
    if (st === S_LENS) {
      this._drawWorld(ctx, c, t, 'sea', ['whale'], 'idle');
      if (!this._wordless) drawLensCard(ctx, c, { age: this.age, t, dim: true, rows: this.lensRows(c) });
      return;
    }
    const filing = WHATIF_BEATS.has(st) ? this.mode : (st === S_FAMILY ? 'family' : (st === S_VIRUS ? 'sea' : this._filing()));
    if (st === S_VIRUS) {
      if (!this._wordless) pill(ctx, c, STATE[st], 16, L.stateY, { bg: c.accent, size: 15, align: 'left' });
      this._drawVirusPanel(ctx, c, t);
      return;
    }
    this._drawWorld(ctx, c, t, filing, onShelf(st, this._card), this._f.phase);
    if (this._wordless) return;
    pill(ctx, c, STATE[st], 16, L.stateY, { bg: c.accent, size: 15, align: 'left' });
    this._drawTitles(ctx, c, keys);
    this._drawTallies(ctx, c);
    this._drawCard(ctx, c, keys, st);
    this._drawHints(ctx, c, keys, st);
  }

  _drawWorld(ctx, c, t, filing, cards, phase) {
    if (this.stage === W_SETUP) { this._drawSetupWorld(ctx, c, t); return; }
    if (filing === 'family') { this._drawFamilyWorld(ctx, c, t, phase); return; }
    drawCabinet(ctx, c, { active: filing, home: filing });
    drawShelf(ctx, c, 16, 664, L.worldBot);
    const many = cards.length > 1;
    for (const id of cards) {
      const on = this._f.key && this._f.key.startsWith(`${id}/`);
      this._drawAnimal(ctx, c, id, L.animX[CASE_ANIMAL[id]], L.worldBot, many ? 0.95 : 1.2, t, {
        bones: on && phase === 'done' && CASES[this._f.key].rows.some((r) => r.f === 'skeleton'),
        alpha: on || phase === 'idle' || !this._f.key ? 1 : 0.45,
      });
    }
    if (many && this._f.phase === 'idle') {
      pill(ctx, c, 'pick a card to file', 508, 200, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** The what-if setup beat: Kabir, the whale, and the one open drawer. */
  _drawSetupWorld(ctx, c, t) {
    drawShelf(ctx, c, 16, 664, L.worldBot);
    drawKabir(ctx, c, 118, L.worldBot - 4, 0.6, 'oops', t);
    pill(ctx, c, 'Kabir', 118, L.worldBot + 16, { bg: c.flame, size: 14 });
    this._drawAnimal(ctx, c, 'whale', 306, L.worldBot, 0.8, t, { alpha: 1 });
    // the one drawer he opened
    const dx = 452, dy = 148, dw = 176, dh = 84;
    rr(ctx, dx, dy + 5, dw, dh, 9);
    ctx.fillStyle = alpha(c.bgDeep, 0.5);
    ctx.fill();
    rr(ctx, dx, dy, dw, dh, 9);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    rr(ctx, dx + dw / 2 - 26, dy + 12, 52, 10, 5);
    ctx.fillStyle = darken(c.accent, 0.1);
    ctx.fill();
    pill(ctx, c, 'sea', dx + dw / 2, dy + 52, { bg: c.accent, size: 15 });
    pill(ctx, c, 'holds: fish', dx + dw / 2, dy + 78, { bg: c.labelMuted, size: 14 });
    // a dashed line from the card to the drawer it is going into
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = alpha(c.accent, 0.8);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(360, L.worldBot - 52);
    ctx.quadraticCurveTo(410, L.worldBot - 96, dx + 4, dy + dh / 2);
    ctx.stroke();
    ctx.restore();
  }

  _drawFamilyWorld(ctx, c, t, phase) {
    const box = { x: 16, y: L.worldTop, w: 648, h: 176 };
    const tree = drawTree(ctx, c, box, { highlight: 'mammals', t });
    const mTip = tree.tips[0].tx, fTip = tree.tips[2].tx, bTip = tree.tips[1].tx;
    drawCow(ctx, c, mTip - 30, 226, 0.6, { t });
    drawBird(ctx, c, bTip, 140, 0.55, { t });
    drawFish(ctx, c, fTip, 190, 0.75, { t });
    pill(ctx, c, 'mammals', mTip - 30, 152, { bg: c.accent, size: 14 });
    pill(ctx, c, 'birds', bTip + 56, 140, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'fish', fTip, 152, { bg: c.labelMuted, size: 14 });
    // the card walks from off the tree onto the mammal branch
    const kk = this._f.key === 'whale/family' ? Math.min(1, this._f.flyT / 0.95) : 0;
    const from = { x: 648, y: 240 };
    const to = { x: mTip + 96, y: 176 };
    this._drawAnimal(ctx, c, 'whale',
      from.x + (to.x - from.x) * kk, from.y + (to.y - from.y) * kk,
      0.44 + 0.2 * kk, t, { bones: kk > 0.8 || this._f.phase === 'done', alpha: kk > 0 ? 1 : 0.6 });
    void phase;
  }

  _drawAnimal(ctx, c, id, x, y, s, t, o = {}) {
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    const bob = o.alpha != null && o.alpha < 1 ? Math.sin(t * 2 + x) * 1.5 : 0;
    const b = { t, bones: o.bones };
    if (id === 'whale') drawWhale(ctx, c, x, y - 30 * s + bob, s, { ...b, spout: this._f.busy ? 1 : 0 });
    else if (id === 'fish') drawFish(ctx, c, x, y - 22 * s + bob, s, b);
    else if (id === 'bat') drawBat(ctx, c, x, y - 26 * s + bob, s, b);
    else if (id === 'bird') drawBird(ctx, c, x, y + bob, s, b);
    else if (id === 'penguin') drawPenguin(ctx, c, x, y - 48 * s + bob, s, b);
    else if (id === 'cow') drawCow(ctx, c, x, y + bob, s, b);
    ctx.restore();
  }

  _drawTitles(ctx, c, keys) {
    for (const key of keys) {
      const def = CASES[key];
      const x = L.caseSlotX[caseIndex(key)];
      const on = this._f.key === key;
      dot(ctx, c, x + 8, L.titleY, filingCol(c, def.filing), 6);
      pill(ctx, c, `${CARDS[def.card].label}, ${def.holds}`, x + 22, L.titleY, {
        bg: on ? c.accent : c.labelMuted, size: 14, align: 'left',
      });
    }
  }

  _drawTallies(ctx, c) {
    this._f.runs.forEach((run, i) => {
      if (i > 2) return;
      const def = CASES[run.key];
      dot(ctx, c, L.tallyX[i] - 124, L.stateY, filingCol(c, def.filing), 6);
      const q = popAt(this.age, 0.15);
      pill(ctx, c, `${CARDS[def.card].label} ${run.hits}/${run.total}`, L.tallyX[i], L.stateY, {
        bg: run.hits === run.total ? c.good : c.bad, size: 15, align: 'right', ...(q || {}),
      });
    });
  }

  _drawCard(ctx, c, keys, st) {
    const n = Math.max(...keys.map((k) => CASES[k].rows.length));
    const pad = keys.some((k) => CASES[k].shapeHit) ? 34 : 0;
    const h = cardHTwo(n, pad);
    const w = keys.length > 1 ? L.colW : 648;
    rr(ctx, L.caseX[0], L.cardY + 4, w, h, 11);
    ctx.fillStyle = alpha(c.bgDeep, 0.5);
    ctx.fill();
    rr(ctx, L.caseX[0], L.cardY, w, h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    keys.forEach((key, i) => {
      const def = CASES[key];
      const x = keys.length > 1 ? L.caseX[i] : L.caseX[0] + 12;
      const rw = keys.length > 1 ? L.colW - 16 : 624;
      pill(ctx, c, filingHead(def), x + 4, L.cardY + 17, { bg: c.labelMuted, size: 14, align: 'left' });
      const run = this._f.runs.find((r) => r.key === key);
      const live = this._f.key === key;
      if (live) drawRows(ctx, c, x, L.cardY, rw, def, this._f.shown, { age: this.age });
      else if (run) drawRows(ctx, c, x, L.cardY, rw, def, def.rows.length, { age: this.age });
      else drawSlots(ctx, c, x, L.cardY, rw, def);
      void st;
    });
  }

  _drawHints(ctx, c, keys, st) {
    const f = this._f;
    const table = HINT[st] || [];
    let slot = -1;
    let text = null;
    let bg = c.accent;
    if (st === W_NAILS) {
      if (f.runs.length >= 2) {
        pill(ctx, c, 'habitat: 0 of 5', L.hintX[0], L.hintY, { bg: c.bad, size: 15 });
        pill(ctx, c, 'family: 5 of 5', L.hintX[1], L.hintY, { bg: c.good, size: 15 });
        pill(ctx, c, 'descent predicts', L.hintX[2], L.hintY, { bg: c.accent, size: 15 });
      }
    } else if (st === W_SETUP) {
      slot = 1; text = table[1]; bg = c.warning;
    } else if (st === W_RUN) {
      slot = f.phase === 'predict' ? (this._dialled ? 0 : 1) : -1;
      text = table[slot];
    } else {
      if (f.phase === 'idle') { slot = 0; text = table[0]; }
      else if (f.phase === 'flying' || f.phase === 'predict') { slot = 1; text = table[1]; }
      else if (f.phase === 'done' && keys.length === 1) {
        slot = 2; text = VERDICT[f.key] ?? null; bg = f.allHit ? c.good : c.bad;
      }
    }
    if (slot >= 0 && text) {
      pill(ctx, c, text, L.hintX[slot], L.hintY, { bg, size: 15, scale: 1 + 0.05 * Math.sin(this.clock * 5) });
    }
    if (f.tap) {
      const q = f.tap.t < 2.2 ? 1 : Math.max(0, 1 - (f.tap.t - 2.2) / 0.4);
      pill(ctx, c, f.tap.text, f.tap.x, f.tap.y - 26, { bg: c.warning, size: 14, alpha: q });
    }
  }

  _drawVirusPanel(ctx, c, t) {
    const box = { x: 16, y: 96, w: 340, h: 170 };
    const tried = this._keys.has('tape');
    const tree = drawTree(ctx, c, box, { t, scatter: tried ? 1 : 0 });
    pill(ctx, c, 'the tree of descent', box.x + box.w / 2, 78, { bg: c.labelMuted, size: 14 });
    const tips = tree.tips;
    pill(ctx, c, 'mammals', tips[0].tx - 10, tips[0].ty + 24, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'birds', tips[1].tx, tips[1].ty + 24, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'fish', tips[2].tx, tips[2].ty + 24, { bg: c.labelMuted, size: 14 });
    if (tried) pill(ctx, c, 'three origins, one coat', box.x + box.w / 2, 298, { bg: c.warning, size: 14 });
    drawShelf(ctx, c, 424, 664, L.worldBot);
    drawVirus(ctx, c, 546, L.worldBot - 78, 40, t, { strand: 1 });
    pill(ctx, c, 'a virus', 546, L.worldBot - 6, { bg: c.s4, size: 15 });
    VKEYS.forEach((k, i) => {
      const y = 340 + i * 38;
      const on = this._keys.has(k.id);
      pill(ctx, c, k.label, 372, y, { bg: on ? c.accent : c.labelMuted, size: 14, align: 'left' });
      if (on) {
        const q = popAt(this._keyAge, i * 0.15);
        pill(ctx, c, k.result, 664, y, { bg: c.warning, size: 14, align: 'right', ...(q || {}) });
      }
    });
    const slot = this._keys.size === 0 ? 0 : this._keys.size < VKEYS.length ? 1 : 2;
    pill(ctx, c, slot < 2 ? 'tap a key, then the next' : 'filed off the tree', L.hintX[slot], L.hintY, {
      bg: slot === 2 ? c.warning : c.accent, size: 15, scale: slot < 2 ? 1 + 0.05 * Math.sin(this.clock * 5) : 1,
    });
  }
}
