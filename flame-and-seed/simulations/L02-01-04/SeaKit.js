/**
 * SeaKit - the Pool lesson's model and drawing (Book II.1, "Steal, share or
 * pool"): a lattice of positive copper ions sitting in a drifting sea of one
 * loose electron each, the copper bar those ions belong to, the circuit the bar
 * sits in (battery, wires, LED), the hammer that slides a row along, and the
 * three-grip dial that joins ionic, covalent and metallic bonding on one
 * difference-in-pull scale.
 *
 * The numbers (the scene's own; all of them real copper):
 *   Cu has 29 electrons: 28 in inner shells, 1 loose one.
 *   Copper's resistance rises 0.39 % per degree C above 25 C, so the LED's
 *   current falls as 1 / (1 + 0.0039 (T - 25)) of its 20.0 mA at 25 C.
 *   Cold working adds about 0.35 % per hammer blow, up to 10 % after 30
 *   blows: real, and far too little to put the LED out.
 *   Pauling pull scores used here: Na 0.93, H 2.20, Cu 1.90, Cl 3.16, O 3.44.
 *
 * Not a scene: nothing here extends a simulation.
 */
import {
  alpha, mix, darken, lighten, font, rr, stadium, ellipse,
  mulberry32, pill, drawShelf, drawCard, drawFlame,
} from '../shared/StoryKit.js';

// -- Numbers -------------------------------------------------------------------

export const CU_ELECTRONS = 29;
export const CU_OUTER = 1;
/** Pauling pull scores, the only five this lesson names. */
export const PULL = { Na: 0.93, H: 2.20, Cu: 1.90, Cl: 3.16, O: 3.44 };

export const TEMPS = { cool: 25, warm: 100, hot: 250 };
export const PUSH = { off: 0, low: 0.5, full: 1 };
/** Seconds between hammer blows, per hammer setting. */
export const HAMMER = { off: 0, slow: 0.45, fast: 0.12 };
export const READOUTS = ['current', 'resistance', 'temperature'];

export const I_ROOM = 20.0;         // mA through the LED at 25 C, a fresh bar, full push
export const TEMP_ALPHA = 0.0039;   // copper: 0.39 % more resistance per degree C
export const BLOW_ALPHA = 0.0035;   // each hammer blow adds about 0.35 %
export const BLOW_MAX = 30;         // the resistance stops rising after this many blows
export const FOUND_BLOWS = 20;      // enough hammering to earn the lesson's discovery

/** Resistance as a multiple of a fresh bar's, from the temperature and the dents. */
export function resistance(tempC, blows) {
  return (1 + TEMP_ALPHA * (tempC - 25)) * (1 + BLOW_ALPHA * Math.min(blows, BLOW_MAX));
}
/** LED current in mA: full push, room temperature and no dents gives I_ROOM. */
export function current(push, tempC, blows) {
  return (I_ROOM * push) / resistance(tempC, blows);
}
/** Copper, warmed towards the glowing end of the palette. */
export function copperCol(c, hot = 0) {
  return mix(c.s8, c.warning, Math.max(0, Math.min(1, hot)) * 0.75);
}

// -- The three grips (one difference-in-pull dial) ------------------------------

export const GRIPS = ['steal', 'share', 'pool'];
export const GRIP = {
  steal: {
    name: 'steal', gap: Math.round((PULL.Cl - PULL.Na) * 100) / 100, a: 'Na', b: 'Cl', col: 's6',
    eg: 'salt', big: 'big difference',
  },
  share: {
    name: 'share', gap: Math.round((PULL.O - PULL.H) * 100) / 100, a: 'O', b: 'H', col: 's1',
    eg: 'sugar, water, air', big: 'both pull hard',
  },
  pool: {
    name: 'pool', gap: 0, a: 'Cu', b: 'Cu', col: 's8',
    eg: 'copper', big: 'both pull weakly',
  },
};

/**
 * The two Pauling scores a grip is built from, as the card shows them: what
 * each end pulls with. The gap alone cannot tell a pool from a share, because a
 * bond between two carbons has a gap of 0.00 too; only these numbers say that
 * copper's two ends are pulling weakly and a sugar C-C pair is not.
 */
