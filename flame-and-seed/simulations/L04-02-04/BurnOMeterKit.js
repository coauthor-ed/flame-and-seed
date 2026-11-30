/**
 * BurnOMeterKit - the L04-02-04 folder's shared drawing and model. Not a scene:
 * no scene class lives here.
 *
 * The Burn-O-Meter (IV.2): a brass spirit lamp, a spoon clamped above it, a
 * sample on the spoon, and the III.3 scoreboard read as a vertical ladder with
 * the chosen atom's marker on it. Also the "push it back up" panel, the
 * "your runs" card, the valley-floor Hill, and the BurnOMeter model that runs a
 * burn attempt (it lights, or the sim refuses).
 *
 * The scores are not typed in: for carbon dioxide and water they are read out of
 * TugKit's own scoreboard rule (stronger puller takes the whole shared pair),
 * exactly as in III.3. Sand, rust and a long alkane are the same rule done by
 * hand and quoted in SPOONS.
 *
 * Colours come from the theme only (c.<key> plus mix/alpha/darken/lighten).
 */
import {
  W, H, pill, popAt, rr, ellipse, blob, font, mix, alpha, darken, lighten,
  mulberry32, outBack, drawWall, drawShelf, drawFlame, drawCard, sparkle,
} from '../shared/StoryKit.js';
import { arrow, levelLine, drawMarble } from '../shared/HillKit.js';
import { drawMolecule, MOLECULES, stronger, scores, scoreText } from '../shared/TugKit.js';

export * from '../shared/StoryKit.js';
export * from '../shared/HillKit.js';
export * from '../shared/TugKit.js';

const MINUS = String.fromCharCode(0x2212);   // a real minus sign, kept out of the source bytes

// -- The five spoons -----------------------------------------------------------------
// score  the number the scoreboard marker starts on (the III.3 rule)
// top    the highest that atom can reach by joining more oxygen: nothing left past it
// soft   true when `top` is where that atom nearly always stops, not a hard ceiling
// kj     heat released per gram when it really burns
// fuel   true only for the one spoon the burner can light

export const SPOONS = {
  co2: {
    key: 'co2', label: 'carbon dioxide', formula: 'CO2', read: 'C', readName: 'carbon score',
    score: 4, top: 4, fuel: false, kj: 0, kind: 'mol', state: 'gas', ash: true,
  },
  water: {
    key: 'water', label: 'water', formula: 'H2O', read: 'H', readName: 'hydrogen score',
    score: 1, top: 1, fuel: false, kj: 0, kind: 'water', state: 'liquid', ash: true,
  },
  sand: {
    key: 'sand', label: 'sand', formula: 'SiO2', read: 'Si', readName: 'silicon score',
    score: 4, top: 4, fuel: false, kj: 0, kind: 'sand', state: 'solid', ash: true,
  },
  rust: {
    key: 'rust', label: 'rust', formula: 'Fe2O3', read: 'Fe', readName: 'iron score',
    // soft: +3 is where nearly all iron stays, but a far stronger oxidising agent
    // than air can take it to +6 as ferrate, so the board carries no "nothing above".
    score: 3, top: 3, soft: true, fuel: false, kj: 0, kind: 'rust', state: 'solid', ash: true,
  },
  wax: {
    key: 'wax', label: 'candle wax', formula: 'C30H62', read: 'C', readName: 'carbon score',
    score: -2, top: 4, fuel: true, kj: 46, kind: 'wax', state: 'solid', ash: false,
  },
};

export const SPOON_ORDER = ['co2', 'water', 'sand', 'rust', 'wax'];

/** The III.3 score for the atom a spoon asks about, from the Tug-of-War rule. */
export function scoreOf(key) {
  const s = SPOONS[key];
  if (s.kind === 'mol' || s.kind === 'water') {
    const m = MOLECULES[s.kind];
    const sc = scores(m, m.bonds.map((b) => stronger(m, b)));
    return sc[m.atoms.findIndex((a) => a.s === s.read)];
  }
  return s.score;
}

export const LADDER = { lo: -4, hi: 4 };

/** Score value v -> y on a ladder drawn from y0 (the top) to y1 (the bottom). */
export function ladderY(v, y0, y1) {
  return y0 + ((LADDER.hi - v) / (LADDER.hi - LADDER.lo)) * (y1 - y0);
}

const clamp01 = (u) => Math.max(0, Math.min(1, u));

/** "C +4" / "C -2", with a real minus sign. */
export function scoreLabel(atom, v) {
  return v === 0 ? `${atom} 0` : `${atom} ${v > 0 ? '+' : MINUS}${Math.abs(v)}`;
}

