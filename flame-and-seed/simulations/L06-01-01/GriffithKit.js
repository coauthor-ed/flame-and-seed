/**
 * GriffithKit - the two strains, the mice and the plate of L06-01-01
 * (VI.1, Griffith's mice). One shared kit behind all three scenes of the folder:
 *
 *   STRAIN / strainColour      the smooth (coated, virulent) strain and the
 *                              rough (bare, harmless) one, two palette keys
 *                              that stay the same meaning in every scene
 *   drawBacterium              one bacterium at the thousand times the Lens card
 *                              claims, with the smooth strain's coat as a halo
 *                              (o.coat 0..1 grows a coat on a rough cell) and a
 *                              dead, cracked grey body (o.dead)
 *   drawMouse                  a lab mouse, baby proportions, big eye and ear,
 *                              breathing while alive, tipped over with an x eye
 *                              when it is dead
 *   drawSyringe                Griffith's glass syringe, needle along +x, with
 *                              its load drawn inside the barrel
 *   drawTube / drawTempDial    the heat-killing station: a test tube of cells
 *                              over a flame, and the round temperature dial that
 *                              drives it (the boiled-seed dial of Book V)
 *   drawPlate / plateSites     a culture plate of blood, with smooth colonies
 *                              (shiny, haloed) or rough ones (dull, crinkled)
 *   drawPrinciple              the transforming principle: a folded bead chain
 *                              that heat unfolds into a tangle, or a tight coil
 *                              that heat cannot touch
 *   drawDish                   a small round dish, for the load in the syringe
 *   drawTimeline               a 1928 - 13 years - 1941 style history rail
 *   LOADS / GriffithLab        the observe model: pick a load, heat, inject,
 *                              read the mouse, then culture the blood
 *   PrincipleLab               the what-if model: heat the mixture, then let a
 *                              protein or a heat-proof principle meet the rough
 *                              cells and see whether anything passes
 *   drawShelf, drawWall, pill  re-exported from StoryKit, so a scene imports
 *                              everything it needs from this one file
 *
 * Colours come from theme tokens only (mixes of --sim-series-* and --sim-waste).
 * Not a scene: nothing here extends anything.
 */
import {
  W, H, alpha, mix, darken, lighten, rr, ellipse, blob, pill, sparkle,
  mulberry32, drawMicrobe, drawFlame,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';

export * from '../shared/StoryKit.js';
export { drawKabir };

// -- The two strains -------------------------------------------------------------

/** The smooth strain: a slippery capsule, and the one that kills. */
export const SMOOTH = 'smooth';
/** The rough strain: no capsule, and harmless on its own. */
export const ROUGH = 'rough';
/** The temperature at which the smooth cells are killed. Boiling, the heat that
 *  unfolds every protein in the cell (Book IV.5) and the heat the transforming
 *  principle has to survive. */
export const KILL_C = 100;
export const ROOM_C = 20;

/** Smooth is the pink series colour, rough the cyan one, dead a grey. */
export function strainColour(c, kind) {
  return kind === ROUGH ? c.s7 : c.s4;
}
export function deadColour(c) {
  return mix(mix(c.waste, c.bgSurface, 0.2), c.labelMuted, 0.35);
}
/**
 * A chip-safe grey. deadColour() is a mid grey in both themes, and a chip's ink
 * is --sim-bg-deep, so a mid grey is unreadable in one theme or the other. This
 * pulls the dead colour toward the theme's own text colour instead, which keeps
 * the contrast whichever way the theme runs.
 */
export function deadChip(c) {
  return mix(deadColour(c), c.label, 0.72);
}

// -- The bacterium ---------------------------------------------------------------

/**
 * One bacterium, drawn a thousand times life size. o:
 *   coat  0..1   how much of the smooth capsule halo shows (1 on a smooth cell)
 *   dead  true   grey and cracked, with an x for a face, and it does not wiggle
 *   face  false  switch the eyes and mouth off
 *   ph    phase, so a row of them does not breathe in step
 *   alpha 0..1
 */
export function drawBacterium(ctx, c, x, y, r, kind, t, o = {}) {
  const dead = !!o.dead;
  const coat = Math.max(0, Math.min(1, o.coat ?? (kind === ROUGH ? 0 : 1)));
  const col = dead ? deadColour(c) : strainColour(c, kind);
  // A heat-killed cell still wears its capsule: the coat is the very thing that
  // gets passed on, so the halo keeps the smooth strain's colour even when the
  // body has gone grey.
  const haloCol = kind === ROUGH ? col : strainColour(c, SMOOTH);
  const ph = o.ph ?? 0;
  const jx = dead ? 0 : Math.sin(t * 1.6 + ph) * r * 0.13;
  const jy = dead ? 0 : Math.cos(t * 1.15 + ph) * r * 0.11;
  const bx = x + jx, by = y + jy;
  if (o.alpha != null) {
    ctx.save();
    ctx.globalAlpha *= o.alpha;
  }
  if (coat > 0.02) {
    const hr = r * 1.3;
    ctx.beginPath();
    ctx.arc(bx, by + r * 0.12, hr, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(haloCol, 0.42), 0.3 * coat);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by + r * 0.12, hr, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = alpha(lighten(haloCol, 0.38), 0.9 * coat);
    ctx.stroke();
  }
  drawMicrobe(ctx, bx, by, r, col, t, { ph, face: !dead && r >= 9 && o.face !== false });
  if (dead) drawDeadFace(ctx, c, bx, by, r);
  if (o.alpha != null) ctx.restore();
  return { x: bx, y: by };
}

/** The cracks and the x eye that say a cell is dead. */
function drawDeadFace(ctx, c, x, y, r) {
  const ink = darken(deadColour(c), 0.45);
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.52, y - r * 0.24);
  ctx.lineTo(x - r * 0.16, y - r * 0.02);
  ctx.lineTo(x - r * 0.34, y + r * 0.26);
  ctx.moveTo(x + r * 0.18, y - r * 0.44);
  ctx.lineTo(x + r * 0.44, y - r * 0.16);
  ctx.stroke();
  const e = r * 0.2;
  ctx.beginPath();
  ctx.moveTo(x + r * 0.16 - e, y - r * 0.1 - e);
  ctx.lineTo(x + r * 0.16 + e, y - r * 0.1 + e);
  ctx.moveTo(x + r * 0.16 + e, y - r * 0.1 - e);
  ctx.lineTo(x + r * 0.16 - e, y - r * 0.1 + e);
  ctx.stroke();
  ctx.restore();
}

