/**
 * TitrationKit - lesson III.7, "Stop on the drop": the bench where a hydrogen
 * ion and a hydroxide ion meet, the glass where they cancel, and the burette
 * that finds the exact drop.
 *
 * Not a scene: no class here is a StoryScene. Shared by TitrationScene
 * (observe), TitrationScene-labelled (explain) and TitrationScene-no-cancel
 * (what-if), so one rig, one colour language and one set of numbers serve all
 * three.
 *
 * The numbers are the sim's own, chosen so the slide's 20.0 ml of acid needs a
 * whole number of drawn drops:
 *   acid 20.0 ml at 0.240 mol/L      = 4.80 mmol of hydrogen ions
 *   base 0.200 mol/L, drawn drop 0.25 ml = 0.05 mmol of hydroxide
 *   4.80 / 0.05 = 96 drops = 24.00 ml of base   (one hydroxide per hydrogen)
 * So the bench reads 24.00 ml, not the 25 ml the lesson's own question quotes:
 * that question is a fresh hypothetical about a different pair of solutions,
 * not a reading taken off this bench, so the two are not meant to agree.
 * A real burette drop is 0.05 ml, so one drawn drop stands for five of them:
 * the Lens card says so, and every ml in the sim is honest throughout. The
 * drop is not made any bigger than that, because one drawn drop is only
 * 0.005 mol/L of acid - which is why the last decimal of the answer survives a
 * reading that is a drop out.
 */
import {
  rr, stadium, ellipse, pill, font, alpha, mix, lighten, darken, mulberry32, sparkle,
} from '../shared/StoryKit.js';

// -- The lesson's numbers --------------------------------------------------------

/** The slide's flask: 20.0 ml of acid of unknown strength. */
export const ACID_ML = 20.0;
/** What the burette holds: known, 0.200 mol per litre. */
export const BASE_M = 0.200;
/** What the learner has to find: 0.240 mol per litre, to two decimals 0.24. */
export const ACID_M = 0.240;
/** One drawn drop of base, ml. A real burette drop is 0.05 ml (Lens card). */
export const DROP_ML = 0.25;
/** "Add base ten drops at a time" - ten drawn drops, ml. */
export const TEN_ML = 10 * DROP_ML;
/** A 30 ml burette, the one on the bench. */
export const BURETTE_ML = 30;
/** Hydrogen ions in the flask, mmol (ml x mol/L). */
export const NEED_MMOL = ACID_ML * ACID_M;
/** Whole drops of base that cancel them: 4.80 / (0.25 x 0.200) = 96. */
export const NEED_DROPS = Math.round(NEED_MMOL / (DROP_ML * BASE_M));
/** The volume that cancels exactly: 24.00 ml. */
export const END_ML = NEED_DROPS * DROP_ML;
/** How wide the indicator's colour change is, in drops (each drop 0.05 mmol). */
export const FLICK = 8;
/**
 * How many drops past the true end each trial's colour reads as "holding". A
 * real endpoint is read a little late and a little differently each time: the
 * third trial here reads one drop late, so the three readings differ by one
 * drop and still give 0.24 mol/L to two decimals.
 */
export const TRIAL_HOLD = [0, 0, 1];

export const dropsToMl = (drops) => drops * DROP_ML;
/** "24.00 ml" - the reading a burette is read to. */
export const mlStr = (ml) => `${ml.toFixed(2)} ml`;
/** Hydrogen ions left in the flask, mmol, after `drops` drops of base. */
export const hLeft = (drops) => Math.max(0, NEED_MMOL - drops * DROP_ML * BASE_M);
/** Hydroxide ions with nothing to join, mmol. */
export const ohLeft = (drops) => Math.max(0, drops * DROP_ML * BASE_M - NEED_MMOL);
/** The acid's concentration from a burette reading, mol per litre. */
export const acidFrom = (ml) => (BASE_M * ml) / ACID_ML;

// -- Colour language -------------------------------------------------------------

/** Cabbage indicator, the lesson's own: red in acid, blue-green in base. */
export const ACID_KEY = 's6';
export const BASE_KEY = 's7';
/** The two spectator ions left over as a salt. */
export const NA_KEY = 's5';
export const CL_KEY = 's3';
/** Water. */
export const H2O_KEY = 'glass';

