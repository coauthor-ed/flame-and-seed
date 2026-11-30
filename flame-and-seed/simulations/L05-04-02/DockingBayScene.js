/**
 * DockingBayScene - blk-l05-04-02-s02 (observe). Ajji's bench: one folded bead
 * protein with a cleft in it, and the bin of five fragments. Offer one, watch
 * the pocket close on it or stop half shut, and read the hump before and after.
 * Then take a second protein with a different pocket and offer the same bin.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens      - the protein at a hundred million times, beads coloured by the
 *                  personality rule from Book IV, molecules as balls and sticks,
 *                  and the readout is the Hill from III.6.
 *   1 Starch    - the starch fragment offered. It seats, the pocket shuts on the
 *                  alpha link, the link is strained and cut, the two pieces float
 *                  out, and the hump readout falls from 96 to 55 kJ per mole.
 *   2 Cellulose - the same bin, the cellulose fragment. The link points the other
 *                  way, the pocket stops half shut, nothing is strained, the hump
 *                  stays at 96 and the fragment is let go.
 *   3 Others    - sucrose, a fatty acid, water. None of them is this pocket's.
 *   4 Second    - a second protein with a different pocket takes the same bin.
 *                  The starch is turned away; the sucrose is cut.
 *
 * Canvas: a fragment flying into a cleft, jaws closing on a link and a broken
 * link drifting out are all continuous motion, so the scene comes to rest
 * through busy(). Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  drawWall, drawShelf, pill, popAt, font, mix, alpha, ellipse,
} from '../shared/StoryKit.js';
import {
  LAYOUT, FRAGS, FRAG_ORDER, PROTEINS, HUMP, Bay, Hump, drawHumpCard, drawRecord,
  drawFrag, VERDICT, fragBox,
} from './DockingBayKit.js';

const S_LENS = 0, S_STARCH = 1, S_CELL = 2, S_OTHERS = 3, S_SECOND = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_STARCH, dwellMs: null }],
  [{ idx: S_CELL, dwellMs: null }],
  [{ idx: S_OTHERS, dwellMs: null }],
  [{ idx: S_SECOND, dwellMs: null }],
];
/** Which fragment each beat puts in the learner's hand. Beat 4 is the second
 *  protein, so it hands over the one that protein cuts, not the first protein's. */
const PICKED = { 1: 'starch', 2: 'cellulose', 3: 'sucrose', 4: 'sucrose' };
const BAY_BOX = { x: 150, y: 78, w: 200, h: 260 };
const TRAY_S = 0.86;

