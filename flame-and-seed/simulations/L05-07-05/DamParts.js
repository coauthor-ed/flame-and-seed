/**
 * DamParts - the drawing half of the DamTurbine sabotage family: a mitochondrion
 * in flat cross-section, the inner wall as a dam, the gap as the reservoir
 * above it, the matrix below, the chain's pullers pumping ions up into the gap,
 * and the turbine spanning the wall with its rotor in the gap and its head in
 * the matrix. Plus the three marks that break it: a plug in the last puller's
 * pocket, holes through the dam, and a wedge in the turbine.
 *
 * No scene class lives here. Every colour is a theme token or a mix of one.
 */
import { rr, ellipse, pill, drawShelf, mix, lighten, darken, mulberry32 } from '../shared/StoryKit.js';
import { rigGeo, bead, SAB } from './DamTurbineKit.js';

const TAU = Math.PI * 2;

/** The whole mitochondrion, drawn to fit `box`. `rig` is a SabotageRig. */
export function drawMito(ctx, c, box, rig, o = {}) {
  const g = rigGeo(box, o.blocks ?? 4);
  const t = o.t ?? 0;
  const big = g.big;
  // The Lens card and the what-if's setup put their own text over this part of
  // the picture, so a beat can switch the part tags off.
  const tag = o.tag !== false;

  // -- the compartment, and its three spaces ---------------------------------
  cellShell(ctx, c, g);
  ctx.beginPath();
  ctx.rect(g.x0 + 2, g.yGap, g.w - 4, g.yDam - g.yGap);
  ctx.fillStyle = mix(c.bgDeep, c.s1, 0.07);
  ctx.fill();
  membrane(ctx, c, g.x0 + 2, g.x1 - 2, g.yOuter, g.yGap, c.s7);
  membrane(ctx, c, g.x0 + 2, g.x1 - 2, g.yDam, g.yDamBot, c.s4);
  ctx.beginPath();
  ctx.rect(g.x0 + 2, g.yDamBot, g.w - 4, g.yBot - g.yDamBot);
  ctx.fillStyle = mix(c.bgDeep, c.s2, 0.1);
  ctx.fill();
  // a little machinery drifting in the matrix, so it is not an empty band
  const mr = mulberry32(9);
  for (let i = 0; i < 16; i++) {
    const px = g.x0 + 16 + mr() * (g.w - 32);
    const py = g.yDamBot + 12 + mr() * (g.yBot - g.yDamBot - 22);
    bead(ctx, c, px, py + Math.sin(t * 0.8 + i) * 2, 2.6 + mr() * 1.8, mix(c.s2, c.bgSurface, 0.45), { alpha: 0.8 });
  }
  // bright inner faces, so the three spaces read as three
  face(ctx, g.x0 + 5, g.x1 - 5, g.yDam - 3, lighten(c.s4, 0.45));
  face(ctx, g.x0 + 5, g.x1 - 5, g.yDamBot + 3, lighten(c.s4, 0.45));

  // -- the reservoir: how full the dam is ------------------------------------
  drawWater(ctx, c, g, rig, t);

  // -- the chain and what carries it -----------------------------------------
  drawChain(ctx, c, g, rig, t, tag);
  drawCarriers(ctx, c, g, rig, t);
  drawElectrons(ctx, c, g, rig, t, tag);
  drawOxygen(ctx, c, g, rig, t, tag);

  // -- the turbine and what it makes -----------------------------------------
  drawTurbine(ctx, c, g, rig, t, tag);
  if (big) drawCoins(ctx, c, g, rig, t, tag);
  if (big) drawThermo(ctx, c, g, rig, t, tag);
  else { miniCoins(ctx, c, g, rig, t); miniThermo(ctx, c, g, rig); }
  if (rig.leaking) drawLeakHeat(ctx, c, g, rig, t, tag);
  if (rig.leaking) drawLeakIons(ctx, c, g, rig, t);

  // -- the three marks --------------------------------------------------------
  if (rig.plugged) drawPlug(ctx, c, g, rig, t, tag);
  if (rig.leaking) drawHoles(ctx, c, g, rig, t, tag);
  if (rig.jammed) drawWedge(ctx, c, g, rig, t, tag);

  // -- the level gauge, and the part tags -------------------------------------
  if (big) {
    drawShelf(ctx, c, g.x0 + 10, g.x1 - 10, g.yShelf);
    drawGauge(ctx, c, g, rig, t);
  }
  if (tag) pill(ctx, c, 'the dam', g.x0 + 16, g.yDamBot + 56, { bg: c.s4, size: 14, align: 'left' });
  return g;
}

