/**
 * LightTillDawnFinale - the Light Till Dawn finale (design sections 10, 11 fin-in, 12): the ghost
 * record of each hour's best run and the house timeline replay 8 PM -> 6 AM. No verdict text:
 * the learner's own night carries it (rooms lit or dark, the lantern level, the radio on).
 * Adapted from Slow Fire's finale (copied, nothing imported from L05-10-07).
 *
 * Ghost record: the scene calls ghostSample(state) at GHOST_HZ during live play of hour n and
 * keeps the best run's track as ghost[n] = { hz, s: [sample...] }. Saved shape (getState().ghost):
 *   { v: 1, 1: track, 2: track, 3: track, 4: track, 5: track }   (any hour may be missing)
 * One sample = [m, x, y, key, mask, L, r]:
 *   m     game minutes since 8 PM (0..600; 6 AM = 600)
 *   x, y  Kabir's feet in the house map (KH; y = height above the ground floor, loft 3.2)
 *   key   pose: s stand, r run, j jump, f fall, c climb, a carry, k crank, t sit (upper case = facing left)
 *   mask  bits: 1 Kabir's room lit, 2 kitchen lit, 4 verandah lit, 8 loft lit, 16 heat (short / hot jar)
 *   L     lantern level 0..9 (its LED brightness)
 *   r     radio 1 on, 0 off
 * ghostSample(state) reads (all optional, missing = off / 0):
 *   state.min (game minutes since 8 PM) or state.clock (game hours 20..30, or 0..6 after midnight)
 *   state.kabir { x, y, face, pose ('stand' | 'run' | 'jump' | 'fall' | 'climb' | 'carry' | 'crank' | 'sit'),
 *                 or vx + ground when no pose }
 *   state.lit { room, kitchen, verandah, loft } (bool or 0..1; > 0.25 = lit), state.heat (bool),
 *   state.lantern (0..1), state.radio (bool or 0..1).
 * Caps: GHOST_CAP samples per hour; a longer track is thinned (every 2nd sample, hz halved), never cut.
 *
 * finaleFills(best): best = getState().best = { 1..5: record }. Record keys read (all optional):
 *   1: { v } volts at the LED    2: { ma } radio mA    3: { job, heat } charge to the job / to heat
 *   4: { left } zinc left (0..1, or a percent)    5: { eff, st } laddoos of effort / stored
 *   any hour: { job, heat } adds to the night's ledger ({njob} {nheat}).
 * Missing keys fall back to the design section 12 numbers (LightTillDawnStoryData FILLS).
 *
 * FinaleReplay(ghost).draw(ctx, c, R, u, t, o) draws the whole replay in R { x, y, W, H, mode, css }
 * at replay time u (s; REPLAY_S for the night), o { light, reduced, freeze }; returns { head, m, done }.
 */
import { alpha, mix, darken, lighten, font, rr } from '../shared/StoryKit.js';
import { chip } from '../shared/FlagshipKit.js';
import { drawKabirBody, kabirPose } from '../shared/CastKit.js';

const TAU = Math.PI * 2;
export const GHOST_HZ = 5;
export const GHOST_CAP = 1200;
/** Seconds the moving part of the replay takes (the panel holds a little longer). */
export const REPLAY_S = 18;
export const NIGHT_MIN = 600;
const POSE = { s: 'stand', r: 'run', j: 'jump', f: 'fall', c: 'climb', a: 'carry', k: 'crank', t: 'sit' };
const KEY = { stand: 's', run: 'r', jump: 'j', fall: 'f', climb: 'c', carry: 'a', crank: 'k', sit: 't' };
/** Design numbers (section 12) when an hour has no record. */
const FALL = { v: 2.85, ma: 7, job: 0.8, left: 0.1, eff: 10, st: 6, njob: 0.85 };

// -- Recording -------------------------------------------------------------------------------

const on = (v) => (typeof v === 'number' ? v > 0.25 : !!v);
function minutes(st) {
  if (st && isFinite(st.min)) return st.min;
  const h = st ? Number(st.clock) : NaN;
  if (!isFinite(h)) return 0;
  return ((h < 12 ? h + 24 : h) - 20) * 60;
}