// -- Apparatus -------------------------------------------------------------------------

/** A brass spirit lamp standing on the bench at (x, yBase). lit 0..1. */
export function drawLamp(ctx, c, x, yBase, lit, t) {
  const brass = mix(c.wood, c.waste, 0.28);
  if (lit > 0.02) {
    ctx.beginPath();
    ctx.arc(x, yBase - 62, 30 + 26 * lit, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.flame, 0.15 * lit);
    ctx.fill();
  }
  // foot
  rr(ctx, x - 48, yBase - 9, 96, 13, 6);
  ctx.fillStyle = darken(brass, 0.4);
  ctx.fill();
  rr(ctx, x - 48, yBase - 12, 96, 13, 6);
  ctx.fillStyle = brass;
  ctx.fill();
  // body
  rr(ctx, x - 33, yBase - 52, 66, 44, 12);
  ctx.fillStyle = darken(brass, 0.35);
  ctx.fill();
  rr(ctx, x - 33, yBase - 56, 66, 44, 12);
  ctx.fillStyle = brass;
  ctx.fill();
  ellipse(ctx, x - 16, yBase - 44, 10, 5, -0.4);
  ctx.fillStyle = lighten(brass, 0.45);
  ctx.fill();
  // collar and wick
  rr(ctx, x - 13, yBase - 68, 26, 16, 6);
  ctx.fillStyle = darken(brass, 0.3);
  ctx.fill();
  rr(ctx, x - 13, yBase - 71, 26, 16, 6);
  ctx.fillStyle = lighten(brass, 0.15);
  ctx.fill();
  ctx.strokeStyle = darken(c.waste, 0.4);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, yBase - 72);
  ctx.lineTo(x, yBase - 78);
  ctx.stroke();
  if (lit > 0.02) drawFlame(ctx, c, x, yBase - 76, 0.55 + 0.75 * lit, t);
}

/** A retort stand: heavy foot at the bench, rod up, a clamp arm holding the spoon. */
export function drawStand(ctx, c, x, yBase, yTop, armY, armX) {
  const steel = mix(c.label, c.labelMuted, 0.45);
  rr(ctx, x - 40, yBase - 8, 80, 12, 6);
  ctx.fillStyle = darken(steel, 0.45);
  ctx.fill();
  rr(ctx, x - 40, yBase - 12, 80, 12, 6);
  ctx.fillStyle = steel;
  ctx.fill();
  ctx.strokeStyle = darken(steel, 0.35);
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, yBase - 12);
  ctx.lineTo(x, yTop);
  ctx.stroke();
  ctx.strokeStyle = lighten(steel, 0.25);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 1.5, yBase - 14);
  ctx.lineTo(x - 1.5, yTop + 4);
  ctx.stroke();
  // clamp arm reaching left to the spoon handle
  ctx.strokeStyle = darken(steel, 0.3);
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x - 2, armY);
  ctx.lineTo(armX, armY + 10);
  ctx.stroke();
  rr(ctx, x - 9, armY - 10, 18, 20, 5);
  ctx.fillStyle = darken(steel, 0.25);
  ctx.fill();
}

/**
 * A spoon: bowl at (x, y), handle up-right to (hx, hy). k = how much is left on
 * it, key = which sample.
 */
export function drawSpoon(ctx, c, x, y, hx, hy, key, k, t) {
  const steel = mix(c.label, c.labelMuted, 0.4);
  const ux = hx - x, uy = hy - y;
  const L = Math.hypot(ux, uy);
  const uxn = ux / L, uyn = uy / L;
  const bx = x + uxn * 44, by = y + uyn * 44;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(steel, 0.4);
  ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.moveTo(bx, by + 4);
  ctx.lineTo(hx, hy + 4);
  ctx.stroke();
  ctx.strokeStyle = steel;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  // bowl: cushion then face
  ellipse(ctx, x, y + 5, 62, 40);
  ctx.fillStyle = darken(steel, 0.45);
  ctx.fill();
  ellipse(ctx, x, y, 62, 40);
  ctx.fillStyle = steel;
  ctx.fill();
  ellipse(ctx, x - 18, y - 12, 22, 10, -0.35);
  ctx.fillStyle = lighten(steel, 0.5);
  ctx.fill();
  ctx.restore();
  if (k > 0.02) drawSampleLoad(ctx, c, key, x, y + 2, k, t);
}

function heapRnd(key) {
  let h = 7;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return mulberry32(h);
}