// -- The mouse --------------------------------------------------------------------

/**
 * A lab mouse, side on and facing right, with the ground under it at (x, y).
 * o: { s, t, dead, sleep, flip } - dead tips it over and gives it an x eye.
 * Colours: a warm grey fur mixed from --sim-label-muted and --sim-waste, so it
 * reads the same against the dark wall and the light one.
 */
export function drawMouse(ctx, c, x, y, s, o = {}) {
  const t = o.t ?? 0;
  const dead = !!o.dead;
  const fur = mix(c.labelMuted, c.waste, 0.45);
  const cush = darken(fur, 0.34);
  const belly = lighten(fur, 0.3);
  const inner = mix(c.s4, fur, 0.45);
  const nose = mix(c.s4, c.bgDeep, 0.2);
  const ink = darken(fur, 0.6);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (dead) {
    ctx.translate(4, 2);
    ctx.rotate(0.12);
  } else {
    const br = 1 + 0.022 * Math.sin(t * 2.2) + (o.sleep ? -0.02 : 0);
    ctx.translate(0, -30);
    ctx.scale(br, br);
    ctx.translate(0, 30);
  }
  // tail
  ctx.save();
  ctx.strokeStyle = dead ? darken(fur, 0.2) : darken(fur, 0.05);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const wag = dead ? 0 : Math.sin(t * 3.1) * 6;
  ctx.beginPath();
  ctx.moveTo(-50, -20);
  ctx.quadraticCurveTo(-80, -24 + wag, -96, -40 + wag * 1.5);
  ctx.stroke();
  ctx.restore();
  // back foot
  rr(ctx, -44, -12, 30, 11, 5);
  ctx.fillStyle = cush; ctx.fill();
  rr(ctx, -44, -15, 30, 11, 5);
  ctx.fillStyle = belly; ctx.fill();
  // ear, behind the head
  ellipse(ctx, 34, -76, 19, 19);
  ctx.fillStyle = cush; ctx.fill();
  ellipse(ctx, 34, -79, 19, 19);
  ctx.fillStyle = fur; ctx.fill();
  ellipse(ctx, 34, -79, 10, 10);
  ctx.fillStyle = inner; ctx.fill();
  // haunch and body, each with its cushion
  ellipse(ctx, -24, -22, 37, 33);
  ctx.fillStyle = cush; ctx.fill();
  ellipse(ctx, -24, -26, 37, 33);
  ctx.fillStyle = fur; ctx.fill();
  ellipse(ctx, 6, -29, 41, 29);
  ctx.fillStyle = cush; ctx.fill();
  ellipse(ctx, 6, -32, 41, 29);
  ctx.fillStyle = fur; ctx.fill();
  // belly
  ellipse(ctx, 0, -19, 29, 11);
  ctx.fillStyle = belly; ctx.fill();
  ellipse(ctx, -32, -41, 12, 6, -0.5);
  ctx.fillStyle = lighten(fur, 0.35); ctx.fill();
  // head
  ellipse(ctx, 48, -56, 30, 28);
  ctx.fillStyle = cush; ctx.fill();
  ellipse(ctx, 48, -59, 30, 28);
  ctx.fillStyle = fur; ctx.fill();
  ellipse(ctx, 38, -72, 11, 6, -0.55);
  ctx.fillStyle = lighten(fur, 0.3); ctx.fill();
  // nose
  ellipse(ctx, 76, -50, 7, 6);
  ctx.fillStyle = nose; ctx.fill();
  // face
  if (dead) {
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    const e = 6.5;
    ctx.beginPath();
    ctx.moveTo(56 - e, -63 - e); ctx.lineTo(56 + e, -63 + e);
    ctx.moveTo(56 + e, -63 - e); ctx.lineTo(56 - e, -63 + e);
    ctx.stroke();
    ctx.restore();
  } else {
    ellipse(ctx, 57, -63, 7.5, 8);
    ctx.fillStyle = lighten(fur, 0.75); ctx.fill();
    ellipse(ctx, 58, -62, 5, 5.5);
    ctx.fillStyle = ink; ctx.fill();
    ctx.beginPath();
    ctx.arc(56.5, -64.5, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.bgDeep, 0.6); ctx.fill();
    // a little smile
    ctx.beginPath();
    ctx.arc(68, -50, 4, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  // whiskers
  ctx.save();
  ctx.strokeStyle = alpha(darken(fur, 0.1), 0.75);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(70, -52); ctx.lineTo(90, -58);
  ctx.moveTo(70, -50); ctx.lineTo(90, -48);
  ctx.moveTo(70, -48); ctx.lineTo(89, -40);
  ctx.stroke();
  ctx.restore();
  // front paws
  for (const px of [32, 50]) {
    rr(ctx, px, -13, 15, 12, 5);
    ctx.fillStyle = cush; ctx.fill();
    rr(ctx, px, -16, 15, 12, 5);
    ctx.fillStyle = belly; ctx.fill();
  }
  ctx.restore();
}

// -- The syringe -------------------------------------------------------------------

/**
 * Griffith's glass syringe: the pivot (x, y) is the middle of the barrel and the
 * needle points along +x before rot. o.load is a colour to fill the barrel with.
 */
export function drawSyringe(ctx, c, x, y, rot, o = {}) {
  const s = o.s ?? 1;
  const glass = mix(c.glass, c.bgSurface, 0.35);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  // needle and hub
  ctx.strokeStyle = mix(c.glass, c.labelMuted, 0.4);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(52, 0);
  ctx.stroke();
  rr(ctx, 12, -5, 11, 10, 3);
  ctx.fillStyle = glass;
  ctx.fill();
  // barrel
  rr(ctx, -36, -8, 50, 22, 6);
  ctx.fillStyle = darken(glass, 0.3);
  ctx.fill();
  rr(ctx, -36, -11, 50, 22, 6);
  ctx.fillStyle = glass;
  ctx.fill();
  if (o.load) {
    rr(ctx, -30, -8, 36, 16, 4);
    ctx.fillStyle = o.load;
    ctx.fill();
    rr(ctx, -30, -8, 36, 5, 3);
    ctx.fillStyle = lighten(o.load, 0.35);
    ctx.fill();
  }
  // graduations, as strokes so they never look like a chip's plate
  ctx.save();
  ctx.strokeStyle = alpha(c.labelMuted, 0.8);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const gx = -26 + i * 13;
    ctx.moveTo(gx, -11);
    ctx.lineTo(gx, -4);
  }
  ctx.stroke();
  ctx.restore();
  // plunger
  rr(ctx, -52, -13, 6, 26, 3);
  ctx.fillStyle = darken(glass, 0.25);
  ctx.fill();
  rr(ctx, -44, -4, 12, 8, 3);
  ctx.fillStyle = darken(glass, 0.35);
  ctx.fill();
  // glass shine
  rr(ctx, -30, -9, 38, 4, 2);
  ctx.fillStyle = alpha(lighten(c.glass, 0.6), 0.7);
  ctx.fill();
  ctx.restore();
}

// -- Heat-killing station -------------------------------------------------------------

/**
 * A test tube of cells, standing with its base at (x, y). o.cells is a list of
 * { dy, kind, coat, dead, r } with dy from 0 (base) to 1 (top). o.flame 0..1.
 */
export function drawTube(ctx, c, x, y, h, w, o = {}) {
  const r = w / 2;
  const top = y - h;
  const lvl = 0.14 + 0.72 * (o.level ?? 1);
  const broth = mix(c.water, c.bgSurface, 0.62);
  // glass
  ctx.beginPath();
  ctx.moveTo(x - r, top);
  ctx.lineTo(x - r, y - r);
  ctx.arc(x, y - r, r, Math.PI, 0);
  ctx.lineTo(x + r, top);
  ctx.closePath();
  ctx.fillStyle = alpha(c.glass, 0.12);
  ctx.fill();
  // broth
  const ly = y - h * lvl;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - r + 2, top + 2);
  ctx.lineTo(x - r + 2, y - r + 2);
  ctx.arc(x, y - r + 2, r - 2, Math.PI, 0);
  ctx.lineTo(x + r - 2, ly);
  ctx.closePath();
  ctx.fillStyle = broth;
  ctx.fill();
  ctx.restore();
  // meniscus
  ctx.beginPath();
  ctx.moveTo(x - r + 2, ly);
  ctx.lineTo(x + r - 2, ly);
  ctx.lineWidth = 2;
  ctx.strokeStyle = alpha(lighten(broth, 0.3), 0.9);
  ctx.stroke();
  // cells
  for (const k of o.cells || []) {
    const cy = y - r - 2 - (y - r - 2 - (ly + 6)) * k.dy;
    drawBacterium(ctx, c, x + (k.dx ?? 0), cy, k.r ?? 8, k.kind, o.t ?? 0, {
      dead: k.dead, coat: k.coat, ph: (k.dy * 5 + (k.dx ?? 0) * 0.2) % 6.283,
    });
  }
  // glass over the top
  ctx.beginPath();
  ctx.moveTo(x - r, top);
  ctx.lineTo(x - r, y - r);
  ctx.arc(x, y - r, r, Math.PI, 0);
  ctx.lineTo(x + r, top);
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - r + 5, top + 10);
  ctx.lineTo(x - r + 5, y - r - 6);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.7);
  ctx.lineWidth = 4;
  ctx.stroke();
  if (o.flame > 0.02) drawFlame(ctx, c, x, y + 8, (0.4 + 0.5 * o.flame), o.t ?? 0);
  return { top, level: ly };
}

