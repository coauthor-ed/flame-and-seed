/**
 * SlowFireFinale - the Slow Fire finale (story spec 2.7, P-123 C): the ghost record and the
 * split replay of the same sugar, with air (left: best Level 1 run + best Level 2 run) and
 * without (right: one Level 3 lap). Below them two ATP bars and two roots grow; Kabir stands
 * between them. No verdict text: the numbers and the roots show it.
 *
 * Ghost record (spec 7): Kabir's position at 5 Hz, one sample = [x (KH), y (KH, feet), pose key,
 * a]. Pose key: s stand, r run, j jump, f fall, k skid, h hot (upper case = facing left).
 * a = this run's ATP so far (L1 and L3: net; L2: caught). Saved shape (getState().ghost):
 *   { v: 1, l1: { hz, s, net }, l2: { hz, s, caught }, l3: { hz, s, net, w } }
 * Caps: 2,000 samples per side (left = l1 + l2, right = l3); a longer track is thinned
 * (every 2nd sample kept, hz halved), never cut.
 *
 * Replay: both sides run at one shared speed (x f, f = left time / REPLAY_S), so the Level 3 lap
 * ends early and its side holds: the time is part of the picture. drawReplay() is called by the
 * StoryPlayer for the panel with props.replay; it returns Kabir's head point for the bubble.
 */
import { alpha, mix, darken, lighten, font, rr } from '../shared/StoryKit.js';
import { chip } from '../shared/FlagshipKit.js';
import { drawKabirBody, kabirPose } from '../shared/CastKit.js';
import { level, CH_KH } from './SlowFireLevels.js';
import {
  drawCavern, drawLedge, drawStep, drawFloor, drawMembrane, drawPadWheel, drawGate, drawStore,
  drawCoin, drawOrb, drawForkDoors,
} from './SlowFireRunKit.js';
import { drawMitoInside, drawRibbon, drawBackStep, drawFold, drawPump, drawRing, drawDam, drawTurbine, drawO2 } from './SlowFireRunKitDeep.js';
import { drawFloodBack, drawFloodFront, drawVat, drawBottle } from './SlowFireRunKitFlood.js';

const TAU = Math.PI * 2;
export const GHOST_HZ = 5;
export const GHOST_CAP = 2000;
/** Seconds the moving part of the replay takes (the panel holds a little longer). */
export const REPLAY_S = 16;
/** The bars' full length, in ATP (a little over the whole-sugar 30). */
const BAR_MAX = 32;
/** Spec numbers when a side has no record (replay before play). */
const FALLBACK = { left: 30, right: 2 };
const POSE = { s: 'stand', r: 'run', j: 'jump', f: 'fall', k: 'skid', h: 'hot', c: 'cheer' };

// -- Recording -------------------------------------------------------------------------------

/** One sample from Kabir's state. */
export function ghostSample(k, a, hot) {
  let key;
  if (!k.ground) key = k.vy > 0 ? 'j' : 'f';
  else if (k.skid > 0) key = 'k';
  else if (Math.abs(k.vx) > 0.4) key = 'r';
  else key = hot ? 'h' : 's';
  if (k.face < 0) key = key.toUpperCase();
  return [Math.round(k.x * 100) / 100, Math.round(k.y * 100) / 100, key, a | 0];
}

/** Every 2nd sample, hz halved (keeps the whole run, at half the detail). */
export function thin(tr) {
  return { ...tr, hz: tr.hz / 2, s: tr.s.filter((_, i) => i % 2 === 0) };
}

/** Caps: left (l1 + l2) and right (l3) at GHOST_CAP samples each. */
export function capGhost(g) {
  if (!g) return g;
  const out = { ...g };
  while (out.l1 && out.l2 && out.l1.s.length + out.l2.s.length > GHOST_CAP) {
    if (out.l1.s.length >= out.l2.s.length) out.l1 = thin(out.l1); else out.l2 = thin(out.l2);
  }
  for (const id of ['l1', 'l2', 'l3']) while (out[id] && out[id].s.length > GHOST_CAP) out[id] = thin(out[id]);
  return out;
}