/** A heap of grains (sand, rust) filling the spoon bowl, scaled by k. */
function drawGrains(ctx, c, key, x, y, k, t) {
  const base = key === 'rust' ? mix(c.s8, c.waste, 0.55) : mix(c.wood, c.label, 0.32);
  const rnd = heapRnd(key);
  const w = 50 * k, h = 30 * k;   // k already carries any scale
  for (let i = 0; i < 40; i++) {
    const u = rnd();
    const px = x - w + 2 * w * u;
    const top = y - 4 * h * u * (1 - u);
    const py = top + (y - top + 4) * rnd() * 0.92;
    const r = (key === 'rust' ? 1.9 : 2.6) + rnd() * 2.2;
    ctx.beginPath();
    ctx.arc(px, py + 2, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(base, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = base;
    ctx.fill();
    if (i % 4 === 0) {
      ctx.beginPath();
      ctx.arc(px - r * 0.3, py - r * 0.3, r * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = lighten(base, 0.55);
      ctx.fill();
    }
  }
}

/** What is on the spoon. k = how much is left. */
export function drawSampleLoad(ctx, c, key, x, y, k, t, sc = 1) {
  const s = SPOONS[key];
  if (s.kind === 'mol') {
    const m = MOLECULES[key];
    drawMolecule(ctx, c, m, x, y - 4 * sc, m.bonds.map((b) => stronger(m, b)), t, { scale: 0.4 * sc * (0.35 + 0.65 * k) });
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.35 + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(x + (i - 1) * 26, y - 40 - u * 22, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.labelMuted, 0.5 * Math.sin(u * Math.PI));
      ctx.fill();
    }
  } else if (s.kind === 'water') {
    ellipse(ctx, x, y + 4, 44 * k, 13 * k);
    ctx.fillStyle = darken(c.water, 0.3);
    ctx.fill();
    ellipse(ctx, x, y + 1, 44 * k, 13 * k);
    ctx.fillStyle = c.water;
    ctx.fill();
    drawMolecule(ctx, c, MOLECULES.water, x, y - 16 * sc, [-1, -1], t, { scale: 0.3 * sc * (0.35 + 0.65 * k) });
  } else if (s.kind === 'sand' || s.kind === 'rust') {
    drawGrains(ctx, c, key, x, y, k * sc, t);
  } else {
    const cream = mix(c.label, c.wood, 0.45);
    const r = 34 * sc * (0.4 + 0.6 * k);
    blob(ctx, x, y + 2 * sc + 6 * sc * (1 - k), r, r * 0.62, 7, 0.1, t * 1.4);
    ctx.fillStyle = darken(cream, 0.32);
    ctx.fill();
    blob(ctx, x, y - 2 * sc + 6 * sc * (1 - k), r, r * 0.62, 7, 0.1, t * 1.4);
    ctx.fillStyle = cream;
    ctx.fill();
    ellipse(ctx, x - r * 0.3, y - r * 0.3, r * 0.28, r * 0.13, -0.4);
    ctx.fillStyle = lighten(cream, 0.5);
    ctx.fill();
  }
}

/** A heap of cold ash: what every one of these spoons has already become. */
export function drawAshHeap(ctx, c, x, y, k, t) {
  const ash = mix(c.waste, c.label, 0.42);
  const rnd = mulberry32(4242);
  const w = 46 * k, h = 26 * k;
  for (let i = 0; i < 26; i++) {
    const u = rnd();
    const px = x - w + 2 * w * u;
    const top = y - 3.6 * h * u * (1 - u);
    const py = top + (y - top + 3) * rnd() * 0.92;
    const r = 2.4 + rnd() * 2.6;
    ctx.beginPath();
    ctx.arc(px, py + 2, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(ash, 0.45);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = ash;
    ctx.fill();
    if (i % 5 === 0) {
      ctx.beginPath();
      ctx.arc(px - r * 0.3, py - r * 0.3, r * 0.38, 0, Math.PI * 2);
      ctx.fillStyle = lighten(ash, 0.5);
      ctx.fill();
    }
  }
}

// -- The III.3 scoreboard, as a ladder --------------------------------------------------

/**
 * The scoreboard card. o: { title, atom, value, top, pop, cap }
 * value is a held number (never redrawn live), so the readout never flickers.
 * cap: false drops the bar over the top rung, for an atom whose ceiling is only
 * where it nearly always stops (iron at +3): there is a higher score, just not
 * one that air can reach.
 */
export function drawScoreBoard(ctx, c, x, y, w, h, o) {
  drawCard(ctx, c, x, y, w, h);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 15);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.title, x + 14, y + 22);

  const rail = x + 78;
  const y0 = y + 52, y1 = y + h - 30;
  // the pole
  ctx.beginPath();
  ctx.moveTo(rail, y0);
  ctx.lineTo(rail, y1);
  ctx.strokeStyle = mix(c.bgSurface, c.stroke, 0.7);
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.stroke();
  // a cap over the atom's own top rung: there is nothing above it
  if (o.cap !== false) {
    const yTop = ladderY(Math.max(LADDER.lo, Math.min(LADDER.hi, o.top)), y0, y1) - 16;
    ctx.beginPath();
    ctx.moveTo(rail - 11, yTop);
    ctx.lineTo(rail + 11, yTop);
    ctx.strokeStyle = c.s6;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  // ticks
  for (let v = LADDER.hi; v >= LADDER.lo; v -= 2) {
    const yy = ladderY(v, y0, y1);
    const on = v === o.top;
    ctx.beginPath();
    ctx.moveTo(rail - 8, yy);
    ctx.lineTo(rail + 8, yy);
    ctx.strokeStyle = on ? c.s6 : c.stroke;
    ctx.lineWidth = on ? 4 : 3;
    ctx.stroke();
    ctx.fillStyle = on ? c.s6 : c.labelMuted;
    ctx.font = font(c, on ? 800 : 700, 14);
    ctx.textAlign = 'right';
    ctx.fillText(v > 0 ? `+${v}` : v < 0 ? `${MINUS}${-v}` : '0', rail - 15, yy);
  }
  // the marker: the atom itself, with a face that says how it is doing
  const ym = ladderY(Math.max(LADDER.lo, Math.min(LADDER.hi, o.value)), y0, y1);
  const spent = o.value >= o.top;
  const col = spent ? c.s6 : o.value < 0 ? c.s1 : c.warning;
  const ink = darken(col, 0.72);
  ctx.beginPath();
  ctx.arc(rail, ym + 2, 12, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(rail, ym, 12, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, rail - 4, ym - 5, 4.5, 2.8, -0.5);
  ctx.fillStyle = lighten(col, 0.65);
  ctx.fill();
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(rail + s * 4, ym - 1, 2, 0, Math.PI * 2);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  if (spent) ctx.arc(rail, ym + 7, 3.5, Math.PI * 1.15, Math.PI * 1.85);
  else if (o.value < 0) ctx.arc(rail, ym + 4, 3.5, Math.PI * 1.1, Math.PI * 1.9);
  else ctx.arc(rail, ym + 3, 3.5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  pill(ctx, c, scoreLabel(o.atom, o.text ?? o.value), rail + 20, ym, {
    bg: o.held && (o.text ?? o.value) !== o.value ? c.warning : col, size: 15, align: 'left', scale: o.pop ?? 1,
  });
  return { rail, y0, y1 };
}

/**
 * A specimen tile for the Hill: the thing itself on top, its score under it.
 * o: { key, score, t, h }
 */
export function drawSpecimen(ctx, c, x, y, w, h, o) {
  drawCard(ctx, c, x, y, w, h);
  const cx = x + w / 2, cy = y + 22;
  if (o.key === 'methane') drawMolecule(ctx, c, MOLECULES.methane, cx, cy, [-1, -1, -1, -1], o.t, { scale: 0.13 });
  else if (o.key === 'sugar') drawSugarRing(ctx, c, cx, cy, 0.4, o.t);
  else drawSampleLoad(ctx, c, o.key, cx, cy, 0.8, o.t, 0.5);
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.score, cx, y + h - 13);
}

// -- The running record ------------------------------------------------------------------

/** The "your runs" card: one row per spoon, its atom's score, and what happened. */
export function drawRunCard(ctx, c, x, y, w, log, cur, title = 'your runs') {
  const rowH = 27;
  const h = 34 + SPOON_ORDER.length * rowH + 8;
  drawCard(ctx, c, x, y, w, h);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 15);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, x + 14, y + 20);
  const n = SPOON_ORDER.filter((k) => log[k]).length;
  pill(ctx, c, `${n} of ${SPOON_ORDER.length}`, x + w - 14, y + 20, {
    bg: n === SPOON_ORDER.length ? c.good : c.labelMuted, size: 14, align: 'right',
  });
  SPOON_ORDER.forEach((k, i) => {
    const s = SPOONS[k];
    const ry = y + 40 + i * rowH;
    const on = k === cur;
    if (on) {
      rr(ctx, x + 8, ry - 9, w - 16, rowH - 2, 6);
      ctx.fillStyle = mix(c.bgSurface, c.accent, 0.22);
      ctx.fill();
    }
    ctx.fillStyle = on ? c.label : c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.fillText(s.formula, x + 14, ry);
    ctx.font = font(c, 700, 14);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(scoreLabel(s.read, s.score), x + 96, ry);
    const r = log[k];
    if (!r) {
      ctx.textAlign = 'right';
      ctx.fillText(MINUS, x + w - 18, ry);
      ctx.textAlign = 'left';
    } else if (r.fake) {
      pill(ctx, c, 'flame only', x + w - 12, ry, { bg: c.bad, size: 14, align: 'right' });
    } else if (r.ok) {
      pill(ctx, c, `${s.kj} kJ/g`, x + w - 12, ry, { bg: c.good, size: 14, align: 'right' });
    } else {
      pill(ctx, c, 'no heat', x + w - 12, ry, { bg: c.bad, size: 14, align: 'right' });
    }
  });
  return h;
}

// -- The "push it back up" panel -----------------------------------------------------------

/**
 * A sugar ring, drawn the way glucose's ring actually closes: five carbons and
 * one oxygen as six members of the ring. (A hexagon of six carbons with an
 * oxygen hung outside it is inositol, not a sugar, so the oxygen takes a corner.)
 */
export function drawSugarRing(ctx, c, x, y, s, t) {
  const carb = mix(c.wood, c.label, 0.28);
  const oxy = mix(c.s6, c.label, 0.2);
  const OXY = 1;          // the ring oxygen sits at this corner
  const R = 32 * s;
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i / 6) * Math.PI * 2;
    pts.push([x + Math.cos(a) * R, y + Math.sin(a) * R]);
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const A = pts[i], B = pts[(i + 1) % 6];
    ctx.strokeStyle = darken(c.wood, 0.25);
    ctx.lineWidth = 7 * s;
    ctx.beginPath();
    ctx.moveTo(A[0], A[1]);
    ctx.lineTo(B[0], B[1]);
    ctx.stroke();
  }
  pts.forEach(([px, py], i) => {
    const r = 15 * s;
    const col = i === OXY ? oxy : carb;
    ctx.beginPath();
    ctx.arc(px, py + 3, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px - r * 0.3, py - r * 0.35, r * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
  });
  return pts;
}