// -- the shell and the membranes ----------------------------------------------------

/** A rounded compartment around the whole apparatus, so the scene is a cell in
 *  cross-section and not bands on a void. */
function cellShell(ctx, c, g) {
  rr(ctx, g.x0, g.yOuter - 6, g.w, g.yBot - g.yOuter + 10, 16);
  ctx.fillStyle = darken(c.bgSurface, 0.45);
  ctx.fill();
  rr(ctx, g.x0, g.yOuter - 8, g.w, g.yBot - g.yOuter + 10, 16);
  ctx.fillStyle = mix(c.bgSurface, c.s7, 0.07);
  ctx.fill();
  ctx.strokeStyle = mix(c.bgSurface, c.stroke, 0.7);
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** A membrane band with a cushion under it, a highlight on its top face, and a
 *  row of lipid heads down each face, so it reads as a wall and not a bar. */
function membrane(ctx, c, x0, x1, y0, y1, col) {
  const h = y1 - y0;
  const r = Math.min(9, h / 2);
  rr(ctx, x0, y0 + 4, x1 - x0, h, r);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  rr(ctx, x0, y0, x1 - x0, h, r);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0 + r, y0 + 2.5);
  ctx.lineTo(x1 - r, y0 + 2.5);
  ctx.strokeStyle = lighten(col, 0.45);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (let row = 0; row < 2; row++) {
    const cy = y0 + h * (0.28 + row * 0.44);
    for (let x = x0 + 13; x < x1 - 10; x += 15) {
      ctx.beginPath();
      ctx.arc(x, cy, 3.2, 0, TAU);
      ctx.fillStyle = mix(col, c.bgDeep, row ? 0.28 : 0.06);
      ctx.fill();
    }
  }
}