/**
 * The round temperature dial that drives the heat-killing: 0 at ROOM_C and 1 at
 * KILL_C, with the needle on an arc from 220 degrees round to -40.
 */
export function drawTempDial(ctx, c, x, y, r, k) {
  const face = mix(c.bgSurface, c.labelMuted, 0.14);
  ctx.beginPath();
  ctx.arc(x, y + 4, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(face, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = face;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  const a0 = (215 * Math.PI) / 180;
  const a1 = (-35 * Math.PI) / 180;
  const ang = a0 + (a1 - a0) * Math.max(0, Math.min(1, k));
  ctx.save();
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) {
    const a = a0 + ((a1 - a0) * i) / 8;
    const r0 = r * 0.78;
    const r1 = i % 4 === 0 ? r * 0.62 : r * 0.7;
    ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
    ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
  }
  ctx.stroke();
  // the hot end of the scale
  ctx.beginPath();
  ctx.arc(x + Math.cos(a1) * r * 0.7, y + Math.sin(a1) * r * 0.7, 4, 0, Math.PI * 2);
  ctx.fillStyle = c.bad;
  ctx.fill();
  // needle
  ctx.strokeStyle = c.bad;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(ang) * r * 0.16, y - Math.sin(ang) * r * 0.16);
  ctx.lineTo(x + Math.cos(ang) * r * 0.7, y + Math.sin(ang) * r * 0.7);
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fillStyle = darken(face, 0.4);
  ctx.fill();
  return ang;
}