/** A saved ghost is used only when its shape is right (old or hand-edited saves are dropped). */
export function validGhost(g) {
  if (!g || g.v !== 1) return null;
  const ok = (tr) => tr && typeof tr.hz === 'number' && tr.hz > 0 && Array.isArray(tr.s)
    && tr.s.every((q) => Array.isArray(q) && q.length === 4 && isFinite(q[0]) && isFinite(q[1]) && typeof q[2] === 'string');
  const out = { v: 1 };
  for (const id of ['l1', 'l2', 'l3']) if (ok(g[id])) out[id] = g[id];
  return capGhost(out);
}

/** The finale's numbers: {a} with air (whole sugar), {b} without air for {s} sugars. */
export function finaleFills(best, ghost) {
  const f = {};
  // {a} is the replay's left end (the kept L1 + L2 ghosts), else the best records
  if (ghost && ghost.l1 && ghost.l2) f.a = Math.max(0, ghost.l1.net) + ghost.l2.caught;
  else if (best && best.l1 && best.l1.cell && best.l2) f.a = best.l1.cell.net + best.l2.caught;
  if (best && best.l3 && best.l3.sugars) { f.b = best.l3.net; f.s = best.l3.sugars; }
  return f;
}

// -- The replay ------------------------------------------------------------------------------

/** Per-sample extras for one track on its level: the ledge under each grounded sample, lift tops. */
function prepTrack(lv, tr, aOff) {
  const n = tr.s.length;
  const on = new Array(n).fill(null);
  const lifts = lv.gates.map((g) => ({ g, lift: lv.byId[g.lift], tops: new Float32Array(n) }));
  const st = Object.fromEntries(lifts.map((q) => [q.g.id, { top: q.g.from, done: false }]));
  for (let i = 0; i < n; i++) {
    const [x, y, key] = tr.s[i];
    const grounded = /^[srkh]$/i.test(key);
    if (grounded) {
      const l = lv.ledges.find((q) => q.kind !== 'lift' && x >= q.x0 - 0.05 && x <= q.x1 + 0.05 && Math.abs(q.top * CH_KH - y) < 0.06);
      if (l) on[i] = l.id;
    }
    for (const q of lifts) {
      const s = st[q.g.id], L = q.lift;
      const inX = x >= L.x0 - 0.15 && x <= L.x1 + 0.15, h = y / CH_KH;
      if (!s.done && inX && h >= q.g.from - 0.25 && h <= q.g.to + 0.25) {
        s.top = Math.max(q.g.from, Math.min(q.g.to, h));
        if (h >= q.g.to - 0.05) s.done = true;
      }
      if (s.done) s.top = q.g.to;
      q.tops[i] = s.top;
    }
  }
  return { lv, tr, aOff, on, lifts, dur: n / tr.hz, end: n ? tr.s[n - 1][3] + aOff : aOff };
}

export class FinaleReplay {
  /** ghost: the saved ghost (may be empty); o.light set per frame. */
  constructor(ghost) {
    const g = ghost || {};
    const L1 = level(1), L2 = level(2), L3 = level(3);
    this.left = [];
    if (g.l1 && g.l1.s.length) this.left.push(prepTrack(L1, g.l1, 0));
    if (g.l2 && g.l2.s.length) this.left.push(prepTrack(L2, g.l2, g.l1 ? g.l1.net || 0 : 0));
    this.right = g.l3 && g.l3.s.length ? [prepTrack(L3, g.l3, 0)] : [];
    this.water = g.l3 && g.l3.w ? g.l3.w : L3.water;
    this.fallLv = { left: L1, right: L3 };
    const tl = this.left.reduce((a, q) => a + q.dur, 0), tr = this.right.reduce((a, q) => a + q.dur, 0);
    this.f = Math.max(1, Math.min(40, tl / REPLAY_S));
    this.tl = tl; this.tr = tr;
    this.cam = { left: null, right: null };
    this.last = null;
    this.lean = 1;
  }