/**
 * The indicator's colour at `e` drops of hydroxide past what the acid can
 * cancel: e <= -FLICK is plain red, e >= 0 is plain base, and between the two
 * it wavers red -> violet -> blue-green, the way cabbage really does. The
 * waver is widest when there is plenty of acid left and closes as the last
 * hydrogen ions go, so "flickering" means "nearly there".
 */
export function indColour(c, e, t) {
  if (e <= -FLICK) return c[ACID_KEY];
  if (e >= 0) return c[BASE_KEY];
  const u = 1 + e / FLICK;
  const k = Math.max(0, Math.min(1, u + (1 - u) * 0.85 * Math.sin(t * 13)));
  return k < 0.5 ? mix(c[ACID_KEY], c.s5, k * 2) : mix(c.s5, c[BASE_KEY], (k - 0.5) * 2);
}
/** What the colour is doing right now, as a chip word. */
export function indState(e) {
  if (e <= -FLICK) return 'acid';
  if (e >= 0) return 'base';
  return 'flickering';
}

// -- Where everything sits -------------------------------------------------------

export const LAY = {
  shelfY: 420,
  // the rig, dead centre
  rigX: 290,
  tubeTop: 64, tubeBot: 232, tubeW: 34,
  standX: 376, standTop: 56, clampY: 92,
  cockY: 242, tipBot: 268,
  mouthY: 316, baseY: 414, neckR: 24, halfBase: 92, liquidY: 370,
  // the two cards on the left
  flaskCard: { x: 24, y: 26, w: 210, h: 76 },
  buretteCard: { x: 24, y: 112, w: 210, h: 76 },
  legendY: 206,
  legendY2: 232,
  // the Lens window: the cut-away, magnified
  win: { cx: 116, cy: 334, r: 76 },
  // the record of readings, on the right
  card: { x: 404, y: 56, w: 252, h: 350 },
  rowY: [100, 128, 156],
  // chips along the bench
  verdictY: 462,
  stripY: 500,
};

/** Where a drop of base falls, tip to mouth. */
export const DROP_TOP = LAY.tipBot;
export const DROP_BOT = LAY.mouthY - 4;
/** Burette tube height in px, and the meniscus y for a volume delivered. */
export const TUBE_H = LAY.tubeBot - LAY.tubeTop;
export const meniscusY = (ml) => LAY.tubeTop + (Math.min(ml, BURETTE_ML) / BURETTE_ML) * TUBE_H;

// -- The model -------------------------------------------------------------------

/** Seconds between two drops in a pour, and the tail after the last one lands. */
export const GAP = 0.085;
const TAIL = 0.4;

/**
 * The titration in the flask. addDrops(n) starts a pour; step(d) lands the drops
 * one at a time and returns 'landed' when the pour is over and 'done' when the
 * colour has made up its mind. `done` is 'end' for the drop the indicator
 * reads as holding exactly, and 'over' when a whole batch went past it.
 *
 * Everything the model stores is a count or a flag, and every count settles
 * before busy() goes false, so the loop can park without leaving the model
 * half-moved (S7).
 */
export class Mix {
  constructor(hold = 0) { this.reset(hold); }

  reset(hold = 0) {
    this.hold = hold;        // drops past the true end this trial's colour reads
    this.drops = 0;          // whole drops delivered
    this.left = 0;           // drops still to fall in this pour
    this.pourT = 0;          // clock inside the pour
    this.pouring = false;
    this.done = null;        // null | 'end' | 'over'
    this.endDrops = 0;
  }

  get busy() { return this.pouring; }
  get ml() { return dropsToMl(this.drops); }
  /** Hydroxide past what the acid can cancel, in drops. */
  get excess() { return this.drops - NEED_DROPS - this.hold; }
  /** How far past the true end a spoiled reading went, ml. */
  get overMl() { return Math.max(0, dropsToMl(this.endDrops) - END_ML); }
  /** True once the indicator has settled on the base colour. */
  get holding() { return this.excess >= 0; }