// -- The culture plate -----------------------------------------------------------------

/** Fixed colony sites in plate units (dx, dy from -0.68 to 0.68), so a plate
 *  always grows in the same places and two plates can be compared. */
export function plateSites(seed, n = 7) {
  const rnd = mulberry32(seed);
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.5;
    const rr0 = 0.3 + rnd() * 0.38;
    out.push({ dx: Math.cos(a) * rr0, dy: Math.sin(a) * rr0 * 0.9, r: 0.1 + rnd() * 0.05, ph: rnd() * 6.283 });
  }
  return out;
}

/** One colony: a smooth one is a shiny dome with a halo, a rough one is a dull
 *  crinkled patch. g 0..1 is how far it has grown. */
export function drawColony(ctx, c, x, y, r, kind, g = 1) {
  const col = strainColour(c, kind);
  const rad = Math.max(0.4, r) * g;
  if (kind === SMOOTH) {
    ctx.beginPath();
    ctx.arc(x, y + rad * 0.3, rad * 1.22, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(col, 0.4), 0.32);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - rad * 0.12, rad * 0.92, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, x - rad * 0.3, y - rad * 0.36, rad * 0.3, rad * 0.18, -0.5);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
  } else {
    blob(ctx, x, y + rad * 0.22, rad * 1.1, rad * 0.5, 7, 0.22, x);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    blob(ctx, x, y, rad * 1.1, rad * 0.46, 7, 0.22, x);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, x - rad * 0.25, y - rad * 0.16, rad * 0.34, rad * 0.12, -0.4);
    ctx.fillStyle = darken(col, 0.25);
    ctx.fill();
  }
}