  /** The state of one side at replay time u (s): segment, sample index (fractional), a. */
  _at(side, u) {
    const segs = this[side];
    if (!segs.length) {
      const k = Math.min(1, u / REPLAY_S);
      return { seg: null, lv: this.fallLv[side], a: Math.round(FALLBACK[side] * k), done: k >= 1, missing: true };
    }
    let t = u * this.f;
    for (let i = 0; i < segs.length; i++) {
      const S = segs[i];
      if (t < S.dur || i === segs.length - 1) {
        const n = S.tr.s.length;
        const fi = Math.max(0, Math.min(n - 1, t * S.tr.hz));
        const i0 = Math.floor(fi);
        const a = Math.max(0, S.tr.s[i0][3] + S.aOff);
        return { seg: S, lv: S.lv, fi, i0, a, done: t >= S.dur, after: Math.max(0, t - S.dur) / this.f };
      }
      t -= S.dur;
    }
    return null;
  }

  /** The whole replay screen inside R { x, y, W, H, mode, css }. u: replay time (s); freeze: show the end. */
  draw(ctx, c, R, u, t, o = {}) {
    const light = !!o.light, reduced = !!o.reduced;
    if (o.freeze) u = REPLAY_S + 30;
    const dt = this.last == null ? 1 : Math.max(0, Math.min(0.2, u - this.last));
    const snap = this.last == null || u < this.last || dt >= 0.2;
    this.last = u;
    const { W, H, mode } = R;
    const css = R.css || 1;
    const pad = mode === 'port' ? 10 : 16;
    const gap = mode === 'port' ? Math.max(56, W * 0.14) : mode === 'short' ? 96 : 116;
    const soilH = mode === 'port' ? H * 0.17 : mode === 'short' ? H * 0.2 : H * 0.22;
    const barH = mode === 'port' ? 52 : 48;
    const top = R.y + pad;
    const soilTop = R.y + H - soilH;
    const halfBot = soilTop - barH - 6;
    const hw = (W - pad * 2 - gap) / 2;
    const halves = [{ side: 'left', x: R.x + pad }, { side: 'right', x: R.x + pad + hw + gap }];
    const states = {};
    for (const h of halves) {
      const s = this._at(h.side, u);
      states[h.side] = s;
      this._half(ctx, c, h.side, { x: h.x, y: top, w: hw, h: halfBot - top }, s, u, dt, snap, t, { light, reduced, css, mode });
    }
    // the shared speed, between the halves
    const sp = this.f >= 1.5 ? 'x' + Math.round(this.f) : 'x1';
    chip(ctx, c, mode === 'port' ? sp : 'both ' + sp, R.x + W / 2, top + 16, { bg: c.raised, ink: c.label, size: mode === 'port' ? 12 : 13, display: false });
    // soil band with the two roots, then the bars above it
    this._soil(ctx, c, R.x, soilTop, W, R.y + H - soilTop, light);
    for (const h of halves) {
      const s = states[h.side], cx = h.x + hw / 2;
      this._root(ctx, c, cx, soilTop, R.y + H - soilTop, s.a, t, reduced);
      this._bar(ctx, c, h.x + 4, halfBot + 6, hw - 8, barH - 6, s.a, h.side, mode);
    }
    // Kabir between them: he turns to the side that last changed
    const aL = states.left.a, aR = states.right.a;
    if (this._aL != null && aL !== this._aL) this.lean = -1;
    else if (this._aR != null && aR !== this._aR) this.lean = 1;
    this._aL = aL; this._aR = aR;
    let face = this.lean;
    if (o.freeze || (states.left.done && states.right.done)) face = Math.sin(t * 0.8) > 0 ? 1 : -1;
    if (reduced && o.freeze) face = -1;
    const kh = Math.min(gap * (mode === 'port' ? 1.9 : 1.45), (soilTop - top) * 0.62);
    const kx = R.x + W / 2, ky = soilTop + 2;
    ctx.fillStyle = alpha(c.bgDeep, 0.35);
    ctx.beginPath(); ctx.ellipse(kx, ky + 1, kh * 0.24, kh * 0.05, 0, 0, TAU); ctx.fill();
    drawKabirBody(ctx, c, kx, ky, kh, kabirPose(o.freeze ? 'watch' : 'stand', reduced ? 0.4 : t), { face, expr: o.freeze ? 'gasp' : 'neutral', t: reduced ? 0.4 : t });
    return { head: { x: kx, y: ky - kh * 0.98 }, kh, a: { left: aL, right: aR }, done: states.left.done && states.right.done };
  }