export function pullLabel(g) {
  const a = `${g.a} ${PULL[g.a].toFixed(2)}`;
  return g.b === g.a ? a : `${a} · ${g.b} ${PULL[g.b].toFixed(2)}`;
}

// -- The bench rig, shared by every scene in this lesson --------------------------

export const RIG = {
  X0: 88, X1: 416, TOP: 120, BOT: 320,
  BAR: { x: 150, y: 276, w: 196, h: 44 },
  BATT: { x: 66, y: 190, w: 44, h: 64 },
  LED: { x: 260, y: 120, r: 30 },
  HAMMER: { x: 196, up: 214, hit: 258 },
  BURNER: { x: 168, y: 326 },
  SHELF: 324,
};

// -- The model: ions in a sea ------------------------------------------------------

/** Electron drift in px/s at full push. */
const DRIFT = 120;
/** Jiggle amplitude in px at the hottest setting. */
const JIG_MAX = 5.5;

/**
 * A slice of copper: `cols` x `rows` positive ions and one loose electron each.
 * The ions sit on a fixed lattice; a row can be slid along (a hammer blow), the
 * electrons wander inside `box` and drift with `push` and `drag`, and every ion
 * jiggles with `jig`. Set `frozen` and each atom keeps its own outer electron
 * instead: no sea, and the electrons orbit the ion they belong to.
 *
 * `drag` is the resistance the sea is up against, as a multiplier: 1 is a fresh
 * bar at room temperature, and a hot or badly dented bar drags harder, so the
 * sea drifts slower by exactly the factor its current falls by. That is what
 * makes "the hot ions get in the way of the drift" something you can see.
 */
export class Sea {
  constructor(o = {}) {
    this.cols = o.cols ?? 6;
    this.rows = o.rows ?? 4;
    this.sx = o.sx ?? 40;
    this.sy = o.sy ?? 48;
    this.box = o.box ?? { x0: 0, y0: 0, x1: 200, y1: 160 };
    this.jig = 0;
    this.push = 0;
    this.drag = 1;
    this.frozen = false;
    this.t = 0;
    this.rnd = mulberry32(o.seed ?? 11);
    const b = this.box;
    this.cx = (b.x0 + b.x1) / 2;
    this.cy = (b.y0 + b.y1) / 2;
    this.ion = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        this.ion.push({
          r, c,
          gx: (c - (this.cols - 1) / 2) * this.sx,
          gy: (r - (this.rows - 1) / 2) * this.sy,
          ph: this.rnd() * 6.283,
          pw: 1.4 + this.rnd() * 1.6,
        });
      }
    }
    this.slide = new Array(this.rows).fill(0);
    this.slideTo = new Array(this.rows).fill(0);
    this.el = this.ion.map((a) => ({
      x: this.cx + a.gx + (this.rnd() - 0.5) * this.sx,
      y: this.cy + a.gy + (this.rnd() - 0.5) * this.sy,
      vx: (this.rnd() - 0.5) * 70, vy: (this.rnd() - 0.5) * 70,
      walk: this.rnd() * 0.15, a: this.rnd() * 6.283, owner: a,
    }));
    // A fixed sprinkle of faint dots: the haze that says "sea", not "fluid".
    this.haze = [];
    for (let i = 0; i < 74; i++) {
      this.haze.push({
        x: b.x0 + 4 + this.rnd() * (b.x1 - b.x0 - 8),
        y: b.y0 + 4 + this.rnd() * (b.y1 - b.y0 - 8),
        r: 1.6 + this.rnd() * 2.2, ph: this.rnd() * 6.283,
      });
    }
  }

  /**
   * Slide row `r` along by a quarter lattice spacing, wrapping inside half a
   * spacing, so repeated blows leave the rows in different registers (a tangle
   * of dislocations) without the lattice ever walking out of the panel.
   */
  slip(r) {
    const k = r % this.rows;
    let v = (this.slideTo[k] + this.sx * 0.25) % this.sx;
    if (v > this.sx * 0.5) v -= this.sx;
    this.slideTo[k] = v;
  }

  ionPos(a) {
    const j = JIG_MAX * this.jig;
    return {
      x: this.cx + a.gx + this.slide[a.r] + Math.sin(this.t * a.pw * 5.5 + a.ph) * j,
      y: this.cy + a.gy + Math.cos(this.t * a.pw * 6.1 + a.ph * 1.7) * j,
    };
  }

  advance(d) {
    const dt = Math.min(0.05, Math.max(0, d));
    this.t += dt;
    for (let r = 0; r < this.rows; r++) {
      this.slide[r] += (this.slideTo[r] - this.slide[r]) * Math.min(1, dt * 7);
    }
    const b = this.box, drift = this.push * this.drag * DRIFT;
    for (const e of this.el) {
      if (this.frozen) {
        const p = this.ionPos(e.owner);
        const rad = 25;
        e.x = p.x + Math.cos(this.t * 1.6 + e.a) * rad;
        e.y = p.y + Math.sin(this.t * 1.6 + e.a) * rad * 0.62;
        continue;
      }
      e.walk -= dt;
      if (e.walk <= 0) {
        // A fresh random heading every step or two: a real gas, not a queue.
        e.walk = 0.05 + this.rnd() * 0.07;
        const a = this.rnd() * Math.PI * 2;
        const sp = 70 + this.rnd() * 150;
        e.vx = Math.cos(a) * sp;
        e.vy = Math.sin(a) * sp;
      }
      e.x += (e.vx + drift) * dt;
      e.y += e.vy * dt;
      // Wrap rather than bounce: a bounce piles every electron up on a wall.
      const bw = b.x1 - b.x0, bh = b.y1 - b.y0;
      if (e.x < b.x0) e.x += bw;
      if (e.x > b.x1) e.x -= bw;
      if (e.y < b.y0) e.y += bh;
      if (e.y > b.y1) e.y -= bh;
    }
  }
}