/**
 * A plate of blood, seen from above at a slight angle. o.sites is a plateSites()
 * list; o.colonies maps site index -> { kind, g }.
 */
export function drawPlate(ctx, c, x, y, rx, ry, o = {}) {
  const dish = mix(c.glass, c.bgSurface, 0.55);
  ellipse(ctx, x, y + 5, rx, ry);
  ctx.fillStyle = darken(dish, 0.35);
  ctx.fill();
  ellipse(ctx, x, y, rx, ry);
  ctx.fillStyle = dish;
  ctx.fill();
  // the film of heart blood the cells are cultured out of
  ellipse(ctx, x, y, rx * 0.84, ry * 0.8);
  ctx.fillStyle = mix(c.s6, c.bgSurface, 0.78);
  ctx.fill();
  const sites = o.sites || plateSites(5);
  sites.forEach((s, i) => {
    const col = o.colonies?.[i];
    if (!col || col.g <= 0.01) return;
    drawColony(ctx, c, x + s.dx * rx, y + s.dy * ry, s.r * rx, col.kind, col.g);
  });
  ellipse(ctx, x, y, rx, ry);
  ctx.strokeStyle = alpha(c.glass, 0.95);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - rx * 0.34, y - ry * 0.26, rx * 0.26, Math.PI * 1.05, Math.PI * 1.55);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.75);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** A small round dish, for the load sitting in the syringe. */