  /** One side: its level, a camera on the ghost, the ghost Kabir, a header chip. */
  _half(ctx, c, side, box, s, u, dt, snap, t, o) {
    const lv = s.lv;
    const vh = o.mode === 'port' ? 6.2 : 5.2;
    const S = box.h / vh;
    let gx, gy, key = 's';
    if (s.seg) {
      const sm = s.seg.tr.s, i0 = s.i0, i1 = Math.min(sm.length - 1, i0 + 1), k = s.fi - i0;
      gx = sm[i0][0] + (sm[i1][0] - sm[i0][0]) * k;
      gy = sm[i0][1] + (sm[i1][1] - sm[i0][1]) * k;
      key = sm[i0][2];
    } else { gx = lv.start.x; gy = lv.byId[lv.start.ledge].top * CH_KH; }
    const face = key === key.toUpperCase() ? -1 : 1;
    // camera: on the ghost, a little ahead, kept inside the level (as the game's camera)
    const Wkh = box.w / S;
    let tx = gx + face * Math.min(1, Wkh * 0.15), ty = gy - vh * 0.08 + 0.5;
    tx = Math.max(lv.bounds.x0 + Wkh / 2, Math.min(lv.bounds.x1 - Wkh / 2, tx));
    const floorY = (lv.camFloor ?? lv.byId[lv.fork].top) * CH_KH;
    ty = Math.max(floorY - 0.7 + vh / 2, ty);
    let cam = this.cam[side];
    if (!cam || snap || cam.lv !== lv) cam = this.cam[side] = { x: tx, y: ty, la: 0, lv };
    else { const kk = Math.min(1, dt * this.f * 1.6); cam.x += (tx - cam.x) * kk; cam.y += (ty - cam.y) * kk; }
    if (gy < cam.y - vh / 2 + 0.6) cam.y = gy + vh / 2 - 0.6;
    if (gy + 1.2 > cam.y + vh / 2) cam.y = gy + 1.2 - vh / 2;
    const cx = box.w / 2, cy = box.y + box.h / 2;
    const v = { S, W: box.w, H: box.h, top: box.y, bot: box.y + box.h, X: (x) => cx + (x - cam.x) * S, Y: (y) => cy - (y - cam.y) * S };
    const P = { ink: o.light ? c.label : c.bgDeep };
    // the frame: offset shadow, picture, rim (the comic panels' look)
    ctx.save();
    ctx.fillStyle = alpha(o.light ? c.label : c.bgDeep, o.light ? 0.9 : 0.75);
    ctx.fillRect(box.x + 5, box.y + 6, box.w, box.h);
    ctx.translate(box.x, 0);
    ctx.beginPath(); ctx.rect(0, box.y, box.w, box.h); ctx.clip();
    const amb = o.reduced ? t * 0.4 : t;
    const i = s.seg ? s.i0 : -1;
    if (lv.look === 'mito') this._mito(ctx, c, v, cam, lv, s, i, amb, o);
    else this._cavern(ctx, c, v, cam, lv, s, i, amb, o);
    // coins popping where an ATP was made (L2: at the turbine)
    if (s.seg && !s.done) {
      const sm = s.seg.tr.s;
      for (let j = Math.max(1, i - 4); j <= i; j++) {
        if (sm[j][3] <= sm[j - 1][3]) continue;
        const age = (s.fi - j) / s.seg.tr.hz / this.f;   // replay seconds since
        if (age < 0 || age > 0.7) continue;
        const ux = lv.look === 'mito' ? lv.dam.wall : sm[j][0], uy = lv.look === 'mito' ? lv.dam.turbineY + 0.8 : sm[j][1] + 1.3;
        const e = age / 0.7;
        ctx.globalAlpha = 1 - e * e;
        drawCoin(ctx, c, v.X(ux), v.Y(uy) - e * S * 0.8, S * 0.15, { spin: e * 2 });
        ctx.globalAlpha = 1;
      }
    }
    // the ghost: Kabir with the sugar (gone once it is in the vat, L3)
    const hidden = lv.n === 3 && s.seg && s.done;
    if (!hidden) {
      const pname = POSE[key.toLowerCase()] || 'stand';
      const pose = kabirPose(pname, pname === 'run' ? (o.reduced ? 0.3 : u * this.f * 0.9) : amb, { speed: 1 });
      const px = v.X(gx), py = v.Y(gy);
      if (/^[srkh]$/i.test(key)) { ctx.fillStyle = alpha(c.bgDeep, 0.28); ctx.beginPath(); ctx.ellipse(px, py + 2, S * 0.28, S * 0.06, 0, 0, TAU); ctx.fill(); }
      const ox = v.X(gx - face * 0.3), oy = v.Y(gy + 1.05);
      if (face > 0) drawOrb(ctx, c, ox, oy, S * 0.15, amb, { glow: 0.6, split: lv.n !== 2 && gx > 12.4, splitK: 1, phos: 0 });
      drawKabirBody(ctx, c, px, py, S, pose, { face, expr: 'neutral', t: amb });
      if (face < 0) drawOrb(ctx, c, ox, oy, S * 0.15, amb, { glow: 0.6, split: lv.n !== 2 && gx > 12.4, splitK: 1, phos: 0 });
    }
    if (lv.n === 3) drawFloodFront(ctx, c, v, amb, { line: this.water, light: o.light, reduced: o.reduced, x0: lv.bounds.x0, x1: lv.bounds.x1, floor: 78 });
    ctx.restore();
    ctx.strokeStyle = o.light ? c.label : lighten(c.bgSurface, 0.15); ctx.lineWidth = 3;
    ctx.strokeRect(box.x, box.y, box.w, box.h);
    // header: which way, which level
    const small = o.mode === 'port';
    const air = side === 'left';
    const sub = s.missing ? 'no run saved' : air ? (lv.n === 2 ? 'Level 2: with oxygen' : 'Level 1: glycolysis') : 'Level 3: one sugar';
    const hb = chip(ctx, c, air ? 'With air' : 'Without air', box.x + 8, box.y + 18, { bg: air ? c.glass : c.s4, ink: c.bgDeep, size: small ? 13 : 15, align: 'left' });
    ctx.save();
    ctx.font = font(c, 700, small ? 11 : 13);
    const tw = ctx.measureText(sub).width;
    const sy = box.y + 18 + (hb ? hb.h / 2 : 14) + 10;
    rr(ctx, box.x + 8, sy - 9, tw + 14, 18, 9); ctx.fillStyle = alpha(c.bgSurface, 0.88); ctx.fill();
    ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(sub, box.x + 15, sy + 1);
    ctx.restore();
    void P;
  }

