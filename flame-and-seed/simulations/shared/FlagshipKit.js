/**
 * FlagshipKit - the feel layer for this course's flagship games (P-119 The Slow Fire,
 * P-120 Light Till Dawn). Generic: no game nouns. Canvas only; colours come in as the
 * scene's resolved StoryKit palette `c` (tokens), never typed here.
 *
 *   fitLogical(scene, o)        pick a logical canvas size for the host box and set the
 *                               canvas backing store (DPR-aware). o: { landH, shortH,
 *                               portW, minA, maxA, force } -> { W, H, mode, k }
 *                               mode: 'land' | 'short' (phone landscape) | 'port'
 *   class Stick                 virtual thumb-stick: down(p, id) / move / up; vec(); draw()
 *   class Keys                  keyboard map on a focusable canvas: held(name), axis(),
 *                               took(name) (edge), attach(canvas, map, onKey) / detach()
 *   class Button                round flat chip with a lip; hit(p); draw(ctx, c, o)
 *   drawPause(ctx, c, W, H, o)  the pause overlay (title, resume chip)
 *   class Feel                  camera kick + hit-stop (both off when reduced):
 *                               kick(mag), stop(ms), scale(dt) -> world dt, apply(ctx)
 *   class Particles             pooled motes / sparks / splash / sparkle; emit(kind, x, y, n, o)
 *   class Popups                floating label chips; add(text, x, y, o)
 *   loadImages(map, onReady)    owner cutouts into a module cache: name -> HTMLImageElement
 *   class Puppet                paper-puppet animator for a cutout: pose swap with a squash,
 *                               bob, tilt, hop, slide-in; draw(ctx, img, x, y, h, o)
 *   seeded(seed)                PRNG wrapper (mulberry32, no crypto): next, range, int, pick, chance
 *   class Phases                plan / wave / end phase helper with pause; set(), is(), age
 *   flyStep(body, input, dt, o) momentum + drag + bank with overshoot for a flying hero
 *   reducedMotion()             prefers-reduced-motion (sfTest-style override via setReduced)
 *
 * Every class is plain state + draw; the scene owns the loop (StoryScene) and calls
 * update(dt) / draw(ctx). Particles and popups are bounded pools (no growth past MAX).
 */
import { alpha, darken, lighten, mix, font, rr, stadium, sparkle, mulberry32 } from './StoryKit.js';

// -- Reduced motion ---------------------------------------------------------------------

let rmOverride = null;
export function setReduced(v) { rmOverride = v == null ? null : !!v; }
export function reducedMotion() {
  if (rmOverride != null) return rmOverride;
  try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; }
}

// -- Logical canvas size ----------------------------------------------------------------

/**
 * Pick the logical size for the box the host gave the canvas, then size the backing
 * store to (logical x k) so the picture stays crisp (k = CSS px x DPR / logical, 1..2).
 * The scene draws in logical units after ctx.setTransform(k, 0, 0, k, 0, 0).
 */
export function fitLogical(scene, o = {}) {
  const cv = scene.canvas || scene._canvas;
  const host = scene.container;
  const cfg = scene.config || {};
  const vw = globalThis.innerWidth || 1280, vh = globalThis.innerHeight || 720;
  const cw = Math.max(200, host?.clientWidth || cv?.clientWidth || 680);
  let fill = 0;
  try { fill = typeof cfg.fillHeight === 'function' ? Number(cfg.fillHeight()) || 0 : 0; } catch (_) { fill = 0; }
  // A fullWidth slide gets no fillHeight from the host: measure the room left below the host's top.
  if (!(fill > 150) && host?.getBoundingClientRect) {
    const top = host.getBoundingClientRect().top;
    if (top > 0 && top < vh * 0.6) fill = Math.max(300, vh - top - (o.footer ?? 66));
  }
  let mode = o.force || null;
  if (!mode) {
    const portrait = cfg.isPortrait != null ? !!cfg.isPortrait : cw < 520;
    mode = portrait || cw < 520 ? 'port' : vh < 500 ? 'short' : 'land';
  }
  let W, H;
  if (mode === 'port') {
    W = o.portW || 440;
    const avail = fill > 200 ? fill : vh - 150;
    H = Math.round(Math.max(o.portMinH || 600, Math.min(o.portMaxH || 900, (W * avail) / cw)));
  } else {
    H = mode === 'short' ? (o.shortH || 400) : (o.landH || 540);
    if (mode === 'land' && fill > 150) H = Math.round(Math.max(o.landMinH || 440, Math.min(H, fill * 1.08)));
    const avail = fill > 150 ? fill : Math.min(vh - (mode === 'short' ? 40 : 160), cw / 1.6);
    const lo = mode === 'short' ? (o.shortMinA || 1.9) : (o.minA || 1.6);
    const hi = mode === 'short' ? (o.shortMaxA || 2.6) : (o.maxA || 2.8);
    W = Math.round(H * Math.max(lo, Math.min(hi, cw / Math.max(1, avail))));
  }
  const dpr = globalThis.devicePixelRatio || 1;
  // o.maxK (opt-in): cap the backing-store scale below 2 (fill-rate bound phones).
  const k = Math.max(1, Math.min(o.maxK || 2, (cw * dpr) / W));
  if (cv) {
    const bw = Math.round(W * k), bh = Math.round(H * k);
    if (cv.width !== bw) cv.width = bw;
    if (cv.height !== bh) cv.height = bh;
  }
  return { W, H, mode, k };
}