export function drawDish(ctx, c, x, y, r, o = {}) {
  const dish = mix(c.glass, c.bgSurface, 0.5);
  ctx.beginPath();
  ctx.arc(x, y + 4, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(dish, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = dish;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r - 3, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.water, c.bgSurface, 0.6);
  ctx.fill();
  for (const k of o.cells || []) {
    drawBacterium(ctx, c, x + k.dx * r, y + k.dy * r, k.r ?? 9, k.kind, o.t ?? 0, {
      dead: k.dead, coat: k.coat, ph: (k.dx * 4 + k.dy * 3) % 6.283, alpha: k.alpha,
    });
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(c.glass, 0.95);
  ctx.lineWidth = 4;
  ctx.stroke();
}

// -- The transforming principle ---------------------------------------------------------

/**
 * The something that passed. kind 'protein' is a folded chain of beads that heat
 * opens into a tangle (o.unfold 0..1); kind 'heatproof' is a tight coil that
 * heat cannot touch, and it gets a sparkle.
 */
export function drawPrinciple(ctx, c, x, y, s, kind, t, o = {}) {
  const bead = kind === 'protein' ? c.s2 : c.s5;
  const n = 6;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  if (kind === 'protein') {
    const u = Math.max(0, Math.min(1, o.unfold ?? 0));
    const pts = [];
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1);
      const a = 2.5 - k * 4.6;                       // folded: a tight C
      const ca = a + u * (k - 0.5) * 7.4;           // heat: the C falls open
      const rad = 13 - 3 * u + u * (2.5 + 5 * k);
      pts.push([Math.cos(ca) * rad, Math.sin(ca) * rad * (1 - 0.25 * u)]);
    }
    ctx.strokeStyle = darken(bead, 0.3);
    ctx.lineWidth = 5;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.stroke();
    pts.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p[0], p[1] + 1.5, 5.4, 0, Math.PI * 2);
      ctx.fillStyle = darken(bead, 0.25);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p[0], p[1], 5.4, 0, Math.PI * 2);
      ctx.fillStyle = bead;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p[0] - 1.6, p[1] - 1.6, 1.7, 0, Math.PI * 2);
      ctx.fillStyle = lighten(bead, 0.6);
      ctx.fill();
    });
    if (u > 0.5) {
      for (let i = 0; i < 3; i++) {
        sparkle(ctx, (i - 1) * 13, -18 - 3 * u, 4, alpha(c.warning, (u - 0.5) * 2));
      }
    }
  } else {
    const spin = t * 0.6;
    ctx.save();
    ctx.rotate(spin);
    ctx.strokeStyle = darken(bead, 0.25);
    ctx.lineWidth = 5;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i <= 22; i++) {
        const a = (i / 22) * Math.PI * 2.2;
        const px = Math.cos(a) * 12;
        const py = Math.sin(a) * 7 * sgn;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
    // the two rails of the coil
    ctx.strokeStyle = alpha(lighten(bead, 0.4), 0.95);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= 22; i++) {
      const a = (i / 22) * Math.PI * 2.2;
      const px = Math.cos(a) * 12;
      const py = Math.sin(a) * 7;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
    sparkle(ctx, 15, -12, 5 + 0.6 * Math.sin(t * 4), c.accent);
  }
  ctx.restore();
  return { x, y, s };
}

// -- A history rail -----------------------------------------------------------------------

/** A two-ended history rail: dots on a line with a year chip on each and a
 *  "how long" chip in the middle. */
export function drawTimeline(ctx, c, x0, x1, y, o = {}) {
  const rail = darken(c.wood, 0.25);
  rr(ctx, x0, y - 3, x1 - x0, 6, 3);
  ctx.fillStyle = rail;
  ctx.fill();
  rr(ctx, x0, y - 3, x1 - x0, 3, 2);
  ctx.fillStyle = lighten(rail, 0.3);
  ctx.fill();
  for (const m of o.marks) {
    const mx = x0 + (x1 - x0) * m.k;
    ctx.beginPath();
    ctx.arc(mx, y + 6, 8, 0, Math.PI * 2);
    ctx.fillStyle = darken(m.col, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mx, y + 3, 8, 0, Math.PI * 2);
    ctx.fillStyle = m.col;
    ctx.fill();
    pill(ctx, c, m.label, mx, y - 18, { bg: m.col, size: 15 });
  }
  if (o.mid) pill(ctx, c, o.mid, (x0 + x1) / 2, y + 32, { bg: c.accent, size: 15 });
}

// -- The loads Griffith injected -------------------------------------------------------

/** The four injections, in the order the slide gives them. kills: the mouse dies.
 *  grows: what the plate gives, once the blood is cultured. */
export const LOADS = [
  { id: 'smooth', tag: 'live smooth', kills: true, grows: SMOOTH },
  { id: 'rough', tag: 'live rough', kills: false, grows: null },
  { id: 'killed', tag: 'heat-killed smooth', kills: false, grows: null },
  { id: 'mix', tag: 'dead smooth + live rough', kills: true, grows: SMOOTH },
];
export const LOAD_BY_ID = LOADS.reduce((m, l) => { m[l.id] = l; return m; }, {});

export const HEAT_S = 1.2;
export const INJECT_S = 0.9;
export const WAIT_S = 1.6;
export const PLATE_S = 2.6;

/**
 * The observe model. reset / step / busy, exactly as the course's helper classes
 * are written. step(d) returns the name of the phase that just ended, so the
 * scene can log a line and fire confetti on it.
 */