/** Two joined oxygens drifting up: what the panel releases. */
export function drawO2(ctx, c, x, y, s, t, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  const w = mix(c.s6, c.label, 0.2);
  for (const sgn of [-1, 1]) {
    const bob = Math.sin(t * 2.2 + sgn) * 3;
    ctx.beginPath();
    ctx.arc(x + sgn * 15 * s, y + bob + 2, 12 * s, 0, Math.PI * 2);
    ctx.fillStyle = darken(w, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + sgn * 15 * s, y + bob, 12 * s, 0, Math.PI * 2);
    ctx.fillStyle = w;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + sgn * 15 * s - 3, y + bob - 3.5, 4 * s, 0, Math.PI * 2);
    ctx.fillStyle = lighten(w, 0.5);
    ctx.fill();
  }
  ctx.strokeStyle = darken(c.wood, 0.25);
  ctx.lineWidth = 6 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 6 * s, y);
  ctx.lineTo(x + 6 * s, y);
  ctx.stroke();
  ctx.restore();
}

/**
 * The push-back panel. k = 0..1 progress of the run.
 * Carbon dioxide and water go in on the left, a plain arrow labelled energy in
 * in the middle, a sugar and released oxygen on the right.
 */
export function drawPushPanel(ctx, c, box, k, t, o = {}) {
  const { x, y, w, h } = box;
  drawCard(ctx, c, x, y, w, h);
  const cy = y + h * 0.52;
  const inX = x + 92, outX = x + w - 116;
  // in: carbon dioxide and water, easing in from the left
  const kIn = outBack(clamp01(k * 2.2));
  const slide = (1 - kIn) * -26;
  drawMolecule(ctx, c, MOLECULES.co2, inX + slide, cy - 36, [1, 1], t, { scale: 0.26 });
  pill(ctx, c, 'CO2', inX + slide, cy - 80, { bg: c.s5, size: 14 });
  drawMolecule(ctx, c, MOLECULES.water, inX + slide, cy + 28, [-1, -1], t, { scale: 0.24 });
  pill(ctx, c, 'H2O', inX + slide, cy + 70, { bg: c.s7, size: 14 });
  // out: a sugar with its carbons at zero, plus released oxygen
  const kOut = outBack(clamp01((k - 0.35) * 1.8));
  if (kOut > 0.02) {
    drawSugarRing(ctx, c, outX, cy - 34, kOut, t);
    pill(ctx, c, 'sugar C6H12O6', outX, cy - 100, { bg: c.good, size: 14, scale: kOut });
    pill(ctx, c, 'C 0', outX - 18, cy + 58, { bg: c.accent, size: 15, scale: kOut });
    const rise = clamp01((k - 0.55) * 1.6);
    drawO2(ctx, c, outX + 80, cy + 10 - rise * 16, kOut, t, rise);
    if (rise > 0.4) pill(ctx, c, 'O2 out', outX + 88, cy + 56, { bg: c.s6, size: 14 });
  } else {
    // an empty socket waiting for something: the panel reads as a machine, not a gap
    ctx.save();
    ctx.globalAlpha *= 0.4;
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(outX, cy - 34, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    pill(ctx, c, 'what forms?', outX, cy - 34, { bg: c.labelMuted, size: 15 });
  }
  // the plain arrow: energy in, no mechanism drawn (that is the Lens's promise)
  const ax0 = x + 176, ax1 = x + w - 186;
  const kArrow = clamp01(k * 1.6);
  ctx.save();
  ctx.globalAlpha *= 0.4 + 0.6 * kArrow;
  if (k <= 0.02) ctx.setLineDash([8, 8]);
  arrow(ctx, ax0, cy - 26, ax0 + (ax1 - ax0) * (k <= 0.02 ? 1 : kArrow), cy - 26, c.warning, 9);
  ctx.restore();
  pill(ctx, c, 'energy in', (ax0 + ax1) / 2, cy - 66, { bg: c.warning, size: 15, scale: 0.9 + 0.1 * Math.sin(t * 4) });
  if (o.title) {
    pill(ctx, c, o.title, x + w / 2, y + 26, { bg: c.accent, size: 15 });
  }
}

/** The score strip under the panel: where the carbon sat, and where it sits now. */
export function drawScoreStrip(ctx, c, x, y, w, from, to, k, t) {
  drawCard(ctx, c, x, y, w, 76);
  const cy = y + 52;
  pill(ctx, c, scoreLabel('C', from), x + 78, cy, { bg: c.s6, size: 15 });
  const kk = outBack(clamp01(k));
  arrow(ctx, x + 128, cy, x + 128 + (w - 256) * kk, cy, c.warning, 7);
  pill(ctx, c, k > 0.02 ? scoreLabel('C', to) : '?', x + w - 78, cy, {
    bg: k > 0.02 ? c.good : c.labelMuted, size: 15,
  });
  pill(ctx, c, 'the carbons', x + w / 2, y + 24, { bg: c.labelMuted, size: 14 });
}

// -- The valley-floor Hill (for the push-back explain scene) --------------------------------

/**
 * The Hill with a flat valley floor on the left and a high shelf on the right.
 * Returns y(x) for putting a marble on it.
 */
export function drawValleyHill(ctx, c, x0, x1, yBase, rise, o = {}) {
  const xa = x0 + (x1 - x0) * 0.32;
  const y = (x) => {
    if (x <= xa) return yBase;
    const u = clamp01((x - xa) / ((x1 - x0) * 0.4));
    return yBase - rise * (0.5 - 0.5 * Math.cos(Math.PI * u));
  };
  ctx.beginPath();
  ctx.moveTo(x0, y(x0));
  for (let x = x0; x <= x1; x += 4) ctx.lineTo(x, y(x));
  ctx.lineTo(x1, o.bottom ?? H);
  ctx.lineTo(x0, o.bottom ?? H);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, o.col ?? c.s3, 0.3);
  ctx.fill();
  // contour lines inside the hill, the way the other Hill scenes draw theirs
  for (let i = 1; i <= 3; i++) {
    const d = 16 + i * 17;
    ctx.beginPath();
    ctx.moveTo(x0, y(x0) + d);
    for (let x = x0; x <= x1; x += 4) ctx.lineTo(x, y(x) + d);
    ctx.strokeStyle = mix(c.bgSurface, o.col ?? c.s3, 0.45 - i * 0.1);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x0, y(x0));
  for (let x = x0; x <= x1; x += 4) ctx.lineTo(x, y(x));
  ctx.strokeStyle = o.col ?? c.s3;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  return y;
}