/** One sample from the scene's live state. */
export function ghostSample(state) {
  const s = state || {};
  const k = s.kabir || {};
  let key = KEY[k.pose];
  if (!key) {
    if (k.ground === false) key = (k.vy || 0) > 0 ? 'j' : 'f';
    else key = Math.abs(k.vx || 0) > 0.4 ? 'r' : 's';
  }
  if ((k.face || 1) < 0) key = key.toUpperCase();
  const lit = s.lit || {};
  const mask = (on(lit.room) ? 1 : 0) | (on(lit.kitchen) ? 2 : 0) | (on(lit.verandah) ? 4 : 0) | (on(lit.loft) ? 8 : 0) | (s.heat ? 16 : 0);
  const m = Math.max(0, Math.min(NIGHT_MIN, Math.round(minutes(s))));
  const L = Math.max(0, Math.min(9, Math.round((Number(s.lantern) || 0) * 9)));
  return [m, Math.round((Number(k.x) || 0) * 100) / 100, Math.round((Number(k.y) || 0) * 100) / 100, key, mask, L, on(s.radio) ? 1 : 0];
}

/** Every 2nd sample, hz halved (keeps the whole run at half the detail). */
export function thin(tr) {
  return { ...tr, hz: tr.hz / 2, s: tr.s.filter((_, i) => i % 2 === 0) };
}

/** Each hour's track at GHOST_CAP samples at most. */
export function capGhost(g) {
  if (!g) return g;
  const out = { ...g };
  for (let n = 1; n <= 5; n++) while (out[n] && out[n].s.length > GHOST_CAP) out[n] = thin(out[n]);
  return out;
}

function okSample(q) {
  return Array.isArray(q) && q.length === 7 && isFinite(q[0]) && q[0] >= 0 && q[0] <= NIGHT_MIN
    && isFinite(q[1]) && isFinite(q[2]) && typeof q[3] === 'string' && POSE[q[3].toLowerCase()] !== undefined
    && Number.isInteger(q[4]) && q[4] >= 0 && q[4] < 32 && isFinite(q[5]) && (q[6] === 0 || q[6] === 1);
}

/** A saved ghost is used only where its shape is right: bad samples and empty or broken hours are dropped. */
export function validGhost(g) {
  if (!g || typeof g !== 'object' || g.v !== 1) return null;
  const out = { v: 1 };
  for (let n = 1; n <= 5; n++) {
    const tr = g[n];
    if (!tr || typeof tr.hz !== 'number' || !(tr.hz > 0) || !Array.isArray(tr.s)) continue;
    const s = tr.s.filter(okSample).sort((a, b) => a[0] - b[0]);
    if (s.length) out[n] = { hz: tr.hz, s };
  }
  return capGhost(out);
}

// -- Fills -----------------------------------------------------------------------------------

const num = (v) => (typeof v === 'number' && isFinite(v) ? v : null);
const pct = (k) => Math.round(Math.max(0, Math.min(1, k)) * 100) + '%';
const trim = (v, d) => String(Math.round(v * 10 ** d) / 10 ** d);

/** The cutscenes' numbers from the learner's best records; only keys with data (else FILLS). */
export function finaleFills(best) {
  const b = best && typeof best === 'object' ? best : {};
  const f = {};
  const r = (n) => (b[n] && typeof b[n] === 'object' ? b[n] : {});
  if (num(r(1).v) != null) f.v = trim(r(1).v, 2);
  if (num(r(2).ma) != null) f.ma = trim(r(2).ma, 1);
  const j3 = num(r(3).job), h3 = num(r(3).heat);
  if (j3 != null && h3 != null && j3 + h3 > 0) { f.job = pct(j3 / (j3 + h3)); f.heat = pct(1 - j3 / (j3 + h3)); }
  let left = num(r(4).left);
  if (left != null) { if (left > 1) left /= 100; f.left = pct(left); }
  if (num(r(5).eff) != null && num(r(5).st) != null) { f.eff = trim(r(5).eff, 1); f.st = trim(r(5).st, 1); }
  let J = 0, H = 0;
  for (let n = 1; n <= 5; n++) { const j = num(r(n).job), h = num(r(n).heat); if (j != null && h != null) { J += j; H += h; } }
  if (J + H > 0) { f.njob = pct(J / (J + H)); f.nheat = pct(1 - J / (J + H)); }
  return f;
}
/** The fallback numbers themselves (tests and the deep link with no record). */
export const FINALE_FALLBACK = FALL;