  _cavern(ctx, c, v, cam, lv, s, i, amb, o) {
    drawCavern(ctx, c, v, cam, amb, { light: o.light, heat: 0, bounds: lv.bounds });
    const flood = lv.n === 3;
    if (flood) drawFloodBack(ctx, c, v, amb, { line: this.water, light: o.light });
    drawStore(ctx, c, v, 1.55, lv.byId.store.top * CH_KH, amb);
    const used = this._used(s, i);
    for (const l of lv.ledges) {
      if (l.kind === 'lift' || l.kind === 'vat') continue;
      if (l.kind === 'floor') { drawFloor(ctx, c, v, l, amb, { light: o.light, current: 0 }); continue; }
      if (l.membrane) { drawMembrane(ctx, c, v, l, amb, { light: o.light }); continue; }
      if (l.kind === 'step') drawStep(ctx, c, v, l, { light: o.light }); else drawLedge(ctx, c, v, l, { light: o.light });
      if (l.pad) drawPadWheel(ctx, c, v, l, 0, { used: used.has(l.id), x: l.id === lv.fork ? 45.4 : l.x0 + Math.min(1.1, (l.x1 - l.x0) * 0.4) });
    }
    if (s.seg) for (const q of s.seg.lifts) q.lift.top = q.tops[Math.max(0, i)];
    for (const g of lv.gates) {
      const lift = lv.byId[g.lift];
      const up = lift.top > g.from + 0.01;
      drawGate(ctx, c, v, lift, { k: up ? 1 : 0, paid: up, fromTop: g.from, toTop: g.to });
    }
    drawForkDoors(ctx, c, v, { t: amb, light: o.light, flood, chuteLabel: !flood, notches: 0, grow: 0 });
    if (flood) {
      drawVat(ctx, c, v, lv.byId.vat, lv.chute, { light: o.light });
      // the lap's bottle fills once the sugar's leftover is in it
      const f = s.seg && s.done ? Math.min(1, s.after / 0.8) : 0;
      drawBottle(ctx, c, v.X(lv.bottles[0]), v.Y(lv.byId.vat.top * CH_KH), v.S * 0.62, f, amb, { label: f >= 1 && v.S > 60 ? String(76) : null });
    }
  }

