/**
 * ColdOpenScene - a short, wordless opening film played on a canvas from a data-driven timeline.
 * Not attached to a slide itself: a Book opener is a thin subclass that sets `static OPEN` (the
 * config) and `static BASE = import.meta.url` (image paths resolve against it). Config format:
 * ColdOpenScene.md. First user: L00-01-01/PrologueColdOpen.js.
 *
 * One backdrop picture, a camera that moves over it, layers on top (the owner's cutouts used as
 * they are: slide, scale, fade, lean, bob; plus a few small props drawn here: oil drops, a glass,
 * smoke, a dry seed, a ring), a darkness that the flames open, rain, and the closing lettering.
 * Everything drawn is a pure function of the film time coT, so a frame repaints the same and
 * seekTo(t) gives any still. A tap skips to the last frame; a tap after the end plays it again.
 *
 * Motion: CONTINUOUS = false. busy() holds the loop for the film plus OPEN.tail seconds of living
 * flame and rain, then it parks. Reduced motion: the last frame, still.
 * Colours: theme tokens only. The picture is a night picture in both themes, so light and dark
 * are picked by luma (lite / dark below), never by a fixed token.
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { mix, alpha, luma, parseColor } from 'simulations/base/kit/SimLook.js';
import { reducedMotion, ease, hash2 } from 'simulations/base/kit/SimAnim.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, u) => a + (b - a) * u;
const EASES = {
  linear: (u) => u,
  smooth: ease.smooth,
  out: ease.outCubic,
  inOut: ease.inOutCubic,
  in: (u) => u * u * u,
  // overshoots to about 1.1, then lands on 1
  back: (u) => 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2),
};

/** Value of a key track [[t, v, ease?], ...] at time t; a plain number is itself. The ease
 *  named on a key shapes the move INTO that key. */
export function track(keys, t, dflt = 0) {
  if (keys == null) return dflt;
  if (typeof keys === 'number') return keys;
  if (!keys.length) return dflt;
  if (t <= keys[0][0]) return keys[0][1];
  const last = keys[keys.length - 1];
  if (t >= last[0]) return last[1];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t >= a[0] && t <= b[0]) {
      const span = b[0] - a[0];
      const fn = EASES[b[2]] || EASES.smooth;
      return lerp(a[1], b[1], span > 0 ? fn(clamp01((t - a[0]) / span)) : 1);
    }
  }
  return last[1];
}

// Images load once per page, per URL.
const IMG_CACHE = new Map();
function loadImage(url, onReady) {
  if (typeof Image === 'undefined') return null;
  let rec = IMG_CACHE.get(url);
  if (!rec) {
    rec = { img: new Image(), ok: false, done: false, waiters: [] };
    IMG_CACHE.set(url, rec);
    rec.img.decoding = 'async';
    const fin = (ok) => { rec.ok = ok; rec.done = true; rec.waiters.splice(0).forEach((f) => f()); };
    rec.img.onload = () => fin(rec.img.naturalWidth > 0);
    rec.img.onerror = () => fin(false);
    rec.img.src = url;
  }
  if (!rec.done && onReady) rec.waiters.push(onReady);
  return rec;
}

export class ColdOpenScene extends SimScene {
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static CONTINUOUS = false;   // the film ends; busy() covers it and the tail
  static DRAGGABLE = false;    // a tap replays; the page still scrolls under a finger
  static IRIS = false;         // the film opens in the dark by itself
  static ARIA_LABEL = 'A short opening film.';
  static OPEN = null;          // the config (subclass)
  static BASE = '';            // import.meta.url of the subclass file
  constructor(container, config) {
    super(container, config);
    this.coT = 0;              // film time, seconds
    this.coRate = 1;           // playback rate (a recorder may raise it)
    this.coHeld = false;       // seekTo() holds the film on one frame
    this.coArt = new Map();    // src -> image record
    this.coWait = 0;           // seconds spent waiting for the art
    this.coShade = null;       // offscreen canvas for the darkness
  }