// -- Fallback night (an hour with no record) -------------------------------------------------

/** Keyframes [m, x] of Kabir's walk when an hour has no ghost. */
const WALK = [[0, 9], [20, 11], [35, 11], [45, 3], [100, 3], [120, 11], [140, 22], [160, 11], [230, 11], [245, 11],
  [282, 12], [300, 11], [340, 22], [360, 11], [400, 12], [420, 3], [470, 11], [480, 19], [570, 19], [590, 3], [600, 3]];

export function fallbackSample(m) {
  let x = 3, i = 0;
  while (i < WALK.length - 1 && WALK[i + 1][0] < m) i++;
  const a = WALK[i], b = WALK[Math.min(WALK.length - 1, i + 1)];
  const k = b[0] > a[0] ? Math.max(0, Math.min(1, (m - a[0]) / (b[0] - a[0]))) : 0;
  x = a[1] + (b[1] - a[1]) * k;
  const moving = b[1] !== a[1] && k > 0 && k < 1;
  const room = m >= 45;
  let L = 0;
  if (m >= 45 && m < 360) L = 8;
  else if (m >= 360 && m < 480) L = Math.round(8 - 6 * (m - 360) / 120);
  else if (m >= 480) L = Math.round(2 + 6 * Math.min(1, (m - 480) / 100));
  const radio = (m >= 150 && m < 210) || (m >= 270 && m < 330) || (m >= 360 && m < 390) ? 1 : 0;
  const heat = m >= 280 && m < 292 ? 16 : 0;
  const crank = m >= 485 && m < 570;
  const key = crank ? 'k' : moving ? 'r' : 's';
  const face = b[1] < a[1] && moving ? key.toUpperCase() : key;
  return [m, x, 0, face, (room ? 1 : 0) | (m >= 20 && m < 480 ? 2 : 0) | (radio ? 4 : 0) | heat, L, radio];
}

// -- The replay ------------------------------------------------------------------------------

const HOUSE = { W: 34, H: 6.2, floor: 3.2, room: [0, 6], kitchen: [6, 16], verandah: [16, 27], out: [27, 34] };
const BUCKET = 5;     // minutes per timeline bucket

export class FinaleReplay {
  /** ghost: a saved ghost (validated here; may be empty or null). */
  constructor(ghost) {
    const g = validGhost(ghost) || { v: 1 };
    this.g = g;
    this.has = [1, 2, 3, 4, 5].map((n) => !!g[n]);
    // the timeline: one state per bucket, from the ghost or the fallback night
    this.line = [];
    for (let m = 0; m <= NIGHT_MIN; m += BUCKET) this.line.push(this.sampleAt(m));
  }