  _mito(ctx, c, v, cam, lv, s, i, amb, o) {
    drawMitoInside(ctx, c, v, cam, amb, { light: o.light, heat: 0 });
    // the ring turns a quarter per ring step the ghost has stood on
    const used = this._used(s, i);
    const ring = ['R1', 'R2', 'R3', 'R4'].filter((id) => used.has(id)).length;
    drawRing(ctx, c, v, lv.ring, ring * Math.PI / 2, { light: o.light });
    drawDam(ctx, c, v, lv.dam, { yTop: lv.byId.C0.top - 0.4, light: o.light });
    for (const w of lv.folds) drawFold(ctx, c, v, w, { side: w.id === 'foldL' ? -1 : 1, cap: lv.bounds.h1, floor: -1 });
    for (const l of lv.ledges) {
      if (l.layer === 'back') { drawBackStep(ctx, c, v, l, { light: o.light, on: false }); continue; }
      if (l.membrane) { drawMembrane(ctx, c, v, l, amb, { light: o.light }); continue; }
      drawRibbon(ctx, c, v, l, { light: o.light, thick: l.kind === 'floor' ? 0.45 : 0.3 });
      if (l.pad) {
        const q = { used: used.has(l.id), x: l.x0 + Math.min(1.1, (l.x1 - l.x0) * 0.4) };
        if (l.chain) drawPump(ctx, c, v, l, q); else drawPadWheel(ctx, c, v, l, 0, q);
      }
    }
    // the turbine spins while ATP is being made
    let spin = 0;
    if (s.seg && !s.done) { const sm = s.seg.tr.s; for (let j = Math.max(1, i - 3); j <= i; j++) if (sm[j][3] > sm[j - 1][3]) spin = 1; }
    this._tur = (this._tur || 0) + (spin ? 0.25 : 0);
    drawTurbine(ctx, c, v, lv.dam.wall, lv.dam.turbineY, this._tur, { glow: spin });
    drawO2(ctx, c, v.X(26.6), v.Y(0), v.S * 0.24, amb, s.done ? 1 : 0);
  }

  /** Ledges the ghost has stood on up to sample i. */
  _used(s, i) {
    const out = new Set();
    if (!s.seg) return out;
    const on = s.seg.on;
    for (let j = 0; j <= i && j < on.length; j++) if (on[j]) out.add(on[j]);
    return out;
  }

