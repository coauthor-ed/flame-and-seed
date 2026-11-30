/**
 * LightTillDawnFilms - the Light Till Dawn cutscenes as short animated films, in the style of the
 * lesson openers (shared/ColdOpenScene.js + shared/OpenerKit.js): one backdrop picture, a slow
 * camera, the owner's cutouts as they are sliding in from the lower corners and swapping poses at
 * each line, and a few props that act the line out. No speech bubbles: LightTillDawnStory.js lays
 * the subtitles under the film. Everything drawn is a pure function of the film time t (no clock,
 * no Math.random), so a seek gives any still.
 *
 * FILMS[id](T) -> spec, where T = { s: line starts, d: line lengths, end, fills, at(i, dt) }.
 * A spec: {
 *   bg:     [[t, 'A'], ...]       backdrop ids (media/light-till-dawn/bg-<id>.jpg), cross-faded
 *   cam:    [[t, x, y, zoom, px?]] world point (1344 x 768) at the middle of the frame; px = the x
 *                                  of the centre of interest in the narrow portrait crop
 *   rain, night: keys [[t, v]]    rain amount, dark veil (0..1); world layers with light() open it
 *   flash:  [t, ...]              lightning (none in reduced motion)
 *   shake:  [[t, dur, amp]]       camera shake (none in reduced motion)
 *   world:  [{ draw(ctx, F), front?, light?(F) -> [[x, y, r, k], ...] }]   in world px
 *   cast:   [{ src, side, t0, t1, h?, hold?(ctx, F, w, h) }]   owner cutouts, screen space
 *   inserts:[{ t0, t1, w, h, side?, draw(ctx, F, u) }]   a small explaining card, upper middle
 *                                  (side 'left' | 'right' moves it off a centred prop; not in port)
 *   sfx:    [{ word, t, at: [x, y] }]             a short animated word in the scene (aria-hidden)
 * }
 * Colours: tokens only. The pictures are night pictures in both themes, so light and dark are
 * picked by luma (tones(c).lite / .dark), as ColdOpenScene does.
 */
import { alpha, mix, darken, lighten, font, rr } from '../shared/StoryKit.js';
import { kv, hz } from '../shared/OpenerKit.js';
import { drawKabirBody, kabirPose } from '../shared/CastKit.js';
import { fillLine, fillNum } from './LightTillDawnStoryData.js';

const TAU = Math.PI * 2;
export const WORLD = [1344, 768];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => { u = cl(u); return u * u * (3 - 2 * u); };
const backE = (u) => { u = cl(u); return 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2); };
const ramp = (t, t0, d) => sm((t - t0) / Math.max(1e-6, d));
/** 0..1 while t is inside [t0, t1], with soft edges f seconds long. */
const win = (t, t0, t1, f = 0.3) => Math.min(ramp(t, t0, f), 1 - ramp(t, t1 - f, f));

// -- Tones ---------------------------------------------------------------------------------

function rgb(col) {
  const m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(mix(col, col, 0));
  return m ? { r: +m[1], g: +m[2], b: +m[3] } : { r: 128, g: 128, b: 128 };
}
const luma = (col) => { const q = rgb(col); return (0.2126 * q.r + 0.7152 * q.g + 0.0722 * q.b) / 255; };

/** The film tones: the same on the night pictures in both themes. */
export function tones(c) {
  const labelLight = luma(c.label) > 0.5;
  const lite = labelLight ? c.label : c.bgDeep;
  const dark = labelLight ? c.bgDeep : c.label;
  // a token at full value: same hue, so it glows on the night picture in the light theme too
  const bright = (col) => {
    const q = rgb(col);
    const k = 255 / Math.max(1, q.r, q.g, q.b);
    return mix(`rgb(${Math.round(q.r * k)}, ${Math.round(q.g * k)}, ${Math.round(q.b * k)})`, lite, 0.14);
  };
  const flame = bright(c.flame), gold = bright(c.warning);
  return {
    lite, dark, flame, gold,
    warm: mix(flame, gold, 0.55),
    leaf: bright(c.good), water: bright(c.water), hot: bright(c.bad),
    glass: mix(bright(c.glass), lite, 0.4),
    smoke: mix(lite, dark, 0.3),
    copper: mix(flame, gold, 0.25),
    zinc: mix(lite, dark, 0.38),
    blue: bright(c.s1),
    laddoo: mix(bright(c.broth), flame, 0.25),
    card: alpha(dark, 0.78),
  };
}

// -- Small drawing helpers (world or card units; tones only) ---------------------------------

function glow(ctx, x, y, r, col, a = 1) {
  if (r <= 1 || a <= 0.01) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(col, 0.55 * a)); g.addColorStop(0.45, alpha(col, 0.18 * a)); g.addColorStop(1, alpha(col, 0));
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore();
}
function inked(ctx, tn, fill, w = 4) {
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = tn.dark; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.stroke();
}
function label(ctx, c, text, x, y, size, col, align = 'center', weight = 800) {
  ctx.font = font(c, weight, size, true); ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = col; ctx.fillText(text, x, y);
}

/** The lantern: a tray of three lemon jars with the LED on a post; k = LED brightness 0..1. */
function lantern(ctx, F, x, y, s, k, o = {}) {
  const { tn, t, reduced } = F;
  const fl = reduced ? 1 : 0.93 + 0.07 * Math.sin(t * 17 + 1.3 * Math.sin(t * 5));
  if (k > 0.02 && o.glow !== false) glow(ctx, x, y - 40 * s, 260 * s * (0.4 + 0.6 * k), tn.warm, k * fl);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (o.hang !== false) {
    ctx.beginPath(); ctx.moveTo(-50, -10); ctx.lineTo(0, -82); ctx.lineTo(50, -10);
    ctx.strokeStyle = tn.dark; ctx.lineWidth = 4; ctx.stroke();
  }
  rr(ctx, -66, -12, 132, 66, 10); inked(ctx, tn, mix(tn.copper, tn.dark, 0.45), 4);
  for (let i = 0; i < 3; i++) {
    const jx = -42 + i * 42;
    rr(ctx, jx - 15, 0, 30, 46, 6); ctx.fillStyle = alpha(tn.glass, 0.75); ctx.fill();
    ctx.fillStyle = alpha(tn.gold, 0.8); ctx.fillRect(jx - 13, 18, 26, 26);
    ctx.strokeStyle = tn.dark; ctx.lineWidth = 3; rr(ctx, jx - 15, 0, 30, 46, 6); ctx.stroke();
    ctx.fillStyle = tn.zinc; ctx.fillRect(jx - 9, -6, 5, 30);
    ctx.fillStyle = tn.copper; ctx.fillRect(jx + 4, -6, 5, 30);
  }
  ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, -30); ctx.strokeStyle = tn.dark; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -38, 12, Math.PI, TAU); ctx.lineTo(12, -30); ctx.lineTo(-12, -30); ctx.closePath();
  inked(ctx, tn, k > 0.02 ? mix(tn.smoke, mix(tn.lite, tn.gold, 0.4), Math.min(1, k * fl)) : tn.smoke, 3);
  ctx.restore();
}

/** One Daniell jar standing on base (x, base): copper plate left, zinc right; o.zinc 0..1 = what is left. */
function cellJar(ctx, F, x, base, s, o = {}) {
  const { tn, t, reduced } = F;
  ctx.save(); ctx.translate(x, base); ctx.scale(s, s);
  const w = 92, h = 120;
  if (o.hot) {
    const k = o.hot * (reduced ? 1 : 0.8 + 0.2 * Math.sin(t * 9 + x));
    glow(ctx, 0, -h * 0.5, 150, tn.hot, k);
  }
  rr(ctx, -w / 2, -h, w, h, 14); ctx.fillStyle = alpha(tn.glass, 0.4); ctx.fill();
  const lv = o.level ?? 0.7;
  ctx.fillStyle = alpha(tn.blue, 0.7); ctx.fillRect(-w / 2 + 4, -h * lv, w / 2 - 4, h * lv - 4);
  ctx.fillStyle = alpha(tn.glass, 0.65); ctx.fillRect(0, -h * lv, w / 2 - 4, h * lv - 4);
  ctx.save(); ctx.setLineDash([7, 6]); ctx.strokeStyle = alpha(tn.dark, 0.7); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -h * (lv + 0.08)); ctx.lineTo(0, -6); ctx.stroke(); ctx.restore();
  rr(ctx, -w / 2, -h, w, h, 14); ctx.strokeStyle = tn.dark; ctx.lineWidth = 4; ctx.stroke();
  // copper plate (left), zinc plate (right): the zinc gets thinner and shorter as it is used
  ctx.beginPath(); ctx.rect(-30, -h - 26, 12, h - 10); inked(ctx, tn, tn.copper, 3);
  const z = cl(o.zinc ?? 1);
  const zh = (h - 10) * (0.35 + 0.65 * z), zw = 4 + 8 * z;
  ctx.beginPath(); ctx.rect(24 - zw / 2, -h - 26, zw, zh); inked(ctx, tn, tn.zinc, 3);
  ctx.restore();
}
/** The top of jar i's plate (copper -1 / zinc +1), for wires. */
const plateTop = (x, base, s, side) => [x + side * 24 * s, base - 140 * s];

