/**
 * CrowdedTailKit - the crowded tail of L04-06-01: a phosphate group, a stick of
 * them, the water that grips a freed one, and the Hill the chain sits high on.
 * One family, three scenes (observe / explain / no-charge what-if). Not a scene:
 * no class here extends a simulation. Re-exports HillKit (and through it StoryKit).
 *
 * The model, in kJ per mole, measured from three separate phosphates in water.
 * The ladder is the scene's own teaching scale, and the slides say so: the real
 * steps are nearer 30 each, and the fall this lesson dramatises is the real one.
 *   U(1) = 0   a lone phosphate, nothing stored
 *   U(2) = 20  two negatives crowded on a stick
 *   U(3) = 50  three, higher still; this is the ATP-sized coin the lesson builds
 * A free phosphate with no water around it sits at UNGRIPPED = 14, so with the
 * water switched off the same fall gives out much less. Every number adds up:
 * water on 3 -> 2 gives 30, 2 -> 1 gives 20; water off gives 16 and 6.
 * With the charge dial off (the what-if world) the Hill is flat and the fall
 * gives out NEUTRAL_OUT = 0.3, which is the point of the whole scene.
 */
import {
  alpha, mix, darken, lighten, font, rr, ellipse, pill, mulberry32, outBack, arrow,
} from '../shared/HillKit.js';

export * from '../shared/HillKit.js';

/** The model numbers. Every one of them is the scene's own; see the log. */
export const TAIL = {
  U: { 1: 0, 2: 20, 3: 50 },        // a joined chain, kJ per mole above three loose phosphates
  UNGRIPPED: 14,                    // a freed phosphate with no water to hold it
  NEUTRAL_U: { 1: 0, 2: 0.1, 3: 0.4 },  // the no-charge world: nothing to store
  NEUTRAL_OUT: 0.3,                 // ... and nothing comes out
  FORCE: { 1: 0, 2: 1.4, 3: 3.1 },  // push-back you feel, mN on the Lens's scaled force
  PX_PER_KJ: 3.2,                   // energy axis: 50 kJ/mol is 160 px
};

/** Where the energy axis sits, and every piece of apparatus around it. */
export const LAY = {
  rodY: 208,
  rodX0: 84, rodX1: 372,
  centres: { 1: [235], 2: [189, 281], 3: [143, 235, 327] },
  gap: 92,
  loose: { x: 398, y: 112 },
  beaker: { x: 146, y: 292, w: 204, h: 132 },
  land: { x: 248, yOn: 356, yOff: 404 },
  panel: { x: 440, y: 40, w: 224, h: 262 },
  log: { x: 440, y: 316, w: 224 },
  axis: { x: 500, zero: 250, top: 90 },
  shelfY: 436,
};

export const P_R = 24;         // the phosphorus ball
export const O_R = 8;          // an oxygen ball
export const O_D = 35;         // centre of P to centre of O
export const CROWD_N = 26;     // water molecules drawn in the beaker

/** Energy as a short number: no trailing .0, and one decimal for the tiny values. */
export function fmtKJ(kj) {
  if (Math.abs(kj) >= 1) return String(Math.round(kj));
  return kj.toFixed(1);
}

/** Energy in kJ/mol -> y on the energy axis. */
export function kjY(kj) {
  return LAY.axis.zero - kj * TAIL.PX_PER_KJ;
}

/** Energy stored by a chain of n, charged or not. */
export function stored(n, charged = true) {
  const t = charged ? TAIL.U : TAIL.NEUTRAL_U;
  return t[Math.max(1, Math.min(3, n))] ?? 0;
}

/** Energy that comes out when the end of an n-chain lets go. */
export function released(n, water = true, charged = true) {
  if (!charged) return TAIL.NEUTRAL_OUT;
  const u = stored(n, true) - stored(n - 1, true);
  return Math.max(0, u - (water ? 0 : TAIL.UNGRIPPED));
}