  /** Queue n drops. Returns false if the flask is busy or the trial is over. */
  addDrops(n) {
    if (this.pouring || this.done) return false;
    this.left = n;
    this.pourT = 0;
    this.pouring = true;
    return true;
  }

  /** Returns 'done' the frame the colour makes up its mind, 'landed' at the end of a pour. */
  step(d) {
    if (!this.pouring) return null;
    this.pourT += d;
    while (this.pourT >= GAP && this.left > 0) {
      this.pourT -= GAP;
      this.left--;
      this.drops++;
    }
    if (this.left > 0) return null;
    if (this.excess >= 0) {
      this.endDrops = this.drops;
      this.done = this.excess === 0 ? 'end' : 'over';
      this.pouring = false;
      this.pourT = 0;
      return 'done';
    }
    if (this.pourT >= TAIL) {
      this.pouring = false;
      this.pourT = 0;
      return 'landed';
    }
    return null;
  }

  /**
   * The magnified cut-away's population: hydrogen ions still unjoined (out of
   * IONS_H) and hydroxide with nothing to join (out of IONS_OH). Both fall as
   * the base goes in, and leftover hydroxide only appears once the acid has run
   * out - which is what Kabir's no-cancel world never shows.
   */
  counts() {
    return {
      h: Math.max(0, Math.round((hLeft(this.drops) / NEED_MMOL) * IONS_H)),
      oh: Math.min(IONS_OH, Math.round((ohLeft(this.drops) / (DROP_ML * BASE_M * 2)) * IONS_OH)),
      made: Math.min(WATERS, Math.round((this.drops / NEED_DROPS) * WATERS)),
    };
  }
}

/** How many of each ion the cut-away can show, and how many water molecules. */
export const IONS_H = 10;
export const IONS_OH = 7;
export const WATERS = 5;

/**
 * The what-if's pour: a stream of base going into one glass, over and over, with
 * no burette and no reading. step(d) returns 'done' when the pour and the
 * settling are both over. `used` counts the eight spoonfuls that have arrived,
 * which is all the physics either world needs.
 */
export class Pour {
  constructor() { this.reset(); }
  reset() { this.t = 0; this.used = 0; this.pouring = false; this.done = false; }
  get busy() { return this.pouring; }
  /** Drops of base per spoonful, so the stream and the count agree. */
  get perSpoon() { return POUR_STEPS / 8; }

  start() { this.t = 0; this.used = 0; this.pouring = true; this.done = false; }

  step(d) {
    if (!this.pouring) return null;
    this.t += d;
    this.used = Math.min(8, Math.floor((this.t / POUR_S) * 8));
    if (this.t >= POUR_S + SETTLE_S) { this.pouring = false; this.done = true; return 'done'; }
    return null;
  }
}
/** Seconds the base takes to arrive, and the settle afterwards. */
export const POUR_S = 2.6;
export const SETTLE_S = 1.2;
const POUR_STEPS = 8;

// -- Drawing: the rig ------------------------------------------------------------

const steel = (c) => mix(c.waste, c.bgSurface, 0.2);
const glassIn = (c) => mix(c.bgSurface, c.glass, 0.2);