  _soil(ctx, c, x, y, w, h, light) {
    const soil = mix(darken(c.wood, 0.45), c.bgDeep, light ? 0.2 : 0.35);
    ctx.save();
    ctx.fillStyle = soil; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = alpha(lighten(soil, 0.3), 0.5);
    for (let i = 0; i < 60; i++) {
      const hx = hash(i + 3), hy = hash(i + 41);
      ctx.beginPath(); ctx.ellipse(x + hx * w, y + 8 + hy * (h - 12), 2 + 3 * hash(i + 77), 1.6 + 1.5 * hash(i + 9), 0, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = alpha(darken(soil, 0.35), 0.7); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y + h * 0.55); ctx.quadraticCurveTo(x + w / 2, y + h * 0.62, x + w, y + h * 0.52); ctx.stroke();
    // the soil line
    ctx.fillStyle = mix(darken(c.wood, 0.2), c.good, 0.25); ctx.fillRect(x, y - 3, w, 5);
    ctx.restore();
  }

  /** A root from a seed at the soil line, one rootlet per 3 ATP; its length is the ATP. */
  _root(ctx, c, x, y, h, a, t, reduced) {
    const n = Math.max(0, a);
    const len = 6 + (h - 14) * Math.min(1, n / BAR_MAX);
    const rootCol = lighten(mix(c.wood, c.label, 0.25), 0.25);
    const w0 = Math.max(4, h * 0.05);
    const sway = reduced ? 0 : Math.sin(t * 1.1) * 2;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - w0, y);
    ctx.bezierCurveTo(x - w0, y + len * 0.5, x - w0 * 0.5 + sway, y + len * 0.85, x + sway, y + len);
    ctx.bezierCurveTo(x + w0 * 0.5 + sway, y + len * 0.85, x + w0, y + len * 0.5, x + w0, y);
    ctx.closePath();
    ctx.fillStyle = darken(rootCol, 0.3); ctx.fill();
    ctx.save(); ctx.translate(-1.5, 0); ctx.fillStyle = rootCol; ctx.fill(); ctx.restore();
    ctx.strokeStyle = alpha(rootCol, 0.95); ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 1; i <= Math.floor(n / 3); i++) {
      const ny = y + (len - 6) * (i / (Math.floor(n / 3) + 1));
      const sd = i % 2 ? 1 : -1, ll = Math.min(h * 0.35, 10 + i * 1.5);
      ctx.beginPath(); ctx.moveTo(x + sd * w0 * 0.7, ny); ctx.quadraticCurveTo(x + sd * ll * 0.8, ny + 2, x + sd * ll, ny + ll * 0.5); ctx.stroke();
    }
    // the seed coat, split, on the soil line
    const sc = mix(c.good, c.wood, 0.35);
    ctx.beginPath(); ctx.ellipse(x - w0 * 1.6, y - 2, w0 * 1.5, w0 * 0.9, -0.5, 0, TAU); ctx.fillStyle = sc; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + w0 * 1.6, y - 2, w0 * 1.5, w0 * 0.9, 0.5, 0, TAU); ctx.fill();
    ctx.restore();
  }

  /** ATP: a big number and a track of BAR_MAX slots. */
  _bar(ctx, c, x, y, w, h, a, side, mode) {
    const n = Math.max(0, a);
    ctx.save();
    const nsz = mode === 'port' ? 20 : 24;
    ctx.font = font(c, 800, nsz, true);
    const num = String(n);
    const lw = Math.max(ctx.measureText('30').width, ctx.measureText(num).width);
    ctx.fillStyle = c.label; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(num, x + lw + 2, y + h / 2 - 5);
    ctx.font = font(c, 700, 11);
    ctx.fillStyle = alpha(c.label, 0.75);
    ctx.textAlign = 'center';
    ctx.fillText('ATP', x + lw / 2 + 2, y + h / 2 + nsz * 0.5);
    const tx = x + lw + 12, tw = w - lw - 14, th = Math.min(18, h * 0.5), ty = y + h / 2 - th / 2 - 2;
    rr(ctx, tx, ty, tw, th, th / 2); ctx.fillStyle = alpha(c.bgDeep, 0.5); ctx.fill();
    ctx.strokeStyle = alpha(c.label, 0.35); ctx.lineWidth = 1.5; ctx.stroke();
    const fw = tw * Math.min(1, n / BAR_MAX);
    if (fw > 0) {
      ctx.save(); rr(ctx, tx, ty, tw, th, th / 2); ctx.clip();
      ctx.fillStyle = c.warning; ctx.fillRect(tx, ty, fw, th);
      ctx.fillStyle = alpha(lighten(c.warning, 0.5), 0.6); ctx.fillRect(tx, ty + 2, fw, th * 0.3);
      ctx.strokeStyle = alpha(darken(c.warning, 0.45), 0.55); ctx.lineWidth = 1;
      const step = tw / BAR_MAX;
      for (let k = 1; k < Math.min(n, BAR_MAX); k++) { ctx.beginPath(); ctx.moveTo(tx + k * step, ty + 2); ctx.lineTo(tx + k * step, ty + th - 2); ctx.stroke(); }
      ctx.restore();
    }
    ctx.restore();
    void side;
  }
}

function hash(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