export class GriffithLab {
  constructor(seed = 5) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    this.load = null;          // the load picked in the syringe
    this.phase = 'idle';       // idle | heat | inject | wait | culture
    this.pt = 0;               // seconds inside the phase
    this.last = null;          // the trial just read
    this.plateFor = null;      // the trial the plate is culturing, or was
    this.plateT = 0;
    this.read = {};            // load id -> { kills, grows, cultured }
    this.sites = plateSites(this.seed, 7);
  }

  busy() { return this.phase !== 'idle'; }

  /** The cells the syringe is loaded with, for the load card. */
  loadCells() {
    const id = this.load;
    if (id === 'rough') return [{ dx: -0.3, dy: 0.12, r: 11, kind: ROUGH, coat: 0 }, { dx: 0.28, dy: -0.1, r: 11, kind: ROUGH, coat: 0 }, { dx: 0.05, dy: 0.34, r: 10, kind: ROUGH, coat: 0 }];
    if (id === 'smooth') return [{ dx: -0.28, dy: 0.1, r: 11, kind: SMOOTH }, { dx: 0.3, dy: -0.12, r: 11, kind: SMOOTH }, { dx: 0.04, dy: 0.32, r: 10, kind: SMOOTH }];
    if (id === 'killed') return [{ dx: -0.3, dy: 0.12, r: 11, kind: SMOOTH, dead: true }, { dx: 0.28, dy: -0.1, r: 11, kind: SMOOTH, dead: true }, { dx: 0.05, dy: 0.34, r: 10, kind: SMOOTH, dead: true }];
    if (id === 'mix') {
      return [
        { dx: -0.34, dy: 0.16, r: 10, kind: SMOOTH, dead: true },
        { dx: -0.05, dy: -0.16, r: 10, kind: SMOOTH, dead: true },
        { dx: 0.3, dy: 0.12, r: 10, kind: ROUGH, coat: 0 },
        { dx: 0.06, dy: 0.36, r: 10, kind: ROUGH, coat: 0 },
      ];
    }
    return [];
  }

  select(id) {
    if (this.busy()) return false;
    // "none" is the empty option the Inject: dropdown opens on, so putting it
    // back has to empty the syringe again rather than leave the bar and the
    // syringe card disagreeing.
    if (id === 'none' || id === null) {
      this.load = null;
      this.requestUiUpdate = true;
      return true;
    }
    if (!LOAD_BY_ID[id]) return false;
    this.load = id;
    this.requestUiUpdate = true;
    return true;
  }

  inject() {
    if (this.busy() || !this.load) return false;
    this.pt = 0;
    this.phase = this.load === 'killed' || this.load === 'mix' ? 'heat' : 'inject';
    return true;
  }

  /** Culture is only on offer once a mouse has actually died. */
  canCulture() {
    return !this.busy() && !!this.last && !!this.read[this.last]
      && this.read[this.last].kills && !this.read[this.last].cultured;
  }

  culture() {
    if (!this.canCulture()) return false;
    this.plateFor = this.last;
    this.plateT = 0;
    this.phase = 'culture';
    return true;
  }

  /** How far the heat-killing has got, 0..1. */
  heat() {
    if (this.phase === 'heat') return this.pt / HEAT_S;
    return this.phase === 'idle' ? 0 : 1;
  }

  /** How far the needle is in, 0..1. */
  jab() {
    if (this.phase === 'inject') return Math.min(1, this.pt / INJECT_S);
    if (this.phase === 'wait' || this.phase === 'culture') return 1;
    return 0;
  }

  step(d) {
    if (this.phase === 'idle') return null;
    this.pt += d;
    if (this.phase === 'heat' && this.pt >= HEAT_S) {
      this.phase = 'inject';
      this.pt = 0;
      return 'heated';
    }
    if (this.phase === 'inject' && this.pt >= INJECT_S) {
      this.phase = 'wait';
      this.pt = 0;
      return 'injected';
    }
    if (this.phase === 'wait' && this.pt >= WAIT_S) {
      const l = LOAD_BY_ID[this.load];
      this.read[this.load] = { kills: l.kills, grows: l.kills ? l.grows : null, cultured: false };
      this.last = this.load;
      this.plateFor = null;
      this.plateT = 0;
      this.phase = 'idle';
      this.pt = 0;
      return 'read';
    }
    if (this.phase === 'culture') {
      this.plateT += d;
      if (this.plateT >= PLATE_S) {
        const r = this.read[this.plateFor];
        if (r) r.cultured = true;
        this.phase = 'idle';
        this.pt = 0;
        return 'grown';
      }
    }
    return null;
  }

  /** What the plate is showing right now, as colony states for drawPlate. */
  plateColonies() {
    if (!this.plateFor) return null;
    const r = this.read[this.plateFor];
    if (!r || !r.grows) return null;
    const g = this.phase === 'culture' ? Math.min(1, this.plateT / (PLATE_S * 0.8)) : 1;
    const out = {};
    this.sites.forEach((s, i) => {
      out[i] = { kind: r.grows, g: Math.max(0, Math.min(1, g * 1.25 - i * 0.08)) };
    });
    return out;
  }

  trialsRead() {
    return LOADS.filter((l) => this.read[l.id]).length;
  }
}