/** The retort stand: a rod, a foot, and a clamp that holds the burette. */
export function drawStand(ctx, c) {
  const rod = steel(c);
  rr(ctx, LAY.standX - 6, LAY.standTop + 4, 12, LAY.shelfY - LAY.standTop, 6);
  ctx.fillStyle = darken(rod, 0.35);
  ctx.fill();
  rr(ctx, LAY.standX - 6, LAY.standTop, 12, LAY.shelfY - LAY.standTop, 6);
  ctx.fillStyle = rod;
  ctx.fill();
  rr(ctx, LAY.standX - 2, LAY.standTop + 5, 4, LAY.shelfY - LAY.standTop - 10, 2);
  ctx.fillStyle = lighten(rod, 0.3);
  ctx.fill();
  // foot
  rr(ctx, LAY.standX - 44, LAY.shelfY - 12, 88, 14, 7);
  ctx.fillStyle = darken(rod, 0.4);
  ctx.fill();
  rr(ctx, LAY.standX - 44, LAY.shelfY - 16, 88, 14, 7);
  ctx.fillStyle = darken(rod, 0.1);
  ctx.fill();
  // the clamp: a jaw round the tube, an arm out to the rod
  const cy = LAY.clampY;
  rr(ctx, LAY.rigX - 21, cy - 9, 42, 11, 5);
  ctx.fillStyle = darken(rod, 0.25);
  ctx.fill();
  rr(ctx, LAY.rigX - 21, cy - 12, 42, 11, 5);
  ctx.fillStyle = lighten(rod, 0.18);
  ctx.fill();
  rr(ctx, LAY.rigX + 14, cy - 4, LAY.standX - LAY.rigX - 14, 10, 5);
  ctx.fillStyle = darken(rod, 0.32);
  ctx.fill();
  rr(ctx, LAY.rigX + 14, cy - 7, LAY.standX - LAY.rigX - 14, 10, 5);
  ctx.fillStyle = lighten(rod, 0.14);
  ctx.fill();
  // a thumbscrew on the clamp
  ctx.beginPath();
  ctx.arc(LAY.standX - 6, cy - 1, 7, 0, Math.PI * 2);
  ctx.fillStyle = c.warning;
  ctx.fill();
}

/**
 * The burette: a 30 ml tube with a scale, base down to the meniscus, a
 * stopcock and a tip. o: { ml, labels }
 */
export function drawBurette(ctx, c, o = {}) {
  const x = LAY.rigX, w = LAY.tubeW;
  const y0 = LAY.tubeTop, y1 = LAY.tubeBot;
  const inTube = glassIn(c);
  const base = mix(c[BASE_KEY], c.glass, 0.22);   // real base is colourless; this is the code
  // the tube: cushion, flat fill
  rr(ctx, x - w / 2 + 2, y0 + 4, w, y1 - y0, 9);
  ctx.fillStyle = darken(inTube, 0.3);
  ctx.fill();
  rr(ctx, x - w / 2, y0, w, y1 - y0, 9);
  ctx.fillStyle = inTube;
  ctx.fill();
  // the base in it, up to the meniscus
  const my = meniscusY(o.ml ?? 0);
  ctx.save();
  rr(ctx, x - w / 2 + 2, y0 + 2, w - 4, y1 - y0 - 4, 8);
  ctx.clip();
  ctx.fillStyle = darken(base, 0.32);
  ctx.fillRect(x - w / 2, y1 - 16, w, 16);
  ctx.fillStyle = base;
  ctx.fillRect(x - w / 2, my, w, y1 - my);
  ctx.fillStyle = lighten(base, 0.42);
  ctx.fillRect(x - w / 2, my, w, 3);
  ctx.restore();
  // the meniscus: a shallow dish, so the eye knows what to read
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + 2, my);
  ctx.quadraticCurveTo(x, my + 7, x + w / 2 - 2, my);
  ctx.strokeStyle = alpha(c.bgDeep, 0.35);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // scale: a long tick every 5 ml, a short one every 1 ml, numbers on the right
  ctx.beginPath();
  for (let ml = 0; ml <= BURETTE_ML; ml++) {
    const y = meniscusY(ml);
    const long = ml % 5 === 0;
    ctx.moveTo(x - w / 2 - (long ? 10 : 4), y);
    ctx.lineTo(x - w / 2 - 1, y);
  }
  ctx.strokeStyle = alpha(c.labelMuted, 0.95);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (o.labels !== false) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (const ml of [0, 10, 20, 30]) ctx.fillText(String(ml), x + w / 2 + 8, meniscusY(ml));
  }
  // glass edges and a highlight
  rr(ctx, x - w / 2, y0, w, y1 - y0, 9);
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + 7, y0 + 14);
  ctx.lineTo(x - w / 2 + 7, y1 - 16);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.5), 0.65);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  // the open top
  stadium(ctx, x - w / 2 - 4, y0 - 8, w + 8, 12);
  ctx.fillStyle = darken(inTube, 0.25);
  ctx.fill();
  stadium(ctx, x - w / 2 - 4, y0 - 12, w + 8, 12);
  ctx.fillStyle = inTube;
  ctx.fill();
  // stopcock: a barrel across the tube, a handle, and the tip
  const rod = steel(c);
  stadium(ctx, x - 24, LAY.cockY - 7, 32, 14);
  ctx.fillStyle = darken(rod, 0.3);
  ctx.fill();
  stadium(ctx, x - 24, LAY.cockY - 11, 32, 14);
  ctx.fillStyle = lighten(rod, 0.14);
  ctx.fill();
  stadium(ctx, x + 4, LAY.cockY - 8, 22, 12);
  ctx.fillStyle = darken(c.warning, 0.2);
  ctx.fill();
  stadium(ctx, x + 4, LAY.cockY - 11, 22, 12);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 6, LAY.cockY + 9);
  ctx.lineTo(x - 2.5, LAY.tipBot);
  ctx.lineTo(x + 2.5, LAY.tipBot);
  ctx.lineTo(x + 6, LAY.cockY + 9);
  ctx.closePath();
  ctx.fillStyle = darken(inTube, 0.15);
  ctx.fill();
}