/** A bright line along one face of a membrane. */
function face(ctx, x0, x1, y, col) {
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// -- the reservoir -------------------------------------------------------------------

/** The water in the gap: a level whose height is the dam's level, with ions in
 *  it and a surface that moves a little. */
function drawWater(ctx, c, g, rig, t) {
  const top = g.yGap + 2;
  const bot = g.yDam - 2;
  const k = Math.max(0, Math.min(1, rig.ions));
  const h = (bot - top) * k;
  if (h <= 2) return;
  const y = bot - h;
  ctx.save();
  ctx.beginPath();
  ctx.rect(g.x0 + 3, y, g.w - 6, h + 2);
  ctx.clip();
  ctx.fillStyle = mix(c.bgSurface, c.s1, 0.62);
  ctx.fillRect(g.x0 + 3, y, g.w - 6, h + 4);
  ctx.restore();
  ctx.beginPath();
  for (let i = 0; i <= 28; i++) {
    const u = i / 28;
    const x = g.x0 + 3 + u * (g.w - 6);
    const yy = y + Math.sin(u * 8 + t * 2) * 1.8;
    if (i === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
  }
  ctx.lineWidth = 4;
  ctx.strokeStyle = lighten(c.s1, 0.5);
  ctx.lineCap = 'round';
  ctx.stroke();
  const rnd = mulberry32(5);
  const n = Math.round(30 * k);
  for (let i = 0; i < n; i++) {
    const px = g.x0 + 20 + rnd() * (g.w - 44);
    const py = y + 12 + rnd() * Math.max(2, h - 18);
    bead(ctx, c, px, py + Math.sin(t * 2 + i) * 1.4, 4, lighten(c.s1, 0.25), { alpha: 0.9 });
  }
}

/** The level gauge down the left of the gap: a track, a marker at the level,
 *  and the dashed line the jam has to reach. */
function drawGauge(ctx, c, g, rig, t) {
  const x = g.x0 + 30;
  const yTop = g.yGap + 10;
  const yBot = g.yDam - 10;
  const h = yBot - yTop;
  rr(ctx, x - 8, yTop - 2, 16, h + 4, 8);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.3);
  ctx.fill();
  const k = Math.max(0, Math.min(1, rig.ions));
  if (k > 0.02) {
    const mh = h * k;
    rr(ctx, x - 5, yBot - mh, 10, mh, 5);
    ctx.fillStyle = lighten(c.s1, 0.4);
    ctx.fill();
  }
  const my = yBot - h * k;
  ctx.beginPath();
  ctx.moveTo(x + 9, my);
  ctx.lineTo(x + 20, my - 7);
  ctx.lineTo(x + 20, my + 7);
  ctx.closePath();
  ctx.fillStyle = rig.brim ? c.warning : c.label;
  ctx.fill();
  ctx.save();
  ctx.setLineDash([5, 5]);
  ctx.lineDashOffset = -t * 5;
  ctx.beginPath();
  ctx.moveTo(x - 14, yTop);
  ctx.lineTo(g.x1 - 10, yTop);
  ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  pill(ctx, c, 'brim', x, yTop - 16, { bg: c.labelMuted, size: 12 });
}

// -- the chain -------------------------------------------------------------------------

/** The pullers in the dam: a body with a channel, a knob in the gap that rocks
 *  as it pumps, and a face on the matrix side. */
function drawChain(ctx, c, g, rig, t, tag = true) {
  const n = g.chain.length;
  const yMid = (g.yDam + g.yDamBot) / 2;
  const h = g.damH * 1.5;                 // they stand proud of the membrane
  const w = g.blockHw * 2.1;
  const working = rig.electrons > 0.03;
  for (let i = 0; i < n; i++) {
    const x = g.chain[i];
    const col = working ? c.s3 : mix(c.s3, c.bgSurface, 0.42);
    const rock = working ? Math.sin(t * 3.4 + i * 1.1) * 0.22 : 0;
    ctx.save();
    ctx.translate(x, yMid);
    rr(ctx, -w / 2, -h / 2 + 4, w, h, 8);
    ctx.fillStyle = darken(col, 0.45);
    ctx.fill();
    rr(ctx, -w / 2, -h / 2, w, h, 8);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, -w * 0.16, -h / 2 - 3, w * 0.32, h + 6, w * 0.16);
    ctx.fillStyle = mix(c.bgDeep, col, 0.28);
    ctx.fill();
    ellipse(ctx, -w * 0.24, -h * 0.3, w * 0.2, h * 0.09, -0.3);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
    // the knob in the gap, rocking as it works
    ctx.save();
    ctx.translate(0, -h / 2 - 2);
    ctx.rotate(rock);
    rr(ctx, -w * 0.34, -8, w * 0.68, 11, 5);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    rr(ctx, -w * 0.34, -10, w * 0.68, 11, 5);
    ctx.fillStyle = lighten(col, 0.12);
    ctx.fill();
    ctx.restore();
    // the ion climbing the channel into the gap
    if (working) {
      const u = ((t * 1.1 + i * 0.33) % 1);
      bead(ctx, c, 0, yMid - h / 2 - 10 - (1 - u) * 20, 3.4, lighten(c.s1, 0.3), { alpha: 0.95 });
    }
    // the face, low on the matrix side
    for (const s of [-1, 1]) {
      ellipse(ctx, s * w * 0.2, h * 0.26, 2.8, 3.2);
      ctx.fillStyle = darken(col, 0.78);
      ctx.fill();
    }
    ctx.beginPath();
    if (working) ctx.arc(0, h * 0.16, w * 0.15, 0.08 * Math.PI, 0.92 * Math.PI);
    else ctx.arc(0, h * 0.42, w * 0.15, 1.12 * Math.PI, 1.88 * Math.PI);
    ctx.strokeStyle = darken(col, 0.72);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }
  if (g.big && tag) {
    const x = (g.chain[n - 2] + g.chain[n - 1]) / 2 - g.blockHw;
    pill(ctx, c, 'last puller', x, g.yDam - g.damH * 0.85, { bg: c.labelMuted, size: 13 });
  }
}