function wire(ctx, tn, a, b, sag, col, w = 6) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - sag;
  for (const [lw, cc] of [[w + 5, tn.dark], [w, col]]) {
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(mx, my, b[0], b[1]);
    ctx.strokeStyle = cc; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
  }
}
/** A point along the quadratic wire at u. */
function wireAt(a, b, sag, u) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - sag, v = 1 - u;
  return [v * v * a[0] + 2 * v * u * mx + u * u * b[0], v * v * a[1] + 2 * v * u * my + u * u * b[1]];
}

/** Radio sound: 'waves' (clean arcs moving out) or 'crackle' (zigzags that sputter); k = strength. */
function radioFx(ctx, F, x, y, kind, k, o = {}) {
  const { tn, t, reduced } = F;
  if (k <= 0.01) return;
  const sc = o.s || 1;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (kind === 'waves') {
    const ph = reduced ? 0.5 : (t * 0.9) % 1;
    const n = o.n || 4;
    for (let j = 0; j < n; j++) {
      const q = (j + ph) / n, r = (40 + q * 170) * sc, a = k * Math.sin(Math.PI * q);
      for (const sd of [-1, 1]) {
        ctx.beginPath(); ctx.arc(x, y, r, sd < 0 ? Math.PI - 0.6 : -0.6, sd < 0 ? Math.PI + 0.6 : 0.6);
        if (o.dash) ctx.setLineDash([10 * sc, 10 * sc]); else ctx.setLineDash([]);
        ctx.strokeStyle = alpha(tn.dark, 0.5 * a); ctx.lineWidth = 11 * sc; ctx.stroke();
        ctx.strokeStyle = alpha(o.col || tn.water, a); ctx.lineWidth = 5.5 * sc; ctx.stroke();
      }
    }
  } else {
    const jig = reduced ? 3 : Math.floor(t * 11);
    for (let j = 0; j < 4; j++) {
      // each zigzag blinks on and off on its own beat: the set is sputtering, not singing
      if (!reduced && hz(j, jig) < 0.35 + 0.4 * (1 - k)) continue;
      const a = -Math.PI / 2 + (j - 1.5) * 0.55 + (o.dir || 0), r0 = 50 * sc, r1 = (110 + 40 * hz(j + 7, jig)) * sc;
      ctx.beginPath();
      for (let s = 0; s <= 6; s++) {
        const r = r0 + (r1 - r0) * s / 6, off = (s % 2 ? 1 : -1) * 9 * sc;
        const px = x + Math.cos(a) * r - Math.sin(a) * off, py = y + Math.sin(a) * r + Math.cos(a) * off;
        if (s) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.strokeStyle = alpha(tn.dark, 0.7 * k); ctx.lineWidth = 9 * sc; ctx.stroke();
      ctx.strokeStyle = alpha(tn.gold, k); ctx.lineWidth = 4 * sc; ctx.stroke();
    }
  }
  ctx.restore();
}

function laddoo(ctx, tn, x, y, r, a = 1) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= a;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); inked(ctx, tn, tn.laddoo, Math.max(2, r * 0.12));
  ctx.fillStyle = alpha(tn.dark, 0.3);
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + Math.cos(i * 2.1) * r * 0.5, y + Math.sin(i * 2.1) * r * 0.5, r * 0.1, 0, TAU); ctx.fill(); }
  ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.25, 0, TAU); ctx.fillStyle = alpha(tn.lite, 0.45); ctx.fill();
  ctx.restore();
}

function packet(ctx, tn, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-0.15);
  ctx.beginPath(); ctx.moveTo(-36, -50); ctx.lineTo(36, -50); ctx.lineTo(40, 46); ctx.lineTo(-40, 46); ctx.closePath();
  inked(ctx, tn, mix(tn.lite, tn.leaf, 0.35), 4);
  ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 8 : 22; ctx.lineTo(Math.cos(a) * r, 2 + Math.sin(a) * r); }
  ctx.closePath(); inked(ctx, tn, tn.gold, 2.5);
  ctx.restore();
}

/** A heat wisp rising from (x, y): u 0..1 along its life. */
function wisp(ctx, tn, x, y, u, h, col) {
  if (u <= 0 || u >= 1) return;
  const a = Math.sin(Math.PI * u);
  ctx.strokeStyle = alpha(col, 0.75 * a); ctx.lineWidth = 4; ctx.lineCap = 'round';
  const yy = y - h * u;
  ctx.beginPath(); ctx.moveTo(x, yy + 30);
  ctx.bezierCurveTo(x + 12, yy + 18, x - 12, yy + 8, x, yy - 6); ctx.stroke();
}

/** Clock face (card units), hands at hh:mm. */
function clockFace(ctx, F, x, y, r, hh, mm) {
  const { tn } = F;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); inked(ctx, tn, tn.lite, 5);
  ctx.strokeStyle = tn.dark; ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12; ctx.lineWidth = i % 3 ? 2 : 4;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); ctx.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92); ctx.stroke();
  }
  const am = (mm / 60) * TAU - Math.PI / 2, ah = ((hh % 12) / 12 + mm / 720) * TAU - Math.PI / 2;
  ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ah) * r * 0.5, y + Math.sin(ah) * r * 0.5); ctx.stroke();
  ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(am) * r * 0.78, y + Math.sin(am) * r * 0.78); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.fillStyle = tn.dark; ctx.fill();
}

/** Two bars on a card (card units): rows [[name, 0..1, colour, text]], k grows them. */
function bars(ctx, F, x, y, w, rows, k) {
  const { c, tn } = F;
  rows.forEach(([name, v, col, txt], i) => {
    const yy = y + i * 62;
    label(ctx, c, name, x, yy, 22, tn.lite, 'left', 700);
    const bx = x + 175, bw = w - 175 - 86;
    ctx.fillStyle = alpha(tn.lite, 0.14); ctx.fillRect(bx, yy - 15, bw, 30);
    ctx.fillStyle = col; ctx.fillRect(bx, yy - 15, bw * v * k, 30);
    ctx.strokeStyle = alpha(tn.lite, 0.6); ctx.lineWidth = 2; ctx.strokeRect(bx, yy - 15, bw, 30);
    label(ctx, c, k >= 0.999 ? txt : Math.round(v * 100 * k) + '%', x + w, yy, 26, tn.lite, 'right');
  });
}

/** A small jar icon (card units) with a fill level and an optional hot glow. */
function jarIcon(ctx, F, x, y, s, level, o = {}) {
  const { tn } = F;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (o.hot) glow(ctx, 0, -40, 90, tn.hot, o.hot);
  rr(ctx, -30, -80, 60, 80, 10); ctx.fillStyle = alpha(tn.glass, 0.35); ctx.fill();
  const lv = cl(level);
  if (lv > 0) { ctx.fillStyle = o.col || tn.blue; ctx.fillRect(-26, -4 - 72 * lv, 52, 72 * lv); }
  rr(ctx, -30, -80, 60, 80, 10); ctx.strokeStyle = tn.lite; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = tn.copper; ctx.fillRect(-18, -94, 8, 60);
  ctx.fillStyle = tn.zinc; ctx.fillRect(10, -94, 8, 60);
  ctx.restore();
}

/** A small bulb (card units), lit k. */
function bulb(ctx, F, x, y, r, k) {
  const { tn } = F;
  if (k > 0.02) glow(ctx, x, y, r * 4, tn.warm, k);
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); inked(ctx, tn, mix(tn.smoke, mix(tn.lite, tn.gold, 0.5), k), 3);
  ctx.fillStyle = tn.zinc; ctx.fillRect(x - r * 0.5, y + r * 0.8, r, r * 0.6);
}

/** Electrons as dots running along a polyline (card units), speed in path px per second. */
function dotsAlong(ctx, F, pts, n, speed, col, r = 6) {
  const { t, reduced } = F;
  const seg = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  if (L <= 0) return;
  ctx.fillStyle = col;
  for (let j = 0; j < n; j++) {
    let s = ((reduced ? 0 : t * speed) + j * L / n) % L;
    let i = 0; while (i < seg.length - 1 && s > seg[i]) { s -= seg[i]; i++; }
    const u = seg[i] ? s / seg[i] : 0;
    const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
}

// -- The films --------------------------------------------------------------------------------

// Backdrop anchors (world px of the installed pictures).
const A_WIN = [[190, 400, 75, 145], [370, 400, 60, 120], [475, 410, 35, 70]];
const A_LAMP = [1050, 316];
const B_HOOK = [755, 262];
const C_RADIO = [597, 528];
const D_JARS = [235, 345, 455], D_BASE = 640, D_S = 0.8;
const D_STOVE = [1186, 628];
const E_BIKE = { rear: [150, 535], front: [460, 535], seat: [227, 387], crank: [277, 545] };
const E_PLATE = [722, 548];
const F_FAN = [625, 88];
const F_DIYA = [965, 590];

/** Three cell jars on the kitchen bench, wired in a row; o.zinc, o.hot, o.short (the bare wire 0..1 drawn). */
function benchRow(ctx, F, o = {}) {
  const { tn } = F;
  for (const x of D_JARS) cellJar(ctx, F, x, D_BASE, D_S, { zinc: o.zinc, hot: o.hot });
  for (let i = 0; i < 2; i++) wire(ctx, tn, plateTop(D_JARS[i], D_BASE, D_S, 1), plateTop(D_JARS[i + 1], D_BASE, D_S, -1), 40, tn.copper, 5);
}
/** The straight bare wire from the first jar's copper to the last jar's zinc (u = how much is laid). */
function shortWire(ctx, F, u, heat) {
  const { tn, t, reduced } = F;
  const a = plateTop(D_JARS[0], D_BASE, D_S, -1), b = plateTop(D_JARS[2], D_BASE, D_S, 1);
  const y = a[1] - 46;
  const pts = [a, [a[0], y], [b[0], y], b];
  // lay it along the path up to u
  let L = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  let rem = L * cl(u);
  const path = [pts[0]];
  for (let i = 0; i < seg.length && rem > 0; i++) {
    const k = Math.min(1, rem / seg[i]); rem -= seg[i];
    path.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]);
  }
  if (path.length < 2) return;
  const hot = cl(heat);
  if (hot > 0.02) {
    const fl = reduced ? 1 : 0.85 + 0.15 * Math.sin(t * 11);
    for (let x = a[0]; x <= b[0]; x += 70) glow(ctx, x, y, 110, tn.hot, hot * fl * 0.8);
  }
  const col = mix(tn.copper, mix(tn.hot, tn.gold, 0.35), hot);
  for (const [lw, cc] of [[11, tn.dark], [6, col]]) {
    ctx.beginPath(); path.forEach(([x, yy], i) => (i ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy)));
    ctx.strokeStyle = cc; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
  }
  if (hot > 0.3 && !reduced) {
    for (let i = 0; i < 6; i++) {
      const u2 = ((t * 0.7 + i / 6) % 1);
      wisp(ctx, tn, a[0] + 30 + i * (b[0] - a[0] - 60) / 5, y - 10, u2, 110, tn.hot);
    }
  }
  return { a, b, y };
}