  async setup() {
    await super.setup();
    const O = this.constructor.OPEN;
    if (!O) return;
    const want = new Set();
    if (O.backdrop) want.add(O.backdrop);
    for (const L of O.layers || []) if (L.src) want.add(L.src);
    const base = this.constructor.BASE;
    for (const src of want) {
      let url = src;
      try { url = new URL(src, base || undefined).href; } catch (_) { /* keep src */ }
      this.coArt.set(src, loadImage(url, () => { this.refreshTheme?.(); this.animateFor?.(); }));
    }
    this.refreshTheme?.();
  }

  /** Show the still at film time t and hold it (contact sheets, posters). play() resumes. */
  seekTo(t) {
    this.coT = Math.max(0, t);
    this.coHeld = true;
    this.refreshTheme?.();
  }

  play(from = 0) {
    this.coT = from;
    this.coHeld = false;
    this.animateFor?.();
  }

  get coEnd() { return this.constructor.OPEN?.duration ?? 0; }

  _artReady() {
    for (const rec of this.coArt.values()) if (rec && !rec.done) return false;
    return true;
  }

  enter() {
    this.coHeld = false;
    this.coWait = 0;
    this.coT = reducedMotion() ? this.coEnd : 0;
  }

  update(d) {
    if (this.coHeld || reducedMotion()) return;
    // Hold the first frame until the art has decoded (2 s at most), so no beat plays without it.
    if (this.coT === 0 && !this._artReady() && this.coWait < 2) { this.coWait += d; return; }
    // The film clock stops with the tail: a parked scene has nothing left to play.
    const O = this.constructor.OPEN;
    const stop = O ? O.duration + (O.tail ?? 0) : 0;
    this.coT = Math.min(stop, this.coT + d * this.coRate);
  }

  busy() {
    if (this.coHeld || reducedMotion()) return false;
    const O = this.constructor.OPEN;
    return !!O && this.coT < O.duration + (O.tail ?? 0);
  }

  // A tap (down and up in place, so a page scroll does not count) skips a playing film to its
  // last frame; a tap on the last frame plays it again.
  pointerDown(p) { this.coTap = p ? { x: p.x, y: p.y } : null; }

  pointerUp(p) {
    const d = this.coTap;
    this.coTap = null;
    if (reducedMotion() || !d || !p || Math.hypot(p.x - d.x, p.y - d.y) > 14) return;
    if (this.coT >= this.coEnd) this.play(0);
    else { this.coT = this.coEnd; this.coHeld = false; this.animateFor?.(); }
  }

  // -- Tones: the same on the night picture in both themes -------------------------------

  _tones(c) {
    const labelLight = luma(c.label) > 0.5;
    const lite = labelLight ? c.label : c.bgDeep;
    const dark = labelLight ? c.bgDeep : c.label;
    // A token at full value: same hue and saturation, so it glows on the night picture in the
    // light theme too (where the tokens are dark inks).
    const bright = (col) => {
      const q = parseColor(col);
      const k = 255 / Math.max(1, q.r, q.g, q.b);
      return mix(`rgb(${Math.round(q.r * k)}, ${Math.round(q.g * k)}, ${Math.round(q.b * k)})`, lite, 0.14);
    };
    return {
      lite, dark,
      flame: bright(c.flame),
      gold: bright(c.gold),
      warm: mix(bright(c.flame), bright(c.gold), 0.55),
      leaf: bright(c.good),
      water: bright(c.water),
      glass: mix(bright(c.glass), lite, 0.4),
      seed: mix(mix(c.good, c.gold, 0.5), dark, 0.42),
      smoke: mix(lite, dark, 0.3),
    };
  }

  // -- Camera -----------------------------------------------------------------------------