/** Carriers on the matrix side of each puller: they fill with electrons, and a
 *  plugged chain leaves every one of them full. */
function drawCarriers(ctx, c, g, rig, t) {
  const n = g.chain.length;
  const y = g.yDamBot + g.damH * 0.5;
  for (let i = 0; i < n; i++) {
    const x = g.chain[i] - g.blockHw * 1.8;
    const w = g.blockHw * 1.5;
    const col = mix(c.bgSurface, c.s7, 0.6);
    rr(ctx, x - w / 2, y - 3, w, 13, 6);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    rr(ctx, x - w / 2, y - 5, w, 13, 6);
    ctx.fillStyle = col;
    ctx.fill();
    const dots = Math.round(rig.carriers * 2);
    for (let k = 0; k < dots; k++) {
      bead(ctx, c, x - w * 0.18 + k * w * 0.3, y + 1, 3, lighten(c.s1, 0.25));
    }
  }
}

/** Electrons falling along the chain, at the chain's own rate. When the last
 *  puller is plugged they pile against the plug and stop. */
function drawElectrons(ctx, c, g, rig, t, tag = true) {
  const n = g.chain.length;
  const y = g.yDam + g.damH * 0.2;
  const x0 = g.x0 + g.w * 0.06;
  const xEnd = rig.plugged ? g.lastX + g.blockHw * 2.1 : g.o2 - g.w * 0.055;
  const flow = rig.electrons;
  const speed = 0.3 + flow * 1.6;
  const count = 7;
  for (let i = 0; i < count; i++) {
    const u = ((i / count) + t * speed * 0.14) % 1;
    let x = x0 + u * (xEnd - x0);
    if (flow < 0.02) x = g.chain[i % n] + ((i % 3) - 1) * 6;
    else if (rig.plugged) x = Math.min(x, xEnd - (count - 1 - i) * 6);
    bead(ctx, c, x, y, 5, c.s1);
  }
  if (g.big && tag) {
    pill(ctx, c, 'electrons', g.x0 + 116, g.yDamBot + 56, { bg: c.s1, size: 13, align: 'left' });
  }
}

/** Oxygen waiting above the last puller: the beads are what the electrons are
 *  handed to, and they thin out as the cell's supply is spent. */