// -- Drawing: the close-up --------------------------------------------------------

/** The plate the close-up is drawn on: a metal slice, cooler than the wall. */
export function drawZoomPanel(ctx, c, x, y, w, h) {
  rr(ctx, x, y + 5, w, h, 12);
  ctx.fillStyle = darken(mix(c.bgSurface, c.s1, 0.24), 0.5);
  ctx.fill();
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = mix(c.bgSurface, c.s1, 0.24);
  ctx.fill();
  ctx.strokeStyle = mix(c.warning, c.waste, 0.35);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** The faint blue haze the Lens calls "not a fluid": a fixed dust, twinkling. */
export function drawHaze(ctx, c, sea, k = 1) {
  ctx.save();
  for (const h of sea.haze) {
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
    ctx.globalAlpha = k * (0.1 + 0.07 * Math.sin(sea.t * 1.6 + h.ph));
    ctx.fillStyle = c.s1;
    ctx.fill();
  }
  ctx.restore();
}

/**
 * A positive copper ion as a character. o: { r, charge, mood, strain, face }.
 * `charge` draws the small + or - tag; `mood` is 'calm' | 'happy' | 'worried'.
 */
export function drawIon(ctx, c, x, y, r, t, o = {}) {
  const col = o.col ?? c.s8;
  const strain = o.strain ?? 0;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.12, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.55);
  ctx.lineWidth = 2;
  ctx.stroke();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (o.face !== false && r >= 7) {
    const ink = darken(col, 0.8);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      if (strain > 0.5) {
        ctx.moveTo(x + s * r * 0.42, y - r * 0.1);
        ctx.lineTo(x + s * r * 0.2, y + r * 0.02);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.stroke();
      } else {
        ellipse(ctx, x + s * r * 0.29, y - r * 0.04, r * 0.13, r * 0.17);
        ctx.fillStyle = ink;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + s * r * 0.29 - r * 0.05, y - r * 0.1, r * 0.05, 0, Math.PI * 2);
        ctx.fillStyle = lighten(col, 0.85);
        ctx.fill();
      }
    }
    ctx.beginPath();
    if (o.mood === 'happy') ctx.arc(x, y + r * 0.24, r * 0.2, 0.14 * Math.PI, 0.86 * Math.PI);
    else if (o.mood === 'worried') ctx.arc(x, y + r * 0.5, r * 0.2, 1.14 * Math.PI, 1.86 * Math.PI);
    else ctx.ellipse(x, y + r * 0.3, r * 0.15, r * 0.1, 0, 0, Math.PI * 2);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  if (o.charge) pill(ctx, c, o.charge, x + r * 0.86, y - r * 0.86, { bg: o.charge === '+' ? c.s6 : c.s1, size: 14 });
}