/**
 * Where the pieces end up once the end of a full chain has let go: the chain of
 * two, plus the freed group, which sits UNGRIPPED higher with no water to hold
 * it. The fall arrow runs from TAIL.U[3] down to here, so its length is exactly
 * the kJ the label beside it claims.
 */
export function afterFall(water = true) {
  return stored(2) + (water ? 0 : TAIL.UNGRIPPED);
}

/** The push-back on the newest group, in the scene's own force unit. */
export function pushForce(n, charged = true) {
  if (!charged) return 0;
  return TAIL.FORCE[Math.max(1, Math.min(3, n))] ?? 0;
}

// -- The phosphate group -------------------------------------------------------------------

/**
 * A phosphate group as a character: a phosphorus ball with a face, four oxygen
 * balls bonded to it on short arms, and one charge badge when it is charged.
 * o: { charge (bool), strain 0..1, mood, alpha, badge (default true),
 *      charges: mark each oxygen with its own minus, badgeR/badgeA: where the
 *      group's badge sits (default the shoulder, tucked between P and an O) }
 */
export function drawPhosphate(ctx, c, x, y, t, o = {}) {
  const charged = o.charge !== false;
  const strain = o.strain ?? 0;
  const face = o.face !== false;
  const pCol = c.s2, oCol = c.s6;
  const s = o.scale ?? 1;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (s !== 1) { ctx.translate(x, y); ctx.scale(s, s); ctx.translate(-x, -y); }
  // one soft cushion behind the whole group, so it reads as one thing
  ctx.beginPath();
  ctx.arc(x, y + 5, O_D + O_R, 0, Math.PI * 2);
  ctx.fillStyle = alpha(darken(pCol, 0.6), 0.22);
  ctx.fill();
  // the four arms out to the oxygens
  ctx.strokeStyle = darken(pCol, 0.42);
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = (Math.PI / 2) * i + Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (P_R - 8), y + Math.sin(a) * (P_R - 8));
    ctx.lineTo(x + Math.cos(a) * (O_D + 3), y + Math.sin(a) * (O_D + 3));
    ctx.stroke();
  }
  // the four oxygens, at the diagonals so the face stays clear
  for (let i = 0; i < 4; i++) {
    const a = (Math.PI / 2) * i + Math.PI / 4;
    const ox = x + Math.cos(a) * O_D, oy = y + Math.sin(a) * O_D;
    ctx.beginPath();
    ctx.arc(ox, oy + 1.5, O_R, 0, Math.PI * 2);
    ctx.fillStyle = darken(oCol, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ox, oy, O_R, 0, Math.PI * 2);
    ctx.fillStyle = oCol;
    ctx.fill();
    ellipse(ctx, ox - 3, oy - 3.4, 3.2, 2, -0.5);
    ctx.fillStyle = lighten(oCol, 0.55);
    ctx.fill();
    // Each oxygen's own minus, on the beat that says there are four of them.
    if (charged && o.charges) {
      const mx = ox + Math.cos(a) * 3, my = oy + Math.sin(a) * 3;
      ctx.beginPath();
      ctx.moveTo(mx - Math.sin(a) * 5, my + Math.cos(a) * 5);
      ctx.lineTo(mx + Math.sin(a) * 5, my - Math.cos(a) * 5);
      ctx.strokeStyle = c.bgDeep;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
  // phosphorus: cushion, body, highlight, face
  ctx.beginPath();
  ctx.arc(x, y + 2.5, P_R, 0, Math.PI * 2);
  ctx.fillStyle = darken(pCol, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, P_R, 0, Math.PI * 2);
  ctx.fillStyle = pCol;
  ctx.fill();
  ellipse(ctx, x - 6.5, y - 7.5, 6, 3.4, -0.5);
  ctx.fillStyle = lighten(pCol, 0.55);
  ctx.fill();
  if (face) {
    const ink = darken(pCol, 0.75);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      if (strain > 0.45) {
        ctx.moveTo(x + s * 9.5, y - 3.5);
        ctx.lineTo(x + s * 4.5, y + 0.5);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.stroke();
      } else {
        ellipse(ctx, x + s * 6, y - 1.5, 3, 4);
        ctx.fillStyle = ink;
        ctx.fill();
        ellipse(ctx, x + s * 6 + 1, y - 2.5, 1.1, 1.3);
        ctx.fillStyle = c.bgDeep;
        ctx.fill();
      }
    }
    ctx.beginPath();
    if (o.mood === 'happy') ctx.arc(x, y + 4, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (o.mood === 'strain') ctx.arc(x, y + 10, 4.4, 1.15 * Math.PI, 1.85 * Math.PI);
    else if (o.mood === 'flat') { ctx.moveTo(x - 4.5, y + 8); ctx.lineTo(x + 4.5, y + 8); }
    else ctx.arc(x, y + 7, 4, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  // The charge badge: a solid disc on the group, drawn in the group's own scale
  // so a big one does not land on the phosphorus. Default is the shoulder.
  if (charged && o.badge !== false) {
    const ba = o.badgeA ?? -Math.PI / 4;
    const br = o.badgeR ?? O_D * 0.68;
    const bx = x + Math.cos(ba) * br, by = y + Math.sin(ba) * br;
    ctx.beginPath();
    ctx.arc(bx, by + 2, 12, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s1, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, 11, 0, Math.PI * 2);
    ctx.fillStyle = c.s1;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(bx - 5, by);
    ctx.lineTo(bx + 5, by);
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

/** A water molecule: a small oxygen with two hydrogens, pointing at (aim) if given. */
export function drawWaterMol(ctx, c, x, y, r, o = {}) {
  const hCol = lighten(c.label, 0.25);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const a = o.aim ?? -0.5;
  for (const s of [-1, 1]) {
    const hx = x + Math.cos(a + s * 0.9) * r * 1.5, hy = y + Math.sin(a + s * 0.9) * r * 1.5;
    ctx.beginPath();
    ctx.arc(hx, hy, r * 0.52, 0, Math.PI * 2);
    ctx.fillStyle = hCol;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.18, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s7, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.s7;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(c.s7, 0.55);
  ctx.fill();
  ctx.restore();
}

/** A drifting crowd of water molecules inside a box. Positions are seeded, so the
 *  same box always looks the same; only the wobble moves with time. */
export function drawCrowd(ctx, c, box, t, n = CROWD_N, seed = 21, o = {}) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const bx = box.x + 10 + rnd() * (box.w - 20);
    const by = box.y + 8 + rnd() * (box.h - 18);
    const ph = rnd() * 6.3;
    const x = bx + Math.sin(t * 1.1 + ph) * 4;
    const y = by + Math.cos(t * 0.9 + ph * 1.7) * 3;
    drawWaterMol(ctx, c, x, y, 3.4 + (i % 3) * 0.5, { alpha: o.alpha ?? 0.9, aim: -1.2 + (i % 4) * 0.6 });
  }
}

/** Water molecules hugging a freed phosphate: this is what grips its charges. */
export function gripLinks(ctx, c, x, y, r, t) {
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + 0.25 + Math.sin(t * 1.3 + i) * 0.09;
    const mx = x + Math.cos(a) * (r + 17), my = y + Math.sin(a) * (r + 17);
    ctx.save();
    ctx.strokeStyle = alpha(c.s7, 0.9);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([4, 5]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4));
    ctx.lineTo(mx, my);
    ctx.stroke();
    ctx.restore();
    drawWaterMol(ctx, c, mx, my, 6, { aim: a + Math.PI });
  }
}

/** The stand: a base plate, two posts and the rod the chain is threaded on. */
export function drawStand(ctx, c, t) {
  const { rodY, rodX0, rodX1, shelfY } = LAY;
  // base plate
  rr(ctx, 70, shelfY - 22, 330, 20, 8);
  ctx.fillStyle = darken(c.wood, 0.45);
  ctx.fill();
  rr(ctx, 70, shelfY - 26, 330, 18, 8);
  ctx.fillStyle = darken(c.wood, 0.2);
  ctx.fill();
  ctx.fillStyle = lighten(c.wood, 0.25);
  ctx.fillRect(82, shelfY - 24, 306, 3);
  // posts
  for (const px of [rodX0 + 8, rodX1 - 8]) {
    rr(ctx, px - 5, rodY, 10, shelfY - 26 - rodY, 5);
    ctx.fillStyle = darken(c.wood, 0.42);
    ctx.fill();
    rr(ctx, px - 5, rodY, 7, shelfY - 26 - rodY, 4);
    ctx.fillStyle = darken(c.wood, 0.15);
    ctx.fill();
  }
  // the rod
  rr(ctx, rodX0, rodY - 4, rodX1 - rodX0, 12, 6);
  ctx.fillStyle = darken(c.wood, 0.42);
  ctx.fill();
  rr(ctx, rodX0, rodY - 7, rodX1 - rodX0, 11, 5.5);
  ctx.fillStyle = c.wood;
  ctx.fill();
  ctx.fillStyle = lighten(c.wood, 0.3);
  ctx.fillRect(rodX0 + 6, rodY - 6, rodX1 - rodX0 - 12, 2.5);
}

/** The beaker of water (or an empty beaker when the Crowd is off). */
export function drawBeaker(ctx, c, t, water, crowd) {
  const b = LAY.beaker;
  rr(ctx, b.x - 6, b.y - 6, b.w + 12, b.h + 14, 13);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.16);
  ctx.fill();
  if (water) {
    rr(ctx, b.x + 4, b.y + 16, b.w - 8, b.h - 16, 8);
    ctx.fillStyle = alpha(c.water, 0.24);
    ctx.fill();
    drawCrowd(ctx, c, { x: b.x + 4, y: b.y + 16, w: b.w - 8, h: b.h - 18 }, t, CROWD_N, 21);
    ctx.beginPath();
    ctx.moveTo(b.x + 4, b.y + 16);
    ctx.lineTo(b.x + b.w - 4, b.y + 16);
    ctx.strokeStyle = alpha(c.water, 0.9);
    ctx.lineWidth = 3;
    ctx.stroke();
  } else {
    for (let i = 0; i < 7; i++) {
      const x = b.x + 16 + ((i * 53) % (b.w - 32));
      const y = b.y + 30 + ((i * 37) % (b.h - 44));
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.labelMuted, 0.4);
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.moveTo(b.x - 4, b.y - 4);
  ctx.lineTo(b.x - 4, b.y + b.h + 6);
  ctx.quadraticCurveTo(b.x - 4, b.y + b.h + 12, b.x + 4, b.y + b.h + 12);
  ctx.lineTo(b.x + b.w - 4, b.y + b.h + 12);
  ctx.quadraticCurveTo(b.x + b.w + 4, b.y + b.h + 12, b.x + b.w + 4, b.y + b.h + 6);
  ctx.lineTo(b.x + b.w + 4, b.y - 4);
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (crowd) {
    pill(ctx, c, water ? 'the Crowd: on' : 'the Crowd: off', b.x + b.w / 2, b.y - 20, {
      bg: water ? c.water : c.waste, size: 14,
    });
  }
}

/** Repulsion: two arrows pushing outward from the midpoint of two joined groups. */
export function repulsion(ctx, c, x1, x2, y, k, t) {
  if (k <= 0.01) return;
  const mid = (x1 + x2) / 2;
  const len = 16 + 24 * k;
  const w = 3 + 3 * k;
  const wob = Math.sin(t * 7) * 1.8 * k;
  const yy = y - 58 - wob;
  arrow(ctx, mid, yy, mid - len, yy, c.s6, w);
  arrow(ctx, mid, yy, mid + len, yy, c.s6, w);
}

/**
 * The fall: an arrow from the height the whole chain sits at down to the height
 * the pieces end at, so its length on the axis is exactly the kJ the "-N kJ"
 * label beside it claims. A dashed level marks where the pieces end, so the
 * arrowhead lands on something. A fall of almost nothing still gets a stub, set
 * below the ledge it sits on so that "nothing" is a thing the learner can see.
 */
export function fallArrow(ctx, c, x, fromKj, toKj, col) {
  const y0 = kjY(fromKj), y1 = kjY(toKj);
  const c0 = col ?? c.good;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(LAY.axis.x + 4, y1);
  ctx.lineTo(x + 10, y1);
  ctx.strokeStyle = alpha(c0, 0.5);
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.stroke();
  ctx.restore();
  const gap = Math.min(9, Math.max(0, (y1 - y0) * 0.18));
  if (y1 - y0 - 2 * gap >= 10) arrow(ctx, x, y0 + gap, x, y1 - gap, c0, 4);
  else arrow(ctx, x, y0 + 11, x, y0 + 20, c0, 4);
}

/** A tick or a cross in a solid disc, for marking a chip true or false. */
export function mark(ctx, c, kind, x, y, r = 11) {
  const col = kind === 'tick' ? c.good : c.bad;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (kind === 'tick') {
    ctx.moveTo(x - 4.5, y);
    ctx.lineTo(x - 1.5, y + 3.5);
    ctx.lineTo(x + 5, y - 4);
  } else {
    ctx.moveTo(x - 4, y - 4);
    ctx.lineTo(x + 4, y + 4);
    ctx.moveTo(x + 4, y - 4);
    ctx.lineTo(x - 4, y + 4);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * A row of chips laid out by measured width and centred on cx, so nothing
 * overlaps whatever the labels happen to be. items: [{ text, bg, size }].
 */
export function chainChips(ctx, c, items, cx, y, o = {}) {
  ctx.save();
  ctx.font = font(c, 800, o.size ?? 14);
  const gap = o.gap ?? 8;
  const widths = items.map((it) => ctx.measureText(it.text).width + 24);
  const total = widths.reduce((a, b) => a + b, 0) + (items.length - 1) * gap;
  let px = cx - total / 2;
  const out = [];
  items.forEach((it, i) => {
    const w = widths[i];
    out.push(pill(ctx, c, it.text, px + w / 2, y, {
      bg: it.bg, size: o.size ?? 14, align: 'left', ...(it.pop || {}),
    }));
    px += w + gap;
  });
  ctx.restore();
  return out;
}

/** A card with a title chip, for the readings. */
export function drawPanel(ctx, c, title, o = {}) {
  const p = LAY.panel;
  rr(ctx, p.x, p.y + 5, p.w, p.h, 13);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, p.x, p.y, p.w, p.h, 13);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  pill(ctx, c, title, p.x + 14, p.y + 20, { bg: o.titleBg ?? c.labelMuted, size: 14, align: 'left' });
  return p;
}

// -- The rig -----------------------------------------------------------------------------------

const PUSH_S = 0.95;      // pushing a group onto the stick
const FALL_S = 1.35;      // the end group leaving and dropping into the beaker
const GRIP_S = 0.55;      // the water closing round the freed group

/**
 * The model behind all three scenes. `charged` false is the what-if world (the
 * no-charge dial): the Hill is flat, there is no repulsion, nothing is stored.
 *
 * Phases: 'idle' -> 'push' -> 'idle' -> 'fall' -> 'grip' -> 'idle'
 * `log` is a list of { water, kj } the learner has measured, for the run log.
 */
export class TailRig {
  constructor() {
    this.reset();
  }

  reset() {
    this.n = 1;
    this.water = true;
    this.charged = true;
    this.phase = 'idle';
    this.t = 0;
    this.from = 1;
    this.looseX = LAY.loose.x;
    this.looseY = LAY.loose.y;
    this.strain = 0;
    this.fallX = 0;
    this.fallY = 0;
    this.fallRot = 0;
    this.log = [];
    this.landed = false;      // a group is sitting loose (in the water, or waiting)
    this.justSettled = false; // set for one frame when a group finishes landing
    this.target = 1;         // where the chain is heading, one push at a time
  }

  /** The chain's stored energy right now, in kJ per mole. */
  storedKJ() { return stored(this.n, this.charged); }

  /** What letting go would give, in kJ per mole. */
  outKJ() { return released(this.n, this.water, this.charged); }

  force() { return pushForce(this.n, this.charged); }

  get busy() { return this.phase === 'push' || this.phase === 'fall' || this.phase === 'grip'; }

  get canPush() { return this.n < 3 && this.phase === 'idle'; }

  get canLetGo() { return this.n === 3 && this.phase === 'idle'; }

  /** The energy marker only moves between these two heights. */
  kjRange() {
    const u = this.charged ? TAIL.U : TAIL.NEUTRAL_U;
    return [u[1] ?? 0, u[3] ?? 0];
  }

  /** Push the next group on. The chain only ever grows one at a time. */
  push() {
    if (!this.canPush) return;
    this.target = Math.min(3, this.n + 1);
    this.from = this.n;
    this.t = 0;
    this.phase = 'push';
    this.landed = false;
  }

  /** Let the end of the chain go. */
  letGo() {
    if (!this.canLetGo) return;
    this.from = this.n;
    this.t = 0;
    this.phase = 'fall';
    this.landed = false;
    this.target = 2;
  }

  /**
   * Ask for a chain length. The chain only grows, and it grows one group per
   * push, so a jump from 1 to 3 plays as two pushes in a row. Nothing can make
   * it shorter except a fall, which is the one the lesson is about.
   */
  setN(n) {
    const want = Math.max(1, Math.min(3, n | 0));
    if (want <= this.n) return false;
    this.target = want;
    if (this.phase === 'idle') this.push();
    return true;
  }

  step(dt) {
    if (this.phase === 'idle') {
      this.strain += (0 - this.strain) * Math.min(1, dt * 6);
      return;
    }
    this.t += dt;
    if (this.phase === 'push') {
      const u = Math.min(1, this.t / PUSH_S);
      const e = outBack(u);
      const from = this.landed ? { x: LAY.land.x, y: this.water ? LAY.land.yOn : LAY.land.yOff } : LAY.loose;
      const to = LAY.centres[this.n][this.n - 1];
      this.looseX = from.x + (to.x - from.x) * e;
      this.looseY = from.y + (LAY.rodY - from.y) * e;
      this.strain = Math.sin(Math.min(1, u * 1.15) * Math.PI) * 0.9;
      if (u >= 1) {
        this.n = this.from + 1;
        this.phase = 'idle';
        this.t = 0;
        this.strain = 0;
        this.landed = false;
        if (this.n < this.target) { this.from = this.n; this.t = 0; this.phase = 'push'; }
      }
      return;
    }
    if (this.phase === 'fall') {
      const u = Math.min(1, this.t / FALL_S);
      const e = u * u * (3 - 2 * u);
      const x0 = LAY.centres[3][2], y0 = LAY.rodY;
      const landY = this.water ? LAY.land.yOn : LAY.land.yOff;
      this.fallX = x0 + (LAY.land.x - x0) * e;
      this.fallY = y0 + (landY - y0) * e - Math.sin(Math.PI * u) * 46;
      this.fallRot = e * 1.5;
      this.strain = 0;
      if (u >= 1) {
        this.n = 2;
        this.phase = 'grip';
        this.t = 0;
        this.landed = true;
      }
      return;
    }
    if (this.phase === 'grip') {
      this.strain += (0 - this.strain) * Math.min(1, dt * 6);
      if (this.t >= GRIP_S) {
        this.phase = 'idle';
        this.t = 0;
        this.landed = true;
        this.justSettled = true;
      }
    }
  }

  /** Record a fall once the freed group has settled (one row per water setting). */
  noteFall() {
    const kj = released(3, this.water, this.charged);
    if (!this.log.some((e) => e.water === this.water)) this.log.push({ water: this.water, kj });
    return kj;
  }

  /** The falls measured so far, as short label/number pairs. */
  measured() {
    return this.log.map((e) => ({ water: e.water, kj: e.kj }));
  }
}