function drawOxygen(ctx, c, g, rig, t, tag = true) {
  const x = g.o2;
  const y = g.yDam - g.damH * 0.5;
  const show = Math.ceil(rig.o2left * 3);
  for (let i = 0; i < show; i++) {
    const oy = y - i * 15 + Math.sin(t * 1.8 + i) * 1.6;
    bead(ctx, c, x - 8, oy, 6, c.warning);
    bead(ctx, c, x + 8, oy, 6, c.warning);
    ctx.beginPath();
    ctx.moveTo(x - 3, oy);
    ctx.lineTo(x + 3, oy);
    ctx.strokeStyle = lighten(c.warning, 0.4);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  rr(ctx, x - 5, y + 6 - show * 15, 10, 14, 5);
  ctx.fillStyle = mix(c.bgSurface, c.warning, 0.4);
  ctx.fill();
  if (g.big && tag) pill(ctx, c, 'oxygen', x, y - 3 * 15 - 18, { bg: c.warning, size: 13 });
}

// -- the turbine ---------------------------------------------------------------------------

/** ATP synthase: a stalk through the dam, a bladed rotor in the gap that the
 *  passing ions turn, and a head in the matrix that makes the coin. */
function drawTurbine(ctx, c, g, rig, t, tag = true) {
  const x = g.turb;
  const hw = g.turbHw;
  const yDamMid = (g.yDam + g.yDamBot) / 2;
  const spin = rig.atp > 0.05 ? rig.spin : 0;
  const on = !rig.jammed;
  const col = on ? c.s5 : mix(c.s5, c.bgSurface, 0.45);

  rr(ctx, x - hw * 0.42, g.yDam - 8, hw * 0.84, g.damH + 16, hw * 0.4);
  ctx.fillStyle = mix(c.bgDeep, c.s5, 0.22);
  ctx.fill();
  rr(ctx, x - hw * 0.16, g.yDam - 10, hw * 0.32, g.damH + 20, hw * 0.16);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();

  // the rotor in the gap
  const ry = g.yDam - 16;
  ctx.save();
  ctx.translate(x, ry);
  ctx.rotate(spin);
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * TAU) / 6);
    ctx.beginPath();
    ctx.moveTo(0, -hw * 0.16);
    ctx.lineTo(hw * 0.54, -hw * 0.3);
    ctx.lineTo(hw * 0.58, hw * 0.06);
    ctx.lineTo(0, hw * 0.1);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? darken(col, 0.18) : col;
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 4, hw * 0.3, 0, TAU);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, hw * 0.3, 0, TAU);
  ctx.fillStyle = lighten(col, 0.1);
  ctx.fill();
  ctx.restore();

  // the head in the matrix, bending as the rotor turns
  const hy = g.yDamBot + g.damH * 0.85;
  const bend = on ? Math.sin(spin) * 0.16 : 0;
  ctx.save();
  ctx.translate(x, hy);
  ctx.rotate(bend);
  const hw2 = hw * 1.6;
  const hh = g.damH * 1.2;
  rr(ctx, -hw2 / 2, -hh / 2 + 5, hw2, hh, 11);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  rr(ctx, -hw2 / 2, -hh / 2, hw2, hh, 11);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -hw2 * 0.18, -hh * 0.26, hw2 * 0.22, hh * 0.12, -0.3);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  if (rig.atp > 0.05) {
    const u = (t * 0.9) % 1;
    bead(ctx, c, -hw2 * 0.22 + u * hw2 * 0.2, hh * 0.24, 4, c.s7);
    bead(ctx, c, hw2 * 0.22 - u * hw2 * 0.2, hh * 0.24, 4, c.s2);
  }
  for (const s of [-1, 1]) {
    ellipse(ctx, s * hw2 * 0.19, -hh * 0.05, 3.2, 3.6);
    ctx.fillStyle = darken(col, 0.78);
    ctx.fill();
  }
  ctx.beginPath();
  if (rig.atp > 0.05) ctx.arc(0, hh * 0.1, hw2 * 0.13, 0.08 * Math.PI, 0.92 * Math.PI);
  else ctx.arc(0, hh * 0.32, hw2 * 0.13, 1.12 * Math.PI, 1.88 * Math.PI);
  ctx.strokeStyle = darken(col, 0.72);
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();

  if (on && rig.atp > 0.05) {
    for (let i = 0; i < 4; i++) {
      const u = ((i / 4) + t * 0.8) % 1;
      bead(ctx, c, x, g.yDam - 4 + u * (g.damH + 14), 3.6, lighten(c.s1, 0.25));
    }
  }
  if (g.big && tag) pill(ctx, c, 'the turbine', g.x1 - 62, g.yGap + 20, { bg: c.s5, size: 13 });
}

/** The small rigs in the explain scene get a bare coin pile and a bare
 *  thermometer: the numbers live in the table, these are the picture of them. */
function miniCoins(ctx, c, g, rig, t) {
  const x = g.x0 + g.w * 0.30;
  const y = g.yBot - 12;
  const n = Math.max(0, Math.min(4, Math.round(rig.atp)));
  for (let i = 0; i < n; i++) {
    bead(ctx, c, x - 15 + i * 10, y - Math.floor(i / 3) * 8, 5, c.s2);
  }
}

