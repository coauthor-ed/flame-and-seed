/**
 * ForestKit - the wounded-leaf bench shared by the three ForestDetectiveScene
 * presets. Two (or three) maize plants in pots on a bench, a caterpillar, the
 * airborne plume a chewed leaf makes, the wasp that reads the same plume, the
 * three real experimental blockers (a glass wall, a pot barrier, a cut root
 * thread) and the two run models behind them.
 *
 * Kit, not a scene: no class here extends StoryScene, and every colour is a
 * theme key from StoryKit (plus mix/alpha/darken/lighten on those). Flat fills,
 * one darker cushion under each thing, one lighter highlight. No gradients
 * except the sunbeam, which is light.
 */
import {
  W, H, rr, ellipse, blob, font, mix, alpha, darken, lighten,
  mulberry32, outBack, drawWall, drawSunbeam, drawShelf, drawCard, pill, sparkle, leader,
} from '../shared/StoryKit.js';

// -- Layout -----------------------------------------------------------------
// One family, one world: every preset stands its pots on the same bench and
// reads the same root cross-section strip under it.
export const GEO = {
  benchY: 448,          // the bench top: pots stand on it
  rimY: 388,            // the top of a pot
  potHW: 36,            // half width of a pot at the rim
  potTopHW: 27,         // half width at the base
  windY: 40,            // the wind arrow lane, across the top
  plumeY: 288,          // the height the plume drifts at
  rootTop: 462,         // the soil cross-section strip
  rootBot: 512,
  mid: 234,             // midway between pot A and pot B: where a blocker goes
  logX: 424, logW: 242, // the run log card on the observe preset
  logY: 200, logH: 250,
};

export const TWO = { A: 120, B: 348 };       // the observe and labelled presets
export const THREE = { A: 132, B: 344, C: 556 }; // the deaf-neighbour preset

// -- The experiments the bench can run -------------------------------------
// Real results, not decoration: the air is the channel. arm = whether plant B
// can switch its defence genes on; wasp = hours until the wasp finds the
// caterpillar (null: it never does, because the plume only blows downwind).
export const TRIALS = {
  none:    { label: 'no blocker',      arm: true,  wasp: 0.5, note: null },
  air:     { label: 'glass wall',      arm: false, wasp: 0.5, note: 'air sealed' },
  pots:    { label: 'pot barrier',     arm: true,  wasp: 0.5, note: 'pots apart' },
  thread:  { label: 'root thread cut', arm: true,  wasp: 0.5, note: 'thread cut' },
  upwind:  { label: 'cage upwind',     arm: true,  wasp: null, note: 'no plume upwind' },
  downwind:{ label: 'cage downwind',   arm: true,  wasp: 0.3, note: 'plume reaches it' },
};
export const TRIAL_KEYS = Object.keys(TRIALS);

/** The blocker a beat sets up when the lesson arrives there. */
export const BEAT_TRIAL = { 1: 'none', 2: 'air', 3: 'pots', 4: 'downwind', 5: 'thread' };

// -- Run constants ---------------------------------------------------------
export const RUN_H = 2;          // "over two hours", the slide's own number
export const H_PER_S = 0.26;     // bench hours per real second: 2 h in about 7.7 s
export const ARM_H = 0.45;       // hours from the first molecule landing to fully armed
export const PUFF = 26;          // molecules alive at once
export const PUFF_LIFE = 4.6;    // seconds a molecule survives before it is gone