// -- The model -----------------------------------------------------------------------------

export const IGNITE_S = 0.45, BURN_S = 2.2, REFUSE_S = 1.4, PUSH_S = 3.0;

/**
 * One Burn-O-Meter. step(d) returns the name of the phase that just ended
 * ('burn' | 'refuse' | 'push') so the scene can log it and celebrate once.
 * Every field settles when the phase ends, so the loop can park.
 */
export class BurnOMeter {
  constructor() { this.reset('co2'); }

  reset(key = 'co2') {
    this.key = key;
    this.phase = 'idle';
    this.pt = 0;
    this.lit = 0;
    this.mark = SPOONS[key].score;
    this.shown = SPOONS[key].score;
    this.load = 1;
    this.heat = 0;
    this.pushK = 0;
    this.world = 'real';
    this.log = {};
    this.res = null;
  }

  get busy() { return this.phase !== 'idle'; }
  get read() { return SPOONS[this.key]; }
  get atTop() { return this.shown >= this.read.top; }
  get tried() { return SPOON_ORDER.filter((k) => this.log[k]); }
  get allTried() { return this.tried.length === SPOON_ORDER.length; }

  /** Stop a run where it stands (a beat change can land in the middle of one). */
  halt() {
    this.phase = 'idle';
    this.pt = 0;
    this.lit = 0;
  }