/** A loose electron: a blue dot with a cushion, a highlight and a drift streak. */
export function drawElectron(ctx, c, x, y, r, t, o = {}) {
  if (o.streak > 0.6) {
    ctx.save();
    ctx.strokeStyle = alpha(c.s1, 0.45);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - r * 5.2, y);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.22, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s1, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.s1;
  ctx.fill();
  ctx.strokeStyle = darken(c.s1, 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.34, r * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.s1, 0.65);
  ctx.fill();
}

/** The whole close-up: haze, then ions, then electrons on top of the sea. */
export function drawSea(ctx, c, sea, t, o = {}) {
  if (!sea.frozen) drawHaze(ctx, c, sea, o.haze ?? 1);
  for (const a of sea.ion) {
    const p = sea.ionPos(a);
    const ionR = o.ionR ?? Math.min(sea.sx, sea.sy) * 0.34;
    drawIon(ctx, c, p.x, p.y, ionR, t, {
      col: o.col ?? c.s8,
      charge: o.charges && (o.chargeAt ? o.chargeAt(a) : '+'),
      mood: o.mood, strain: o.strain ?? (sea.jig > 0.55 ? 1 : 0),
      face: o.face,
    });
  }
  if (o.rings && sea.frozen) {
    ctx.save();
    ctx.strokeStyle = alpha(c.s1, 0.5);
    ctx.lineWidth = 2;
    for (const a of sea.ion) {
      const p = sea.ionPos(a);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 25, 15.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  const er = o.elR ?? 5;
  for (const e of sea.el) drawElectron(ctx, c, e.x, e.y, er, t, { streak: o.streak ? Math.abs(sea.push) : 0 });
}

// -- Drawing: the bench ----------------------------------------------------------

/** A ball with a + or - drawn as strokes (too small for a chip). */
export function drawSignedBall(ctx, c, x, y, r, sign, col) {
  ctx.beginPath();
  ctx.arc(x, y + r * 0.14, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  const ink = darken(col, 0.8);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.34, y);
  ctx.lineTo(x + r * 0.34, y);
  if (sign === '+') { ctx.moveTo(x, y - r * 0.34); ctx.lineTo(x, y + r * 0.34); }
  ctx.stroke();
}

/** n chevrons walking along a wire; `ph` is the scene clock times the speed. */
function drawChevrons(ctx, x0, y0, x1, y1, ph, col, n = 4) {
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const ux = (x1 - x0) / len, uy = (y1 - y0) / len;
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    const u = (((ph + i / n) % 1) + 1) % 1;
    const px = x0 + ux * len * u, py = y0 + uy * len * u;
    const nx = -uy, ny = ux;
    ctx.beginPath();
    ctx.moveTo(px - ux * 6 - nx * 5, py - uy * 6 - ny * 5);
    ctx.lineTo(px, py);
    ctx.lineTo(px - ux * 6 + nx * 5, py - uy * 6 + ny * 5);
    ctx.stroke();
  }
  ctx.restore();
}

/** One run of wire, with the 2px lit core and (when push > 0) walking chevrons. */
function wire(ctx, c, x0, y0, x1, y1, push, ph, chev = true) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.strokeStyle = alpha(lighten(c.labelMuted, 0.55), 0.8);
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  if (push > 0.02 && chev) drawChevrons(ctx, x0, y0, x1, y1, ph, mix(c.s1, c.label, 0.25), Math.max(2, Math.round(len(x0, y0, x1, y1) / 46)));
}
function len(x0, y0, x1, y1) { return Math.hypot(x1 - x0, y1 - y0); }

/**
 * The circuit the copper bar sits in: wires, a battery and an LED.
 * o: { push (0..1), lit (0..1), t, arrow (bool: chevrons), off (LED forced dark),
 *      rate (0..1: the current as a fraction of full, so the chevrons walk no
 *      faster than the charge actually moves) }
 * The current leaves the battery's + at the bottom, runs right along the shelf
 * wire, up the far side and left along the top, so the bar's electrons drift
 * to the right, +x.
 */