// -- The what-if model ---------------------------------------------------------------------

export const P_HEAT_S = 1.5;
export const P_MIX_S = 1.1;
export const P_PASS_S = 1.4;
export const P_MOUSE_S = 1.4;
export const P_PLATE_S = 1.9;

/**
 * The what-if model: heat the mixture to KILL_C, let the principle meet the live
 * rough cells, then read the mouse and the plate. A protein principle is unfolded
 * by the heat and nothing passes; a heat-proof one still does.
 */
export class PrincipleLab {
  constructor(seed = 9) {
    this.seed = seed;
    this.principle = 'protein';
    this.sites = plateSites(seed, 7);
    this.reset();
  }

  get heatProof() { return this.principle === 'heatproof'; }

  reset() {
    this.phase = 'idle';     // idle | heat | mix | pass | mouse | plate
    this.pt = 0;
    this.heat = 0;           // 0..1, how hot the mixture got
    this.mixed = false;      // the live rough has gone into the boiled smooth
    this.passT = 0;          // 0..1, how far the principle has got
    this.coated = false;     // a rough cell ended up smooth
    this.mouse = 'unknown';  // unknown | alive | dead
    this.plate = null;       // null | 'smooth' | 'rough'
    this.plateT = 0;
  }

  busy() { return this.phase !== 'idle'; }

  setPrinciple(kind) {
    if (this.busy()) return false;
    this.principle = kind;
    this.reset();
    return true;
  }

  run() {
    if (this.phase !== 'idle') return false;
    this.reset();
    this.phase = 'heat';
    return true;
  }

  /** Where the principle has got to, 0..1 across the pass. */
  travel() {
    if (this.phase === 'pass') return Math.min(1, this.pt / P_PASS_S);
    if (this.phase === 'mouse' || this.phase === 'plate') return 1;
    return 0;
  }

  /** 0..1 how coated a live rough cell has become, once something passed. */
  coat() {
    if (!this.heatProof) return 0;
    if (this.phase === 'pass') return Math.max(0, Math.min(1, (this.travel() - 0.55) / 0.45));
    return this.coated ? 1 : 0;
  }

  plateColonies() {
    if (!this.plate) return null;
    const g = this.phase === 'plate' ? Math.min(1, this.plateT / (P_PLATE_S * 0.8)) : 1;
    const out = {};
    this.sites.forEach((s, i) => { out[i] = { kind: this.plate, g: Math.max(0, Math.min(1, g * 1.25 - i * 0.08)) }; });
    return out;
  }

  step(d) {
    if (this.phase === 'idle') return null;
    this.pt += d;
    if (this.phase === 'heat') {
      this.heat = Math.min(1, this.pt / P_HEAT_S);
      if (this.pt >= P_HEAT_S) { this.phase = 'mix'; this.pt = 0; this.mixed = true; return 'heated'; }
      return null;
    }
    if (this.phase === 'mix') {
      if (this.pt >= P_MIX_S) { this.phase = 'pass'; this.pt = 0; return 'mixed'; }
      return null;
    }
    if (this.phase === 'pass') {
      this.passT = Math.min(1, this.pt / P_PASS_S);
      if (this.pt >= P_PASS_S) {
        this.phase = 'mouse';
        this.pt = 0;
        this.coated = this.heatProof;
        this.mouse = this.heatProof ? 'dead' : 'alive';
        return 'passed';
      }
      return null;
    }
    if (this.phase === 'mouse') {
      if (this.pt >= P_MOUSE_S) {
        this.phase = this.heatProof ? 'plate' : 'idle';
        this.plateT = 0;
        return 'read';
      }
      return null;
    }
    if (this.phase === 'plate') {
      this.plateT += d;
      this.plate = 'smooth';
      if (this.plateT >= P_PLATE_S) { this.phase = 'idle'; this.pt = 0; return 'grown'; }
      return null;
    }
    return null;
  }
}