/** Kabir from the rig, asleep or riding; a world-layer helper. */
function rigKabir(ctx, F, x, y, h, pose, o = {}) {
  drawKabirBody(ctx, F.c, x, y, h, pose, { face: o.face || 1, expr: o.expr || 'neutral', t: F.reduced ? 0.4 : F.t, blink: o.blink });
}

const at = (T) => (i, dt = 0) => T.s[Math.min(i, T.s.length - 1)] + dt;
/** Ramp length for a count-up that starts dt into line i and lands on its final number by 55% of the line,
 *  so the card never shows a half-way number while the subtitle says the final one. */
const by = (T, i, dt) => Math.max(0.3, 0.55 * T.d[Math.min(i, T.d.length - 1)] - dt);

export const FILMS = {
  // 8 PM: the storm, the lightning, every window and the street lamp go dark.
  'h1-in': (T) => {
    const a = at(T), cut = a(0, 0.9);
    const lit = (F) => (F.reduced ? 1 - ramp(F.t, cut - 0.2, 0.6) : F.t < cut ? 1 : F.t < cut + 0.25 ? (Math.floor(F.t * 22) % 2 ? 0.7 : 0.1) : 0);
    return {
      bg: [[0, 'A']], rain: 1, flash: [a(0, 0.75), a(0, 1.0)], shake: [[a(0, 0.75), 0.6, 10]],
      night: [[0, 0.15], [cut, 0.18], [cut + 0.5, 0.5]],
      cam: [[0, 700, 384, 1, 960], [a(0, 2.2), 660, 384, 1.06, 820], [a(1), 380, 430, 1.25, 300], [a(3), 460, 440, 1.3, 330], [T.end, 480, 440, 1.34, 340]],
      world: [
        { draw(ctx, F) {   // the windows: warm, then dark
          const k = lit(F);
          if (k <= 0.01) return;
          ctx.fillStyle = alpha(F.tn.warm, 0.8 * k);
          for (const [x, y, w, h] of A_WIN) ctx.fillRect(x, y, w, h);
        }, light(F) { const k = lit(F); return A_WIN.map(([x, y, w, h]) => [x + w / 2, y + h / 2, 160, k]); } },
        { front: true, draw(ctx, F) {   // the street lamp globe, going out a beat after the house
          const k = F.reduced ? 1 - ramp(F.t, cut, 0.6) : F.t < cut + 0.15 ? 1 : F.t < cut + 0.5 ? (Math.floor(F.t * 16) % 2 ? 0.8 : 0.15) : 0;
          if (k <= 0.01) return;
          glow(ctx, A_LAMP[0], A_LAMP[1], 230, F.tn.warm, k);
          ctx.beginPath(); ctx.arc(A_LAMP[0], A_LAMP[1], 37, 0, TAU); ctx.fillStyle = alpha(mix(F.tn.lite, F.tn.gold, 0.5), 0.9 * k); ctx.fill();
        } },
        { front: true, draw(ctx, F) {   // the lightning bolt, only on the flashes
          if (F.reduced) return;
          const on = [a(0, 0.75), a(0, 1.0)].some((q) => F.t >= q && F.t < q + 0.12);
          if (!on) return;
          const pts = [[820, 0], [780, 90], [835, 120], [770, 230], [820, 250], [760, 360]];
          for (const [lw, col] of [[16, alpha(F.tn.lite, 0.35)], [6, F.tn.lite]]) {
            ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
            ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'miter'; ctx.stroke();
          }
        } },
      ],
      sfx: [{ word: 'KRAKK', t: a(0, 0.75), at: [640, 190] }],
      cast: [
        { src: 'kabir-startled', side: 'left', t0: a(1), t1: a(3) },
        { src: 'kabir-shrug', side: 'left', t0: a(3), t1: T.end, h: 0.9 },
        { src: 'ajji-chair', side: 'right', t0: a(2), t1: a(4) },
        { src: 'ajji-head-amused', side: 'right', t0: a(4), t1: T.end, h: 0.78 },
      ],
      inserts: [
        { t0: a(3, 0.3), t1: T.end, w: 420, h: 260, draw(ctx, F) {   // the lab box: a lemon, two plates, a tiny LED that lights
          const { t, tn } = F;
          const img = F.img('prop-lemon-half');
          if (img) ctx.drawImage(img, -110, -40, 150, 148);
          const pin = ramp(t, a(4, 0.2), 0.7);
          ctx.beginPath(); ctx.rect(-76, -60 + 60 * (1 - pin) - 40, 14, 90); inked(ctx, tn, tn.copper, 3);
          ctx.beginPath(); ctx.rect(-12, -60 + 60 * (1 - pin) - 40, 14, 90); inked(ctx, tn, tn.zinc, 3);
          const wireK = ramp(t, a(4, 0.8), 0.5);
          if (wireK > 0) {
            ctx.globalAlpha *= wireK;
            wire(ctx, tn, [-69, -100], [110, -60], 60, tn.copper, 4);
            wire(ctx, tn, [-5, -100], [130, -60], 30, tn.zinc, 4);
            ctx.globalAlpha /= wireK;
          }
          bulb(ctx, F, 120, -76, 16, ramp(t, a(4, 1.2), 0.4) * 0.8);
          label(ctx, F.c, '+ your head', 120, 90, 24, tn.gold, 'center');
        } },
      ],
    };
  },

  // The lantern goes up on the hook and lights the room; then the number.
  'h1-out': (T) => {
    const a = at(T), on = a(0, 1.1);
    const k = (F) => ramp(F.t, on, 0.5);
    const hangY = (F) => B_HOOK[1] + 70 + (F.reduced ? 0 : 230 * (1 - backE((F.t - 0.1) / 0.9)));
    return {
      bg: [[0, 'B']], night: [[0, 0.62], [on, 0.62], [on + 0.6, 0.45]],
      cam: [[0, 720, 380, 1.15, 755], [a(0, 1.4), 755, 340, 1.45, 755], [a(2), 760, 360, 1.25, 755], [T.end, 760, 350, 1.3, 755]],
      world: [{ front: true, draw(ctx, F) {
        const sw = F.reduced ? 0 : 0.14 * Math.exp(-(F.t - 1) * 0.9) * Math.sin(F.t * 3.4);
        ctx.save(); ctx.translate(B_HOOK[0], B_HOOK[1]); ctx.rotate(F.t > 1 ? sw : 0); ctx.translate(-B_HOOK[0], -B_HOOK[1]);
        lantern(ctx, F, B_HOOK[0], hangY(F), 1.0, k(F));
        ctx.restore();
        if (!F.reduced) {   // a ring as it lights
          const u = (F.t - on) / 0.9;
          if (u > 0 && u < 1) { ctx.strokeStyle = alpha(F.tn.gold, 0.9 * (1 - u)); ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(B_HOOK[0], hangY(F) - 38, 30 + 140 * sm(u), 0, TAU); ctx.stroke(); }
        }
      }, light(F) { return [[B_HOOK[0], hangY(F) - 30, 520, k(F)]]; } }],
      cast: [
        { src: 'kabir-triumph', side: 'left', t0: 0.2, t1: a(2) },
        { src: 'ajji-head-amused', side: 'right', t0: a(1), t1: T.end, h: 0.78 },
        { src: 'kabir-point', side: 'left', t0: a(2), t1: T.end },
      ],
      inserts: [
        { t0: a(1, 0.4), t1: a(2), w: 380, h: 240, side: 'right', draw(ctx, F) {   // write it down: the notebook, a line being written
          const img = F.img('prop-notebook-open');
          if (img) ctx.drawImage(img, -170, -101, 340, 202);
          const u = ramp(F.t, a(1, 0.9), 1.6);
          ctx.strokeStyle = F.tn.dark; ctx.lineWidth = 3; ctx.lineCap = 'round';
          ctx.beginPath();
          for (let i = 0; i <= 40 * u; i++) { const x = -130 + i * 2.6, y = -40 + Math.sin(i * 1.3) * 4; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
          ctx.stroke();
        } },
        { t0: a(2, 0.2), t1: T.end, w: 440, h: 250, side: 'right', draw(ctx, F) {   // one jar: too little; three in a row: the number
          const { t, tn, c } = F;
          const V = fillNum('v', F.fills), three = ramp(t, a(2, 0.4), by(T, 2, 0.4));
          for (let i = 0; i < 3; i++) jarIcon(ctx, F, -150 + i * 70, 70, 0.8, 0.6, { col: alpha(tn.gold, i === 0 || three > 0.5 ? 0.85 : 0.2) });
          const val = V * (1 / 3 + (2 / 3) * three);
          // the dial
          const cx = 110, cy = 50, R = 90;
          ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, TAU); ctx.lineTo(cx + R, cy); ctx.closePath(); inked(ctx, tn, alpha(tn.lite, 0.95), 4);
          ctx.beginPath(); ctx.arc(cx, cy, R - 14, Math.PI, Math.PI * 1.33); ctx.strokeStyle = tn.hot; ctx.lineWidth = 10; ctx.stroke();
          ctx.beginPath(); ctx.arc(cx, cy, R - 14, Math.PI * 1.33, TAU); ctx.strokeStyle = tn.leaf; ctx.lineWidth = 10; ctx.stroke();
          const ang = Math.PI + Math.PI * cl(val / (V * 1.2));
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * (R - 22), cy + Math.sin(ang) * (R - 22));
          ctx.strokeStyle = tn.dark; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
          label(ctx, c, (three >= 0.99 ? fillLine('{v}', F.fills) : val.toFixed(2)) + ' V', cx, cy - 116 + 2, 34, tn.gold);
          label(ctx, c, three < 0.5 ? '1 jar' : '3 jars', -80, -70, 24, tn.lite);
        } },
      ],
    };
  },

  // The radio crackles in from the verandah; then Ajji and the radio that needs feeding.
  'h2-in': (T) => {
    const a = at(T), sw = a(1);
    return {
      bg: [[0, 'B'], [sw, 'C']], rain: [[0, 0], [sw - 0.01, 0], [sw, 1]],
      night: [[0, 0.45], [sw - 0.01, 0.45], [sw, 0.3]],
      cam: [[0, 755, 330, 1.3, 755], [a(0, 1.6), 300, 380, 1.22, 140], [sw - 0.01, 300, 380, 1.22, 140], [sw, 620, 470, 1.5, 600], [a(2), 560, 460, 1.2, 600], [T.end, 590, 460, 1.28, 600]],
      world: [
        { front: true, draw(ctx, F) {
          if (F.t >= sw) return;
          lantern(ctx, F, B_HOOK[0], B_HOOK[1] + 70, 1, 1);
          radioFx(ctx, F, 40, 380, 'crackle', ramp(F.t, 0.4, 0.4), { dir: Math.PI / 2, s: 1.5 });
        }, light(F) { return F.t < sw ? [[B_HOOK[0], B_HOOK[1] + 40, 520, 1]] : []; } },
        { front: true, draw(ctx, F) {
          if (F.t < sw) return;
          // the radio sputters: it wants more than it is getting
          radioFx(ctx, F, C_RADIO[0], C_RADIO[1] - 10, 'crackle', 0.75, { s: 0.9 });
          // a radio shouts: the big dashed arcs it needs
          const need = win(F.t, a(3, 1.0), T.end + 1, 0.4);
          if (need > 0) radioFx(ctx, F, C_RADIO[0], C_RADIO[1] - 10, 'waves', need, { dash: true, n: 3, s: 1.3, col: F.tn.gold });
        } },
      ],
      sfx: [{ word: 'KRRSHH', t: a(0, 0.6), at: [280, 260] }],
      cast: [
        { src: 'ajji-head-thinking', side: 'right', t0: sw + 0.2, t1: a(3), h: 0.78 },
        { src: 'ajji-head-explaining', side: 'right', t0: a(3), t1: T.end, h: 0.78 },
        { src: 'kabir-hands-cupped', side: 'left', t0: a(2), t1: T.end, hold(ctx, F, w, h) {
          // the lantern in his cupped hands, whispering: tiny arcs
          const x = w * 0.6, y = h * 0.62, s = h / 640;
          lantern(ctx, F, x, y, s * 1.25, 1, { hang: false });
          if (F.t > a(3, 0.3)) radioFx(ctx, F, x, y - 50 * s, 'waves', 0.55, { n: 2, s: s * 0.45, col: F.tn.gold });
        } },
      ],
      inserts: [
        { t0: sw + 0.5, t1: a(2), w: 300, h: 260, draw(ctx, F) {   // half past ten
          const u = ramp(F.t, sw + 0.8, 1.6);
          clockFace(ctx, F, 0, -10, 95, 10, 30 * u + (1 - u) * 5);
          label(ctx, F.c, '10:30', 0, 112, 30, F.tn.gold);
        } },
      ],
    };
  },

  // The warning comes through, loud and clear.
  'h2-out': (T) => {
    const a = at(T);
    return {
      bg: [[0, 'C']], rain: 1, night: [[0, 0.3]],
      cam: [[0, 600, 500, 1.75, 600], [a(1), 600, 470, 1.35, 600], [a(2), 620, 450, 1.2, 600], [T.end, 640, 450, 1.25, 610]],
      world: [{ front: true, draw(ctx, F) {
        glow(ctx, C_RADIO[0] + 28, C_RADIO[1] + 8, 60, F.tn.gold, 0.8);
        radioFx(ctx, F, C_RADIO[0], C_RADIO[1] - 10, 'waves', 1, { n: 4, s: 1 });
      }, light(F) { return [[C_RADIO[0], C_RADIO[1], 260, 0.8]]; } }],
      cast: [
        { src: 'ajji-head-amused', side: 'right', t0: a(1), t1: T.end, h: 0.78 },
        { src: 'kabir-triumph', side: 'left', t0: a(2), t1: T.end },
      ],
      inserts: [
        { t0: a(2, 0.2), t1: T.end, w: 460, h: 260, draw(ctx, F) {   // bigger plates, more current
          const { t, tn, c } = F;
          const g = ramp(t, a(2, 0.3), by(T, 2, 0.3));
          const ph = 60 + 60 * g, pw = 12 + 10 * g;
          ctx.beginPath(); ctx.rect(-170 - pw / 2, 40 - ph, pw, ph); inked(ctx, tn, tn.copper, 3);
          ctx.beginPath(); ctx.rect(-110 - pw / 2, 40 - ph, pw, ph); inked(ctx, tn, tn.zinc, 3);
          const loop = [[-110, 40 - ph], [-110, -100], [60, -100], [60, 70], [-170, 70], [-170, 40 - ph]];
          ctx.strokeStyle = alpha(tn.lite, 0.7); ctx.lineWidth = 4; ctx.beginPath(); loop.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
          dotsAlong(ctx, F, loop, 6 + Math.round(8 * g), 50 + 170 * g, tn.water, 6);
          const ma = fillNum('ma', F.fills);
          label(ctx, c, (g >= 0.99 ? fillLine('{ma}', F.fills) : (ma * (0.35 + 0.65 * g)).toFixed(1)) + ' mA', 150, -20, 40, tn.gold);
          radioFx(ctx, F, 150, 60, 'waves', 0.4 + 0.6 * g, { n: 3, s: 0.35 });
        } },
      ],
    };
  },

  // Two jars become one in his head; then the bare wire across the bench.
  'h3-in': (T) => {
    const a = at(T), sw = a(2);
    const lay = (F) => ramp(F.t, a(2, 0.6), 1.2);
    return {
      bg: [[0, 'C'], [sw, 'D']], rain: [[0, 1], [sw - 0.01, 1], [sw, 0]], night: [[0, 0.3], [sw - 0.01, 0.3], [sw, 0.3]],
      cam: [[0, 600, 470, 1.3, 600], [sw - 0.01, 610, 460, 1.3, 600], [sw, 260, 520, 1.35, 260], [T.end, 260, 540, 1.55, 260]],
      world: [
        { front: true, draw(ctx, F) { if (F.t < sw) radioFx(ctx, F, C_RADIO[0], C_RADIO[1] - 10, 'waves', 0.6, { n: 3 }); } },
        { draw(ctx, F) {
          if (F.t < sw) return;
          benchRow(ctx, F, { zinc: 1 });
          const r = shortWire(ctx, F, lay(F), 0);
          if (r && !F.reduced) {   // two sparks where it touches
            const u = (F.t - a(2, 1.8)) / 0.6;
            if (u > 0 && u < 1) for (const p of [r.a, r.b]) { ctx.strokeStyle = alpha(F.tn.gold, 1 - u); ctx.lineWidth = 4; for (let i = 0; i < 6; i++) { const an = i * TAU / 6; ctx.beginPath(); ctx.moveTo(p[0] + Math.cos(an) * 10, p[1] + Math.sin(an) * 10); ctx.lineTo(p[0] + Math.cos(an) * (16 + 30 * u), p[1] + Math.sin(an) * (16 + 30 * u)); ctx.stroke(); } }
          }
        } },
      ],
      cast: [
        { src: 'kabir-head-thinking', side: 'left', t0: 0.2, t1: sw, h: 0.78 },
        { src: 'ajji-head-surprised', side: 'right', t0: a(1), t1: sw, h: 0.78 },
        { src: 'kabir-hands-busy', side: 'left', t0: sw, t1: T.end },
      ],
      inserts: [
        { t0: 0.4, t1: sw, w: 420, h: 240, draw(ctx, F) {   // two jars slide together into one
          const { t, tn } = F;
          const m = ramp(t, 1.0, 1.2), wob = F.reduced ? 0 : Math.sin(t * 9) * 0.12 * win(t, a(1), sw, 0.2);
          jarIcon(ctx, F, -60 + 60 * m, 70, 1, 0.6);
          ctx.save(); ctx.globalAlpha *= 1 - m; jarIcon(ctx, F, 60 - 60 * m, 70, 1, 0.6); ctx.restore();
          ctx.strokeStyle = alpha(tn.lite, 0.8); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-160, 70); ctx.lineTo(160, 70); ctx.stroke();
          label(ctx, F.c, m > 0.5 ? '1 jar?' : '2 jars', 0, -70, 30, tn.gold);
          if (wob) label(ctx, F.c, '?', 120 + 6 * Math.sin(t * 9), -10, 40, tn.hot);
        } },
      ],
    };
  },

  // The bare wire glows, the zinc goes, the radio is silent; then the ledger.
  'h3-out': (T) => {
    const a = at(T);
    const heat = (F) => ramp(F.t, 0.2, 0.9) * (1 - 0.15 * ramp(F.t, a(2), 1));
    return {
      bg: [[0, 'D']], night: [[0, 0.4]],
      cam: [[0, 260, 520, 1.55, 260], [a(1), 280, 510, 1.4, 260], [a(2), 300, 480, 1.2, 260], [T.end, 300, 480, 1.25, 260]],
      world: [{ draw(ctx, F) {
        benchRow(ctx, F, { zinc: 1 - 0.5 * ramp(F.t, 0.4, a(2) - 0.4), hot: heat(F) * 0.6 });
        const r = shortWire(ctx, F, 1, heat(F));
        // the same electrons, racing round the short way and only warming the wire
        if (r) dotsAlong(ctx, F, [r.a, [r.a[0], r.y], [r.b[0], r.y], r.b], 9, 360, alpha(F.tn.gold, 0.9), 5);
      }, light(F) { return [[260, 480, 420, heat(F)]]; } }],
      cast: [
        { src: 'kabir-head-wary', side: 'left', t0: 0.2, t1: a(2), h: 0.78 },
        { src: 'ajji-head-explaining', side: 'right', t0: a(1), t1: T.end, h: 0.78 },
        { src: 'kabir-count-fingers', side: 'left', t0: a(2), t1: T.end },
      ],
      inserts: [
        { t0: 0.5, t1: a(2), w: 360, h: 220, side: 'right', draw(ctx, F) {   // the radio: its sound dies away, nothing reaches it
          const { t, tn } = F;
          rr(ctx, -70, -10, 140, 84, 12); inked(ctx, tn, mix(tn.copper, tn.dark, 0.4), 4);
          ctx.beginPath(); ctx.arc(36, 32, 22, 0, TAU); inked(ctx, tn, tn.smoke, 3);
          ctx.fillStyle = alpha(tn.dark, 0.6); ctx.fillRect(-56, 6, 60, 52);
          radioFx(ctx, F, 0, -10, 'waves', 1 - ramp(t, 0.8, 1.2), { n: 3, s: 0.5 });
          ctx.save(); ctx.setLineDash([10, 9]); ctx.strokeStyle = alpha(tn.lite, 0.6); ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(-170, 60); ctx.lineTo(-70, 40); ctx.stroke(); ctx.restore();
          if (t > 1.8) label(ctx, F.c, '...', 0, -60, 40, tn.lite);
        } },
        { t0: a(2, 0.2), t1: T.end, w: 520, h: 200, draw(ctx, F) {
          const k = ramp(F.t, a(2, 0.35), by(T, 2, 0.35));
          bars(ctx, F, -240, -36, 480, [['To the job', fillNum('job', F.fills, true), F.tn.leaf, fillLine('{job}', F.fills)], ['To heat', fillNum('heat', F.fills, true), F.tn.hot, fillLine('{heat}', F.fills)]], k);
        } },
      ],
    };
  },

  // The lantern dims; the ball rolls down its hill; the packet and the stove flare.
  'h4-in': (T) => {
    const a = at(T), sw = a(2);
    const dim = (F) => 1 - 0.7 * ramp(F.t, 0.3, Math.max(1.5, a(1) - 0.5)) - (F.reduced ? 0 : 0.12 * Math.max(0, Math.sin(F.t * 7.3) * Math.sin(F.t * 3.1)));
    const fire = (F) => ramp(F.t, a(2, 0.9), 0.6);
    return {
      bg: [[0, 'D']], night: [[0, 0.4], [a(1), 0.6], [sw, 0.5]],
      cam: [[0, 380, 520, 1.5, 400], [a(1), 400, 480, 1.2, 400], [sw, 420, 480, 1.2, 400], [a(2, 0.9), 1150, 560, 1.6, 1186], [T.end, 1150, 560, 1.65, 1186]],
      world: [
        { draw(ctx, F) { benchRow(ctx, F, { zinc: 0.6 }); } },
        { front: true, draw(ctx, F) { lantern(ctx, F, 410, 470, 0.95, dim(F), { hang: false }); }, light(F) { return [[410, 440, 460, dim(F)]]; } },
        { front: true, draw(ctx, F) {   // the stove's blue flame grows when he lights it
          const k = fire(F), fl = F.reduced ? 1 : 1 + 0.1 * Math.sin(F.t * 15);
          if (k <= 0.01) return;
          glow(ctx, D_STOVE[0], D_STOVE[1] - 10, 160 * k, F.tn.warm, 0.8 * k);
          const h = (24 + 40 * k) * fl;
          for (const [w, col] of [[22, alpha(F.tn.water, 0.85)], [11, alpha(F.tn.lite, 0.9)]]) {
            ctx.beginPath(); ctx.moveTo(D_STOVE[0] - w, D_STOVE[1] + 6); ctx.quadraticCurveTo(D_STOVE[0] - w, D_STOVE[1] - h * 0.5, D_STOVE[0], D_STOVE[1] - h);
            ctx.quadraticCurveTo(D_STOVE[0] + w, D_STOVE[1] - h * 0.5, D_STOVE[0] + w, D_STOVE[1] + 6); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
          }
        }, light(F) { return [[D_STOVE[0], D_STOVE[1] - 20, 340, fire(F)]]; } },
      ],
      cast: [
        { src: 'kabir-head-wary', side: 'left', t0: 0.2, t1: sw, h: 0.78 },
        { src: 'ajji-head-thinking', side: 'right', t0: a(1), t1: sw, h: 0.78 },
        { src: 'kabir-triumph', side: 'left', t0: sw, t1: T.end, hold(ctx, F, w, h) { packet(ctx, F.tn, w * 0.84, h * 0.2, h / 520); } },
      ],
      inserts: [
        { t0: a(1, 0.2), t1: sw, w: 440, h: 240, side: 'right', draw(ctx, F) {   // a ball rolls to the bottom of its hill and stays
          const { tn, t } = F;
          const f = (x) => 60 - 120 * (1 - sm((x + 180) / 300));
          ctx.beginPath(); ctx.moveTo(-200, f(-200));
          for (let x = -200; x <= 200; x += 8) ctx.lineTo(x, f(x));
          ctx.lineTo(200, 100); ctx.lineTo(-200, 100); ctx.closePath();
          ctx.fillStyle = alpha(tn.leaf, 0.35); ctx.fill(); ctx.strokeStyle = tn.leaf; ctx.lineWidth = 5; ctx.stroke();
          const u = F.reduced ? 1 : ramp(t, a(1, 0.6), 1.8);
          const bx = -180 + 300 * u + (F.reduced ? 0 : 6 * Math.sin(t * 6) * Math.max(0, 1 - (t - a(1, 2.4)) * 1.5) * (u >= 1 ? 1 : 0));
          const by = f(Math.min(120, bx)) - 22;
          ctx.beginPath(); ctx.arc(bx, by, 22, 0, TAU); inked(ctx, tn, tn.gold, 4);
          label(ctx, F.c, 'bottom', 150, 82, 24, tn.lite);
        } },
      ],
    };
  },

  // The clock reaches four with a sliver of zinc; then the hot jar that empties fast.
  'h4-out': (T) => {
    const a = at(T), sw = a(1);
    return {
      bg: [[0, 'D'], [sw, 'E']], rain: [[0, 0], [sw - 0.01, 0], [sw, 0.45]], night: [[0, 0.5], [sw - 0.01, 0.5], [sw, 0.22]],
      cam: [[0, 380, 520, 1.45, 400], [sw - 0.01, 380, 500, 1.35, 400], [sw, 700, 420, 1.12, 720], [T.end, 700, 420, 1.2, 720]],
      world: [
        { draw(ctx, F) { if (F.t < sw) benchRow(ctx, F, { zinc: 0.12 }); } },
        { front: true, draw(ctx, F) { if (F.t < sw) lantern(ctx, F, 410, 470, 0.95, 0.3, { hang: false }); }, light(F) { return F.t < sw ? [[410, 440, 300, 0.4]] : []; } },
      ],
      cast: [
        { src: 'kabir-chin-in-hands', side: 'left', t0: 0.2, t1: sw, h: 0.78 },
        { src: 'ajji-head-amused', side: 'right', t0: sw + 0.2, t1: T.end, h: 0.78 },
      ],
      inserts: [
        { t0: 0.4, t1: sw, w: 460, h: 250, side: 'right', draw(ctx, F) {   // the clock to four, the zinc bar down to what is left
          const { t, tn } = F;
          const u = ramp(t, 0.5, by(T, 0, 0.5));
          clockFace(ctx, F, -120, 0, 90, 2 + 2 * u, 0);
          const left = fillNum('left', F.fills, true), v = 1 - (1 - left) * u;
          ctx.fillStyle = alpha(tn.lite, 0.14); ctx.fillRect(50, -90, 60, 180);
          ctx.fillStyle = tn.zinc; ctx.fillRect(50, 90 - 180 * v, 60, 180 * v);
          ctx.strokeStyle = tn.lite; ctx.lineWidth = 3; ctx.strokeRect(50, -90, 60, 180);
          label(ctx, F.c, 'zinc', 80, -110, 24, tn.lite);
          label(ctx, F.c, u >= 0.99 ? fillLine('{left}', F.fills) : Math.round(v * 100) + '%', 170, 60, 30, tn.gold);
        } },
        { t0: sw + 0.4, t1: T.end, w: 420, h: 250, draw(ctx, F) {   // hot jar empties fast, cool jar slow
          const { t, tn, reduced } = F;
          const u = cl((t - sw - 0.8) / 2.6);
          jarIcon(ctx, F, -90, 80, 1.4, 0.85 - 0.8 * u, { hot: 0.9 });
          jarIcon(ctx, F, 90, 80, 1.4, 0.85 - 0.2 * u);
          if (!reduced) for (let i = 0; i < 3; i++) wisp(ctx, tn, -110 + i * 20, -60, (t * 0.8 + i / 3) % 1, 70, tn.hot);
          label(ctx, F.c, 'hot', -90, 112, 26, tn.hot);
          label(ctx, F.c, 'cool', 90, 112, 26, tn.water);
        } },
      ],
    };
  },

  // Kabir pedals; the wheel turns and the jars fill; laddoos go in.
  'h5-in': (T) => {
    const a = at(T);
    const crank = (F) => (F.reduced ? 0.6 : F.t * 5.2);
    const level = (F) => 0.15 + 0.7 * ramp(F.t, 0.3, T.end - 0.8);
    const JX = [522, 580, 638], JB = 566, JS = 0.5;   // raised to sit clear of the subtitle band
    return {
      bg: [[0, 'E']], rain: 0.45, night: [[0, 0.22]],
      cam: [[0, 280, 470, 1.55, 260], [a(1), 470, 430, 1.15, 440], [T.end, 480, 430, 1.2, 440]],
      world: [
        { draw(ctx, F) {   // the dynamo wire to the jars on the floor, the jars filling
          const { tn } = F;
          wire(ctx, tn, [E_BIKE.rear[0] + 40, E_BIKE.rear[1] - 60], [JX[0] - 24 * JS, JB - 140 * JS], -40, tn.copper, 4);
          for (const x of JX) cellJar(ctx, F, x, JB, JS, { level: level(F) });
          for (let i = 0; i < 2; i++) wire(ctx, tn, plateTop(JX[i], JB, JS, 1), plateTop(JX[i + 1], JB, JS, -1), 20, tn.copper, 4);
          // charge running into the pack
          dotsAlong(ctx, F, [[E_BIKE.rear[0] + 40, E_BIKE.rear[1] - 60], [JX[0] - 24 * JS, JB - 140 * JS]], 5, 160, tn.gold, 5);
        } },
        { front: true, draw(ctx, F) {   // the wheel spinning, the crank going round, Kabir riding
          const { tn, t } = F;
          const cr = crank(F);
          ctx.save(); ctx.strokeStyle = alpha(tn.lite, 0.55); ctx.lineWidth = 4; ctx.lineCap = 'round';
          for (let i = 0; i < 3; i++) { const an = cr * 1.6 + i * TAU / 3; ctx.beginPath(); ctx.arc(E_BIKE.rear[0], E_BIKE.rear[1], 70, an, an + 0.7); ctx.stroke(); }
          ctx.restore();
          const p = kabirPose('sit', t);
          p.lean = 0.12; p.hipN = 1.1 + 0.45 * Math.sin(cr); p.kneeN = 1.2 - 0.6 * Math.cos(cr);
          p.hipF = 1.1 - 0.45 * Math.sin(cr); p.kneeF = 1.2 + 0.6 * Math.cos(cr);
          p.shN = 1.15; p.elN = 0.25; p.shF = 1.05; p.elF = 0.25;
          rigKabir(ctx, F, E_BIKE.seat[0] + 10, 610, 330, p, { face: 1, expr: 'delighted' });
          // the crank arm over the painted chain wheel
          const cx = E_BIKE.crank[0], cy = E_BIKE.crank[1];
          for (const sd of [0, Math.PI]) {
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(cr + sd) * 34, cy + Math.sin(cr + sd) * 34);
            ctx.strokeStyle = tn.dark; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke();
          }
          // laddoos hopping from the plate to Kabir (line 2)
          for (let i = 0; i < 6; i++) {
            const t0 = a(1, 0.4 + i * 0.6), u = (t - t0) / 0.8;
            if (u < 0 || u > 1) continue;
            const x = E_PLATE[0] + (E_BIKE.seat[0] + 60 - E_PLATE[0]) * u, y = E_PLATE[1] - 30 + (220 - E_PLATE[1] + 30) * u - 200 * Math.sin(Math.PI * u);
            laddoo(ctx, tn, x, y, 18, 1 - ramp(u, 0.8, 0.2));
          }
        } },
      ],
      cast: [
        { src: 'ajji-head-explaining', side: 'right', t0: a(1), t1: T.end, h: 0.78 },
      ],
      inserts: [
        { t0: a(1, 0.3), t1: T.end, w: 420, h: 200, draw(ctx, F) {   // count both: laddoos in, light out
          const { t, tn } = F;
          const nIn = Math.min(6, Math.max(0, Math.floor((t - a(1, 0.4)) / 0.6) + 1));
          laddoo(ctx, tn, -150, -40, 26);
          label(ctx, F.c, 'in: ' + nIn, -100, -40, 32, tn.lite, 'left');
          bulb(ctx, F, -150, 50, 22, 0.6);
          label(ctx, F.c, 'out: ' + Math.max(0, nIn - 2), -100, 50, 32, tn.lite, 'left');
          dotsAlong(ctx, F, [[60, -40], [160, -40], [160, 50], [60, 50]], 4, 90, tn.gold, 6);
        } },
      ],
    };
  },

  // Laddoos in: only some are stored, the rest go off as heat. Uphill always costs more.
  'h5-out': (T) => {
    const a = at(T);
    return {
      bg: [[0, 'E']], rain: 0.25, night: [[0, 0.15]],
      cam: [[0, 640, 420, 1.12, 720], [T.end, 660, 420, 1.22, 720]],
      cast: [
        { src: 'kabir-head-wary', side: 'left', t0: 0.2, t1: a(1), h: 0.78 },
        { src: 'ajji-head-amused', side: 'right', t0: a(1), t1: T.end, h: 0.78 },
      ],
      inserts: [
        { t0: 0.4, t1: a(1), w: 480, h: 260, draw(ctx, F) {
          const { t, tn } = F;
          const E = Math.max(1, Math.min(12, Math.round(fillNum('eff', F.fills)))), S = Math.max(0, Math.min(E, Math.round(fillNum('st', F.fills))));
          const sp = 380 / E, gap = Math.max(0.04, Math.min(0.22, (0.55 * T.d[0] - 0.5 - 0.45) / Math.max(1, E - 1)));
          let stored = 0;
          for (let i = 0; i < E; i++) {
            const t0 = 0.5 + i * gap, u = cl((t - t0) / 0.45);
            const x0 = -200 + sp * (i + 0.5), y0 = -80;
            if (i < S) {   // into the jar
              if (u >= 1) stored++;
              laddoo(ctx, tn, x0 + (120 - x0) * sm(u), y0 + 150 * sm(u), 16, 1 - ramp(u, 0.85, 0.15));
            } else {       // off as heat
              laddoo(ctx, tn, x0, y0, 16, 1 - u);
              if (!F.reduced) wisp(ctx, tn, x0, y0 + 10, u, 60, tn.hot);
            }
          }
          jarIcon(ctx, F, 120, 110, 1.2, 0.1 + 0.75 * stored / E, { col: tn.gold });
          label(ctx, F.c, fillLine('{eff}', F.fills) + ' in', -140, 40, 30, tn.lite);
          label(ctx, F.c, (stored >= S ? fillLine('{st}', F.fills) : String(stored)) + ' stored', -140, 90, 30, tn.gold);
        } },
        { t0: a(1, 0.2), t1: T.end, w: 440, h: 240, draw(ctx, F) {   // uphill: pushed up, it slips back a little each time
          const { t, tn } = F;
          ctx.beginPath(); ctx.moveTo(-200, 90); ctx.lineTo(200, -70); ctx.lineTo(200, 100); ctx.lineTo(-200, 100); ctx.closePath();
          ctx.fillStyle = alpha(tn.leaf, 0.35); ctx.fill(); ctx.strokeStyle = tn.leaf; ctx.lineWidth = 5; ctx.stroke();
          const ph = F.reduced ? 0.7 : ((t - a(1)) / 1.4) % 1, cyc = F.reduced ? 1 : Math.floor((t - a(1)) / 1.4);
          const base = Math.min(0.75, 0.15 * cyc), u = base + (ph < 0.7 ? 0.25 * sm(ph / 0.7) : 0.25 - 0.1 * sm((ph - 0.7) / 0.3));
          const x = -180 + 360 * u, y = 82 - 152 * u;
          laddoo(ctx, tn, x, y - 22, 22);
          label(ctx, F.c, 'uphill', -110, -40, 26, tn.lite);
        } },
      ],
    };
  },

  // Dawn: the fan turns, Kabir sleeps under his light, the diya is burned out; the ledger; the seed.
  'fin-out': (T) => {
    const a = at(T);
    const LED = [430, 250];
    return {
      bg: [[0, 'F']], night: [[0, 0.06]],
      cam: [[0, 672, 384, 1, 560], [a(0, 2.4), 600, 420, 1.12, 480], [a(1), 965, 590, 2.1, 965], [a(2) - 0.3, 965, 590, 2.2, 965], [a(2, 0.6), 672, 384, 1.05, 560], [a(3), 600, 420, 1.1, 480], [T.end, 600, 420, 1.15, 480]],
      world: [
        { draw(ctx, F) {   // the soot on the wall over the cold diya, a last thread of smoke
          const { tn, t } = F;
          const g = ctx.createRadialGradient(F_DIYA[0] - 20, F_DIYA[1] - 110, 6, F_DIYA[0] - 20, F_DIYA[1] - 110, 110);
          g.addColorStop(0, alpha(tn.dark, 0.6)); g.addColorStop(1, alpha(tn.dark, 0));
          ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(F_DIYA[0] - 20, F_DIYA[1] - 100, 70, 120, 0, 0, TAU); ctx.fill();
          const u = F.reduced ? 0.4 : ((t - a(1)) / 2.6) % 1;
          if (t > a(1) - 0.5) for (let i = 0; i < 4; i++) {
            const ui = cl(u * 1.2 - i * 0.08);
            const y = F_DIYA[1] - 30 - 140 * ui, x = F_DIYA[0] - 25 + Math.sin(ui * 5 + i) * 12 * ui;
            ctx.fillStyle = alpha(tn.smoke, 0.45 * (1 - ui) * Math.min(1, ui * 6));
            ctx.beginPath(); ctx.arc(x, y, 5 + 10 * ui, 0, TAU); ctx.fill();
          }
        } },
        { draw(ctx, F) {   // the fan: a turning blur over the painted blades
          const { tn, t, reduced } = F;
          ctx.save(); ctx.translate(F_FAN[0], F_FAN[1]); ctx.scale(1, 0.24);
          ctx.fillStyle = alpha(tn.lite, 0.18); ctx.beginPath(); ctx.arc(0, 0, 170, 0, TAU); ctx.fill();
          const a0 = reduced ? 0.4 : t * 7;
          for (let i = 0; i < 3; i++) {
            const an = a0 + i * TAU / 3;
            ctx.strokeStyle = alpha(tn.lite, 0.55); ctx.lineWidth = 16; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.arc(0, 0, 120, an, an + 0.5); ctx.stroke();
          }
          ctx.restore();
        } },
        { front: true, draw(ctx, F) {   // Kabir asleep under his light
          const { tn, t, reduced } = F;
          lantern(ctx, F, LED[0], LED[1], 0.9, 0.75);
          const p = kabirPose('sit', 0.4);
          p.headTilt = 0.32; p.lean = 0.18; p.shN = 0.4; p.elN = 1.3; p.shF = 0.35; p.elF = 1.3;
          rigKabir(ctx, F, LED[0] - 10, 600, 300, p, { face: 1, expr: 'blink', blink: false });
          if (!reduced) for (let i = 0; i < 3; i++) {
            const u = ((t * 0.45) + i / 3) % 1;
            ctx.globalAlpha = Math.sin(Math.PI * u);
            label(ctx, F.c, 'z', LED[0] + 70 + 40 * u, 330 - 90 * u, 22 + 14 * u, tn.lite);
            ctx.globalAlpha = 1;
          }
        }, light(F) { return [[LED[0], LED[1] - 30, 300, 0.6]]; } },
      ],
      cast: [
        { src: 'ajji-head-thinking', side: 'right', t0: a(3), t1: T.end, h: 0.78 },
      ],
      inserts: [
        { t0: a(2, 0.4), t1: a(3), w: 520, h: 200, side: 'right', draw(ctx, F) {
          const k = ramp(F.t, a(2, 0.5), by(T, 2, 0.5));
          bars(ctx, F, -240, -36, 480, [['To the jobs', fillNum('njob', F.fills, true), F.tn.leaf, fillLine('{njob}', F.fills)], ['To heat', fillNum('nheat', F.fills, true), F.tn.hot, fillLine('{nheat}', F.fills)]], k);
        } },
        { t0: a(3, 0.3), t1: T.end + 2, w: 460, h: 260, side: 'right', draw(ctx, F) {   // the seed: two halves apart, the electron the long way round
          const { tn, t } = F;
          for (const sd of [-1, 1]) {
            ctx.beginPath(); ctx.ellipse(sd * 46, 40, 34, 54, sd * 0.15, 0, TAU); inked(ctx, tn, mix(tn.leaf, tn.gold, 0.45), 4);
          }
          const loop = [[-46, -10], [-46, -50], [-160, -50], [-160, -95], [160, -95], [160, -50], [46, -50], [46, -10]];
          ctx.strokeStyle = alpha(tn.lite, 0.75); ctx.lineWidth = 4; ctx.beginPath(); loop.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
          bulb(ctx, F, 0, -95, 16, 0.5 + 0.5 * Math.abs(Math.sin(t * 2.2)));
          dotsAlong(ctx, F, loop, 5, 120, tn.water, 6);
          label(ctx, F.c, 'half', -46, 112, 22, tn.lite);
          label(ctx, F.c, 'half', 46, 112, 22, tn.lite);
        } },
      ],
    };
  },
};