export function drawRig(ctx, c, o = {}) {
  const R = RIG, B = R.BATT, L = R.LED;
  const push = o.push ?? 0;
  const lit = o.off ? 0 : Math.max(0, Math.min(1, o.lit ?? 0));
  const ph = ((o.t ?? 0) * 0.55 * push * (o.rate ?? 1)) % 1;
  const chev = o.arrow !== false && push > 0.02;
  // Left: down into the battery's minus, down out of its plus.
  wire(ctx, c, R.X0, R.TOP, R.X0, B.y, push, ph, chev);
  wire(ctx, c, R.X0, B.y + B.h, R.X0, R.BOT, push, ph, chev);
  // Top: right to left, through the LED.
  wire(ctx, c, R.X0, R.TOP, L.x - 18, R.TOP, push, ph, chev);
  wire(ctx, c, L.x + 18, R.TOP, R.X1, R.TOP, push, ph, chev);
  // Right: up. Bottom: right, into the bar's left end.
  wire(ctx, c, R.X1, R.BOT, R.X1, R.TOP, push, ph, chev);
  wire(ctx, c, R.X0, R.BOT, R.BAR.x, R.BOT, push, ph, chev);
  wire(ctx, c, R.BAR.x + R.BAR.w, R.BOT, R.X1, R.BOT, push, ph, chev);
  // Battery: a block with a long plate (+) at the bottom and a short one (-) up top.
  rr(ctx, B.x, B.y + 5, B.w, B.h, 7);
  ctx.fillStyle = darken(c.s8, 0.4);
  ctx.fill();
  rr(ctx, B.x, B.y, B.w, B.h, 7);
  ctx.fillStyle = mix(c.s8, c.waste, 0.35);
  ctx.fill();
  ctx.strokeStyle = darken(c.s8, 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  stadium(ctx, B.x + 7, B.y + B.h - 20, B.w - 14, 13);
  ctx.fillStyle = darken(c.s8, 0.45);
  ctx.fill();
  stadium(ctx, B.x + 7, B.y + 8, B.w - 14, 8);
  ctx.fillStyle = lighten(c.s8, 0.25);
  ctx.fill();
  ctx.fillStyle = darken(c.s8, 0.62);
  ctx.strokeStyle = darken(c.s8, 0.62);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const bx = B.x + B.w / 2, bSign = (y, plus) => {
    ctx.beginPath();
    ctx.moveTo(bx - 6, y);
    ctx.lineTo(bx + 6, y);
    if (plus) { ctx.moveTo(bx, y - 6); ctx.lineTo(bx, y + 6); }
    ctx.stroke();
  };
  bSign(B.y + B.h - 13, true);
  bSign(B.y + 12, false);
  drawLed(ctx, c, L.x, L.y - 6, L.r, lit, o.t ?? 0);
}

/** The LED: a dome with a face, dark and sad when the current is off. */
export function drawLed(ctx, c, x, y, r, lit, t) {
  const col = lit > 0.05 ? mix(c.warning, c.s2, 0.35) : mix(c.raised, c.labelMuted, 0.3);
  if (lit > 0.05) {
    ctx.beginPath();
    ctx.arc(x, y - r * 0.5, r * 1.95, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.12 * lit);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - r * 0.5, r * 1.45, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.24 * lit);
    ctx.fill();
  }
  // Leads into the wire.
  ctx.save();
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 18, y + r * 0.5);
  ctx.lineTo(x - 18, y);
  ctx.moveTo(x + 18, y + r * 0.5);
  ctx.lineTo(x + 18, y);
  ctx.stroke();
  ctx.restore();
  const dome = () => {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.6, y);
    ctx.quadraticCurveTo(x - r, y - r * 0.85, x, y - r * 1.12);
    ctx.quadraticCurveTo(x + r, y - r * 0.85, x + r * 0.6, y);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(0, 4);
  dome();
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  ctx.restore();
  dome();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.45);
  ctx.lineWidth = 2;
  ctx.stroke();
  // Flange.
  rr(ctx, x - r * 0.66, y - 1, r * 1.32, 8, 3);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ellipse(ctx, x - r * 0.36, y - r * 0.6, r * 0.24, r * 0.13, -0.6);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  // Face: it is happy when it is lit, glum when it is not.
  const ink = darken(col, 0.7);
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.26, y - r * 0.42, r * 0.1, lit > 0.05 ? r * 0.13 : r * 0.05);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  if (lit > 0.05) ctx.arc(x, y - r * 0.26, r * 0.16, 0.16 * Math.PI, 0.84 * Math.PI);
  else ctx.arc(x, y - r * 0.1, r * 0.16, 1.16 * Math.PI, 1.84 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (lit > 0.4) {
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 7);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 1.2, y - r * 1.1);
      ctx.lineTo(x + s * r * 1.42, y - r * 1.3);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/**
 * The copper bar. o: { box, dents: [{ x, k }], hot: 0..1 }.
 * Dents are real notches in the top edge, so the silhouette changes.
 */