/** The base actually falling: a stream when a batch is going, one drop when not. */
export function drawFalling(ctx, c, mix) {
  if (!mix.pouring) return;
  const x = LAY.rigX;
  const col = c[BASE_KEY];
  const u = (mix.pourT / GAP) % 1;
  const y = DROP_TOP + (DROP_BOT - DROP_TOP) * u;
  if (mix.left > 2) {
    ctx.beginPath();
    ctx.moveTo(x - 3, DROP_TOP - 4);
    ctx.lineTo(x - 2, DROP_TOP + 14);
    ctx.lineTo(x + 2, DROP_TOP + 14);
    ctx.lineTo(x + 3, DROP_TOP - 4);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(x, y, 4.5, 6.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - 1, 4.5, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 1.4, y - 2.6, 1.4, 1.8, -0.4);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
}

/**
 * The conical flask with the indicator in it. o: { col, t, ripple }
 * The liquid is drawn first and the glass over it, so the surface reads as a
 * surface inside a vessel.
 */
export function drawFlask(ctx, c, o = {}) {
  const x = LAY.rigX, r = LAY.neckR, ym = LAY.mouthY, yb = LAY.baseY, hb = LAY.halfBase;
  const sh = ym + 36;                       // where the shoulder starts to flare
  const t = o.t || 0;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(x - r, ym);
    ctx.lineTo(x - r, sh);
    ctx.quadraticCurveTo(x - r - 2, yb - 18, x - hb, yb - 11);
    ctx.lineTo(x - hb + 3, yb - 2);
    ctx.lineTo(x + hb - 3, yb - 2);
    ctx.lineTo(x + hb, yb - 11);
    ctx.quadraticCurveTo(x + r + 2, yb - 18, x + r, sh);
    ctx.lineTo(x + r, ym);
    ctx.closePath();
  };
  const col = o.col || c[ACID_KEY];
  const yl = LAY.liquidY;
  const wob = 2 * Math.sin(t * 2.2);
  // the liquid, clipped into the flask
  ctx.save();
  path();
  ctx.clip();
  ctx.fillStyle = darken(col, 0.32);
  ctx.fillRect(x - hb - 6, yl + 5, hb * 2 + 12, yb - yl);
  ctx.fillStyle = col;
  ctx.fillRect(x - hb - 6, yl, hb * 2 + 12, yb - yl - 3);
  ctx.fillStyle = lighten(col, 0.4);
  ctx.fillRect(x - hb - 6, yl + wob, hb * 2 + 12, 3);
  if (o.ripple) {
    const u = (t * 2.6) % 1;
    ctx.beginPath();
    ctx.ellipse(x, yl + 3, 5 + u * 17, (5 + u * 17) * 0.32, 0, 0, Math.PI * 2);
    ctx.globalAlpha = 0.75 * (1 - u);
    ctx.strokeStyle = lighten(col, 0.6);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // the glass
  path();
  ctx.fillStyle = alpha(c.glass, 0.13);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.92);
  ctx.lineWidth = 4;
  ctx.stroke();
  // a highlight down the left, and the rim
  ctx.beginPath();
  ctx.moveTo(x - r + 6, sh + 8);
  ctx.quadraticCurveTo(x - r - 1, yb - 30, x - hb + 22, yb - 20);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.55), 0.8);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  stadium(ctx, x - r - 5, ym - 8, r * 2 + 10, 13);
  ctx.fillStyle = darken(glassIn(c), 0.25);
  ctx.fill();
  stadium(ctx, x - r - 5, ym - 12, r * 2 + 10, 13);
  ctx.fillStyle = glassIn(c);
  ctx.fill();
}