  /** The (interpolated) sample at game minute m. */
  sampleAt(m) {
    const n = Math.max(1, Math.min(5, Math.floor(m / 120) + 1));
    const tr = this.g[n];
    if (!tr) return fallbackSample(m);
    const s = tr.s;
    if (m <= s[0][0]) return s[0];
    if (m >= s[s.length - 1][0]) return s[s.length - 1];
    let lo = 0, hi = s.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (s[mid][0] <= m) lo = mid; else hi = mid; }
    const a = s[lo], b = s[hi], k = b[0] > a[0] ? (m - a[0]) / (b[0] - a[0]) : 0;
    return [m, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3], a[4], a[5], a[6]];
  }

  draw(ctx, c, R, u, t, o = {}) {
    const light = !!o.light, reduced = !!o.reduced;
    const k = o.freeze ? 1 : Math.max(0, Math.min(1, u / REPLAY_S));
    const m = k * NIGHT_MIN;
    const S = this.sampleAt(m);
    const { W, H, mode } = R;
    const port = mode === 'port', short = mode === 'short';
    const pad = port ? 10 : 16;
    const head = port ? 44 : 40;
    const tlH = port ? 150 : short ? 92 : 136;
    const houseTop = R.y + pad + head, houseBot = R.y + H - tlH - pad - 10;
    // header: the clock and the hour
    const clockTxt = clock(m);
    const hb = chip(ctx, c, clockTxt, R.x + pad, R.y + pad + 16, { bg: c.warning, ink: c.bgDeep, size: port ? 15 : 17, align: 'left' });
    ctx.save();
    ctx.font = font(c, 700, port ? 13 : 15); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const n = Math.max(1, Math.min(5, Math.floor(m / 120) + 1));
    ctx.fillText(HOUR_NAME[n] + (this.has[n - 1] ? '' : ' (no run saved)'), R.x + pad + hb.w + 12, R.y + pad + 17);
    ctx.restore();
    // the house: one strip (land, short) or two stacked halves (port)
    const segs = port
      ? [{ x0: 0, x1: 17 }, { x0: 17, x1: HOUSE.W }]
      : [{ x0: 0, x1: HOUSE.W }];
    const gap = 12, segH = (houseBot - houseTop - gap * (segs.length - 1)) / segs.length;
    let headPt = null;
    segs.forEach((sg, i) => {
      const box = { x: R.x + pad, y: houseTop + i * (segH + gap), w: W - pad * 2, h: segH };
      const sc = Math.min(box.w / (sg.x1 - sg.x0), box.h / HOUSE.H);
      // the house sits on the ground near the box's foot; the night sky fills the rest of the box
      const ox = box.x + (box.w - (sg.x1 - sg.x0) * sc) / 2, oy = box.y + box.h - Math.min(0.7 * sc, box.h * 0.12);
      const v = { sc, X: (x) => ox + (x - sg.x0) * sc, Y: (y) => oy - y * sc, x0: sg.x0, x1: sg.x1, box: { x: ox, y: box.y, w: (sg.x1 - sg.x0) * sc, h: box.h } };
      const hp = this._house(ctx, c, v, S, m, t, { light, reduced, freeze: !!o.freeze });
      if (hp) headPt = hp;
    });
    // the timeline strip under it
    this._timeline(ctx, c, { x: R.x + pad, y: R.y + H - tlH - pad, w: W - pad * 2, h: tlH }, m, { light, port, short });
    return { head: headPt || { x: R.x + W / 2, y: houseTop + 20 }, m, done: k >= 1 };
  }

  _house(ctx, c, v, S, m, t, o) {
    const B = v.box, sc = v.sc;
    const ink = o.light ? c.label : c.bgDeep;
    const [, kx, ky, key, mask, L, radio] = S;
    const veil = alpha(c.bgDeep, 0.55);
    const warm = (k) => alpha(lighten(c.warning, 0.25), k);
    ctx.save();
    ctx.beginPath(); ctx.rect(B.x - 2, B.y - 2, B.w + 4, B.h + 4); ctx.clip();
    // sky: night blue, warming at dawn
    const dawn = Math.min(1, Math.max(0, (m - 520) / 80));
    const night = darken(mix(c.s5, c.s1, 0.45), o.light ? 0.5 : 0.6);
    let sky = night;
    if (dawn > 0) {
      // a soft dawn: blue-violet overhead, rose in the middle, pale gold at the horizon (not one flat mix)
      const top = mix(night, lighten(mix(c.s1, c.s5, 0.35), o.light ? 0.35 : 0.15), dawn);
      const mid = mix(night, lighten(mix(c.flame, c.s5, 0.35), o.light ? 0.4 : 0.25), dawn);
      const low = mix(night, lighten(c.warning, o.light ? 0.5 : 0.35), dawn);
      const g = ctx.createLinearGradient(0, B.y, 0, B.y + B.h);
      g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, low);
      ctx.fillStyle = g; sky = mid;
    } else ctx.fillStyle = sky;
    ctx.fillRect(B.x, B.y, B.w, B.h);
    // a cloud bank along the top (night only)
    ctx.fillStyle = alpha(darken(c.waste, 0.4), 0.4 * (1 - dawn));
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const ex = B.x + (i + 0.5) * B.w / 10, ey = B.y + sc * 0.3 + hash(i + 9) * sc * 0.5; ctx.moveTo(ex + B.w / 9, ey); ctx.ellipse(ex, ey, B.w / 9, sc * 0.6, 0, 0, TAU); }
    ctx.fill();   // one path (perf: fin-in at CPU x4)
    // rain (stops at dawn)
    const rainK = 1 - Math.min(1, Math.max(0, (m - 540) / 50));
    if (rainK > 0) {
      ctx.strokeStyle = alpha(lighten(c.glass, 0.3), 0.35 * rainK); ctx.lineWidth = Math.max(1, sc * 0.04);
      const sh = o.reduced ? 0 : (t * 2.2) % 1;
      ctx.beginPath();
      for (let i = 0; i < 60; i++) {
        const x = B.x + hash(i) * B.w, y = B.y + ((hash(i + 50) + sh) % 1) * B.h;
        ctx.moveTo(x, y); ctx.lineTo(x - sc * 0.12, y + sc * 0.45);
      }
      ctx.stroke();
    }
    const X = v.X, Y = v.Y, F = HOUSE.floor;
    const wall = o.light ? lighten(c.broth, 0.55) : mix(c.broth, c.bgSurface, 0.55);
    // ground
    ctx.fillStyle = darken(mix(c.s6, c.waste, 0.5), 0.45); ctx.fillRect(B.x, Y(0), B.w, B.h);
    // roof over room + kitchen (tiles) and the verandah's eave
    ctx.beginPath(); ctx.moveTo(X(-0.4), Y(F + 1.3)); ctx.lineTo(X(8), Y(F + 2.9)); ctx.lineTo(X(16.4), Y(F + 1.3)); ctx.closePath();
    ctx.fillStyle = darken(mix(c.s6, c.flame, 0.35), 0.25); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(16), Y(F + 0.6)); ctx.lineTo(X(27.6), Y(F - 0.1)); ctx.lineTo(X(27.6), Y(F + 0.15)); ctx.lineTo(X(16), Y(F + 1)); ctx.closePath();
    ctx.fillStyle = darken(mix(c.s6, c.flame, 0.35), 0.3); ctx.fill(); ctx.stroke();
    // rooms: room (0-6), kitchen (6-16) with the loft over it
    const roomRect = (x0, x1, y0, y1, lit, glow) => {
      ctx.fillStyle = wall; ctx.fillRect(X(x0), Y(y1), (x1 - x0) * sc, (y1 - y0) * sc);
      if (!lit) { ctx.fillStyle = veil; ctx.fillRect(X(x0), Y(y1), (x1 - x0) * sc, (y1 - y0) * sc); }
      else if (glow) { ctx.fillStyle = warm(0.18); ctx.fillRect(X(x0), Y(y1), (x1 - x0) * sc, (y1 - y0) * sc); }
      ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.strokeRect(X(x0), Y(y1), (x1 - x0) * sc, (y1 - y0) * sc);
    };
    roomRect(0, 6, 0, F, mask & 1, true);
    roomRect(6, 16, 0, F, mask & 2, true);
    roomRect(6, 16, F, F + 1.3, mask & 8, false);
    // verandah floor + pillars
    ctx.fillStyle = mix(c.s6, c.flame, 0.3); ctx.fillRect(X(16), Y(0.15), 11 * sc, 0.15 * sc);
    if (mask & 4) { ctx.fillStyle = warm(0.14); ctx.fillRect(X(16), Y(F), 11 * sc, F * sc); }
    ctx.fillStyle = wall;
    for (const px of [16.2, 21.5, 27]) { ctx.fillRect(X(px) - sc * 0.15, Y(F + 0.4), sc * 0.3, (F + 0.4) * sc); }
    // the bed + window in Kabir's room; the bench, stove, ladder in the kitchen
    ctx.fillStyle = darken(c.s6, 0.25); ctx.fillRect(X(0.6), Y(0.7), 2.6 * sc, 0.35 * sc);
    ctx.fillStyle = mix(c.s4, wall, 0.4); ctx.fillRect(X(0.6), Y(0.85), 2.6 * sc, 0.15 * sc);
    ctx.fillStyle = darken(sky, 0.1); ctx.fillRect(X(4.2), Y(2.5), 1.1 * sc, 0.9 * sc);
    ctx.fillStyle = mix(c.wood, c.waste, 0.5); ctx.fillRect(X(9), Y(1.05), 4 * sc, 0.16 * sc);
    for (let j = 0; j < 3; j++) { ctx.fillStyle = alpha(lighten(c.glass, 0.2), 0.8); ctx.fillRect(X(9.5 + j * 1.2), Y(1.6), 0.55 * sc, 0.55 * sc); }
    ctx.fillStyle = c.waste; ctx.fillRect(X(14.1), Y(0.9), 0.9 * sc, 0.9 * sc);
    ctx.strokeStyle = mix(c.wood, c.waste, 0.4); ctx.lineWidth = Math.max(1.5, sc * 0.06);
    ctx.beginPath(); ctx.moveTo(X(6.8), Y(0)); ctx.lineTo(X(6.8), Y(F)); ctx.moveTo(X(7.4), Y(0)); ctx.lineTo(X(7.4), Y(F)); ctx.stroke();
    // heat at the bench (a short, a hot jar)
    if (mask & 16) {
      const g = ctx.createRadialGradient(X(11), Y(1.4), 2, X(11), Y(1.4), sc * 1.4);
      const p = o.reduced ? 1 : 0.75 + 0.25 * Math.sin(t * 9);
      g.addColorStop(0, alpha(c.bad, 0.7 * p)); g.addColorStop(1, alpha(c.bad, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X(11), Y(1.4), sc * 1.4, 0, TAU); ctx.fill();
    }
    // the lantern on its hook in Kabir's room: glow by its level
    if (L > 0) {
      const lx = X(3), ly = Y(2.3), rr2 = sc * 2.2 * (0.35 + 0.65 * L / 9);
      const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, rr2);
      g.addColorStop(0, warm(0.75 * L / 9 + 0.15)); g.addColorStop(1, warm(0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, rr2, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(lx, ly, Math.max(2, sc * 0.13), 0, TAU); ctx.fillStyle = lighten(c.warning, 0.5); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(X(3), Y(2.3), Math.max(2, sc * 0.12), 0, TAU); ctx.fillStyle = alpha(c.label, 0.25); ctx.fill();
    }
    // the radio on its stool (x 22), waves when on
    const rx = X(22), ry = Y(1.1);
    ctx.fillStyle = darken(c.wood, 0.3); ctx.fillRect(rx - sc * 0.3, Y(0.7), sc * 0.6, sc * 0.7 - 2);
    rr(ctx, rx - sc * 0.45, ry - sc * 0.4, sc * 0.9, sc * 0.45, 3); ctx.fillStyle = mix(c.s8, c.wood, 0.4); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.5; ctx.stroke();
    if (radio) {
      ctx.strokeStyle = alpha(c.accent, 0.85); ctx.lineWidth = Math.max(1.5, sc * 0.06);
      const ph = o.reduced ? 0.5 : (t * 1.3) % 1;
      for (let j = 0; j < 3; j++) { const rad = sc * (0.5 + (j + ph) * 0.35); ctx.beginPath(); ctx.arc(rx, ry - sc * 0.2, rad, -0.9, 0.9); ctx.stroke(); }
    }
    // the bicycle dynamo (from 4 AM)
    if (m >= 480) {
      ctx.strokeStyle = mix(c.s1, c.label, 0.2); ctx.lineWidth = Math.max(1.5, sc * 0.07);
      for (const wx of [18.4, 19.8]) { ctx.beginPath(); ctx.arc(X(wx), Y(0.45), sc * 0.42, 0, TAU); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(X(18.4), Y(0.45)); ctx.lineTo(X(19.1), Y(1.1)); ctx.lineTo(X(19.8), Y(0.45)); ctx.stroke();
    }
    // outside: the gate
    ctx.strokeStyle = darken(c.waste, 0.2); ctx.lineWidth = Math.max(1.5, sc * 0.06);
    ctx.beginPath(); for (let gx = 29; gx <= 31; gx += 0.5) { ctx.moveTo(X(gx), Y(0)); ctx.lineTo(X(gx), Y(1.4)); } ctx.stroke();
    // Kabir, in miniature, where his best run put him
    let headPt = null;
    if (kx >= v.x0 - 0.3 && kx <= v.x1 + 0.3) {
      const face = key === key.toUpperCase() ? -1 : 1;
      const pname = POSE[key.toLowerCase()] || 'stand';
      const known = ['stand', 'run', 'jump', 'fall', 'sit'];
      const pose = kabirPose(known.includes(pname) ? pname : pname === 'crank' ? 'sit' : 'stand', o.reduced ? 0.3 : t);
      const kh = sc * 1.05;
      const px = X(kx), py = Y(ky);
      ctx.fillStyle = alpha(c.bgDeep, 0.3); ctx.beginPath(); ctx.ellipse(px, py + 1, kh * 0.25, kh * 0.06, 0, 0, TAU); ctx.fill();
      drawKabirBody(ctx, c, px, py, kh, pose, { face, expr: o.freeze ? 'blink' : 'neutral', t: o.reduced ? 0.3 : t });
      headPt = { x: px, y: py - kh };
    }
    ctx.restore();
    ctx.strokeStyle = o.light ? c.label : lighten(c.bgSurface, 0.15); ctx.lineWidth = 3;
    ctx.strokeRect(B.x, B.y, B.w, B.h);
    return headPt;
  }

  /** Three rows over the night: Kabir's room lit, the lantern level, the radio; a playhead at m. */
  _timeline(ctx, c, b, m, o) {
    ctx.save();
    rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fillStyle = alpha(c.bgSurface, 0.92); ctx.fill();
    ctx.strokeStyle = alpha(c.label, 0.25); ctx.lineWidth = 1.5; ctx.stroke();
    const lab = o.port ? 74 : 120, x0 = b.x + lab, x1 = b.x + b.w - 14;
    const X = (mm) => x0 + (x1 - x0) * mm / NIGHT_MIN;
    const tickY = b.y + b.h - 14;
    const rows = [['Kabir\u2019s room', 'room'], ['Lantern', 'lantern'], ['Radio', 'radio']];
    const top = b.y + 12, rh = (tickY - 12 - top) / rows.length;
    ctx.font = font(c, 700, o.port ? 11 : 13); ctx.textBaseline = 'middle';
    rows.forEach(([name, kind], i) => {
      const y = top + i * rh, h = Math.max(6, rh - 8);
      ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.fillText(name, b.x + 10, y + h / 2);
      ctx.fillStyle = alpha(c.label, 0.08); ctx.fillRect(x0, y, x1 - x0, h);
      // one path per colour (perf): every bucket's bar is a rect in it
      const on = { a: new Path2D(), b: new Path2D() };
      for (let j = 0; j < this.line.length - 1; j++) {
        const a = this.line[j][0];
        if (a >= m) break;
        const s = this.line[j], w = X(Math.min(m, a + BUCKET)) - X(a);
        if (kind === 'room' && s[4] & 1) on.a.rect(X(a), y, w + 0.5, h);
        if (kind === 'lantern' && s[5] > 0) { const hh = h * s[5] / 9; on.a.rect(X(a), y + h - hh, w + 0.5, hh); }
        if (kind === 'radio' && s[6]) on.a.rect(X(a), y, w + 0.5, h);
        if (kind === 'room' && s[4] & 16) on.b.rect(X(a), y + h * 0.6, w + 0.5, h * 0.4);
      }
      ctx.fillStyle = kind === 'room' ? c.warning : kind === 'lantern' ? lighten(c.warning, 0.2) : c.accent; ctx.fill(on.a);
      if (kind === 'room') { ctx.fillStyle = c.bad; ctx.fill(on.b); }
    });
    // hours with no run: dashed
    for (let n = 1; n <= 5; n++) if (!this.has[n - 1]) {
      ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = alpha(c.label, 0.35); ctx.lineWidth = 1.2;
      ctx.strokeRect(X((n - 1) * 120) + 1, top - 3, X(n * 120) - X((n - 1) * 120) - 2, tickY - 10 - top + 6); ctx.restore();
    }
    // ticks
    ctx.font = font(c, 700, o.port ? 10 : 12); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'center';
    TICKS.forEach((txt, i) => { if (o.port && i % 2) return; ctx.fillText(txt, X(i * 120), tickY + 2); });
    // playhead
    ctx.strokeStyle = c.label; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(X(m), top - 4); ctx.lineTo(X(m), tickY - 8); ctx.stroke();
    ctx.restore();
  }
}

const HOUR_NAME = { 1: '8 PM: Light your room', 2: '10 PM: The storm warning', 3: 'Midnight: Kabir\u2019s shortcuts', 4: '2 AM: Make it last', 5: '4 AM: Charge it again' };
const TICKS = ['8 PM', '10 PM', '12 AM', '2 AM', '4 AM', '6 AM'];

/** "11:40 PM" from game minutes since 8 PM. */
export function clock(m) {
  const tot = Math.round(Math.max(0, Math.min(NIGHT_MIN, m)));
  let h = (20 + Math.floor(tot / 60)) % 24;
  const mm = tot % 60;
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return h + ':' + String(mm).padStart(2, '0') + ' ' + ap;
}

function hash(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