// -- Thumb-stick -----------------------------------------------------------------------

/** A virtual stick that appears under the thumb. Radius in logical px. */
export class Stick {
  constructor(r = 56) { this.r = r; this.id = null; this.base = null; this.knob = null; }
  get active() { return this.id != null; }
  down(p, id = 0) { this.id = id; this.base = { ...p }; this.knob = { ...p }; }
  move(p, id = 0) {
    if (this.id !== id || !this.base) return;
    const dx = p.x - this.base.x, dy = p.y - this.base.y;
    const d = Math.hypot(dx, dy);
    const m = d > this.r ? this.r / d : 1;
    this.knob = { x: this.base.x + dx * m, y: this.base.y + dy * m };
  }
  up(id = 0) { if (this.id === id) { this.id = null; this.base = null; this.knob = null; } }
  /** Direction and strength, -1..1 each; a small dead zone. */
  vec() {
    if (!this.base) return { x: 0, y: 0 };
    const x = (this.knob.x - this.base.x) / this.r, y = (this.knob.y - this.base.y) / this.r;
    const m = Math.hypot(x, y);
    if (m < 0.12) return { x: 0, y: 0 };
    return { x, y };
  }
  draw(ctx, c) {
    if (!this.base) return;
    const { x, y } = this.base;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, this.r, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.bgDeep, 0.28);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = alpha(c.label, 0.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(this.knob.x, this.knob.y + 3, this.r * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = alpha(darken(c.accent, 0.35), 0.8);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(this.knob.x, this.knob.y, this.r * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.accent, 0.85);
    ctx.fill();
    ctx.restore();
  }
}

// -- Keyboard --------------------------------------------------------------------------

export const DEFAULT_KEYS = {
  up: ['ArrowUp', 'w', 'W'], down: ['ArrowDown', 's', 'S'],
  left: ['ArrowLeft', 'a', 'A'], right: ['ArrowRight', 'd', 'D'],
  act: [' ', 'Spacebar'], go: ['Enter'], pause: ['Escape', 'p', 'P'],
};

/** Keyboard on a focusable canvas (tabIndex 0, accent ring on focus-visible). */
export class Keys {
  constructor(map = DEFAULT_KEYS) {
    this.map = map;
    this.down = new Set();
    this.edges = new Set();
    this._h = null;
    this._cv = null;
  }
  _name(key) {
    for (const [n, list] of Object.entries(this.map)) if (list.includes(key)) return n;
    return null;
  }
  attach(cv, ringColor, onKey) {
    if (!cv) return;
    this._cv = cv;
    cv.tabIndex = 0;
    const ring = (on) => { cv.style.outline = on ? `3px solid ${ringColor()}` : ''; cv.style.outlineOffset = on ? '-3px' : ''; };
    this._h = {
      kd: (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        const n = this._name(e.key);
        if (!n) return;
        e.preventDefault();
        e.stopPropagation();
        if (!this.down.has(n)) this.edges.add(n);
        this.down.add(n);
        onKey?.(n, true);
      },
      ku: (e) => {
        const n = this._name(e.key);
        if (!n) return;
        e.preventDefault();
        e.stopPropagation();
        this.down.delete(n);
        onKey?.(n, false);
      },
      focus: () => ring(cv.matches?.(':focus-visible') ?? true),
      blur: () => { ring(false); this.down.clear(); },
    };
    cv.addEventListener('keydown', this._h.kd);
    cv.addEventListener('keyup', this._h.ku);
    cv.addEventListener('focus', this._h.focus);
    cv.addEventListener('blur', this._h.blur);
  }
  detach() {
    const cv = this._cv, h = this._h;
    if (!cv || !h) return;
    cv.removeEventListener('keydown', h.kd);
    cv.removeEventListener('keyup', h.ku);
    cv.removeEventListener('focus', h.focus);
    cv.removeEventListener('blur', h.blur);
    this._h = null;
  }
  held(n) { return this.down.has(n); }
  /** True once per press. */
  took(n) { const had = this.edges.has(n); this.edges.delete(n); return had; }
  axis() {
    const x = (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0);
    const y = (this.held('down') ? 1 : 0) - (this.held('up') ? 1 : 0);
    const m = Math.hypot(x, y) || 1;
    return { x: x / m, y: y / m };
  }
}

// -- Touch button ----------------------------------------------------------------------

/** A round chip with a solid lip; r in logical px (the scene keeps r x scale >= 24 CSS px). */
export class Button {
  constructor(id, label, o = {}) {
    this.id = id; this.label = label;
    this.x = 0; this.y = 0; this.r = o.r || 34;
    this.col = o.col || 'accent';
    this.pressed = false; this.pid = null;
    this.visible = true; this.enabled = true;
    this.pop = 1;
  }
  place(x, y, r) { this.x = x; this.y = y; if (r) this.r = r; return this; }
  hit(p) { return this.visible && Math.hypot(p.x - this.x, p.y - this.y) <= this.r + 6; }
  draw(ctx, c, o = {}) {
    if (!this.visible) return;
    const col = c[o.col || this.col] || c.accent;
    const fill = this.enabled ? col : mix(col, c.bgSurface, 0.6);
    const lip = Math.max(3, this.r * 0.13);
    const dy = this.pressed ? lip * 0.8 : 0;
    const s = this.pop;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(s, s);
    if (o.ring) {
      ctx.beginPath();
      ctx.arc(0, 0, this.r + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, o.ring)));
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, lip, this.r, 0, Math.PI * 2);
    ctx.fillStyle = darken(fill, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, dy, this.r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-this.r * 0.32, dy - this.r * 0.4, this.r * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(fill, 0.6), 0.55);
    ctx.fill();
    if (o.icon) o.icon(ctx, 0, dy - (this.label ? this.r * 0.16 : 0), this.r);
    if (this.label) {
      ctx.fillStyle = c.bgDeep;
      ctx.font = font(c, 800, Math.max(14, Math.round(this.r * (o.icon ? 0.32 : 0.42))), true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.label, 0, dy + (o.icon ? this.r * 0.46 : 1));
    }
    ctx.restore();
  }
}