  _camera(t) {
    const O = this.constructor.OPEN;
    const C = this.constructor;
    const [ww, wh] = O.world;
    const cam = O.camera || [[0, ww / 2, wh / 2, 1]];
    const pick = (i) => cam.map((k) => [k[0], k[i], k[4]]);
    const zoom = Math.max(1, track(pick(3), t, 1));
    const s = Math.max(C.WIDTH / ww, C.HEIGHT / wh) * zoom;
    const hw = C.WIDTH / (2 * s), hh = C.HEIGHT / (2 * s);
    // A slow drift keeps a held shot alive (it stops with the loop).
    const dr = O.drift ?? 5;
    let cx = track(pick(1), t, ww / 2) + dr * Math.sin(t * 0.31);
    let cy = track(pick(2), t, wh / 2) + dr * 0.5 * Math.sin(t * 0.23 + 1.3);
    cx = Math.max(hw, Math.min(ww - hw, cx));
    cy = Math.max(hh, Math.min(wh - hh, cy));
    return { cx, cy, s, W: C.WIDTH, H: C.HEIGHT };
  }

  // -- Layers -----------------------------------------------------------------------------

  /** Where a layer is at time t: position in ITS space (world px, or frame px for screen
   *  layers), its drawn size and its motion values. */
  _place(L, t, cam, memo) {
    if (memo.has(L)) return memo.get(L);
    const screen = L.space === 'screen';
    const rec = L.src ? this.coArt.get(L.src) : null;
    const img = rec && rec.ok ? rec.img : null;
    const crop = L.crop || [0, 0, 1, 1];
    const iw = img ? img.naturalWidth * (crop[2] - crop[0]) : 100;
    const ih = img ? img.naturalHeight * (crop[3] - crop[1]) : 100;
    const unitX = screen ? cam.W : 1, unitY = screen ? cam.H : 1;
    const h = (L.h ?? 100) * (screen ? cam.H : 1);
    const w = L.w != null ? L.w * (screen ? cam.H : 1) : h * (iw / ih);
    let x = (L.at?.[0] ?? 0) * unitX, y = (L.at?.[1] ?? 0) * unitY;
    if (L.on) {
      const P = (this.constructor.OPEN.layers || []).find((q) => q.id === L.on[0]);
      if (P) {
        const p = this._place(P, t, cam, memo);
        x = p.x + (L.on[1] - p.ax) * p.w * p.scale;
        y = p.y + (L.on[2] - p.ay) * p.h * p.scale;
      }
    }
    x += track(L.x, t, 0) * unitX;
    y += track(L.y, t, 0) * unitY;
    if (L.bob) y += L.bob[0] * unitY * Math.sin((t / L.bob[1]) * Math.PI * 2);
    const out = {
      x, y, w, h, img, crop, screen,
      ax: L.anchor?.[0] ?? 0.5, ay: L.anchor?.[1] ?? 0.5,
      scale: track(L.scale, t, 1), alpha: clamp01(track(L.alpha, t, 1)),
      rot: track(L.rot, t, 0), skew: track(L.skew, t, 0),
    };
    memo.set(L, out);
    return out;
  }

  _toFrame(p, cam) {
    if (p.screen) return { x: p.x, y: p.y, k: 1 };
    return { x: cam.W / 2 + (p.x - cam.cx) * cam.s, y: cam.H / 2 + (p.y - cam.cy) * cam.s, k: cam.s };
  }