function miniThermo(ctx, c, g, rig) {
  const x = g.x1 - 14;
  const yTop = g.yDam + 6;
  const yBot = g.yBot - 4;
  const h = yBot - yTop;
  rr(ctx, x - 4, yTop, 8, h, 4);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, yBot + 5, 6, 0, TAU);
  ctx.fillStyle = darken(c.s6, 0.35);
  ctx.fill();
  const k = Math.max(0, Math.min(1, rig.heat / 3));
  if (k > 0.02) {
    rr(ctx, x - 2, yBot - h * k, 4, h * k, 2);
    ctx.fillStyle = lighten(c.s6, 0.25);
    ctx.fill();
  }
}

/** The coins, in a tray, so the catch is countable at a glance. */
function drawCoins(ctx, c, g, rig, t, tag = true) {
  const x = g.x0 + 180;
  const y = g.yShelf - 6;
  const n = Math.max(0, Math.min(8, Math.round(rig.atp)));
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 34, 11, 0, 0, TAU);
  ctx.fillStyle = darken(c.s2, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y + 9, 34, 11, 0, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.s2, 0.35);
  ctx.fill();
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 4);
    const col2 = i % 4;
    bead(ctx, c, x - 19 + col2 * 13, y + 2 - row * 9 + Math.sin(t * 2 + i) * 0.7, 7, c.s2);
  }
  if (tag) pill(ctx, c, 'ATP', x - 52, y, { bg: c.s2, size: 13 });
}

/** Heat is a thermometer, as the Lens line says. */
function drawThermo(ctx, c, g, rig, t, tag = true) {
  const x = g.x1 - 30;
  const yTop = g.yDam - 26;
  const yBot = g.yShelf - 14;
  const h = yBot - yTop;
  rr(ctx, x - 10, yTop, 20, h, 10);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.3);
  ctx.fill();
  rr(ctx, x - 6, yTop + 4, 12, h - 8, 6);
  ctx.fillStyle = mix(c.bgDeep, c.s6, 0.16);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, yBot + 13, 15, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, yBot + 11, 11, 0, TAU);
  ctx.fillStyle = c.s6;
  ctx.fill();
  ellipse(ctx, x - 4, yBot + 7, 4, 2.6, -0.4);
  ctx.fillStyle = lighten(c.s6, 0.5);
  ctx.fill();
  const k = Math.max(0, Math.min(1, rig.heat / 3));
  if (k > 0.02) {
    rr(ctx, x - 4, yBot - h * k, 8, h * k + 2, 4);
    ctx.fillStyle = lighten(c.s6, 0.28);
    ctx.fill();
  }
  for (let i = 1; i < 5; i++) {
    const ty = yBot - (h * i) / 5;
    ctx.beginPath();
    ctx.moveTo(x + 11, ty);
    ctx.lineTo(x + (i % 2 ? 17 : 22), ty);
    ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.55);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  if (tag) pill(ctx, c, 'heat', x, yTop - 18, { bg: c.s6, size: 13 });
}

// -- the three marks ---------------------------------------------------------------------

/** The plug: a blocker in the last puller's pocket, so no electron ever gets to
 *  oxygen. */
function drawPlug(ctx, c, g, rig, t, tag = true) {
  const x = g.lastX + g.blockHw * 2.2;
  const y = (g.yDam + g.yDamBot) / 2;
  const w = g.blockHw * 1.5;
  const h = g.damH * 1.3;
  const drop = Math.min(1, rig.markAge / 0.5);
  ctx.save();
  ctx.translate(x, y - (1 - drop) * g.damH * 2.2);
  rr(ctx, -w / 2, -h / 2 + 4, w, h, 6);
  ctx.fillStyle = darken(c.bad, 0.45);
  ctx.fill();
  rr(ctx, -w / 2, -h / 2, w, h, 6);
  ctx.fillStyle = c.bad;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 3, -h / 2 + 3.5);
  ctx.lineTo(w / 2 - 3, -h / 2 + 3.5);
  ctx.strokeStyle = lighten(c.bad, 0.4);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 3 - 3, -4);
    ctx.lineTo(s * 3 + 3, 4);
    ctx.strokeStyle = darken(c.bad, 0.6);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
  if (g.big && tag) pill(ctx, c, 'plugged', x, g.yDamBot + 28, { bg: c.bad, size: 13 });
}