// -- Pause overlay ---------------------------------------------------------------------

export function drawPause(ctx, c, W, H, o = {}) {
  ctx.save();
  ctx.fillStyle = alpha(c.bgDeep, 0.62);
  ctx.fillRect(0, 0, W, H);
  const w = Math.min(340, W - 40), h = 150;
  const x = (W - w) / 2, y = (H - h) / 2;
  rr(ctx, x, y + 6, w, h, 18);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, x, y, w, h, 18);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 700, 30, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.title || 'Paused', W / 2, y + 44);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 16);
  ctx.fillText(o.sub || 'Tap to play on', W / 2, y + 98);
  ctx.restore();
}

// -- Camera kick and hit-stop ----------------------------------------------------------

export class Feel {
  constructor() { this.shake = 0; this.hold = 0; this.ox = 0; this.oy = 0; this.reduced = false; this._ph = 0; }
  kick(mag = 6) { if (!this.reduced) this.shake = Math.min(14, Math.max(this.shake, mag)); }
  stop(ms = 70) { if (!this.reduced) this.hold = Math.max(this.hold, ms / 1000); }
  /** World time for this frame: 0 during a hit-stop. */
  scale(dt) {
    if (this.hold > 0) { this.hold -= dt; return 0; }
    return dt;
  }
  update(dt) {
    if (this.shake > 0.05) {
      this._ph += dt * 60;
      this.ox = Math.sin(this._ph * 1.7) * this.shake;
      this.oy = Math.cos(this._ph * 2.3) * this.shake * 0.8;
      this.shake *= Math.exp(-dt * 14);
    } else { this.shake = 0; this.ox = 0; this.oy = 0; }
  }
  busy() { return this.shake > 0.05 || this.hold > 0; }
  apply(ctx) { if (this.ox || this.oy) ctx.translate(this.ox, this.oy); }
}