// -- The renderer -------------------------------------------------------------------------

/** Every image a film needs: name -> URL. */
export function filmArt(spec) {
  const out = {};
  for (const [, id] of spec.bg || []) out['bg-' + id] = new URL('../../media/light-till-dawn/bg-' + id + '.jpg', import.meta.url).href;
  const cut = (n) => new URL('../../story/cast/cutouts/' + n + '.webp', import.meta.url).href;
  for (const q of spec.cast || []) out[q.src] = cut(q.src);
  for (const n of ['prop-lemon-half', 'prop-notebook-open']) out[n] = cut(n);
  return out;
}

/** Camera at film time t for viewport V { w, h, mode }: world centre and scale. */
function camera(spec, t, V, reduced) {
  const [ww, wh] = WORLD;
  const keys = spec.cam || [[0, ww / 2, wh / 2, 1]];
  const port = V.mode === 'port';
  const pick = (i) => keys.map((k) => [k[0], i === 1 && port && k[4] != null ? k[4] : k[i]]);
  const zoom = Math.max(1, kv(pick(3), t, 1));
  const s = Math.max(V.w / ww, V.h / wh) * (port ? Math.max(1, zoom * 0.85) : zoom);
  const hw = V.w / (2 * s), hh = V.h / (2 * s);
  let cx = kv(pick(1), t, ww / 2) + (reduced ? 0 : 4 * Math.sin(t * 0.31));
  let cy = kv(pick(2), t, wh / 2) + (reduced ? 0 : 2 * Math.sin(t * 0.23 + 1.3));
  if (!reduced) for (const [t0, d, amp] of spec.shake || []) {
    const u = (t - t0) / d;
    if (u > 0 && u < 1) { cx += amp * (1 - u) * Math.sin(t * 61); cy += amp * (1 - u) * Math.cos(t * 47); }
  }
  cx = Math.max(hw, Math.min(ww - hw, cx));
  cy = Math.max(hh, Math.min(wh - hh, cy));
  return { cx, cy, s };
}