export class DockingBayScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A folded protein drawn as a chain of coloured beads with a cleft in it, on a bench with a bin of five '
    + 'fragments and a readout card showing the height of a reaction hump. Offer the starch fragment and the '
    + 'cleft closes on its link, strains it and cuts it, and the hump readout falls from 96 to 55 kilojoules per '
    + 'mole while the valley stays put. Offer the cellulose fragment and its link points the other way, so the '
    + 'cleft stops half shut and the hump stays at 96. Sucrose, a fatty acid and water do not fit this cleft '
    + 'either. Take a second protein with a different cleft: the starch is turned away and the sucrose is cut.';

  static CONTROLS = [
    { type: 'select', id: 'mol', label: 'Fragment:', options: [
      { value: 'starch', label: 'starch fragment' },
      { value: 'cellulose', label: 'cellulose fragment' },
      { value: 'sucrose', label: 'sucrose' },
      { value: 'fatty', label: 'a fatty acid' },
      { value: 'water', label: 'water' },
    ] },
    { type: 'button', id: 'run', label: 'Run the reaction' },
    { type: 'select', id: 'prot', label: 'Protein:', options: [
      { value: 'amylase', label: 'starch enzyme' },
      { value: 'sucrase', label: 'sucrose enzyme' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this._prot = 'amylase';
    this._bay = new Bay({ prot: 'amylase' });
    this._hump = new Hump(HUMP.starch);
    this._log = [];
    this._picked = 'starch';
    this._verdict = null;
    this._popAt = -1;
    this._seen = new Set();
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 6, y + 5, 6, 0, Math.PI * 2);
          g.fillStyle = c.s4; g.fill();
          g.beginPath(); g.arc(x + 7, y - 3, 6, 0, Math.PI * 2);
          g.fillStyle = c.s3; g.fill();
          g.beginPath(); g.arc(x + 1, y + 8, 5, 0, Math.PI * 2);
          g.fillStyle = c.s2; g.fill();
        },
        text: 'protein: 100 million times big', sub: 'the pocket drawn as a cleft',
      },
      {
        icon: (g, x, y) => {
          for (const [dx, col] of [[-9, 's2'], [0, 's1'], [9, 's6']]) {
            g.beginPath(); g.arc(x + dx, y, 6, 0, Math.PI * 2);
            g.fillStyle = c[col]; g.fill();
          }
        },
        text: 'beads coloured by personality', sub: 'as in the folded chains',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 8, y + 3, 5, 0, Math.PI * 2);
          g.fillStyle = mix(c.waste, c.labelMuted, 0.15); g.fill();
          g.beginPath(); g.arc(x + 8, y + 3, 5, 0, Math.PI * 2);
          g.fillStyle = mix(c.waste, c.labelMuted, 0.15); g.fill();
          g.beginPath(); g.moveTo(x - 3, y + 3); g.lineTo(x + 3, y + 3);
          g.strokeStyle = c.warning; g.lineWidth = 3; g.stroke();
        },
        text: 'molecules are balls and sticks', sub: 'the hump readout is the Hill',
      },
    ];
  }

  enter(stage) {
    const mol = PICKED[stage] ?? 'starch';
    this._picked = mol;
    // each beat hands over the protein it is about: the first four read the bin
    // out on the starch enzyme, the last takes the same bin to the other pocket
    // and so starts on an empty record rather than inheriting the first one's
    const want = stage === S_SECOND ? 'sucrase' : 'amylase';
    if (this._prot !== want) {
      this._prot = want;
      this._log = [];
      this._seen.clear();
      this._popAt = -1;
    }
    this._bay.reset({ prot: this._prot, mol: null });
    this._hump.reset(HUMP[mol]);
    this._verdict = null;
    this._verdictAt = 0;
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (this.stage < S_STARCH) return true;
    if (id === 'prot') return this.stage < S_SECOND;
    return false;
  }
  isControlDisabled(id) { return id === 'run' && this._bay.busy; }
  getControlValue(id) { return id === 'mol' ? this._picked : id === 'prot' ? this._prot : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'mol') this._picked = value;
    else if (id === 'prot') {
      this._prot = value;
      this._bay.reset({ prot: value, mol: null });
      this._log = [];
      this._seen.clear();
      this._hump.reset(HUMP[this._picked]);
      this._verdict = null;
    } else if (id === 'run') this._offer();
    this.requestUiUpdate?.();
  }

  _offer() {
    this._hump.reset(HUMP[this._picked]);
    this._verdict = null;
    this._bay.offer(this._picked);
  }

  update(d) {
    const ended = this._bay.step(d);
    if (ended === 'strain') this._hump.k = 1;
    if (ended && this._bay.phase === 'done') this._settle();
  }

  _settle() {
    const mol = this._bay.mol;
    const res = this._bay.result;
    const h = HUMP[mol];
    const v = VERDICT[res];
    const text = res === 'cut' ? `${h.open} \u2192 ${h.closed}` : v.text;
    this._verdict = { text, col: v.col, res };
    this._verdictAt = this.age;
    const row = { mol, text, swatch: FRAGS[mol].col, mark: res === 'cut' };
    const i = this._log.findIndex((r) => r.mol === mol);
    if (i >= 0) this._log[i] = row; else this._log.push(row);
    // the one celebratory moment: the whole bin read on this protein
    if (this._log.length === 5 && !this._seen.has(this._prot)) {
      this._seen.add(this._prot);
      this._popAt = this.age;
      this.celebrate(LAYOUT.bay.x, LAYOUT.bay.y - 60, 30);
    }
    this.requestUiUpdate?.();
  }

  busy() { return this._bay.busy; }

  pointerUp(p) {
    if (this.stage < S_STARCH) return;
    if (p.y > 414 && p.y < 492) {
      for (const sl of this._slots(this._ctx, this.colors)) {
        if (p.x > sl.x0 - 8 && p.x < sl.x0 + sl.w + 8) { this._picked = sl.key; this.requestUiUpdate?.(); return; }
      }
    }
    if (p.x > BAY_BOX.x && p.x < BAY_BOX.x + BAY_BOX.w
      && p.y > BAY_BOX.y && p.y < BAY_BOX.y + BAY_BOX.h) this._offer();
  }

  /** The bin's five chips, chained by measured width so they never collide. */
  _slots(ctx, c) {
    const out = [];
    let x = LAYOUT.tray.x;
    ctx.save();
    ctx.font = font(c, 800, 15);
    for (const k of FRAG_ORDER) {
      const w = ctx.measureText(FRAGS[k].short).width + 24;
      out.push({ key: k, x0: x, w, cx: x + w / 2 });
      x += w + LAYOUT.tray.gap;
    }
    ctx.restore();
    return out;
  }

  _from(slots) {
    const sl = slots.find((s) => s.key === this._picked);
    return { x: sl ? sl.cx : LAYOUT.bay.x, y: LAYOUT.tray.mol };
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    ellipse(ctx, LAYOUT.bay.x, LAYOUT.bay.y, 168, 150);
    ctx.fillStyle = alpha(c[PROTEINS[this._prot].col], 0.08);
    ctx.fill();
    drawShelf(ctx, c, 16, 664, LAYOUT.bench);

    // the bin
    const slots = this._slots(ctx, c);
    for (const sl of slots) {
      const on = sl.key === this._picked;
      const box = fragBox(sl.key);
      const sc = Math.min(1.15, TRAY_S * (46 / Math.max(box.x1 - box.x0, box.y1 - box.y0)));
      drawFrag(ctx, c, sl.key, sl.cx, LAYOUT.tray.mol, sc, { t, dim: !on });
      pill(ctx, c, FRAGS[sl.key].short, sl.cx, LAYOUT.tray.y, {
        bg: on ? c[FRAGS[sl.key].col] : mix(c.bgSurface, c.bgDeep, 0.6),
        ink: on ? c.bgDeep : c.label, size: 15,
      });
    }

    this._bay.draw(ctx, c, t, { from: this._from(slots) });
    drawHumpCard(ctx, c, LAYOUT.hump, { hump: this._hump });
    drawRecord(ctx, c, LAYOUT.rec, this._rows(c), { title: 'your record' });

    pill(ctx, c, PROTEINS[this._prot].name, 20, 30, {
      bg: c[PROTEINS[this._prot].col], size: 15, align: 'left',
    });
    if (this.stage < S_STARCH) return;
    if (this._verdict) {
      const p = popAt(this.age - this._verdictAt, 0);
      pill(ctx, c, this._verdict.text, 250, 30, { bg: c[this._verdict.col], size: 15, ...(p ?? {}) });
    }
    if (FRAGS[this._picked].link) {
      pill(ctx, c, FRAGS[this._picked].link, 250, 62, { bg: c.warning, size: 14 });
    }
    // the tally is the record's own: how many of the fragments tried so far this
    // pocket actually cut, out of how many it has been asked about
    if (this._popAt >= 0 && this.stage !== S_SECOND) {
      const p = popAt(this.age - this._popAt, 0);
      const n = this._log.filter((r) => r.mark).length;
      if (p) pill(ctx, c, `${n} of ${this._log.length} cut`, 250, 348, { bg: c.good, size: 15, ...p });
    }
    if (this.stage === S_SECOND && this._verdict?.res === 'cut') {
      pill(ctx, c, 'the other pocket cuts this', 250, 348, { bg: c.good, size: 15 });
    } else if (!this._log.length && this._popAt < 0) {
      pill(ctx, c, 'tap the protein to run', 250, 348, {
        bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5),
      });
    }
  }

  /** The record is always the whole bin, so the learner can see what is left. */
  _rows(c) {
    return FRAG_ORDER.map((k) => {
      const hit = this._log.find((r) => r.mol === k);
      return {
        text: hit ? `${FRAGS[k].short}  ${hit.text}` : FRAGS[k].short,
        swatch: FRAGS[k].col,
        mark: hit ? hit.mark : null,
        col: hit ? c.label : c.labelMuted,
      };
    });
  }
}