export function drawCuBar(ctx, c, o = {}) {
  const B = o.box ?? RIG.BAR;
  const hot = o.hot ?? 0;
  const col = copperCol(c, hot);
  ctx.save();
  if (o.rot) {
    const cx = B.x + B.w / 2, cy = B.y + B.h / 2;
    ctx.translate(cx, cy);
    ctx.rotate(o.rot);
    ctx.translate(-cx, -cy);
  }
  if (hot > 0.05) {
    rr(ctx, B.x - 6, B.y - 4, B.w + 12, B.h + 10, 12);
    ctx.fillStyle = alpha(c.flame, 0.16 * hot);
    ctx.fill();
  }
  const dents = (o.dents ?? []).filter((d) => d.k > 0.02).sort((a, b) => a.x - b.x);
  const path = (dy) => {
    const y = B.y + dy, h = B.h;
    ctx.beginPath();
    ctx.moveTo(B.x + 10, y);
    for (const d of dents) {
      const dip = 8 * d.k;
      ctx.quadraticCurveTo(d.x, y - dip * 0.4, d.x, y + dip);
      ctx.quadraticCurveTo(d.x, y - dip * 0.4, d.x + 11, y);
    }
    ctx.lineTo(B.x + B.w - 10, y);
    ctx.quadraticCurveTo(B.x + B.w, y, B.x + B.w, y + 10);
    ctx.lineTo(B.x + B.w, y + h - 10);
    ctx.quadraticCurveTo(B.x + B.w, y + h, B.x + B.w - 10, y + h);
    ctx.lineTo(B.x + 10, y + h);
    ctx.quadraticCurveTo(B.x, y + h, B.x, y + h - 10);
    ctx.lineTo(B.x, y + 10);
    ctx.quadraticCurveTo(B.x, y, B.x + 10, y);
    ctx.closePath();
  };
  path(5);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  path(0);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  // One lighter band along the top: the rolled-metal highlight.
  ctx.save();
  path(0);
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(B.x, B.y + 11);
  ctx.lineTo(B.x + B.w, B.y + 11);
  ctx.lineTo(B.x + B.w, B.y + 17);
  ctx.lineTo(B.x, B.y + 17);
  ctx.closePath();
  ctx.fillStyle = lighten(col, 0.42);
  ctx.fill();
  ctx.restore();
  // The dent rims catch the light.
  for (const d of dents) {
    ctx.beginPath();
    ctx.arc(d.x + 4, B.y + 8 * d.k, 7 * d.k, -0.2, Math.PI * 0.7);
    ctx.strokeStyle = lighten(col, 0.35);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  // Bolted terminals at both ends, so the circuit joins the bar somewhere real.
  for (const bx of [B.x + 4, B.x + B.w - 20]) {
    rr(ctx, bx, B.y + 9, 16, B.h - 18, 4);
    ctx.fillStyle = darken(col, 0.22);
    ctx.fill();
    rr(ctx, bx + 3, B.y + 12, 4, B.h - 24, 2);
    ctx.fillStyle = lighten(col, 0.3);
    ctx.fill();
  }
  ctx.restore();
}

/** The hammer, drawn at (x, y) rotated by `ang` (no text, so the rotate is safe). */
export function drawHammer(ctx, c, x, y, ang, t, hl = 64) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.save();
  ctx.strokeStyle = darken(c.wood, 0.35);
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(0, -hl);
  ctx.stroke();
  ctx.strokeStyle = lighten(c.wood, 0.15);
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-1.5, -12);
  ctx.lineTo(-1.5, -hl + 4);
  ctx.stroke();
  ctx.restore();
  rr(ctx, -22, 2, 44, 18, 5);
  ctx.fillStyle = darken(c.waste, 0.5);
  ctx.fill();
  rr(ctx, -22, -3, 44, 18, 5);
  ctx.fillStyle = mix(c.waste, c.labelMuted, 0.45);
  ctx.fill();
  ctx.strokeStyle = darken(c.waste, 0.6);
  ctx.lineWidth = 2;
  ctx.stroke();
  rr(ctx, -18, 0, 17, 6, 3);
  ctx.fillStyle = lighten(c.waste, 0.35);
  ctx.fill();
  ctx.restore();
}