/** A tick or a cross, the way every scene in the course marks a claim. */
export function drawMark(ctx, c, x, y, good, r = 9) {
  ctx.beginPath();
  ctx.arc(x, y, r + 2, 0, Math.PI * 2);
  ctx.fillStyle = good ? c.good : c.bad;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (good) {
    ctx.moveTo(x - r * 0.45, y + r * 0.05);
    ctx.lineTo(x - r * 0.1, y + r * 0.42);
    ctx.lineTo(x + r * 0.5, y - r * 0.42);
  } else {
    ctx.moveTo(x - r * 0.4, y - r * 0.4);
    ctx.lineTo(x + r * 0.4, y + r * 0.4);
    ctx.moveTo(x + r * 0.4, y - r * 0.4);
    ctx.lineTo(x - r * 0.4, y + r * 0.4);
  }
  ctx.stroke();
}

// -- Drawing: the magnified cut-away --------------------------------------------

/** The Lens window's brass rim and glass, empty. Everything else draws inside. */
export function drawRing(ctx, c, cx, cy, r) {
  const brass = mix(c.wood, c.bgSurface, 0.32);
  ctx.beginPath();
  ctx.arc(cx, cy + 5, r + 6, 0, Math.PI * 2);
  ctx.fillStyle = darken(brass, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
  ctx.fillStyle = brass;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.glass, 0.2);
  ctx.fill();
  // a shine across the glass
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(cx - r + 12, cy - 26);
  ctx.quadraticCurveTo(cx - 6, cy - 50, cx + 26, cy - 38);
  ctx.strokeStyle = alpha(c.glass, 0.45);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  // the rim's inner shadow, so the glass sits down inside the brass
  ctx.beginPath();
  ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(darken(brass, 0.5), 0.8);
  ctx.lineWidth = 4;
  ctx.stroke();
}

/**
 * The Lens window: what the flask really holds, a hundred million times bigger.
 * o: { h, oh, made, t, show } - counts out of Mix.counts().
 */
export function drawCutaway(ctx, c, o = {}) {
  const { cx, cy, r } = LAY.win;
  const brass = mix(c.wood, c.bgSurface, 0.32);
  if (o.show === false) {
    // shut: the lid is down, so the learner can see there is nothing to see
    ctx.beginPath();
    ctx.arc(cx, cy + 5, r + 6, 0, Math.PI * 2);
    ctx.fillStyle = darken(brass, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.fillStyle = brass;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 8, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.wood, 0.34);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy - 8);
    ctx.lineTo(cx + 24, cy - 8);
    ctx.lineTo(cx, cy + 16);
    ctx.closePath();
    ctx.fillStyle = darken(c.wood, 0.35);
    ctx.fill();
    return;
  }
  drawRing(ctx, c, cx, cy, r);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
  ctx.clip();
  // The crowd: the acid's hydrogen ions above, the arriving hydroxide along the
  // bottom, and the water they have already made in the band between. Homes are
  // fixed and only the drift moves, so the window never piles into one corner.
  const t = o.t || 0;
  const drift = (i, k) => Math.sin(t * (0.6 + (i % 5) * 0.16) + i * 1.7) * k;
  for (let i = 0; i < o.h; i++) {
    const col = i % 5, row = Math.floor(i / 5);
    drawIon(ctx, c, cx - 42 + col * 21 + drift(i, 2.6), cy - 34 + row * 24 + drift(i + 3, 2), 'h', 10);
  }
  for (let i = 0; i < o.oh; i++) {
    drawIon(ctx, c, cx - 39 + i * 13 + drift(i + 7, 2.4), cy + 38 + drift(i + 11, 1.6), 'o', 9);
  }
  for (let i = 0; i < o.made; i++) {
    drawWater(ctx, c, cx - 48 + i * 24 + drift(i + 17, 1.6), cy + 15 + drift(i + 19, 1.2), 0.58, t, 'happy');
  }
  ctx.restore();
}