// -- Particles -------------------------------------------------------------------------

const PMAX = 420;
/**
 * kinds: 'mote' (rises, wobbles, fades: heat), 'spark' (fast, gravity, short),
 * 'splash' (arc droplets), 'sparkle' (four-point stars that burst out and shrink).
 * o: { col, cols, spread, speed, life, up, size, vx, vy }
 */
export class Particles {
  constructor(rnd = Math.random) { this.p = []; this.rnd = rnd; }
  emit(kind, x, y, n = 8, o = {}) {
    const R = this.rnd;
    for (let i = 0; i < n && this.p.length < PMAX; i++) {
      const cols = o.cols || [o.col];
      const col = cols[i % cols.length];
      let vx = 0, vy = 0, life = o.life || 1, g = 0, size = o.size || 4;
      if (kind === 'mote') {
        vx = (R() - 0.5) * 30 + (o.vx || 0); vy = -(o.up || 50) * (0.6 + R() * 0.8);
        life = (o.life || 1.6) * (0.7 + R() * 0.6); size = (o.size || 4) * (0.6 + R() * 0.8);
      } else if (kind === 'spark') {
        const a = (o.dir ?? -Math.PI / 2) + (R() - 0.5) * (o.spread ?? Math.PI * 1.4);
        const sp = (o.speed || 220) * (0.5 + R() * 0.7);
        vx = Math.cos(a) * sp; vy = Math.sin(a) * sp; g = 520; life = (o.life || 0.45) * (0.6 + R() * 0.8);
        size = (o.size || 3) * (0.7 + R() * 0.6);
      } else if (kind === 'splash') {
        const a = -Math.PI / 2 + (R() - 0.5) * (o.spread ?? 2.2);
        const sp = (o.speed || 160) * (0.5 + R() * 0.7);
        vx = Math.cos(a) * sp; vy = Math.sin(a) * sp; g = 600; life = (o.life || 0.7) * (0.7 + R() * 0.6);
        size = (o.size || 3.5) * (0.7 + R() * 0.6);
      } else if (kind === 'sparkle') {
        const a = R() * Math.PI * 2;
        const sp = (o.speed || 140) * (0.4 + R() * 0.8);
        vx = Math.cos(a) * sp; vy = Math.sin(a) * sp; life = (o.life || 0.8) * (0.7 + R() * 0.6);
        size = (o.size || 7) * (0.6 + R() * 0.8);
      }
      this.p.push({ kind, x, y, vx, vy, g, life: 0, max: life, size, col, ph: R() * 6 });
    }
  }
  update(dt) {
    for (const q of this.p) {
      q.life += dt;
      q.vy += q.g * dt;
      if (q.kind === 'mote') { q.vx *= Math.exp(-dt * 1.5); q.x += Math.sin(q.ph + q.life * 5) * 14 * dt; }
      if (q.kind === 'sparkle') { q.vx *= Math.exp(-dt * 4); q.vy *= Math.exp(-dt * 4); }
      q.x += q.vx * dt;
      q.y += q.vy * dt;
    }
    if (this.p.length) this.p = this.p.filter((q) => q.life < q.max);
  }
  get count() { return this.p.length; }
  clear() { this.p = []; }
  draw(ctx) {
    for (const q of this.p) {
      const u = q.life / q.max;
      const a = q.kind === 'mote' ? Math.min(1, u * 5) * (1 - u) : 1 - u * u;
      if (a <= 0.01) continue;
      ctx.globalAlpha = a;
      if (q.kind === 'sparkle') {
        sparkle(ctx, q.x, q.y, q.size * (1 - u * 0.6), q.col);
      } else if (q.kind === 'spark') {
        ctx.strokeStyle = q.col;
        ctx.lineWidth = q.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(q.x, q.y);
        ctx.lineTo(q.x - q.vx * 0.03, q.y - q.vy * 0.03);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(q.x, q.y, q.size * (q.kind === 'mote' ? 1 - u * 0.4 : 1), 0, Math.PI * 2);
        ctx.fillStyle = q.col;
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}

// -- Floating label popups ---------------------------------------------------------------

export class Popups {
  constructor() { this.list = []; }
  /** o: { bg (resolved colour), ink, size, life, rise } */
  add(text, x, y, o = {}) {
    if (this.list.length > 24) this.list.shift();
    this.list.push({ text, x, y, life: 0, max: o.life || 1.1, rise: o.rise ?? 40, bg: o.bg, ink: o.ink, size: o.size || 15 });
  }
  update(dt) {
    for (const q of this.list) q.life += dt;
    if (this.list.length) this.list = this.list.filter((q) => q.life < q.max);
  }
  get count() { return this.list.length; }
  draw(ctx, c) {
    for (const q of this.list) {
      const u = q.life / q.max;
      const s = u < 0.18 ? 0.6 + (u / 0.18) * 0.5 : u < 0.3 ? 1.1 - ((u - 0.18) / 0.12) * 0.1 : 1;
      const a = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1;
      chip(ctx, c, q.text, q.x, q.y - q.rise * Math.sqrt(u), { bg: q.bg || c.accent, ink: q.ink, size: q.size, scale: s, alpha: a });
    }
  }
}

/** A flat chip with a lip (centre at x, y); returns its box. o: { bg, ink, size, scale, alpha, align, display, minH } (minH opt-in tap height) */
export function chip(ctx, c, text, x, y, o = {}) {
  const size = o.size ?? 15;
  const bg = o.bg ?? c.accent;
  ctx.save();
  ctx.font = font(c, 800, size, o.display ?? true);
  const tw = ctx.measureText(text).width;
  const h = Math.max(size + 14, o.minH || 0), w = tw + 26;
  const x0 = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2;
  const y0 = y - h / 2;
  const s = o.scale ?? 1;
  if (s !== 1) { ctx.translate(x0 + w / 2, y); ctx.scale(s, s); ctx.translate(-(x0 + w / 2), -y); }
  ctx.globalAlpha *= o.alpha ?? 1;
  stadium(ctx, x0, y0 + 4, w, h);
  ctx.fillStyle = darken(bg, 0.35);
  ctx.fill();
  rr(ctx, x0, y0, w, h, h / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.fillStyle = o.ink ?? c.bgDeep;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x0 + w / 2, y + 1);
  ctx.restore();
  return { x: x0, y: y0, x0, y0, w, h };
}

// -- Owner cutouts and the paper-puppet animator ------------------------------------------

const imgCache = new Map();   // url -> { img, ok }
/**
 * Load images once per page. map: name -> absolute URL. onReady fires once when every
 * image has settled (decoded or failed). Returns name -> HTMLImageElement|null getter.
 */
export function loadImages(map, onReady) {
  const names = Object.keys(map);
  const jobs = names.map((n) => {
    const url = map[n];
    if (imgCache.has(url)) return imgCache.get(url).p;
    if (typeof Image === 'undefined') return Promise.resolve();
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    const rec = { img, ok: false };
    rec.p = (img.decode ? img.decode() : new Promise((res, rej) => { img.onload = res; img.onerror = rej; }))
      .then(() => { rec.ok = img.naturalWidth > 0; }, () => { rec.ok = false; });
    imgCache.set(url, rec);
    return rec.p;
  });
  Promise.allSettled(jobs).then(() => onReady?.());
  return (n) => { const r = imgCache.get(map[n]); return r && r.ok ? r.img : null; };
}

/** Paper-puppet motion for a flat cutout: no redraw, only transforms of the owner's art. */
export class Puppet {
  constructor() { this.pose = null; this.prev = null; this.swap = 1; this.hopT = 1; this.slide = 0; this.t = 0; this.tiltTo = 0; this.tilt = 0; }
  setPose(p) { if (p !== this.pose) { this.prev = this.pose; this.pose = p; this.swap = 0; } }
  hop() { this.hopT = 0; }
  slideIn() { this.slide = 1; }
  update(dt, reduced = false) {
    this.t += dt;
    this.swap = Math.min(1, this.swap + dt / 0.22);
    this.hopT = Math.min(1, this.hopT + dt / 0.45);
    this.slide = Math.max(0, this.slide - dt / 0.45);
    this.tilt += (this.tiltTo - this.tilt) * Math.min(1, dt * 8);
    this.reduced = reduced;
  }
  busy() { return this.swap < 1 || this.hopT < 1 || this.slide > 0; }
  /** Draw img with its bottom-centre at (x, y), h logical px tall. o: { bob, slideDx, alpha } */
  draw(ctx, img, x, y, h, o = {}) {
    if (!img) return;
    const rm = this.reduced;
    const bob = rm ? 0 : Math.sin(this.t * 2.2) * (o.bob ?? 1.5);
    const hop = rm ? 0 : Math.sin(Math.PI * this.hopT) * h * 0.08;
    const sq = rm ? 1 : 1 - Math.sin(Math.PI * this.swap) * 0.08;
    const sl = (o.slideDx ?? 80) * (1 - Math.pow(1 - this.slide, 3)) * (this.slide > 0 ? 1 : 0);
    const w = h * (img.naturalWidth / img.naturalHeight || 1);
    ctx.save();
    ctx.globalAlpha *= o.alpha ?? 1;
    ctx.translate(x + sl, y + bob - hop);
    ctx.rotate(rm ? 0 : this.tilt + Math.sin(this.t * 1.3) * 0.015);
    ctx.scale(1 / sq, sq);
    ctx.drawImage(img, -w / 2, -h, w, h);
    ctx.restore();
  }
}

// -- Seeded randomness -------------------------------------------------------------------

export function seeded(seed = 1) {
  let f = mulberry32(seed | 0);
  const R = {
    next: () => f(),
    range: (a, b) => a + (b - a) * f(),
    int: (a, b) => a + Math.floor((b - a + 1) * f()),
    pick: (arr) => arr[Math.floor(f() * arr.length)],
    chance: (p) => f() < p,
    reseed: (s) => { f = mulberry32(s | 0); },
  };
  return R;
}

// -- Plan / wave phases ------------------------------------------------------------------

/** Phase helper: 'intro' | 'plan' | 'wave' | 'end' (+ paused flag, which freezes age). */
export class Phases {
  constructor(first = 'plan') { this.name = first; this.age = 0; this.paused = false; this.log = []; }
  set(name) { if (name !== this.name) { this.log.push(name); this.name = name; this.age = 0; } }
  is(...names) { return names.includes(this.name); }
  update(dt) { if (!this.paused) this.age += dt; }
}

// -- Flight ------------------------------------------------------------------------------

/**
 * Momentum flight. body: { x, y, vx, vy, bank, bankV }. input: { x, y } -1..1.
 * o: { accel, drag, maxV, bankK, box: {x0, y0, x1, y1} }. The bank is a spring (it
 * overshoots a little and settles), so the craft leans into turns.
 */
export function flyStep(body, input, dt, o = {}) {
  const accel = o.accel ?? 1500, drag = o.drag ?? 3.4, maxV = o.maxV ?? 360;
  body.vx += input.x * accel * dt;
  body.vy += input.y * accel * dt;
  const k = Math.exp(-drag * dt);
  body.vx *= k; body.vy *= k;
  const v = Math.hypot(body.vx, body.vy);
  if (v > maxV) { body.vx *= maxV / v; body.vy *= maxV / v; }
  body.x += body.vx * dt;
  body.y += body.vy * dt;
  const b = o.box;
  if (b) {
    if (body.x < b.x0) { body.x = b.x0; body.vx = Math.abs(body.vx) * 0.4; }
    if (body.x > b.x1) { body.x = b.x1; body.vx = -Math.abs(body.vx) * 0.4; }
    if (body.y < b.y0) { body.y = b.y0; body.vy = Math.abs(body.vy) * 0.4; }
    if (body.y > b.y1) { body.y = b.y1; body.vy = -Math.abs(body.vy) * 0.4; }
  }
  const target = Math.max(-0.4, Math.min(0.4, body.vx * (o.bankK ?? 0.0014)));
  body.bankV = (body.bankV || 0) + ((target - (body.bank || 0)) * 120 - (body.bankV || 0) * 11) * dt;
  body.bank = (body.bank || 0) + body.bankV * dt;
  return v;
}