/** A brass burner under the wire: a flame when the heat is on. */
export function drawBurner(ctx, c, x, y, on, t) {
  rr(ctx, x - 20, y - 2, 40, 10, 4);
  ctx.fillStyle = darken(c.s2, 0.4);
  ctx.fill();
  rr(ctx, x - 20, y - 6, 40, 10, 4);
  ctx.fillStyle = mix(c.s2, c.warning, 0.4);
  ctx.fill();
  rr(ctx, x - 4, y - 12, 8, 8, 3);
  ctx.fillStyle = darken(c.s2, 0.25);
  ctx.fill();
  if (on) drawFlame(ctx, c, x, y - 12, 0.8, t);
}

/** A bench top under the rig, with the warm wall behind it. */
export function drawBench(ctx, c) {
  drawShelf(ctx, c, 34, 444, RIG.SHELF);
}

// -- The dial --------------------------------------------------------------------

/**
 * A rotary dial with `n` positions; the knob sits at `ang` (radians, 0 = right).
 * The caller eases `ang` and draws the position labels itself.
 */
export function drawDial(ctx, c, x, y, r, n, ang, t) {
  ctx.beginPath();
  ctx.arc(x, y + 5, r + 9, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r + 9, 0, Math.PI * 2);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 12), y + Math.sin(a) * (r - 12));
    ctx.lineTo(x + Math.cos(a) * (r + 2), y + Math.sin(a) * (r + 2));
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  const kx = x + Math.cos(ang) * (r * 0.56), ky = y + Math.sin(ang) * (r * 0.56);
  ctx.save();
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(kx, ky);
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(kx, ky + 4, 15, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.accent, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(kx, ky, 15, 0, Math.PI * 2);
  ctx.fillStyle = c.accent;
  ctx.fill();
  ctx.strokeStyle = darken(c.accent, 0.4);
  ctx.lineWidth = 2;
  ctx.stroke();
  ellipse(ctx, kx - 5, ky - 5, 5, 3, -0.6);
  ctx.fillStyle = lighten(c.accent, 0.55);
  ctx.fill();
}

// -- The three grip panels ---------------------------------------------------------

/** A panel with a title and a list of label / value rows, for a running record. */
export function drawCardRows(ctx, c, x, y, w, h, title, rows) {
  drawCard(ctx, c, x, y, w, h);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, x + 14, y + 20);
  rows.forEach((r, i) => {
    const ry = y + 50 + i * 26;
    ctx.fillStyle = c.label;
    ctx.font = font(c, 700, 15);
    ctx.textAlign = 'left';
    ctx.fillText(r.label, x + 14, ry);
    ctx.fillStyle = r.col ?? c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'right';
    ctx.fillText(r.text, x + w - 14, ry);
  });
}

/** A simple bar meter; the caller draws its own labels. */
export function drawBar(ctx, c, x, y, w, h, frac, col) {  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.raised, c.labelMuted, 0.35);
  ctx.fill();
  const f = Math.max(0, Math.min(1, frac));
  if (f > 0.02) {
    stadium(ctx, x + 2, y + 2, Math.max(h - 4, (w - 4) * f), h - 4);
    ctx.fillStyle = col;
    ctx.fill();
  }
}