/** The four ions this lesson needs, and the charge each one carries. */
export const IONS = {
  h: { key: ACID_KEY, sign: '+', name: 'hydrogen ion' },
  o: { key: BASE_KEY, sign: '-', name: 'hydroxide ion' },
  na: { key: NA_KEY, sign: '+', name: 'sodium ion' },
  cl: { key: CL_KEY, sign: '-', name: 'chloride ion' },
};

/** An ion as a bright ball with its charge drawn on it, not typed. */
export function drawIon(ctx, c, x, y, kind, r) {
  const spec = IONS[kind] || IONS.h;
  const col = c[spec.key];
  ctx.beginPath();
  ctx.arc(x, y + 2.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.33, y - r * 0.36, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.72);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (spec.sign === '+') {
    ctx.moveTo(x - r * 0.32, y - r * 0.04);
    ctx.lineTo(x + r * 0.32, y - r * 0.04);
    ctx.moveTo(x, y - r * 0.36);
    ctx.lineTo(x, y + r * 0.28);
  } else {
    ctx.moveTo(x - r * 0.34, y - r * 0.04);
    ctx.lineTo(x + r * 0.34, y - r * 0.04);
  }
  ctx.stroke();
}

/**
 * A water molecule: bent, oxygen in the middle, with a face. The course's own
 * atom colours (TugKit): oxygen red, hydrogen pale.
 */
