/**
 * GriffithScene - blk-l06-01-01-s03 (observe). Griffith's four injections, 1928:
 * pick what goes in the syringe, push the needle in, read the mouse, then culture
 * the blood of the ones that died and look at what grows on the plate.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens   - the Lens card: bacteria a thousand times life size, the smooth
 *              strain's coat as a halo, the heat-killing at boiling.
 *   1 Three   - live smooth, live rough, heat-killed smooth. The record card on
 *              the right takes one line each; nothing happens until the learner
 *              injects.
 *   2 Mixture - the mixture: dead smooth plus live rough. Then culture the blood
 *              and look at the plate.
 *   3 Glass   - the Lens is open on the mixture, after the injection and the
 *              plate: watch the heat-killed cells and the live rough cells near
 *              them.
 *
 * Canvas: the needle lunges, the mouse breathes and then tips over with an x eye,
 * the colonies grow across the plate, and the Lens drifts over a field of cells.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawTile } from '../shared/LabKit.js';
import {
  W, H, font, rr, pill, popAt, leader, alpha, mix, darken, lighten, drawWall, drawShelf, drawCard,
  drawMouse, drawBacterium, drawSyringe, drawDish, drawPlate, drawTempDial,
  deadColour, deadChip, strainColour, GriffithLab, LOADS, LOAD_BY_ID, KILL_C, WAIT_S, SMOOTH, ROUGH,
} from './GriffithKit.js';

const S_LENS = 0, S_THREE = 1, S_MIX = 2, S_GLASS = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_THREE, dwellMs: null }],
  [{ idx: S_MIX, dwellMs: null }],
  [{ idx: S_GLASS, dwellMs: null }],
];

const CARD = { x: 434, y: 12, w: 234, h: 496 };
const LOAD = { x: 14, y: 12, w: 404, h: 128 };
const ROW_Y = 70, ROW_DY = 64;
const PLATE = { x: 551, y: 404, rx: 100, ry: 36 };
const MOUSE = { x: 150, y: 446, s: 0.84 };
const SYRINGE = { x: 218, y: 340, rot: 2.54, s: 1.0, lunge: 78 };
const GLASS = { x: 250, y: 205, r: 155 };
const LEGEND = { x: 448, y: 44, w: 220, h: 286 };
const SHORT = {
  smooth: 'live smooth', rough: 'live rough', killed: 'heat-killed smooth', mix: 'the mixture',
};
const OF = {
  smooth: 'from live smooth', rough: 'from live rough',
  killed: 'from heat-killed smooth', mix: 'from the mixture',
};
const DEADS = [[-72, -50, 20], [-8, -82, 22], [66, -44, 19], [28, -20, 17], [-100, 4, 16]];
const ROUGHS = [[-70, 46, 18], [6, 66, 21], [76, 36, 17], [-22, 16, 15], [96, 4, 14]];

export class GriffithScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Griffith\'s 1928 experiment with two strains of the pneumonia bacterium. Live smooth bacteria kill the mouse. ' +
    'Live rough bacteria and heat-killed smooth bacteria leave it alive. The mixture of heat-killed smooth and live ' +
    'rough kills it, and the blood grows smooth, coated, live bacteria. The Lens opens on the mixture so you can ' +
    'watch the dead cells sit still beside the live ones.';

  static CONTROLS = [
    // The first option is the empty load, not a strain. Before anything is picked
    // the model holds no load, and the bar mounts on options[0] - so without this
    // the dropdown opens reading "live smooth" beside a syringe card that says
    // "nothing loaded". The same idiom as BalloonBuilderScene-name-it.js.
    { type: 'select', id: 'load', label: 'Inject:', options: [
      { value: 'none', label: 'nothing loaded' },
      { value: 'smooth', label: 'live smooth' },
      { value: 'rough', label: 'live rough' },
      { value: 'killed', label: 'heat-killed smooth' },
      { value: 'mix', label: 'the mixture' },
    ] },
    { type: 'button', id: 'go', label: 'Inject the mouse' },
    { type: 'button', id: 'plate', label: 'Culture the blood' },
    { type: 'button', id: 'lens', label: 'Open the Lens', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._lab = new GriffithLab(5);
    this._lens = false;
    this._found = false;
    this._readAge = -1;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y, t) => drawBacterium(g, c, x, y, 10, ROUGH, t, { coat: 0, face: false }),
        text: 'bacteria: 1000x too big' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x, y, 14, 0, Math.PI * 2);
        g.lineWidth = 3; g.strokeStyle = lighten(strainColour(c, SMOOTH), 0.4); g.stroke();
        g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2);
        g.fillStyle = strainColour(c, SMOOTH); g.fill();
      }, text: 'the coat shown as a halo', sub: 'too thin to see in life' },
      { icon: (g, x, y) => {
        rr(g, x - 17, y - 11, 34, 22, 6); g.fillStyle = c.s2; g.fill();
        g.fillStyle = c.bgDeep; g.font = font(c, 800, 15);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('100', x, y + 1);
      }, text: `killed by boiling, ${KILL_C} °C`, sub: 'a moment, not an hour' },
    ];
  }

  enter(stage) {
    if (stage === S_LENS) this._lab.reset();
    this._lens = stage === S_GLASS;
    this.mode = this._lens ? 'lens' : '';
    this._found = false;
    this._readAge = -1;
  }

  isControlHidden() { return false; }
  isControlDisabled(id) {
    if (id === 'lens') return false;
    if (this._lab.busy()) return true;
    if (id === 'go') return !this._lab.load;
    if (id === 'plate') return !this._lab.canCulture();
    return false;
  }
  getControlValue(id) { return id === 'load' ? this._lab.load : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'load') this._lab.select(value);
    else if (id === 'go') this._lab.inject();
    else if (id === 'plate') this._lab.culture();
    else if (id === 'lens') {
      this._lens = !this._lens;
      this.mode = this._lens ? 'lens' : '';
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this._lab.busy()) return;
    if (this._lens) {
      if (Math.hypot(p.x - GLASS.x, p.y - GLASS.y) < GLASS.r + 30) {
        this._lens = false;
        this.mode = '';
        this.requestUiUpdate?.();
      }
      return;
    }
    if (p.x > CARD.x - 10 && p.y > 340) {
      if (this._lab.canCulture()) this._lab.culture();
      this.requestUiUpdate?.();
      return;
    }
    if (p.x > MOUSE.x - 96 && p.x < MOUSE.x + 96 && p.y > MOUSE.y - 118) {
      if (this._lab.load) this._lab.inject();
      this.requestUiUpdate?.();
    }
  }

  update(d) {
    const ev = this._lab.step(d);
    if (ev === 'read') this._readAge = 0;
    if (ev === 'grown' && this._lab.plateFor === 'mix' && !this._found) {
      this._found = true;
      this.celebrate(PLATE.x, PLATE.y - 22, 30);
      this.requestUiUpdate?.();
    }
    if (this._readAge >= 0) this._readAge += d;
  }

  busy() { return this._lab.busy(); }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 10, 670, 448);
    if (this._lens) {
      drawTile(ctx, c, MOUSE.x, 448, 168);
      drawMouse(ctx, c, MOUSE.x, MOUSE.y, MOUSE.s, { t, dead: false });
      this._drawGlass(ctx, c, t);
      this._drawHints(ctx, c, t);
      return;
    }
    this._drawLoad(ctx, c, t);
    this._drawBench(ctx, c, t);
    this._drawRecord(ctx, c, t);
    this._drawHints(ctx, c, t);
  }

  // -- the syringe load ------------------------------------------------------------
  _drawLoad(ctx, c, t) {
    drawCard(ctx, c, LOAD.x, LOAD.y, LOAD.w, LOAD.h);
    pill(ctx, c, 'syringe', LOAD.x + 12, LOAD.y + 24, { bg: c.labelMuted, size: 14, align: 'left' });
    const lab = this._lab;
    const id = lab.load;
    if (id) {
      pill(ctx, c, LOAD_BY_ID[id].tag, LOAD.x + LOAD.w - 12, LOAD.y + 24, {
        bg: id === 'rough' ? strainColour(c, ROUGH)
          : id === 'smooth' ? strainColour(c, SMOOTH)
            : id === 'mix' ? c.accent : deadChip(c),
        size: 15, align: 'right',
      });
    } else {
      pill(ctx, c, 'nothing loaded', LOAD.x + LOAD.w - 12, LOAD.y + 24, { bg: c.labelMuted, size: 15, align: 'right' });
    }
    drawDish(ctx, c, 90, 96, 32, { cells: lab.loadCells(), t });
    const hot = id === 'killed' || id === 'mix';
    if (hot && (lab.phase === 'heat' || lab.phase === 'inject')) {
      drawTempDial(ctx, c, 176, 96, 24, lab.heat());
    }
    if (!id) pill(ctx, c, 'pick a load', 300, 96, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    else if (hot && lab.phase === 'idle') pill(ctx, c, `dead at ${KILL_C} \u00b0C`, 300, 96, { bg: deadChip(c), size: 15 });
    else if (lab.phase === 'heat') pill(ctx, c, `boiling at ${KILL_C} \u00b0C`, 300, 96, { bg: c.flame, size: 15 });
  }

  // -- the bench: tile, mouse, syringe ----------------------------------------------
  _drawBench(ctx, c, t) {
    drawTile(ctx, c, MOUSE.x, 448, 168);
    const lab = this._lab;
    const killing = !!loadKills(lab);
    let dead = false;
    if (killing) {
      if (lab.phase === 'wait') dead = lab.pt / WAIT_S > 0.45;
      else if (lab.phase === 'heat' || lab.phase === 'inject') dead = false;
      else dead = !!(lab.read[lab.load] && lab.read[lab.load].kills);
    }
    drawMouse(ctx, c, MOUSE.x, MOUSE.y, MOUSE.s, { t, dead });
    const jab = lab.jab();
    drawSyringe(ctx, c,
      SYRINGE.x + Math.cos(SYRINGE.rot) * SYRINGE.lunge * jab,
      SYRINGE.y + Math.sin(SYRINGE.rot) * SYRINGE.lunge * jab,
      SYRINGE.rot, { s: SYRINGE.s, load: loadColour(c, lab.load) });
    if (this._readAge >= 0 && lab.read[lab.last]) {
      const r = lab.read[lab.last];
      const p = popAt(this._readAge, 0.15);
      pill(ctx, c, r.kills ? 'mouse dies' : 'mouse lives', 216, 176, { bg: r.kills ? c.bad : c.good, size: 15, ...(p || {}) });
    }
  }

  // -- the record card and the plate -------------------------------------------------
  _drawRecord(ctx, c, t) {
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    pill(ctx, c, 'what the mouse did', CARD.x + 12, CARD.y + 22, { bg: c.labelMuted, size: 14, align: 'left' });
    const lab = this._lab;
    LOADS.forEach((l, i) => {
      const y = ROW_Y + i * ROW_DY;
      const r = lab.read[l.id];
      pill(ctx, c, SHORT[l.id], CARD.x + 12, y, {
        bg: l.id === 'rough' ? strainColour(c, ROUGH)
          : l.id === 'smooth' ? strainColour(c, SMOOTH)
            : l.id === 'mix' ? c.accent : deadChip(c),
        size: 15, align: 'left',
      });
      if (r) {
        pill(ctx, c, r.kills ? 'mouse dies' : 'mouse lives', CARD.x + 12, y + 28, {
          bg: r.kills ? c.bad : c.good, size: 15, align: 'left',
        });
      }
    });
    ctx.save();   // divider as a stroke, never as a chip's plate
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(CARD.x + 14, 316);
    ctx.lineTo(CARD.x + CARD.w - 14, 316);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'grows from the blood', CARD.x + 12, 338, { bg: c.labelMuted, size: 14, align: 'left' });
    drawPlate(ctx, c, PLATE.x, PLATE.y, PLATE.rx, PLATE.ry, { sites: lab.sites, colonies: lab.plateColonies() });
    const forId = lab.plateFor;
    const r = forId ? lab.read[forId] : null;
    if (forId && r) pill(ctx, c, OF[forId], PLATE.x, 458, { bg: c.labelMuted, size: 14 });
    if (r && r.cultured) {
      pill(ctx, c, `grows ${r.grows}`, PLATE.x, 486, { bg: strainColour(c, r.grows), size: 15 });
    } else if (lab.phase === 'culture') {
      pill(ctx, c, 'two days on the plate', PLATE.x, 486, { bg: c.accent, size: 14, scale: 1 + 0.04 * Math.sin(t * 5) });
    } else if (lab.canCulture()) {
      pill(ctx, c, 'tap the plate to culture', PLATE.x, 486, { bg: c.accent, size: 14, scale: 1 + 0.04 * Math.sin(t * 5) });
    } else {
      pill(ctx, c, 'not cultured', PLATE.x, 486, { bg: c.labelMuted, size: 14 });
    }
  }

  // -- what to do next ------------------------------------------------------------------
  _drawHints(ctx, c, t) {
    if (this._lab.busy() || this._found || this._lab.trialsRead() === LOADS.length) return;
    if (this._lens) {
      pill(ctx, c, 'watch the dead ones', 420, 492, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const msg = {
      [S_THREE]: 'pick a load, then inject',
      [S_MIX]: 'now the mixture',
      // The Lens is already open on this beat, so the hint above has had it.
      // Saying "close the Lens" once it is shut would ask for a close that has
      // already happened; this only ever offers it back.
      [S_GLASS]: 'open the Lens on the mixture',
    }[this.stage];
    if (msg) pill(ctx, c, msg, 216, 492, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  // -- the Lens on the mixture ------------------------------------------------------------
  _drawGlass(ctx, c, t) {
    const { x, y, r } = GLASS;
    ctx.save();
    ctx.fillStyle = alpha(c.bgDeep, 0.66);
    ctx.fillRect(0, 0, W, H);
    ctx.beginPath();
    ctx.arc(x, y + 7, r + 11, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.wood, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r + 11, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.wood, 0.12);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.09);
    ctx.fill();
    ctx.restore();
    for (let i = 0; i < DEADS.length; i++) {
      const [dx, dy, dr] = DEADS[i];
      drawBacterium(ctx, c, x + dx + Math.sin(t * 0.4 + i) * 3, y + dy + Math.cos(t * 0.33 + i * 2) * 3, dr, SMOOTH, t, { dead: true, ph: i });
    }
    for (let i = 0; i < ROUGHS.length; i++) {
      const [dx, dy, dr] = ROUGHS[i];
      drawBacterium(ctx, c, x + dx + Math.sin(t * 0.8 + i * 1.7) * 6, y + dy + Math.cos(t * 0.6 + i) * 5, dr, ROUGH, t, { coat: 0, ph: i * 2 });
    }
    pill(ctx, c, 'still', x, 66, { bg: deadChip(c), size: 15, ...(popAt(this.age, 0.2) || {}) });
    leader(ctx, x, 80, x - 8, 100, alpha(c.labelMuted, 0.85));
    pill(ctx, c, 'wriggling', x, 356, { bg: strainColour(c, ROUGH), size: 15, ...(popAt(this.age, 0.5) || {}) });
    leader(ctx, x, 342, x, 312, alpha(c.labelMuted, 0.85));
    pill(ctx, c, 'heat-killed smooth', 24, 40, { bg: deadChip(c), size: 15, align: 'left', ...(popAt(this.age, 0) || {}) });
    leader(ctx, 110, 58, 182, 142, alpha(c.labelMuted, 0.85));
    pill(ctx, c, 'live rough', 24, 470, { bg: strainColour(c, ROUGH), size: 15, align: 'left', ...(popAt(this.age, 0.3) || {}) });
    leader(ctx, 63, 452, 186, 262, alpha(c.labelMuted, 0.85));
    this._drawLegend(ctx, c);
  }

  /** A short legend beside the Lens, so the right half of the frame is not bare.
   *  Part names and states only. */
  _drawLegend(ctx, c) {
    drawCard(ctx, c, LEGEND.x, LEGEND.y, LEGEND.w, LEGEND.h);
    const cx = LEGEND.x + LEGEND.w / 2;
    pill(ctx, c, 'the two strains', cx, LEGEND.y + 24, { bg: c.labelMuted, size: 14, ...(popAt(this.age, 0.1) || {}) });
    const rows = [
      ['smooth: has a coat', strainColour(c, SMOOTH), 0.4],
      ['rough: no coat', strainColour(c, ROUGH), 0.7],
      ['heat-killed: dead coat', deadChip(c), 1.0],
      ['the mixture: both', c.accent, 1.3],
    ];
    rows.forEach((r, i) => {
      const p = popAt(this.age, r[2]);
      if (p) pill(ctx, c, r[0], cx, LEGEND.y + 72 + i * 52, { bg: r[1], size: 15, ...p });
    });
  }
}

/** Whether the load in the syringe is one that kills. */
function loadKills(lab) {
  return lab.load ? LOAD_BY_ID[lab.load].kills : false;
}

/** The colour of what is in the barrel. */
function loadColour(c, id) {
  if (!id) return null;
  if (id === 'rough') return strainColour(c, ROUGH);
  if (id === 'smooth') return strainColour(c, SMOOTH);
  return mix(strainColour(c, ROUGH), deadColour(c), 0.5);
}