/** Holes through the dam. The ions take the short way back to the matrix and
 *  miss the turbine, and the fall they carried lands as heat. */
function drawHoles(ctx, c, g, rig, t, tag = true) {
  const n = 4;
  const open = Math.min(1, rig.markAge / 0.6);
  for (let i = 0; i < n; i++) {
    const x = g.x0 + g.w * (0.30 + i * 0.105);
    const y = g.yDam + g.damH * 0.6;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 8, 6, 0, 0, TAU);
    ctx.fillStyle = darken(c.bgDeep, 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y, 8 * open, 6 * open, 0, 0, TAU);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    for (let k = 0; k < 2; k++) {
      const u = ((k / 2) + t * 0.9 + i * 0.22) % 1;
      bead(ctx, c, x + Math.sin(u * 5 + i) * 5, y + 7 + u * g.damH * 1.7, 3.6, lighten(c.s1, 0.25), { alpha: 0.95 });
    }
  }
  if (g.big && tag) pill(ctx, c, 'holes', g.x0 + g.w * 0.53, g.yDamBot + 56, { bg: c.flame, size: 13 });
}

/** A wedge jammed into the turbine, so nothing turns and the dam backs up. */
function drawWedge(ctx, c, g, rig, t, tag = true) {
  const x = g.turb;
  const y = (g.yDam + g.yDamBot) / 2;
  const hw = g.turbHw;
  const slide = Math.min(1, rig.markAge / 0.5);
  const w = hw * 1.3;
  const h = g.damH * 1.6;
  ctx.save();
  ctx.translate(x - hw * 0.5, y - (1 - slide) * g.damH * 2.2);
  ctx.rotate(-0.3);
  const tri = (dy) => {
    ctx.beginPath();
    ctx.moveTo(-w / 2, h / 2 + dy);
    ctx.lineTo(w / 2, h / 2 + dy);
    ctx.lineTo(-w / 2, -h / 2 + dy);
    ctx.closePath();
  };
  tri(4);
  ctx.fillStyle = darken(c.warning, 0.45);
  ctx.fill();
  tri(0);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.restore();
  if (g.big && tag) pill(ctx, c, 'jammed', x, g.yDamBot + 56, { bg: c.warning, size: 13 });
}

/** Heat, when the leak turns the whole fall into it: heat rising out of the dam
 *  into the gap, because the ions never reached the turbine. */
function drawLeakHeat(ctx, c, g, rig, t, tag = true) {
  for (let i = 0; i < 5; i++) {
    const x = g.x0 + g.w * (0.32 + i * 0.07);
    for (let k = 0; k < 3; k++) {
      const u = (t * 0.8 + i * 0.2 + k * 0.33) % 1;
      const by = g.yDam + g.damH * 0.2 - u * g.damH * 1.3;
      const bx = x + Math.sin(u * 7 + k * 2) * 4;
      ctx.save();
      ctx.globalAlpha = 0.9 * Math.sin(u * Math.PI);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + 6, by - 8, bx, by - 16);
      ctx.strokeStyle = c.s6;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }
  }
  if (g.big && tag) pill(ctx, c, 'all heat', g.x1 - 128, g.yDamBot + 56, { bg: c.s6, size: 13 });
}

/** The ions' short way: out of the holes into the matrix, never past the
 *  turbine. A separate layer, so it is plain that the leak bypasses the
 *  turbine rather than the turbine failing. */
function drawLeakIons(ctx, c, g, rig, t) {
  for (let i = 0; i < 5; i++) {
    const x0 = g.x0 + g.w * (0.30 + i * 0.105);
    const u = (t * 0.55 + i * 0.2) % 1;
    bead(ctx, c, x0 + Math.sin(u * 6) * 4, g.yDamBot + 4 + u * g.damH * 1.5, 3.4, lighten(c.s1, 0.25), { alpha: 0.95 });
  }
}

/** The real sabotage's name, as a chip hung on the mark it belongs to. */
export function realTag(ctx, c, kind, x, y) {
  return pill(ctx, c, SAB[kind]?.real ?? '', x, y, { bg: c.labelMuted, size: 13 });
}