  pick(key) {
    if (!SPOONS[key] || key === this.key) return;
    this.key = key;
    this.mark = SPOONS[key].score;
    this.shown = this.mark;
    this.load = 1;
    this.heat = 0;
    this.res = null;
  }

  /** The learner asks the burner to light whatever is on the spoon. */
  tryBurn() {
    if (this.busy) return false;
    this.res = null;
    this.pt = 0;
    this.phase = (this.read.fuel || this.world === 'kabir') ? 'ignite' : 'refuse';
    return true;
  }

  /** Feed energy into carbon dioxide and water together. */
  push() {
    if (this.busy) return false;
    this.res = null;
    this.pt = 0;
    this.phase = 'push';
    return true;
  }

  step(d) {
    if (this.phase === 'idle') return null;
    this.pt += d;
    const s = this.read;
    const real = s.fuel;
    if (this.phase === 'ignite') {
      this.lit = 0.6 * outBack(clamp01(this.pt / IGNITE_S));
      this.load = 1;
      if (this.pt >= IGNITE_S) { this.phase = 'burn'; this.pt = 0; }
    } else if (this.phase === 'burn') {
      const u = clamp01(this.pt / BURN_S);
      this.lit = 0.6 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.1));
      this.load = Math.max(0, 1 - u);
      const k = outBack(clamp01((this.pt - 0.2) / (BURN_S * 0.62)));
      this.mark = real ? s.score + (LADDER.hi - s.score) * k : s.score;
      this.heat = real ? k : 0;
      if (u >= 1) {
        this.mark = real ? LADDER.hi : s.score;
        this.shown = this.mark;
        this.load = 0;
        this.log[this.key] = real ? { ok: true, kj: s.kj } : { ok: false, kj: 0, fake: true };
        this.res = real ? 'burn' : 'refuse';
        this.phase = 'idle';
        this.lit = 0.32;
        return this.res;
      }
    } else if (this.phase === 'refuse') {
      const u = clamp01(this.pt / REFUSE_S);
      this.lit = u < 0.35 ? 0.95 * outBack(u / 0.35) : Math.max(0, 0.95 * (1 - (u - 0.35) / 0.4));
      this.load = 1;
      if (u >= 1) {
        this.lit = 0;
        this.log[this.key] = { ok: false, kj: 0 };
        this.res = 'refuse';
        this.phase = 'idle';
        return 'refuse';
      }
    } else if (this.phase === 'push') {
      const u = clamp01(this.pt / PUSH_S);
      this.pushK = u;
      const k = outBack(clamp01((u - 0.12) / 0.55));
      this.mark = LADDER.hi + (0 - LADDER.hi) * k;
      if (u >= 1) {
        this.mark = 0;
        this.shown = 0;
        this.res = 'push';
        this.phase = 'idle';
        return 'push';
      }
    }
    return null;
  }
}