export function drawWater(ctx, c, x, y, s, t, mood = 'happy') {
  const o = c[ACID_KEY], h = lighten(c.labelMuted, 0.7);
  const bond = c.labelMuted;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-13, 7);
  ctx.lineTo(-6, -3);
  ctx.moveTo(13, 7);
  ctx.lineTo(6, -3);
  ctx.strokeStyle = bond;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const s2 of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s2 * 16, 10, 8, 0, Math.PI * 2);
    ctx.fillStyle = darken(h, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s2 * 16, 8, 8, 0, Math.PI * 2);
    ctx.fillStyle = h;
    ctx.fill();
    ellipse(ctx, s2 * 16 - 3, 5, 2.6, 1.6, -0.5);
    ctx.fillStyle = lighten(h, 0.5);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 3, 15, 0, Math.PI * 2);
  ctx.fillStyle = darken(o, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fillStyle = o;
  ctx.fill();
  ellipse(ctx, -5, -6, 4.6, 2.8, -0.5);
  ctx.fillStyle = lighten(o, 0.55);
  ctx.fill();
  if (mood === 'cross') {
    ctx.strokeStyle = darken(o, 0.72);
    ctx.lineWidth = 2.5;
    for (const s2 of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s2 * 4 - 3.4, -5.4); ctx.lineTo(s2 * 4 + 3.4, 1.4);
      ctx.moveTo(s2 * 4 + 3.4, -5.4); ctx.lineTo(s2 * 4 - 3.4, 1.4);
      ctx.stroke();
    }
  } else {
    for (const s2 of [-1, 1]) {
      ellipse(ctx, s2 * 5, -1.6, 2.4, 3, 0);
      ctx.fillStyle = darken(o, 0.75);
      ctx.fill();
      ellipse(ctx, s2 * 5 + 1, -2.6, 1, 1.2, 0);
      ctx.fillStyle = lighten(o, 0.75);
      ctx.fill();
    }
    ctx.beginPath();
    if (mood === 'happy') ctx.arc(0, 4, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    else ctx.arc(0, 8, 4.4, 1.2 * Math.PI, 1.8 * Math.PI);
    ctx.strokeStyle = darken(o, 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

// -- Drawing: props the three scenes share ---------------------------------------

/** A straight tumbler of liquid, seen from the side. o: { w, h, col, fizz, t, cloudy, level } */
export function drawTumbler(ctx, c, x, y, o = {}) {
  const w = o.w ?? 76, h = o.h ?? 92;
  const col = o.col || c.water;
  const x0 = x - w / 2, y0 = y - h;
  const top = y0 + 30 + (1 - (o.level ?? 1)) * (h - 42);
  // the empty part is glass, the liquid part is liquid
  rr(ctx, x0 + 3, y0 + 4, w, h, 8);
  ctx.fillStyle = alpha(c.glass, 0.14);
  ctx.fill();
  ctx.fillStyle = darken(col, 0.34);
  ctx.fillRect(x0 + 6, top + 4, w - 12, y0 + h - 6 - top);
  ctx.fillStyle = col;
  ctx.fillRect(x0 + 6, top, w - 12, y0 + h - 6 - top);
  ctx.fillStyle = lighten(col, 0.32);
  ctx.fillRect(x0 + 6, top, w - 12, 3);
  if (o.cloudy) {
    const rnd = mulberry32(9);
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.arc(x0 + 12 + rnd() * (w - 24), top + 10 + rnd() * (h - 44), 2.5 + rnd() * 3, 0, Math.PI * 2);
      ctx.fillStyle = alpha(lighten(col, 0.4), 0.6);
      ctx.fill();
    }
  }
  if (o.fizz) {
    for (let i = 0; i < 5; i++) {
      const u = ((o.t || 0) * 0.55 + i / 5) % 1;
      ctx.beginPath();
      ctx.arc(x0 + 14 + ((i * 29) % (w - 28)), top - 6 - u * (top - y0 - 12), 2.5 + u * 3.5, 0, Math.PI * 2);
      ctx.globalAlpha = 0.35 + 0.6 * Math.sin(u * Math.PI);
      ctx.fillStyle = lighten(col, 0.55);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  rr(ctx, x0, y0, w, h, 8);
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 4;
  ctx.stroke();
  rr(ctx, x0 + 8, y0 + 10, 5, h - 26, 2.5);
  ctx.fillStyle = alpha(lighten(c.glass, 0.6), 0.6);
  ctx.fill();
}

/** A little balance: "the same job as Book I, with a colour instead of a pan". */
export function drawBalanceIcon(ctx, c, x, y, s = 1) {
  const rod = mix(c.waste, c.bgSurface, 0.2);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  rr(ctx, -4, -34, 8, 40, 4);
  ctx.fillStyle = darken(rod, 0.25);
  ctx.fill();
  rr(ctx, -26, 4, 52, 10, 5);
  ctx.fillStyle = darken(rod, 0.2);
  ctx.fill();
  rr(ctx, -30, -40, 60, 7, 3.5);
  ctx.fillStyle = rod;
  ctx.fill();
  for (const s2 of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s2 * 24, -36);
    ctx.lineTo(s2 * 24, -20);
    ctx.strokeStyle = alpha(c.labelMuted, 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
    rr(ctx, s2 * 24 - 13, -20, 26, 7, 3.5);
    ctx.fillStyle = mix(c.wood, c.bgSurface, 0.25);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, -37, 4, 0, Math.PI * 2);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.restore();
}

/** A soft glow behind something meant to be looked at. */
export function halo(ctx, c, x, y, r, col) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = alpha(col, 0.13);
  ctx.fill();
}

/** Small twinkles, for the moment a number lands. */
export function twinkle(ctx, c, x, y, t, col) {
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.7 + i / 3) % 1;
    const a = 0.55 * (1 - u);
    if (a <= 0.02) continue;
    ctx.save();
    ctx.globalAlpha = a;
    sparkle(ctx, x + (i - 1) * 26, y - 10 - u * 26, 5 - u * 2.5, col);
    ctx.restore();
  }
}

/** One line of text on a card. */
export function cardText(ctx, c, x, y, text, o = {}) {
  ctx.font = font(c, o.weight ?? 800, o.size ?? 15, o.display);
  ctx.fillStyle = o.col || c.label;
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

/** A dashed rule inside a card. */
export function rule(ctx, c, x0, y, x1) {
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
}

export { pill };