/** The little picture inside a grip panel: the lattice (steal) or the shared pair (share). */
export function drawGripArt(ctx, c, id, x, y, w, h, t) {
  if (id === 'steal') {
    // A lattice of alternating charges; one electron hops between them. The
    // pitch follows the box, so the block stays inside the card instead of
    // running under the name chip and the gap pill above and below it.
    const n = 3, gap = Math.min(40, w / 3.4, (h - 30) / 2);
    for (let r = 0; r < 3; r++) {
      for (let k = 0; k < n; k++) {
        const sign = (r + k) % 2 === 0 ? '+' : '-';
        drawSignedBall(ctx, c, x + w / 2 + (k - 1) * gap, y + h / 2 + (r - 1) * gap, 15, sign, sign === '+' ? c.s6 : c.s1);
      }
    }
    ctx.save();
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const hop = 0.5 + 0.5 * Math.sin(t * 2.4);
    ctx.globalAlpha = 0.45 + 0.5 * hop;
    ctx.beginPath();
    ctx.moveTo(x + w / 2 - gap, y + h / 2 - gap);
    ctx.lineTo(x + w / 2 + gap, y + h / 2 - gap);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + w / 2 - gap + 2 * gap * hop, y + h / 2 - gap - 12, 5, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.restore();
  } else if (id === 'share') {
    // Two atoms, and the pair sitting between them.
    const ax = x + w / 2 - 42, bx = x + w / 2 + 42, cy = y + h / 2;
    ctx.save();
    ctx.strokeStyle = darken(c.wood, 0.3);
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ax + 20, cy);
    ctx.quadraticCurveTo(x + w / 2, cy + 6, bx - 20, cy);
    ctx.stroke();
    ctx.restore();
    drawSignedBall(ctx, c, ax, cy, 19, '-', c.s1);
    drawSignedBall(ctx, c, bx, cy, 19, '+', c.s6);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + w / 2 + s * 8, cy - 13 + Math.sin(t * 2 + s) * 2, 6, 0, Math.PI * 2);
      ctx.fillStyle = c.warning;
      ctx.fill();
      ctx.strokeStyle = darken(c.warning, 0.35);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

/**
 * One grip card: the name chip, the picture, the pull gap named as a Pauling
 * score, the two scores it comes from, and the example. `pool` is the small Sea
 * the pool picture is drawn from (kept by the caller, so it is built once and
 * not every frame).
 */
export function drawGripCard(ctx, c, id, x, y, w, h, t, pool, sel) {
  const g = GRIP[id];
  const col = c[g.col];
  drawCard(ctx, c, x, y, w, h);
  if (sel) {
    rr(ctx, x, y, w, h, 11);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  pill(ctx, c, g.name, x + w / 2, y + 22, { bg: col, size: 15, scale: sel ? 1 + 0.03 * Math.sin(t * 4) : 1 });
  const top = y + 46, bot = y + h - 92;
  if (id === 'pool' && pool) {
    const b = { x0: x + 14, y0: top, x1: x + w - 14, y1: bot };
    pool.box = b;
    pool.cx = (b.x0 + b.x1) / 2;
    pool.cy = (b.y0 + b.y1) / 2;
    pool.advance(1 / 60);
    drawSea(ctx, c, pool, t, { ionR: Math.min(pool.sx, pool.sy) * 0.3, elR: 4, haze: 0.7, col: c.s8 });
  } else if (id !== 'pool') {
    drawGripArt(ctx, c, id, x + 14, top, w - 28, bot - top, t);
  }
  pill(ctx, c, `Pauling gap ${g.gap.toFixed(2)}`, x + w / 2, y + h - 66, { bg: c.warning, size: 14 });
  pill(ctx, c, pullLabel(g), x + w / 2, y + h - 42, { bg: c.labelMuted, size: 14 });
  pill(ctx, c, g.eg, x + w / 2, y + h - 18, { bg: col, size: 14 });
}

/** The pull-gap dial: a knob that eases to one of n positions. */
export function drawGripDial(ctx, c, x, y, r, ang, t, hot, n = 3) {
  ctx.beginPath();
  ctx.arc(x, y, r + 30, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.bgDeep, 0.4);
  ctx.fill();
  drawDial(ctx, c, x, y, r, n, ang, t);
  // A needle from the knob out to the rim, so the position reads at a glance.
  ctx.save();
  ctx.strokeStyle = hot;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(ang) * (r * 0.2), y + Math.sin(ang) * (r * 0.2));
  ctx.lineTo(x + Math.cos(ang) * (r + 2), y + Math.sin(ang) * (r + 2));
  ctx.stroke();
  ctx.restore();
}