/** Sparkles drifting up off a hot burner, for the frame a burn leaves behind. */
export function drawHeatLines(ctx, c, x, y, k, t) {
  if (k <= 0.02) return;
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.9 + i / 4) % 1;
    const yy = y - u * 90;
    ctx.save();
    ctx.globalAlpha = 0.7 * k * Math.sin(u * Math.PI);
    ctx.strokeStyle = c.flame;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const bx = x + (i - 1.5) * 13;
    ctx.beginPath();
    ctx.moveTo(bx, yy);
    ctx.quadraticCurveTo(bx + 6, yy - 6, bx, yy - 12);
    ctx.stroke();
    ctx.restore();
  }
  if (k > 0.5) sparkle(ctx, x + 34, y - 40, 5 + 2 * Math.sin(t * 7), alpha(c.warning, 0.8));
}

/** A glass thermometer on a small stand: does any heat reach the water? */
export function drawThermometer(ctx, c, x, y, k, col) {
  const glass = mix(c.glass, c.bgSurface, 0.35);
  rr(ctx, x - 26, y - 12, 52, 12, 5);
  ctx.fillStyle = darken(glass, 0.45);
  ctx.fill();
  rr(ctx, x - 26, y - 15, 52, 12, 5);
  ctx.fillStyle = mix(glass, c.stroke, 0.4);
  ctx.fill();
  rr(ctx, x - 8, y - 52, 16, 44, 8);
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 3;
  ctx.stroke();
  const hh = 5 + 26 * Math.max(0, Math.min(1, k));
  if (k > 0.01) {
    rr(ctx, x - 4, y - 12 - hh, 8, hh, 4);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y - 4, 12, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 7, 12, 0, Math.PI * 2);
  ctx.fillStyle = k > 0.01 ? col : mix(glass, c.labelMuted, 0.4);
  ctx.fill();
  for (let i = 1; i <= 3; i++) {
    const ty = y - 14 - i * 9;
    ctx.beginPath();
    ctx.moveTo(x + 5, ty);
    ctx.lineTo(x + 10, ty);
    ctx.strokeStyle = mix(c.bgSurface, c.stroke, 0.6);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** The moong seed with its first two leaves, for the beat where it pushes. */
export function drawSprout(ctx, c, x, yBase, s, t) {
  const green = mix(c.s3, c.mold, 0.3);
  const sway = Math.sin(t * 1.3) * 3 * s;
  ctx.save();
  ctx.translate(x, yBase);
  ctx.scale(s, s);
  ctx.strokeStyle = darken(green, 0.3);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(6, -30, sway, -58);
  ctx.stroke();
  for (const sd of [-1, 1]) {
    ctx.save();
    ctx.translate(sway * 0.8, -46 + (sd < 0 ? 7 : -3));
    ctx.rotate(sd * 0.5 + 0.08);
    ellipse(ctx, sd * 18, 2, 19, 10);
    ctx.fillStyle = darken(green, 0.3);
    ctx.fill();
    ellipse(ctx, sd * 18, -2, 19, 10);
    ctx.fillStyle = green;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sd * 5, -2);
    ctx.lineTo(sd * 31, -2);
    ctx.strokeStyle = darken(green, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  ellipse(ctx, -2, -2, 11, 8, 0.3);
  ctx.fillStyle = darken(c.wood, 0.3);
  ctx.fill();
  ellipse(ctx, -2, -5, 11, 8, 0.3);
  ctx.fillStyle = c.wood;
  ctx.fill();
  ctx.restore();
}

/**
 * The Hill runner. up() is the push (something has to supply the energy); down()
 * is the fall, which goes by itself. step(d) returns the phase that just ended.
 */
export class HillRun {
  constructor() { this.reset(); }

  reset() { this.u = 0; this.phase = 'idle'; this.pt = 0; this.res = null; this.heat = 0; }

  get busy() { return this.phase !== 'idle'; }

  halt() { this.phase = 'idle'; this.pt = 0; this.heat = 0; this.res = null; }

  up(dur = 2.6) {
    if (this.busy) return false;
    this.phase = 'up'; this.pt = 0; this.dur = dur; this.res = null; this.heat = 0;
    return true;
  }

  down(dur = 2.0) {
    if (this.busy) return false;
    this.phase = 'down'; this.pt = 0; this.dur = dur; this.res = null;
    return true;
  }

  step(d) {
    if (this.phase === 'idle') return null;
    this.pt += d;
    const k = clamp01(this.pt / this.dur);
    const e = k * k * (3 - 2 * k);
    if (this.phase === 'up') this.u = e;
    else { this.u = 1 - e; this.heat = e; }
    if (k >= 1) {
      this.u = this.phase === 'up' ? 1 : 0;
      this.res = this.phase;
      this.phase = 'idle';
      this.pt = 0;
      return this.res;
    }
    return null;
  }
}

/** A cross mark, for a refusal. */
export function drawCross(ctx, c, x, y, r, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x - s * r, y - r);
    ctx.lineTo(x + s * r, y + r);
    ctx.stroke();
  }
  ctx.restore();
}

/** A tick mark, for a burn that really happened. */
export function drawTick(ctx, c, x, y, r, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x - r * 0.2, y + r * 0.75);
  ctx.lineTo(x + r, y - r * 0.8);
  ctx.stroke();
  ctx.restore();
}