function rain(ctx, F, cam, V, k) {
  if (k <= 0.01) return;
  const { t, tn, reduced } = F;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 2;
  const n = Math.round(70 * k);
  for (let i = 0; i < n; i++) {
    const speed = 760 + 420 * hz(i, 1), len = 46 + 40 * hz(i, 2);
    const lane = WORLD[1] + len + 80;
    const y = ((hz(i, 3) * lane + (reduced ? 0 : t) * speed) % lane) - len;
    const x = hz(i, 4) * (WORLD[0] + 500) - 0.3 * y;
    const sx = V.w / 2 + (x - cam.cx) * cam.s, sy = V.h / 2 + (y - cam.cy) * cam.s;
    ctx.strokeStyle = alpha(tn.lite, (0.14 + 0.18 * hz(i, 5)) * k);
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 0.3 * len * cam.s, sy + len * cam.s); ctx.stroke();
  }
  ctx.restore();
}

/**
 * Cast placement: each entry slides in from its lower corner (or cross-fades when the same person
 * changes pose on the same side) and slides out when the next one on that side is someone else.
 */
function castState(spec, q, t, reduced) {
  const same = (o) => o !== q && o.side === q.side && o.src.split('-')[0] === q.src.split('-')[0];
  const prev = (spec.cast || []).find((o) => same(o) && Math.abs(o.t1 - q.t0) < 0.05);
  const next = (spec.cast || []).find((o) => same(o) && Math.abs(o.t0 - q.t1) < 0.05);
  const fi = prev || reduced ? 0.3 : 0.15, fo = next || reduced ? 0.3 : 0.2;
  let a = Math.min(ramp(t, q.t0 - (prev ? 0.15 : 0), fi), 1 - ramp(t, q.t1 - (next ? 0.15 : 0.2), fo));
  let slide = 0;
  if (!reduced) {
    if (!prev) slide = 1 - backE((t - q.t0) / 0.75);
    if (!next && t > q.t1 - 0.45) slide = Math.max(slide, sm((t - (q.t1 - 0.45)) / 0.45));
  }
  return { a: cl(a), slide, pop: prev && !reduced ? 1 + 0.04 * (1 - sm((t - q.t0) / 0.35)) : 1 };
}