export function hms(h) {
  const m = Math.max(0, Math.round(h * 60));
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} m`;
}

export function pct(v) { return `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`; }

// -- Backdrop --------------------------------------------------------------

/** A hedge of soft blobs behind the bench, so the frame is never a bare wall. */
export function drawHedge(ctx, c, t) {
  const deep = mix(c.mold, c.bgDeep, 0.66);
  for (let i = 0; i < 30; i++) {
    const x = i * 25 - 12 + Math.sin(i * 2.3) * 7;
    const y = 424 + Math.sin(i * 1.7) * 9;
    const sway = Math.sin(t * 0.7 + i) * 1.6;
    ellipse(ctx, x + sway, y, 27, 20, Math.sin(i) * 0.25);
    ctx.fillStyle = i % 2 ? deep : darken(deep, 0.14);
    ctx.fill();
  }
  for (let i = 0; i < 30; i++) {
    const x = i * 25 - 12 + Math.sin(i * 2.3) * 7;
    const y = 410 + Math.sin(i * 1.7) * 9;
    ellipse(ctx, x, y, 19, 13, Math.sin(i) * 0.25);
    ctx.fillStyle = alpha(mix(c.mold, c.bgDeep, 0.5), 0.75);
    ctx.fill();
  }
}

/** Wall, hedge, a warm sunbeam and the bench: the whole world, in order. */
export function drawGarden(ctx, c, t) {
  drawWall(ctx, c);
  drawHedge(ctx, c, t);
  drawSunbeam(ctx, c, 120, 260, 40, 330, 0, 300, 0.9);
  drawShelf(ctx, c, 16, 664, GEO.benchY);
}

// -- Pots, plants, animals --------------------------------------------------

/** A terracotta pot: cushion, body, rim, soil, one highlight. */
export function drawPot(ctx, c, x, o = {}) {
  const top = o.rimY ?? GEO.rimY;
  const base = o.benchY ?? GEO.benchY;
  const hw = o.hw ?? GEO.potHW;
  const bw = GEO.potTopHW;
  const clay = mix(c.wood, c.s8, 0.55);
  const body = (dy, col) => {
    ctx.beginPath();
    ctx.moveTo(x - hw, top + dy);
    ctx.lineTo(x + hw, top + dy);
    ctx.lineTo(x + bw, base + dy);
    ctx.lineTo(x - bw, base + dy);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  };
  body(5, darken(clay, 0.32));
  body(0, clay);
  ctx.beginPath();
  ctx.moveTo(x - hw - 4, top - 9);
  ctx.lineTo(x + hw + 4, top - 9);
  ctx.lineTo(x + hw, top + 8);
  ctx.lineTo(x - hw, top + 8);
  ctx.closePath();
  ctx.fillStyle = darken(clay, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - hw - 4, top - 13);
  ctx.lineTo(x + hw + 4, top - 13);
  ctx.lineTo(x + hw, top + 4);
  ctx.lineTo(x - hw, top + 4);
  ctx.closePath();
  ctx.fillStyle = lighten(clay, 0.2);
  ctx.fill();
  ellipse(ctx, x, top - 6, hw - 3, 6);
  ctx.fillStyle = darken(c.waste, 0.42);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const sx = x - 20 + i * 10;
    ellipse(ctx, sx, top - 7 + ((i % 2) ? 2 : -2), 2.4, 1.6);
    ctx.fillStyle = darken(c.waste, 0.62);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(x - bw + 3, base - 4);
  ctx.lineTo(x - bw + 9, base - 20);
  ctx.strokeStyle = alpha(lighten(clay, 0.45), 0.7);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/**
 * A maize plant with a face. o: {
 *   armed 0..1  defence chemicals made (darker leaves, bitter dots, set jaw)
 *   hurt 0..1   leaf eaten away (shorter blades, a chewed notch, x-eyes)
 *   wound       a caterpillar has bitten this leaf
 *   deaf        B's receptors are removed: no face spark, ears drawn as gaps
 * }
 */
export function drawMaize(ctx, c, x, t, o = {}) {
  const y = (o.rimY ?? GEO.rimY) - 2;
  const armed = o.armed ?? 0;
  const hurt = o.hurt ?? 0;
  const green = mix(c.mold, c.s2, armed * 0.3);
  const dark = mix(c.mold, c.bgDeep, 0.42);
  const stemTop = y - 128;
  const lean = Math.sin(t * 0.9 + (o.seed ?? 0)) * 2.4;

  // stalk: thick at the base, thin at the top, with two sheath nodes
  const stalk = (dx, col) => {
    ctx.beginPath();
    ctx.moveTo(x - 7 + dx, y);
    ctx.quadraticCurveTo(x - 4.4 + dx, y - 66, x - 2.4 + dx + lean, stemTop + dx * 0.2);
    ctx.lineTo(x + 2.4 + dx + lean, stemTop + dx * 0.2);
    ctx.quadraticCurveTo(x + 4.4 + dx, y - 66, x + 7 + dx, y);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  };
  stalk(5, darken(green, 0.4));
  stalk(0, green);
  for (const h of [34, 76]) {
    const sx = x + lean * (h / 128);
    ctx.beginPath();
    ctx.moveTo(sx - 5.6, y - h);
    ctx.quadraticCurveTo(sx, y - h + 6, sx + 5.6, y - h);
    ctx.strokeStyle = alpha(dark, 0.5);
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  // leaf blades: seven, alternating, arching up then drooping at the tip, and
  // shorter where the caterpillar has been eating
  const leaves = [
    { h: 20, dir: -1, len: 72, droop: 0.26 },
    { h: 42, dir: 1, len: 76, droop: 0.26 },
    { h: 62, dir: -1, len: 70, droop: 0.24 },
    { h: 80, dir: 1, len: 62, droop: 0.22 },
    { h: 97, dir: -1, len: 56, droop: 0.2 },
    { h: 112, dir: 1, len: 46, droop: 0.18 },
    { h: 124, dir: -1, len: 36, droop: 0.16 },
  ];
  leaves.forEach((lf, i) => {
    const gone = hurt > 0.6 && i >= 4;
    const len = lf.len * (1 - hurt * (0.16 + 0.14 * i)) * (gone ? 0 : 1);
    if (len < 10) return;
    const ax = x + lean * (lf.h / 128) + lf.dir * 4;
    const ay = y - lf.h;
    const ex = ax + lf.dir * len;
    const ey = ay + len * lf.droop;
    const mx = ax + lf.dir * len * 0.6;
    const my = ay - len * 0.34;          // the arch: the blade lifts first
    const w = 13 - i * 0.7;              // and tapers toward the top
    const blade = (dy, col) => {
      ctx.beginPath();
      ctx.moveTo(ax, ay + dy);
      ctx.quadraticCurveTo(mx, my + dy, ex, ey + dy);
      ctx.quadraticCurveTo(mx, my + w + dy, ax, ay + dy);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    };
    blade(5, darken(green, 0.42));
    blade(0, green);
    // one lighter inner panel, the house "one lighter shape" rule
    ctx.beginPath();
    ctx.moveTo(ax + lf.dir * 8, ay);
    ctx.quadraticCurveTo(mx, my + 3, ex - lf.dir * 8, ey - 2);
    ctx.quadraticCurveTo(mx, my + w * 0.55, ax + lf.dir * 8, ay);
    ctx.closePath();
    ctx.fillStyle = mix(green, lighten(green, 0.35), 0.5);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(mx, my + w * 0.5, ex, ey);
    ctx.strokeStyle = alpha(dark, 0.8);
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.stroke();
    // the bite: a chewed crescent out of the first leaf
    if (o.wound && i === 0) {
      ctx.beginPath();
      ctx.arc(ex - lf.dir * 14, ey - 2, 12, 0.4, 2.6);
      ctx.fillStyle = darken(green, 0.42);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex - lf.dir * 22, ey - 10, 7, 0.3, 2.4);
      ctx.fill();
    }
    // the leaf ends in a notch where leaves have been eaten away
    if (hurt > 0.15 && i < 4) {
      const bites = Math.round(hurt * 2);
      for (let k = 0; k < bites; k++) {
        const u = 0.55 + 0.16 * k;
        const bx = (1 - u) * (1 - u) * ax + 2 * (1 - u) * u * mx + u * u * ex;
        const by = (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * my + u * u * ey;
        ctx.beginPath();
        ctx.arc(bx, by, 7 - k, 0, Math.PI * 2);
        ctx.fillStyle = darken(green, 0.42);
        ctx.fill();
      }
    }
    // bitter dots: the defence chemicals, on every blade
    const dots = Math.round(armed * 5);
    for (let k = 0; k < dots; k++) {
      const u = 0.32 + 0.5 * ((k * 7 + i * 3) % 5) / 5;
      const bx = (1 - u) * (1 - u) * ax + 2 * (1 - u) * u * mx + u * u * ex;
      const by = (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * (my + w * 0.5) + u * u * ey;
      ellipse(ctx, bx, by - 1, 3, 2.4);
      ctx.fillStyle = mix(c.s3, c.bgDeep, 0.2);
      ctx.fill();
      ellipse(ctx, bx - 0.8, by - 1.8, 1.1, 0.9);
      ctx.fillStyle = alpha(lighten(c.s3, 0.4), 0.9);
      ctx.fill();
    }
  });

  // the face, on a big round seed head so it reads against every leaf
  const fx = x + lean * 0.7 + 24;
  const fy = y - 72;
  const r = 19;
  ellipse(ctx, fx, fy + 4, r, r * 1.06);
  ctx.fillStyle = darken(green, 0.45);
  ctx.fill();
  ellipse(ctx, fx, fy, r, r * 1.06);
  ctx.fillStyle = mix(green, c.s2, 0.16);
  ctx.fill();
  ellipse(ctx, fx - 6, fy - 7, 5.4, 3.4, -0.5);
  ctx.fillStyle = alpha(lighten(green, 0.65), 0.85);
  ctx.fill();
  const ey = fy - 2;
  for (const s of [-1, 1]) {
    const gx = fx + s * 7;
    if (hurt > 0.3) {
      ctx.beginPath();
      ctx.moveTo(gx - 3.6, ey - 3.6);
      ctx.lineTo(gx + 3.6, ey + 3.6);
      ctx.moveTo(gx + 3.6, ey - 3.6);
      ctx.lineTo(gx - 3.6, ey + 3.6);
      ctx.strokeStyle = darken(green, 0.85);
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, gx, ey, 4.6, 5.8);
      ctx.fillStyle = c.label;
      ctx.fill();
      ellipse(ctx, gx + 1.1, ey + 0.6, 2.5, 3.1);
      ctx.fillStyle = darken(green, 0.88);
      ctx.fill();
      ellipse(ctx, gx + 0.2, ey - 1.4, 1.2, 1.2);
      ctx.fillStyle = c.label;
      ctx.fill();
      ellipse(ctx, gx + s * 10, ey + 8, 4, 2.2);
      ctx.fillStyle = alpha(c.s6, 0.35);
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (hurt > 0.3) ctx.arc(fx, fy + 15, 5.2, Math.PI * 1.15, Math.PI * 1.85);
  else if (armed > 0.5) ctx.arc(fx, fy + 6, 6.2, 0.08 * Math.PI, 0.92 * Math.PI);
  else ctx.arc(fx, fy + 8, 5.2, 0.14 * Math.PI, 0.86 * Math.PI);
  ctx.strokeStyle = darken(green, 0.8);
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // receptors: two little cups on the stalk that the plume has to fit
  const deaf = !!o.deaf;
  for (const s of [-1, 1]) {
    const rx = x + lean * 0.5 + s * 7;
    const ry = y - 96;
    ctx.beginPath();
    ctx.arc(rx, ry, 4.4, Math.PI * 0.08, Math.PI * 0.92, s < 0);
    ctx.strokeStyle = deaf ? alpha(c.labelMuted, 0.55) : mix(c.s7, c.bgDeep, 0.25);
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (deaf) {
      ctx.beginPath();
      ctx.moveTo(rx - 3.4, ry - 3);
      ctx.lineTo(rx + 3.4, ry + 3);
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    } else if (armed > 0.25) {
      ellipse(ctx, rx, ry, 2.4, 2.4);
      ctx.fillStyle = c.s7;
      ctx.fill();
    }
  }

  // tassel
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.26 + Math.sin(t * 1.3 + i) * 0.05;
    ctx.beginPath();
    ctx.moveTo(x + lean, stemTop + 2);
    ctx.quadraticCurveTo(
      x + lean + Math.cos(a) * 12, stemTop + 2 + Math.sin(a) * 12,
      x + lean + Math.cos(a) * 21, stemTop + 2 + Math.sin(a) * 24);
    ctx.strokeStyle = i % 2 ? mix(c.s2, c.bgDeep, 0.3) : mix(c.s2, c.bgDeep, 0.15);
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** A caterpillar: five shrinking segments, big eyes, a mouth that chews. */
export function drawCaterpillar(ctx, c, x, y, t, o = {}) {
  const s = o.s ?? 1;
  const col = mix(c.mold, c.s2, 0.42);
  const chew = o.chew ?? 0;
  const dir = o.dir ?? 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * s, s);
  for (let i = 4; i >= 0; i--) {
    const r = 9.4 - i * 1.15;
    const sx = -i * 10.5;
    const bob = Math.sin(t * 9 + i * 0.9) * (chew > 0 ? 1.8 : 0.9);
    ellipse(ctx, sx, bob + 3, r, r);
    ctx.fillStyle = darken(col, 0.38);
    ctx.fill();
    ellipse(ctx, sx, bob, r, r);
    ctx.fillStyle = i % 2 ? col : mix(col, c.bgDeep, 0.18);
    ctx.fill();
    ellipse(ctx, sx - r * 0.3, bob - r * 0.4, r * 0.28, r * 0.17, -0.5);
    ctx.fillStyle = alpha(lighten(col, 0.6), 0.8);
    ctx.fill();
  }
  const hx = 12, hy = Math.sin(t * 9) * (chew > 0 ? 2.2 : 0.9);
  // head
  ellipse(ctx, hx, hy + 3, 11, 10.4);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  ellipse(ctx, hx, hy, 11, 10.4);
  ctx.fillStyle = mix(col, c.s2, 0.3);
  ctx.fill();
  for (const sp of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(hx + 4, hy + sp * 4);
    ctx.quadraticCurveTo(hx + 12, hy + sp * 9, hx + 15, hy + sp * 5);
    ctx.strokeStyle = darken(col, 0.5);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.stroke();
    ellipse(ctx, hx + 4, hy + sp * 4.4, 3, 3.4);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, hx + 4.8, hy + sp * 4.4, 1.7, 1.9);
    ctx.fillStyle = darken(col, 0.85);
    ctx.fill();
  }
  // chewing mouth
  const open = 1.6 + chew * 4;
  ctx.beginPath();
  ctx.arc(hx + 8, hy + 1, open, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.fillStyle = darken(col, 0.8);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx + 7, hy - 2.4, 1.5, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.fillStyle = c.label;
  ctx.fill();
  // legs
  for (const sp of [-1, 1]) {
    for (const lx of [-8, 3, 11]) {
      ctx.beginPath();
      ctx.moveTo(lx, hy + sp * 8.4);
      ctx.lineTo(lx + 2, hy + sp * 12);
      ctx.strokeStyle = darken(col, 0.55);
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A parasitoid wasp: striped abdomen, beating wings, big eyes, a stinger. */
export function drawWasp(ctx, c, x, y, ang, t, o = {}) {
  const s = o.s ?? 1;
  const fly = o.fly ?? true;
  const dark = mix(c.warning, c.waste, 0.55);
  const gold = mix(c.warning, c.s2, 0.4);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(s, s);
  // wings behind
  const beat = fly ? Math.sin(t * 34) * 0.5 : -0.15;
  for (const sp of [-1, 1]) {
    ctx.save();
    ctx.translate(-2, sp * 4);
    ctx.rotate(beat * sp - sp * 0.2);
    ellipse(ctx, -1, sp * 9, 12, 4.2, sp * 0.5);
    ctx.fillStyle = alpha(c.glass, 0.5);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-1, sp * 9, 12, 4.2, sp * 0.5, 0, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.glass, 0.75);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  // legs
  for (const lx of [-6, 2, 9]) {
    ctx.beginPath();
    ctx.moveTo(lx, 4);
    ctx.quadraticCurveTo(lx - 3, 10, lx - 6, 12);
    ctx.strokeStyle = darken(dark, 0.25);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  // abdomen with two bands
  ellipse(ctx, -11, 4, 14, 8);
  ctx.fillStyle = darken(gold, 0.35);
  ctx.fill();
  ellipse(ctx, -11, 1, 14, 8);
  ctx.fillStyle = gold;
  ctx.fill();
  for (const bx of [-16, -9]) {
    ctx.beginPath();
    ctx.moveTo(bx, -6.4);
    ctx.quadraticCurveTo(bx - 2, 1, bx, 8.4);
    ctx.strokeStyle = dark;
    ctx.lineWidth = 3.4;
    ctx.stroke();
  }
  // stinger
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(-30, 2);
  ctx.lineTo(-24, 4);
  ctx.closePath();
  ctx.fillStyle = darken(dark, 0.2);
  ctx.fill();
  // thorax and head
  ellipse(ctx, 4, 3, 8, 7.4);
  ctx.fillStyle = darken(dark, 0.35);
  ctx.fill();
  ellipse(ctx, 4, 0, 8, 7.4);
  ctx.fillStyle = darken(gold, 0.15);
  ctx.fill();
  ellipse(ctx, 14, 2, 6.6, 6.4);
  ctx.fillStyle = dark;
  ctx.fill();
  for (const sp of [-1, 1]) {
    ellipse(ctx, 16, sp * 2.4 - 0.6, 2.5, 2.7);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, 16.6, sp * 2.4 - 0.4, 1.4, 1.5);
    ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(19, sp * 2);
    ctx.quadraticCurveTo(25, sp * 4, 28, sp * 1);
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

// -- The airborne signal ----------------------------------------------------

/** One small volatile molecule: three beads and two bonds. */
export function drawMolecule(ctx, c, x, y, r, t, col) {
  const cc = col ?? mix(c.glass, c.mold, 0.45);
  const spin = t * 1.4 + x * 0.05;
  const pts = [[0, -r], [r * 0.9, r * 0.55], [-r * 0.9, r * 0.55]];
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  ctx.lineTo(pts[1][0], pts[1][1]);
  ctx.lineTo(pts[2][0], pts[2][1]);
  ctx.closePath();
  ctx.strokeStyle = alpha(darken(cc, 0.3), 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const p of pts) {
    ellipse(ctx, x + p[0] * Math.cos(spin) - p[1] * Math.sin(spin),
      y + p[0] * Math.sin(spin) + p[1] * Math.cos(spin), r * 0.52, r * 0.52);
    ctx.fillStyle = lighten(cc, 0.25);
    ctx.fill();
  }
}

/** The blockers. Each is a real tool a plant scientist would use. */
export function drawGlassWall(ctx, c, x, t) {
  const top = GEO.plumeY - 66;
  const bot = GEO.benchY;
  ctx.beginPath();
  ctx.moveTo(x - 7, top);
  ctx.lineTo(x + 7, top);
  ctx.lineTo(x + 7, bot);
  ctx.lineTo(x - 7, bot);
  ctx.closePath();
  ctx.fillStyle = alpha(c.glass, 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 7, top);
  ctx.lineTo(x - 7, bot);
  ctx.moveTo(x + 7, top);
  ctx.lineTo(x + 7, bot);
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 1, top + 8);
  ctx.lineTo(x - 3, bot - 10);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.4), 0.6);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 13, top + 4);
  ctx.lineTo(x + 13, top + 4);
  ctx.strokeStyle = darken(c.stroke, 0.2);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  sparkle(ctx, x + 3, top + 26 + Math.sin(t * 2) * 6, 4, alpha(lighten(c.glass, 0.5), 0.8));
}

/** A pot barrier pushed down between the two pots: roots and soil, cut apart. */
export function drawPotBarrier(ctx, c, x) {
  const top = GEO.rimY - 26;
  const bot = GEO.rootBot - 4;
  ctx.beginPath();
  ctx.moveTo(x - 9, top);
  ctx.lineTo(x + 9, top);
  ctx.lineTo(x + 7, bot);
  ctx.lineTo(x - 7, bot);
  ctx.closePath();
  ctx.fillStyle = darken(c.stroke, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 6, top);
  ctx.lineTo(x + 6, top);
  ctx.lineTo(x + 4.6, bot);
  ctx.lineTo(x - 4.6, bot);
  ctx.closePath();
  ctx.fillStyle = mix(c.stroke, c.labelMuted, 0.35);
  ctx.fill();
  for (const y of [top + 22, top + 52, top + 82]) {
    ctx.beginPath();
    ctx.moveTo(x - 5, y);
    ctx.lineTo(x + 5, y);
    ctx.strokeStyle = alpha(darken(c.stroke, 0.45), 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** A fine mesh cage: bars only, so it never reads as a solid box. */
export function drawCage(ctx, c, x, y) {
  const w = 26, h = 32;
  ctx.beginPath();
  ctx.rect(x - w, y - h, w * 2, h * 2);
  ctx.strokeStyle = mix(c.stroke, c.labelMuted, 0.4);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  for (let i = -w + 5; i < w; i += 7) {
    ctx.moveTo(x + i, y - h);
    ctx.lineTo(x + i, y + h);
    ctx.moveTo(x - w, y + i);
    ctx.lineTo(x + w, y + i);
  }
  ctx.strokeStyle = alpha(mix(c.stroke, c.labelMuted, 0.3), 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** The soil cross-section under the bench, with roots and the fungal thread. */
export function drawRoots(ctx, c, o = {}) {
  const x0 = o.x0 ?? 40, x1 = o.x1 ?? 470;
  const y0 = GEO.rootTop, y1 = GEO.rootBot;
  const soil = mix(c.waste, c.wood, 0.34);
  rr(ctx, x0, y0 + 3, x1 - x0, y1 - y0, 9);
  ctx.fillStyle = darken(soil, 0.35);
  ctx.fill();
  rr(ctx, x0, y0, x1 - x0, y1 - y0, 9);
  ctx.fillStyle = soil;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0 + 8, y0 + 6);
  ctx.lineTo(x1 - 8, y0 + 6);
  ctx.strokeStyle = alpha(darken(soil, 0.4), 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i < 22; i++) {
    const sx = x0 + 14 + ((i * 37) % (x1 - x0 - 28));
    const sy = y0 + 14 + ((i * 19) % (y1 - y0 - 24));
    ellipse(ctx, sx, sy, 2.6, 2);
    ctx.fillStyle = darken(soil, 0.3);
    ctx.fill();
  }
  // the two root systems
  const root = (cx, dir) => {
    ctx.beginPath();
    ctx.moveTo(cx, y0 + 4);
    ctx.quadraticCurveTo(cx + dir * 6, y0 + 20, cx + dir * 12, y1 - 6);
    ctx.strokeStyle = mix(c.s2, c.bgDeep, 0.35);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    for (const k of [0.35, 0.7]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * 12 * k, y0 + 4 + (y1 - y0 - 10) * k);
      ctx.quadraticCurveTo(cx + dir * (14 + 12 * k), y0 + 12 + (y1 - y0) * k,
        cx + dir * (10 + 20 * k), y0 + 8 + (y1 - y0) * (k + 0.18));
      ctx.strokeStyle = alpha(mix(c.s2, c.bgDeep, 0.4), 0.9);
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
  };
  root(o.a ?? TWO.A, 1);
  root(o.b ?? TWO.B, -1);
  // the fungal thread between them, unless it has been cut, or unless the two
  // pots share no soil at all and there is nothing left for it to run through
  if (o.noThread) {
    // separated pots: no shared soil, no thread
  } else if (!o.threadCut) {
    const ya = y1 - 16, yb = y1 - 14;
    ctx.beginPath();
    ctx.moveTo(o.a ?? TWO.A, ya);
    ctx.quadraticCurveTo((o.a + o.b) / 2, ya - 12, o.b ?? TWO.B, yb);
    ctx.strokeStyle = alpha(c.label, 0.5);
    ctx.lineWidth = 2.4;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 4; i++) {
      const u = 0.2 + 0.2 * i;
      const bx = (1 - u) * (1 - u) * (o.a ?? TWO.A) + 2 * (1 - u) * u * ((o.a + o.b) / 2) + u * u * (o.b ?? TWO.B);
      const by = (1 - u) * (1 - u) * ya + 2 * (1 - u) * u * (ya - 12) + u * u * yb;
      sparkle(ctx, bx, by, 3, alpha(c.label, 0.65));
    }
  } else {
    const mx = (o.a + o.b) / 2, my = y1 - 20;
    ctx.beginPath();
    ctx.moveTo(mx - 16, my + 5);
    ctx.lineTo(mx - 4, my);
    ctx.moveTo(mx + 4, my - 2);
    ctx.lineTo(mx + 17, my - 7);
    ctx.strokeStyle = alpha(c.label, 0.5);
    ctx.lineWidth = 2.4;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(mx - 3, my - 4);
    ctx.lineTo(mx + 3, my + 4);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** A wind arrow, so upwind and downwind are legible at a glance. */
export function drawWind(ctx, c, x0, x1, y, t) {
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1 - 12, y);
  ctx.strokeStyle = alpha(c.labelMuted, 0.75);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x1 - 13, y - 7);
  ctx.lineTo(x1 - 13, y + 7);
  ctx.closePath();
  ctx.fillStyle = alpha(c.labelMuted, 0.85);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const u = ((t * 0.55 + i / 3) % 1);
    const px = x0 + (x1 - x0) * u;
    ctx.beginPath();
    ctx.moveTo(px, y);
    ctx.lineTo(px + 11, y);
    ctx.strokeStyle = alpha(c.glass, 0.7 * Math.sin(u * Math.PI));
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/**
 * Where the caterpillar sits: on the lowest left-hand blade of plant A, about
 * three quarters of the way along it, so the caterpillar is ON the plant and
 * the plume leaves the same spot.
 */
export function woundPoint(x) {
  return { x: x - 51, y: GEO.rimY - 38 };
}

// -- The bench model --------------------------------------------------------

/**
 * One experiment on the bench: wound plant A, watch the plume, arm plant B, and
 * see whether the wasp finds the caterpillar. Deterministic: the same seed
 * every reset, so two presets showing the same run agree.
 * o: { a, b, key } with key one of TRIALS.
 */
export class Bench {
  constructor(o = {}) {
    this.a = o.a ?? TWO.A;
    this.b = o.b ?? TWO.B;
    this.key = o.key ?? 'none';
    this.reset();
  }

  reset() {
    const tr = TRIALS[this.key] ?? TRIALS.none;
    this.rnd = mulberry32(7);
    this.h = 0;                 // bench hours
    this.running = false;
    this.done = false;
    this.chew = 0;              // 0..1, the caterpillar is biting
    this.bite = 0;              // 0..1, the chewed notch
    this.armed = 0;             // 0..1, plant B's defence chemicals
    this.firstHit = null;       // bench hours when the plume first reached B
    this.hits = 0;
    this.waspU = 0;             // 0..1 along its flight
    this.waspArrived = tr.wasp == null;
    this.eggs = 0;              // 0..1, oviposition on the caterpillar
    this.puff = [];
    this._emit = 0;
    this._flashes = [];
  }

  get armedOk() { return (TRIALS[this.key] ?? TRIALS.none).arm; }
  get blocked() { return this.key === 'air'; }
  get barrier() { return this.key === 'pots'; }
  get threadCut() { return this.key === 'thread'; }
  get cageSide() {
    if (this.key === 'upwind') return 'up';
    if (this.key === 'downwind') return 'down';
    return null;
  }
  get cageX() { return this.cageSide === 'up' ? 92 : 560; }

  wound() {
    if (this.running || this.done) return false;
    this.running = true;
    return true;
  }

  /** Returns 'done' on the frame the run finishes, else null. */
  step(d) {
    if (!this.running || this.done) return null;
    this.h += d * H_PER_S;
    this.chew = this.h < 0.42 ? Math.min(1, this.h / 0.12) : Math.max(0, 1 - (this.h - 0.42) / 0.3);
    this.bite = Math.min(1, this.h / 0.3);
    this.eggs = this.waspArrived && this.h > 0.62 ? Math.min(1, (this.h - 0.62) / 0.25) : 0;

    // the plume: molecules leave the wound and drift downwind
    this._emit += d;
    const gap = 0.2;
    while (this._emit > gap && this.puff.length < PUFF) {
      this._emit -= gap;
      const w = woundPoint(this.a);
      this.puff.push({
        x: w.x, y: w.y - this.rnd() * 8,
        vx: 128 + this.rnd() * 34, vy: -5 - this.rnd() * 6,
        life: 0, max: PUFF_LIFE * (0.8 + this.rnd() * 0.4), r: 4.2 + this.rnd() * 1.3,
      });
    }
    const wallX = GEO.mid;
    for (const p of this.puff) {
      p.life += d;
      if (this.blocked && p.x > wallX - 8) { p.x = Math.min(p.x, wallX - 8); p.vx = 0; p.life += d * 2.4; }
      p.x += p.vx * d;
      p.y += p.vy * d - 3 * d;
      p.vy = Math.max(-16, p.vy - 3 * d);
      p.x += Math.sin(p.life * 3.1 + p.y * 0.06) * 13 * d;
      // landing on plant B's leaves: this is what switches the genes on
      if (this.armedOk && p.x > this.b - 46 && p.x < this.b + 30 && p.life > 0.35) {
        p.life = p.max;
        this.hits++;
        if (this.firstHit == null) this.firstHit = this.h;
        this._flashes.push({ x: p.x, y: p.y, life: 0 });
      }
    }
    this.puff = this.puff.filter((p) => p.life < p.max);
    for (const f of this._flashes) f.life += d;
    this._flashes = this._flashes.filter((f) => f.life < 0.5);

    // the relay: hours from the first landing to a fully armed plant
    if (this.firstHit != null) {
      this.armed = Math.max(this.armed, Math.min(1, (this.h - this.firstHit) / ARM_H));
    }

    // the wasp
    const tr = TRIALS[this.key] ?? TRIALS.none;
    if (tr.wasp != null) {
      const u = this.h / tr.wasp;
      this.waspU = Math.max(0, Math.min(1, u));
      this.waspArrived = u >= 1;
    }

    if (this.h >= RUN_H) {
      this.h = RUN_H;
      this.chew = 0;
      this.running = false;
      this.done = true;
      return 'done';
    }
    return null;
  }

  /** Where the wasp is right now, in design coordinates. */
  waspAt() {
    const w = woundPoint(this.a);
    const start = { x: this.cageSide ? this.cageX : 700, y: this.cageSide ? 150 : 210 };
    const u = this.waspU;
    const cx = (start.x + w.x) / 2;
    const cy = 96;
    // it settles a little above the caterpillar, so both stay visible
    const endX = w.x + 8, endY = w.y - 22;
    return {
      x: (1 - u) * (1 - u) * start.x + 2 * (1 - u) * u * cx + u * u * endX,
      y: (1 - u) * (1 - u) * start.y + 2 * (1 - u) * u * cy + u * u * endY,
    };
  }

  drawPuff(ctx, c, t) {
    const col = mix(c.glass, c.mold, 0.45);
    for (const p of this.puff) {
      const fade = 1 - Math.max(0, (p.life - p.max * 0.55) / (p.max * 0.45));
      ctx.save();
      ctx.globalAlpha = Math.max(0.12, fade);
      drawMolecule(ctx, c, p.x, p.y, p.r, t, col);
      ctx.restore();
    }
    for (const f of this._flashes) {
      const u = f.life / 0.5;
      sparkle(ctx, f.x, f.y, 4 + 5 * (1 - u), alpha(lighten(col, 0.4), 1 - u));
    }
  }
}

// -- The deaf-neighbour field model -----------------------------------------

export const RACE_LEAF = { deaf: 42, hearing: 9, yArmed: 4.5, yOpen: 14 };
export const RACE_SIBLINGS = 3;    // plus the one already on A: a herd of four
export const RACE_HERD = 4;
export const RACE_H = 2;

/**
 * The field trial: A is bitten, the plume drifts over B and C, the wasp comes
 * either way, and then the caterpillar's siblings spread out and eat. B's
 * receptors decide how much of the herd it takes. deaf: true means Kabir has
 * taken them out.
 */
export class LeafRace {
  constructor(o = {}) {
    this.p = { ...THREE, ...(o.p ?? {}) };
    this.deaf = !!o.deaf;
    this.reset();
  }

  reset() {
    this.rnd = mulberry32(11);
    this.h = 0;
    this.t = 0;                 // seconds in the run
    this.running = false;
    this.done = false;
    this.phase = 'rest';        // rest | bite | drift | wasp | spread | eat | over
    this.armedB = 0;
    this.puff = [];
    this._emit = 0;
    this.sibs = [];             // { host, u, x, y, eat }
    this.eaten = { B: 0, C: 0 };
    this.waspU = 0;
    this.arrived = false;
    this.eggs = 0;
    this.chew = 0;
  }

  /** The headline numbers: deaf B loses far more leaf than its neighbour. */
  get lossB() { return this.deaf ? RACE_LEAF.deaf : RACE_LEAF.hearing; }
  get lossC() { return this.eaten.C; }

  run() {
    if (this.running || this.done) return false;
    this.running = true;
    return true;
  }

  step(d) {
    if (!this.running || this.done) return null;
    this.t += d;
    this.h += d * (RACE_H / 12);   // two hours of field time over about 12 s
    const P = this.p;
    this.chew = this.t < 1.4 ? 1 : Math.max(0, 1 - (this.t - 1.4) / 1.2);

    if (this.t < 1.5) this.phase = 'bite';
    else if (this.t < 4.2) this.phase = 'drift';
    else if (this.t < 5.4) this.phase = 'wasp';
    else if (this.t < 7.4) this.phase = 'spread';
    else if (this.t < 11.4) this.phase = 'eat';
    else this.phase = 'over';

    // the plume: the same molecules, the same drift
    if (this.t < 4.6) {
      this._emit += d;
      while (this._emit > 0.16 && this.puff.length < 30) {
        this._emit -= 0.16;
        const w = woundPoint(P.A);
        this.puff.push({
          x: w.x, y: w.y - this.rnd() * 8,
          vx: 58 + this.rnd() * 18, vy: -5 - this.rnd() * 5,
          life: 0, max: 5.4 * (0.8 + this.rnd() * 0.4), r: 4.2 + this.rnd() * 1.3,
        });
      }
    }
    for (const p of this.puff) {
      p.life += d;
      p.x += p.vx * d;
      p.y += p.vy * d - 3 * d;
      p.vy = Math.max(-16, p.vy - 3 * d);
      p.x += Math.sin(p.life * 3.1 + p.y * 0.06) * 13 * d;
      if (!this.deaf && p.x > P.B - 46 && p.x < P.B + 24 && p.life > 0.4) p.life = p.max;
      if (p.x > P.C - 46 && p.x < P.C + 24 && p.life > 0.4) p.life = p.max;
    }
    this.puff = this.puff.filter((p) => p.life < p.max);

    // B's relay runs only if its receptors are still there
    if (!this.deaf && this.t > 2.2) this.armedB = Math.min(1, (this.t - 2.2) / 2.4);

    // the wasp comes whichever way the dial is set
    this.waspU = Math.max(0, Math.min(1, (this.t - 3.2) / 2.2));
    this.arrived = this.t >= 5.4;
    this.eggs = this.arrived ? Math.min(1, (this.t - 5.4) / 0.8) : 0;

    // the siblings: a deaf plant is where the herd settles. A herd of four
    // splits evenly on two armed plants, and all but one lands on a deaf one.
    if (this.t >= 5.4 && this.sibs.length === 0) {
      const onB = this.deaf ? RACE_SIBLINGS : Math.round(RACE_HERD / 2);
      for (let i = 0; i < RACE_HERD; i++) {
        this.sibs.push({ host: i < onB ? 'B' : 'C', u: 0, eat: 0, lost: 0, bite: 0, wob: i * 1.7 });
      }
    }
    for (const s of this.sibs) {
      const u = Math.max(0, Math.min(1, (this.t - 5.6) / 2.4));
      s.u = u;
      // they crawl, they do not fly: down A's stalk, along the bench, up the
      // stalk of whichever plant they settle on
      const target = s.host === 'B' ? P.B : P.C;
      const leg = (t) => {   // a leg is a straight crawl with a walking sway
        const a = { x: P.A, y: GEO.benchY - 10 };
        const b = { x: target, y: GEO.benchY - 10 };
        return { x: a.x + (b.x - a.x) * t, y: a.y - Math.abs(Math.sin(t * Math.PI * 4)) * 2.5 };
      };
      let x, y;
      if (u < 0.3) {
        const t = u / 0.3;
        const a = woundPoint(P.A);
        const b = { x: P.A - 6, y: GEO.benchY - 10 };
        x = a.x + (b.x - a.x) * t;
        y = a.y + (b.y - a.y) * t;
      } else if (u < 0.72) {
        const p = leg((u - 0.3) / 0.42);
        x = p.x; y = p.y;
      } else {
        const t = (u - 0.72) / 0.28;
        const a = { x: target, y: GEO.benchY - 10 };
        const b = { x: target - 20, y: GEO.rimY - 68 };
        x = a.x + (b.x - a.x) * t;
        y = a.y + (b.y - a.y) * t;
      }
      s.x = x;
      s.y = y;
      const e = Math.max(0, Math.min(1, (this.t - 8.0) / 3.2));
      s.eat = e;
      // a bite off an armed leaf is small; a bite off an undefended one is not
      s.bite = (s.host === 'B' && this.deaf) ? RACE_LEAF.yOpen : RACE_LEAF.yArmed;
      s.lost = e * s.bite;
    }
    // leaf lost = how many siblings settled there, times the bite each takes
    this.eaten.B = Math.min(RACE_LEAF.deaf,
      this.sibs.filter((s) => s.host === 'B').reduce((n, s) => n + s.lost, 0));
    this.eaten.C = Math.min(RACE_LEAF.deaf,
      this.sibs.filter((s) => s.host === 'C').reduce((n, s) => n + s.lost, 0));

    if (this.t >= 11.8) {
      this.t = 11.8;
      this.running = false;
      this.done = true;
      this.phase = 'over';
      return 'done';
    }
    return null;
  }

  drawPuff(ctx, c, t) {
    const col = mix(c.glass, c.mold, 0.45);
    for (const p of this.puff) {
      const fade = 1 - Math.max(0, (p.life - p.max * 0.55) / (p.max * 0.45));
      ctx.save();
      ctx.globalAlpha = Math.max(0.12, fade);
      drawMolecule(ctx, c, p.x, p.y, p.r, t, col);
      ctx.restore();
    }
  }

  waspAt() {
    const w = woundPoint(this.p.A);
    const u = this.waspU;
    // it settles a little above the caterpillar, so both stay visible
    return {
      x: (1 - u) * (1 - u) * 700 + 2 * (1 - u) * u * 420 + u * u * (w.x + 8),
      y: (1 - u) * (1 - u) * 140 + 2 * (1 - u) * u * 92 + u * u * (w.y - 22),
    };
  }
}

// -- Small parts ------------------------------------------------------------

/** A card of readings: a title and rows of label + value. */
export function drawReadout(ctx, c, x, y, w, h, title, rows) {
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, title, x + 12, y, { bg: c.labelMuted, size: 14, align: 'left' });
  rows.forEach((r, i) => {
    const ry = y + 34 + i * 28;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.label, x + 14, ry);
    ctx.fillStyle = r.col ?? c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'right';
    ctx.fillText(r.value, x + w - 14, ry);
  });
}

/** A horizontal meter with a filled fraction and an end cap. */
export function drawMeter(ctx, c, x, y, w, u, col) {
  const h = 12;
  rr(ctx, x, y, w, h, 6);
  ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.35);
  ctx.fill();
  const fw = Math.max(0, Math.min(1, u)) * w;
  if (fw > 4) {
    rr(ctx, x, y, fw, h, 6);
    ctx.fillStyle = col;
    ctx.fill();
  }
}

/** A label pinned beside a thing, with a dashed leader to it. */
export function tag(ctx, c, text, x, y, tx, ty, col, age, delay = 0) {
  const p = age == null ? null : outBack(Math.max(0, (age - delay) / 0.35));
  if (age != null && p != null && p <= 0) return;
  if (p != null) {
    ctx.save();
    ctx.globalAlpha *= Math.min(1, p);
  }
  if (tx != null) leader(ctx, x + (x > tx ? -6 : 6), y, tx, ty, col, 0.8);
  pill(ctx, c, text, x, y, { bg: col, size: 15, ...(p ? { scale: p } : {}) });
  if (p != null) ctx.restore();
}

export { drawWall, drawCard, pill, font, mix, alpha, darken, lighten, rr, ellipse, leader, outBack };