  _drawLayer(ctx, L, t, cam, tn, memo) {
    const p = this._place(L, t, cam, memo);
    if (p.alpha <= 0.001 || p.scale <= 0.001) return;
    const f = this._toFrame(p, cam);
    const kind = L.kind || 'cutout';
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.k, f.k);
    ctx.globalAlpha = p.alpha;
    if (kind === 'cutout') this._cutout(ctx, L, p, t);
    else if (kind === 'glow') this._glow(ctx, L, p, tn);
    else if (kind === 'glass') this._glass(ctx, L, p, tn);
    else if (kind === 'drops') this._drops(ctx, L, p, t, tn);
    else if (kind === 'smoke') this._smoke(ctx, L, p, t, tn);
    else if (kind === 'seed') this._seed(ctx, L, p, tn);
    else if (kind === 'ring') this._ring(ctx, L, p, t, tn);
    else if (kind === 'wind') this._wind(ctx, L, p, t, tn);
    else if (kind === 'draw' && typeof L.draw === 'function') L.draw(ctx, { t, p, tones: tn, cam });
    ctx.restore();
  }

  _cutout(ctx, L, p, t) {
    if (!p.img) return;
    let sx = p.scale, sy = p.scale, skew = p.skew;
    const fl = L.flicker || 0;
    if (fl) {   // a living flame: the art itself, stretched and leaned a little
      sy *= 1 + fl * (0.055 * Math.sin(t * 13.1) + 0.035 * Math.sin(t * 7.3 + 1));
      sx *= 1 - fl * 0.03 * Math.sin(t * 13.1);
      skew += fl * (0.05 * Math.sin(t * 5.7) + 0.03 * Math.sin(t * 11.9 + 2));
    }
    if (p.rot) ctx.rotate(p.rot);
    if (skew) ctx.transform(1, 0, -skew, 1, 0, 0);
    ctx.scale(sx, sy);
    const iw = p.img.naturalWidth, ih = p.img.naturalHeight;
    const x0 = -p.ax * p.w, y0 = -p.ay * p.h;
    if (L.reveal) {   // a circle that opens from one point of the art
      const r = track(L.reveal.r, t, 1) * Math.hypot(p.w, p.h);
      if (r <= 0.5) return;
      ctx.beginPath();
      ctx.arc(x0 + L.reveal.at[0] * p.w, y0 + L.reveal.at[1] * p.h, r, 0, Math.PI * 2);
      ctx.clip();
    }
    ctx.drawImage(p.img, p.crop[0] * iw, p.crop[1] * ih, (p.crop[2] - p.crop[0]) * iw,
      (p.crop[3] - p.crop[1]) * ih, x0, y0, p.w, p.h);
  }

  _glow(ctx, L, p, tn) {
    const r = (L.r ?? 200) * p.scale;
    if (r <= 1) return;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    const col = tn[L.tone] || tn.warm;
    g.addColorStop(0, alpha(col, 0.5));
    g.addColorStop(0.45, alpha(col, 0.16));
    g.addColorStop(1, alpha(col, 0));
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  }

  /** An upturned glass: (0, 0) is the middle of its open rim, at the bottom. */
  _glass(ctx, L, p, tn) {
    const w = p.w * p.scale, h = p.h * p.scale, r = w * 0.16;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(-w / 2, 0);
      ctx.lineTo(-w / 2 + w * 0.05, -h + r);
      ctx.quadraticCurveTo(-w / 2 + w * 0.05, -h, -w / 2 + w * 0.05 + r, -h);
      ctx.lineTo(w / 2 - w * 0.05 - r, -h);
      ctx.quadraticCurveTo(w / 2 - w * 0.05, -h, w / 2 - w * 0.05, -h + r);
      ctx.lineTo(w / 2, 0);
    };
    path();
    ctx.closePath();
    ctx.fillStyle = alpha(tn.glass, 0.22);
    ctx.fill();
    path();
    ctx.lineWidth = Math.max(4, w * 0.028);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = alpha(tn.glass, 0.85);
    ctx.stroke();
    // one long highlight down the left wall, one short one beside it
    ctx.strokeStyle = alpha(tn.lite, 0.55);
    ctx.lineWidth = Math.max(3, w * 0.028);
    ctx.beginPath();
    ctx.moveTo(-w * 0.33, -h * 0.84);
    ctx.lineTo(-w * 0.37, -h * 0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-w * 0.385, -h * 0.2);
    ctx.lineTo(-w * 0.395, -h * 0.12);
    ctx.stroke();
  }

  /** Drops that fall from (0, 0) to L.to (an offset), one per time in L.times. */
  _drops(ctx, L, p, t, tn) {
    const dur = L.dur ?? 0.5;
    const col = tn[L.tone] || tn.gold;
    const u1 = p.screen ? this.constructor.HEIGHT : 1;
    const dx = (L.to?.[0] ?? 0) * (p.screen ? this.constructor.WIDTH : 1);
    const dy = (L.to?.[1] ?? 0) * u1;
    const r = (L.r ?? 8) * u1;
    for (const t0 of L.times || []) {
      const u = (t - t0) / dur;
      if (u < 0) continue;
      if (u <= 1) {
        const e = u * u;           // falling: slow, then fast
        const x = dx * e, y = dy * e;
        const st = 1 + 0.5 * u;    // a falling drop stretches
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(x, y - r * 2.1 * st);
        ctx.quadraticCurveTo(x + r * 1.15, y - r * 0.2, x, y + r);
        ctx.quadraticCurveTo(x - r * 1.15, y - r * 0.2, x, y - r * 2.1 * st);
        ctx.fill();
        ctx.fillStyle = alpha(tn.lite, 0.6);
        ctx.beginPath();
        ctx.arc(x - r * 0.3, y - r * 0.1, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
      } else if (u < 1.9) {        // the landing: a flat ripple that opens and fades
        const k = (u - 1) / 0.9;
        ctx.strokeStyle = alpha(col, 0.8 * (1 - k));
        ctx.lineWidth = Math.max(1.5, r * 0.3);
        ctx.beginPath();
        ctx.ellipse(dx, dy, r * (1 + 3.2 * EASES.out(k)), r * (0.35 + 1.0 * EASES.out(k)), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  /** A wisp of smoke that rises from (0, 0) for L.dur seconds from L.t0. */
  _smoke(ctx, L, p, t, tn) {
    const u = (t - (L.t0 ?? 0)) / (L.dur ?? 1.6);
    if (u <= 0 || u >= 1) return;
    const rise = (L.rise ?? 120) * p.scale;
    for (let i = 0; i < 5; i++) {
      const ui = clamp01(u * 1.25 - i * 0.07);
      if (ui <= 0) continue;
      const y = -rise * EASES.out(ui);
      const x = Math.sin(ui * 5 + i * 1.7) * rise * 0.1 * ui;
      const a = 0.42 * (1 - ui) * Math.min(1, ui * 6);
      ctx.fillStyle = alpha(tn.smoke, a);
      ctx.beginPath();
      ctx.arc(x, y, rise * (0.05 + 0.1 * ui), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** A dry moong seed: small, dull, hard. (0, 0) is its middle; h is its length. */
  _seed(ctx, L, p, tn) {
    const a = (p.h * p.scale) / 2, b = a * 0.72;
    ctx.rotate(p.rot || 0);
    ctx.fillStyle = mix(tn.seed, tn.dark, 0.45);
    ctx.beginPath();
    ctx.ellipse(0, 0, a + 2, b + 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tn.seed;
    ctx.beginPath();
    ctx.ellipse(0, 0, a, b, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = alpha(tn.lite, 0.2);
    ctx.beginPath();
    ctx.ellipse(a * 0.2, -b * 0.4, a * 0.5, b * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = alpha(tn.lite, 0.85);   // the hilum, the small scar
    ctx.beginPath();
    ctx.ellipse(-a * 0.62, 0, a * 0.1, b * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /** A ring that opens once from L.t0. */
  _ring(ctx, L, p, t, tn) {
    const u = (t - (L.t0 ?? 0)) / (L.dur ?? 0.9);
    if (u <= 0 || u >= 1) return;
    const u1 = p.screen ? this.constructor.HEIGHT : 1;
    const r = (L.r ?? 60) * u1 * EASES.out(u);
    ctx.strokeStyle = alpha(tn[L.tone] || tn.leaf, 0.9 * (1 - u));
    ctx.lineWidth = Math.max(2, 7 * (1 - u));
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  /** A gust: a few long light strokes that cross from L.t0 for L.dur seconds, around (0, 0). */
  _wind(ctx, L, p, t, tn) {
    const u = (t - (L.t0 ?? 0)) / (L.dur ?? 1.4);
    if (u <= 0 || u >= 1) return;
    const span = L.span ?? 700, n = L.n ?? 5;
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const ui = clamp01(u * 1.4 - i * 0.08);
      if (ui <= 0 || ui >= 1) continue;
      const len = span * (0.22 + 0.12 * hash2(i, 3));
      const x = -span / 2 + span * ui * 1.1 - len * 0.2;
      const y = (hash2(i, 7) - 0.5) * (L.spread ?? 220);
      const a = 0.55 * Math.sin(Math.PI * ui);
      // each stroke fades out at both ends, so no line stops in mid-air
      const gr = ctx.createLinearGradient(x, 0, x + len, 0);
      gr.addColorStop(0, alpha(tn.lite, 0));
      gr.addColorStop(0.65, alpha(tn.lite, a));
      gr.addColorStop(1, alpha(tn.lite, 0));
      ctx.strokeStyle = gr;
      ctx.lineWidth = 3 + 2 * hash2(i, 9);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + len * 0.35, y - 16, x + len * 0.65, y + 12, x + len, y - 4);
      ctx.stroke();
    }
  }

  // -- Rain, darkness, lettering ------------------------------------------------------------

  _rain(ctx, t, cam, tn) {
    const O = this.constructor.OPEN;
    const R = O.rain;
    if (!R) return;
    const [ww, wh] = O.world;
    const floor = R.floor ?? wh;
    const slant = track(R.slant, t, 0.3);
    const n = R.count ?? 60;
    ctx.save();
    ctx.translate(cam.W / 2 - cam.cx * cam.s, cam.H / 2 - cam.cy * cam.s);
    ctx.scale(cam.s, cam.s);
    ctx.beginPath();
    ctx.rect(0, 0, ww, floor);
    ctx.clip();
    ctx.lineCap = 'round';
    ctx.lineWidth = 2;
    for (let i = 0; i < n; i++) {
      const speed = 760 + 420 * hash2(i, 1);
      const len = 46 + 40 * hash2(i, 2);
      const lane = floor + len + 80;
      const y = ((hash2(i, 3) * lane + t * speed) % lane) - len;
      const x = hash2(i, 4) * (ww + 500) - slant * y;
      ctx.strokeStyle = alpha(tn.lite, 0.16 + 0.2 * hash2(i, 5));
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - slant * len, y + len);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** The dark of the night, with a hole opened by every layer that carries `light`. */
  _night(ctx, t, cam, tn, memo) {
    const O = this.constructor.OPEN;
    const night = clamp01(track(O.night, t, 0));
    if (night <= 0.01) return;
    const lights = [];
    for (const L of O.layers || []) {
      if (!L.light) continue;
      const p = this._place(L, t, cam, memo);
      const lit = clamp01(p.alpha * Math.min(1.4, p.scale));
      if (lit <= 0.01) continue;
      const f = this._toFrame(p, cam);
      const rise = (L.lightAt ?? 0.5) * p.h * p.scale * f.k;   // the light sits up in the flame
      lights.push({ x: f.x, y: f.y - rise, r: L.light * f.k * (0.55 + 0.45 * Math.min(1.4, p.scale)), lit });
    }
    let sh = this.coShade;
    if (!sh && typeof document !== 'undefined' && document.createElement) {
      try {
        const cv = document.createElement('canvas');
        cv.width = cam.W; cv.height = cam.H;
        const g = cv.getContext && cv.getContext('2d');
        if (g && g.createRadialGradient) sh = this.coShade = { cv, g };
      } catch (_) { /* headless: flat shade below */ }
    }
    if (!sh || !lights.length) {
      ctx.fillStyle = alpha(tn.dark, night);
      ctx.fillRect(0, 0, cam.W, cam.H);
      return;
    }
    const g = sh.g;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, cam.W, cam.H);
    g.fillStyle = alpha(tn.dark, night);
    g.fillRect(0, 0, cam.W, cam.H);
    g.globalCompositeOperation = 'destination-out';
    for (const li of lights) {
      const gr = g.createRadialGradient(li.x, li.y, 0, li.x, li.y, li.r);
      gr.addColorStop(0, alpha(tn.dark, 0.96 * li.lit));
      gr.addColorStop(0.35, alpha(tn.dark, 0.7 * li.lit));
      gr.addColorStop(1, alpha(tn.dark, 0));
      g.fillStyle = gr;
      g.beginPath();
      g.arc(li.x, li.y, li.r, 0, Math.PI * 2);
      g.fill();
    }
    ctx.drawImage(sh.cv, 0, 0, cam.W, cam.H);
  }

  _letters(ctx, c, t, cam, tn) {
    const T = this.constructor.OPEN.letters;
    if (!T || t < T.t0) return;
    const size = T.size ?? 40;
    const per = T.per ?? 0.16;
    const lead = size * (T.lead ?? 1.22);
    const font = `600 ${size}px ${c.fontDisplay || 'sans-serif'}`;
    ctx.save();
    ctx.font = font;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.lineJoin = 'round';
    // A soft dark band behind the lines keeps them readable on any backdrop.
    const bandA = clamp01((t - T.t0) / 0.6) * (T.band ?? 0.5);
    const cy = T.at[1] * cam.H, n = T.lines.length;
    const bh = lead * n + size * 0.9;
    const band = ctx.createLinearGradient(0, cy - bh / 2 - size * 0.6, 0, cy + bh / 2 + size * 0.6);
    band.addColorStop(0, alpha(tn.dark, 0));
    band.addColorStop(0.25, alpha(tn.dark, bandA));
    band.addColorStop(0.75, alpha(tn.dark, bandA));
    band.addColorStop(1, alpha(tn.dark, 0));
    ctx.fillStyle = band;
    ctx.fillRect(0, cy - bh / 2 - size * 0.6, cam.W, bh + size * 1.2);
    let wi = 0;
    T.lines.forEach((line, li) => {
      const widths = line.map((w) => ctx.measureText(w[0]).width);
      const gap = size * 0.3;
      const total = widths.reduce((a, b) => a + b, 0) + gap * (line.length - 1);
      let x = T.at[0] * cam.W - total / 2;
      const y = cy + (li - (n - 1) / 2) * lead;
      line.forEach((w, i) => {
        const age = t - T.t0 - wi * per;
        wi += 1;
        if (age > 0) {
          const u = clamp01(age / 0.34);
          const k = 0.6 + 0.4 * EASES.back(u);   // each word lands with a small overshoot
          const mx = x + widths[i] / 2;
          ctx.save();
          ctx.translate(mx, y + (1 - EASES.out(u)) * size * 0.35);
          ctx.scale(k, k);
          ctx.globalAlpha = clamp01(age / 0.12);
          ctx.strokeStyle = alpha(tn.dark, 0.9);
          ctx.lineWidth = size * 0.2;
          ctx.strokeText(w[0], -widths[i] / 2, 0);
          ctx.fillStyle = tn[w[1]] || tn.lite;
          ctx.fillText(w[0], -widths[i] / 2, 0);
          ctx.restore();
        }
        x += widths[i] + gap;
      });
    });
    ctx.restore();
  }

  // -- Frame --------------------------------------------------------------------------------

  draw(ctx, c) {
    const O = this.constructor.OPEN;
    const C = this.constructor;
    if (!O) return;
    const t = this.coT;
    const tn = this._tones(c);
    const cam = this._camera(t);
    const memo = new Map();
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, C.WIDTH, C.HEIGHT);
    ctx.clip();
    ctx.fillStyle = tn.dark;
    ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);
    const bd = O.backdrop ? this.coArt.get(O.backdrop) : null;
    if (bd && bd.ok) {
      ctx.save();
      ctx.translate(cam.W / 2 - cam.cx * cam.s, cam.H / 2 - cam.cy * cam.s);
      ctx.scale(cam.s, cam.s);
      ctx.drawImage(bd.img, 0, 0, O.world[0], O.world[1]);
      ctx.restore();
    }
    this._rain(ctx, t, cam, tn);
    const layers = O.layers || [];
    for (const L of layers) if (!L.front) this._drawLayer(ctx, L, t, cam, tn, memo);
    this._night(ctx, t, cam, tn, memo);
    // `front` layers are lights and their glow: drawn over the dark, so a flame is never dimmed.
    for (const L of layers) if (L.front) this._drawLayer(ctx, L, t, cam, tn, memo);
    this._letters(ctx, c, t, cam, tn);
    ctx.restore();
  }
}