/**
 * Draw the film into the viewport V { x, y, w, h, mode, css } at film time t.
 * o: { img(name), reduced, fills, end, veil: { cv, g } cache holder }.
 */
export function drawFilm(ctx, c, spec, t, V, o) {
  const tn = tones(c);
  const reduced = !!o.reduced;
  const F = { t, c, tn, reduced, img: o.img, fills: o.fills || {} };
  const cam = camera(spec, t, V, reduced);
  ctx.save();
  ctx.beginPath(); ctx.rect(V.x, V.y, V.w, V.h); ctx.clip();
  ctx.translate(V.x, V.y);
  ctx.fillStyle = tn.dark; ctx.fillRect(0, 0, V.w, V.h);
  // the backdrop (cross-fade on a change of picture)
  const bgs = spec.bg || [];
  let cur = 0;
  for (let i = 0; i < bgs.length; i++) if (t >= bgs[i][0]) cur = i;
  const drawBg = (id, a) => {
    const img = o.img('bg-' + id);
    if (!img || a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;
    ctx.translate(V.w / 2 - cam.cx * cam.s, V.h / 2 - cam.cy * cam.s); ctx.scale(cam.s, cam.s);
    ctx.drawImage(img, 0, 0, WORLD[0], WORLD[1]);
    ctx.restore();
  };
  if (bgs.length) {
    drawBg(bgs[cur][1], 1);
    // a short dip to dark marks the cut to another room
    if (cur > 0) { const u = (t - bgs[cur][0]) / 0.5; if (u < 1) { ctx.fillStyle = alpha(tn.dark, 1 - sm(u)); ctx.fillRect(0, 0, V.w, V.h); } }
  }
  rain(ctx, F, cam, V, cl(kv(spec.rain, t, 0)));
  const toWorld = () => { ctx.translate(V.w / 2 - cam.cx * cam.s, V.h / 2 - cam.cy * cam.s); ctx.scale(cam.s, cam.s); };
  const world = spec.world || [];
  for (const L of world) if (!L.front) { ctx.save(); toWorld(); L.draw(ctx, F); ctx.restore(); }
  // the night veil with holes where the lights are
  const night = cl(kv(spec.night, t, 0));
  if (night > 0.01) {
    const lights = [];
    for (const L of world) if (L.light) for (const [x, y, r, k] of L.light(F)) if (k > 0.01) lights.push([V.w / 2 + (x - cam.cx) * cam.s, V.h / 2 + (y - cam.cy) * cam.s, r * cam.s, cl(k)]);
    const hold = o.veil || {};
    if (!hold.cv && typeof document !== 'undefined') {
      try { hold.cv = document.createElement('canvas'); hold.g = hold.cv.getContext('2d'); } catch (_) { hold.cv = null; }
    }
    if (!hold.cv || !hold.g || !lights.length) {
      ctx.fillStyle = alpha(tn.dark, night); ctx.fillRect(0, 0, V.w, V.h);
    } else {
      const W = Math.max(1, Math.ceil(V.w)), H = Math.max(1, Math.ceil(V.h));
      if (hold.cv.width !== W || hold.cv.height !== H) { hold.cv.width = W; hold.cv.height = H; }
      const g = hold.g;
      g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
      g.fillStyle = alpha(tn.dark, night); g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'destination-out';
      for (const [x, y, r, k] of lights) {
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, alpha(tn.dark, 0.95 * k)); gr.addColorStop(0.4, alpha(tn.dark, 0.6 * k)); gr.addColorStop(1, alpha(tn.dark, 0));
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      }
      ctx.drawImage(hold.cv, 0, 0, V.w, V.h);
    }
  }
  for (const L of world) if (L.front) { ctx.save(); toWorld(); L.draw(ctx, F); ctx.restore(); }
  // lightning
  if (!reduced) for (const q of spec.flash || []) {
    const u = (t - q) / 0.35;
    if (u > 0 && u < 1) { ctx.fillStyle = alpha(tn.lite, 0.55 * (1 - u)); ctx.fillRect(0, 0, V.w, V.h); }
  }
  // sound words
  for (const S of spec.sfx || []) {
    const age = t - S.t;
    if (age < 0 || age > 1.6) continue;
    const x = V.w / 2 + (S.at[0] - cam.cx) * cam.s, y = V.h / 2 + (S.at[1] - cam.cy) * cam.s;
    const size = Math.max(28, Math.min(V.w, V.h) * 0.11);
    const k = reduced ? 1 : 0.5 + 0.5 * backE(age / 0.3);
    const a = cl(age / 0.1) * (1 - sm((age - 1.1) / 0.5));
    const sx = Math.max(size * 1.8, Math.min(V.w - size * 1.8, x));
    ctx.save(); ctx.translate(sx, Math.max(size, y)); ctx.scale(k, k); ctx.rotate(-0.08);
    ctx.globalAlpha = a;
    ctx.font = font(c, 800, size, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.strokeStyle = tn.dark; ctx.lineWidth = size * 0.22; ctx.strokeText(S.word, 0, 0);
    ctx.fillStyle = tn.gold; ctx.fillText(S.word, 0, 0);
    ctx.restore();
  }
  // the cast (owner cutouts, as they are)
  const port = V.mode === 'port', short = V.mode === 'short';
  const baseH = port ? V.h * 0.42 : short ? V.h * 0.66 : V.h * 0.58;
  const maxW = port ? V.w * 0.52 : V.w * 0.34;
  const busy = { left: null, right: null };
  for (const q of spec.cast || []) {
    if (t < q.t0 - 0.2 || t > q.t1 + 0.2) continue;
    const img = o.img(q.src);
    if (!img) continue;
    const st = castState(spec, q, t, reduced);
    if (st.a <= 0.01) continue;
    let h = baseH * (q.h || 1), w = h * img.naturalWidth / img.naturalHeight;
    if (w > maxW) { h *= maxW / w; w = maxW; }
    const r = q.side === 'right';
    const bob = reduced ? 0 : Math.sin(t * 1.7 + (r ? 1 : 0)) * h * 0.006;
    const x0 = r ? V.w - w + st.slide * (w + 20) : -st.slide * (w + 20);
    const y0 = V.h - h + h * 0.02 + bob;
    ctx.save(); ctx.globalAlpha = st.a;
    ctx.translate(x0 + w / 2, V.h); ctx.scale(st.pop, st.pop); ctx.translate(-(x0 + w / 2), -V.h);
    ctx.drawImage(img, x0, y0, w, h);
    if (q.hold) { ctx.translate(x0, y0); q.hold(ctx, F, w, h); }
    ctx.restore();
    busy[q.side] = { x0, w, h };
  }
  // the inserts: a small card, upper middle
  for (const I of spec.inserts || []) {
    const a = win(t, I.t0, I.t1, 0.35);
    if (a <= 0.01) continue;
    // short: a lower, smaller card so it clears the Skip chip and the key hint top right
    const fw = port ? 0.9 : short ? 0.38 : 0.36, fh = port ? 0.3 : short ? 0.42 : 0.4;
    const sc = Math.min((V.w * fw) / I.w, (V.h * fh) / I.h);
    const cx = port || !I.side ? V.w / 2 : V.w * (I.side === 'right' ? (short ? 0.6 : 0.66) : 0.34), cy = port ? V.h * 0.2 : V.h * (short ? 0.34 : 0.28);
    const pop = reduced ? 1 : 0.85 + 0.15 * backE((t - I.t0) / 0.4);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, cy); ctx.scale(sc * pop, sc * pop);
    rr(ctx, -I.w / 2, -I.h / 2, I.w, I.h, 26); ctx.fillStyle = tn.card; ctx.fill();
    ctx.strokeStyle = alpha(tn.lite, 0.35); ctx.lineWidth = 3; ctx.stroke();
    I.draw(ctx, F, a);
    ctx.restore();
  }
  ctx.restore();
  return { busy };
}
