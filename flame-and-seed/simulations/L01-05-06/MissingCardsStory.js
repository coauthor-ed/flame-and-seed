/**
 * MissingCardsStory - comic cutscene player for The Missing Cards (L01-05-06).
 *
 * Adapted from the course's flagship cutscene pattern (never imports sister game files).
 * Plays all 6 act cutscenes (a1-in .. a3-out) plus fin-out on the scene canvas using:
 *   - Code-drawn tone-panel backgrounds from MissingCardsBgs.js with per-bg dim veil
 *   - Full-body KabirRig (CastKit / KabirRig) + verified Ajji (body, head) cutouts
 *   - Solid comic bubbles (c.bgSurface fill, 2 px c.stroke outline, solid c.label text)
 *   - Pace: max(2.5, 0.35 * words) + hold; Space/Enter/tap next; Esc/Skip ends
 *   - Respects prefers-reduced-motion (or opts.reduced)
 *
 * API (frozen in MissingCardsGame.design.md section 9.6):
 *   const st = new MissingCardsStory(opts)
 *   st.start(id, fills, onDone)           (also accepts start(id, { fills, reduced, onDone }))
 *   st.update(dt)
 *   st.draw(ctx, c, W, H, isLight)
 *   st.pointerDown(x, y)
 *   st.onKey(code)
 *   st.next() / st.skip()
 *   st.active                             boolean
 *   st.state                              { id, index, total, panelId, active, age }
 */
import { alpha, darken, lighten, mix, font, rr, ellipse } from '../shared/StoryKit.js';
import { chip, loadImages, reducedMotion } from '../shared/FlagshipKit.js';
import { drawKabirBody, kabirPose } from '../shared/CastKit.js';
import { kabirHand } from '../shared/KabirRig.js';
import { STORY, FILLS, allCutouts, fillLine, lineDur } from './MissingCardsStoryData.js';
import { drawComicBg, detectLight } from './MissingCardsBgs.js';
import { minFont } from './MissingCardsKit.js';

const TAU = Math.PI * 2;
const SETTLE_S = 0.65;
const XFADE_S = 0.48;
const NEXT_KEYS = new Set([' ', 'Space', 'Spacebar', 'Enter', 'ArrowRight']);
const SKIP_KEYS = new Set(['Escape', 'Esc']);
const SPEAKER_NAME = { kabir: 'KABIR', ajji: 'AJJI' };

function wrapLines(ctx, text, maxW) {
  const out = [];
  let cur = '';
  for (const w of String(text || '').split(/\s+/).filter(Boolean)) {
    const tr = cur ? cur + ' ' + w : w;
    if (cur && ctx.measureText(tr).width > maxW) {
      out.push(cur);
      cur = w;
    } else {
      cur = tr;
    }
  }
  if (cur) out.push(cur);
  return out;
}

function hitRect(r, x, y, pad = 8) {
  return !!r && x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
}

function buildCutoutMap() {
  const map = {};
  for (const name of allCutouts()) {
    map[name] = new URL('../../story/cast/cutouts/' + name + '.webp', import.meta.url).href;
  }
  return map;
}

function drawKabirProp(ctx, c, prop, hx, hy, kh) {
  if (!prop) return;
  const s = kh / 220;
  ctx.save();
  ctx.translate(hx, hy);
  if (prop === 'torn-corner') {
    ctx.rotate(-0.2);
    ctx.beginPath();
    ctx.moveTo(-12 * s, -14 * s);
    ctx.lineTo(12 * s, -12 * s);
    ctx.lineTo(10 * s, 9 * s);
    ctx.lineTo(3 * s, 5 * s);
    ctx.lineTo(-4 * s, 12 * s);
    ctx.lineTo(-12 * s, 6 * s);
    ctx.closePath();
    ctx.fillStyle = c.bgSurface; ctx.fill();
    ctx.strokeStyle = c.accent; ctx.lineWidth = 2; ctx.stroke();
  } else if (prop === 'cards-ho') {
    [-1, 1].forEach((dir, i) => {
      ctx.save();
      ctx.translate(dir * 10 * s, -6 * s);
      ctx.rotate(dir * 0.16);
      rr(ctx, -11 * s, -15 * s, 22 * s, 30 * s, 3);
      ctx.fillStyle = c.bgSurface; ctx.fill();
      ctx.strokeStyle = c.good; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, Math.max(9, 12 * s), true);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(i === 0 ? 'H' : 'O', 0, 0);
      ctx.restore();
    });
  } else if (prop === 'warm-spoon') {
    // Steel warm spoon with shimmering molten gallium droplet (held by Ajji)
    ctx.strokeStyle = c.stroke; ctx.lineWidth = 3 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(8 * s, 3 * s); ctx.lineTo(30 * s, 9 * s); ctx.stroke();
    ellipse(ctx, 0, 0, 15 * s, 7 * s);
    ctx.fillStyle = c.raised; ctx.fill();
    ctx.strokeStyle = c.stroke; ctx.lineWidth = 1.8; ctx.stroke();
    ellipse(ctx, -1 * s, -1.5 * s, 10 * s, 4 * s);
    ctx.fillStyle = lighten(mix(c.glass, c.stroke, 0.3), 0.35); ctx.fill();
    ctx.strokeStyle = c.accent; ctx.lineWidth = 1.4; ctx.stroke();
    ellipse(ctx, -4 * s, -3 * s, 3.5 * s, 1.5 * s);
    ctx.fillStyle = c.label; ctx.fill();
  } else if (prop === 'write-card') {
    // Pencil + Kabir's own card
    rr(ctx, -6 * s, -2 * s, 24 * s, 18 * s, 3);
    ctx.fillStyle = c.bgSurface; ctx.fill();
    ctx.strokeStyle = c.good; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.strokeStyle = c.warning; ctx.lineWidth = 3.5 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4 * s, -10 * s); ctx.lineTo(10 * s, 4 * s); ctx.stroke();
  }
  ctx.restore();
}

function drawAtmos(ctx, c, bgId, W, H, t, reduced) {
  if (reduced) return;
  ctx.save();
  if (bgId === 'kitch-rain' || bgId === 'loft-nest') {
    // Soft drifting rain-sheet wash + subtle moving monsoon cloud light (deterministic in t)
    const glow = 0.05 + 0.055 * (0.5 + 0.5 * Math.sin(t * 2.1));
    const rg = ctx.createRadialGradient(W * 0.72, H * 0.28, 12, W * 0.72, H * 0.28, W * 0.44);
    rg.addColorStop(0, alpha(lighten(c.glass, 0.35), glow));
    rg.addColorStop(1, alpha(c.glass, 0));
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);

    // Scrolling translucent diagonal rain curtains
    const bandCol = alpha(lighten(c.glass, 0.28), 0.085);
    ctx.fillStyle = bandCol;
    const span = W + 240;
    for (let b = 0; b < 4; b++) {
      const bx = ((b * (span / 4) + t * 145) % span) - 120;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + W * 0.12, 0);
      ctx.lineTo(bx + W * 0.12 - H * 0.24, H);
      ctx.lineTo(bx - H * 0.24, H);
      ctx.closePath();
      ctx.fill();
    }

    // Crisp falling raindrops
    ctx.strokeStyle = alpha(c.glass, 0.42);
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    for (let i = 0; i < 36; i++) {
      const x = ((i * 79 + t * 105) % (W + 90)) - 25;
      const y = ((i * 53 + t * 380) % (H + 70)) - 35;
      const len = 20 + (i % 3) * 8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - len * 0.32, y + len);
      ctx.stroke();
    }
  } else if (bgId === 'kitch-bowl') {
    ctx.fillStyle = alpha(c.glass, 0.35);
    for (let i = 0; i < 10; i++) {
      const u = (t * 0.45 + i * 0.13) % 1;
      const bx = W * 0.36 + (i % 4) * (W * 0.045) + Math.sin(t * 3 + i) * 4;
      const by = H * 0.72 - u * H * 0.24;
      ctx.beginPath(); ctx.arc(bx, by, 2.5 + (i % 3), 0, TAU); ctx.fill();
    }
  } else if (bgId === 'stove-low') {
    const pulse = 0.08 + 0.05 * Math.sin(t * 7);
    const g = ctx.createRadialGradient(W * 0.48, H * 0.62, 6, W * 0.48, H * 0.62, W * 0.22);
    g.addColorStop(0, alpha(c.accent, pulse));
    g.addColorStop(1, alpha(c.accent, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(W * 0.48, H * 0.62, W * 0.22, 0, TAU); ctx.fill();
  } else if (bgId === 'loft-lamp' || bgId === 'kitch-morn') {
    ctx.fillStyle = alpha(c.warning, 0.24);
    for (let i = 0; i < 12; i++) {
      const mx = W * (0.2 + ((i * 0.17) % 0.65)) + Math.sin(t * 0.9 + i) * 14;
      const my = H * (0.18 + ((i * 0.23 + t * 0.03) % 0.55));
      ctx.beginPath(); ctx.arc(mx, my, 2 + (i % 2), 0, TAU); ctx.fill();
    }
  }
  ctx.restore();
}

export class MissingCardsStory {
  constructor(opts = {}) {
    const fn = typeof opts === 'function' ? opts : opts.repaint || null;
    this._repaint = fn;
    this._reducedOverride = typeof opts === 'object' && opts && opts.reduced != null ? !!opts.reduced : null;
    this._cut = null;
    this._id = null;
    this._idx = 0;
    this._age = 0;
    this._t = 0;
    this._prevLn = null;
    this._xfade = 1;
    this._fills = { ...FILLS };
    this._onDone = null;
    this._boxes = {};
    this._ready = false;
    this._img = loadImages(buildCutoutMap(), () => {
      this._ready = true;
      this._repaint?.();
    });
  }

  get active() { return !!this._cut; }

  get state() {
    const ln = this._cut ? this._cut.lines[this._idx] : null;
    return {
      id: this._id,
      index: this._cut ? this._idx : -1,
      total: this._cut ? this._cut.lines.length : 0,
      panelId: ln ? ln.id : null,
      active: this.active,
      age: +this._age.toFixed(3),
    };
  }

  get reduced() {
    return this._reducedOverride != null ? this._reducedOverride : reducedMotion();
  }

  /**
   * Start a comic cutscene by id.
   * Accepts start(id, fills, onDone) OR start(id, { fills, reduced, onDone }).
   */
  start(id, fillsOrOpts, onDone) {
    let fills = fillsOrOpts;
    let doneCb = onDone;
    if (
      doneCb === undefined &&
      fillsOrOpts &&
      typeof fillsOrOpts === 'object' &&
      ('onDone' in fillsOrOpts || 'fills' in fillsOrOpts || 'reduced' in fillsOrOpts)
    ) {
      fills = fillsOrOpts.fills || {};
      doneCb = fillsOrOpts.onDone || null;
      if (fillsOrOpts.reduced != null) this._reducedOverride = !!fillsOrOpts.reduced;
    }
    const cut = STORY[id];
    if (!cut) {
      this._cut = null;
      this._id = null;
      doneCb?.({ id, skipped: false });
      return false;
    }
    this._cut = cut;
    this._id = id;
    this._idx = 0;
    this._age = 0;
    this._t = 0;
    this._prevLn = null;
    this._xfade = 1;
    this._fills = { ...FILLS, ...(fills || {}) };
    this._onDone = doneCb || null;
    this._boxes = {};
    this._repaint?.();
    return true;
  }

  _finish(skipped) {
    if (!this._cut) return;
    const id = this._id;
    const cb = this._onDone;
    this._cut = null;
    this._onDone = null;
    this._prevLn = null;
    this._xfade = 1;
    this._boxes = {};
    cb?.({ id, skipped: !!skipped });
  }

  _advanceTo(nextIdx) {
    const prevLn = this._cut ? this._cut.lines[this._idx] : null;
    this._idx = nextIdx;
    this._age = 0;
    if (!this.reduced && prevLn) {
      this._prevLn = prevLn;
      this._xfade = 0;
    } else {
      this._prevLn = null;
      this._xfade = 1;
    }
  }

  next() {
    if (!this._cut) return false;
    if (this._idx >= this._cut.lines.length - 1) {
      this._finish(false);
      return true;
    }
    this._advanceTo(this._idx + 1);
    this._repaint?.();
    return true;
  }

  skip() {
    if (!this._cut) return false;
    this._finish(true);
    return true;
  }

  update(dt) {
    if (!this._cut) return false;
    const step = Math.max(0, Math.min(0.1, Number(dt) || 0));
    this._t += step;
    this._age += step;
    if (this._xfade < 1) {
      this._xfade = Math.min(1, this._xfade + step / XFADE_S);
      if (this._xfade >= 1) this._prevLn = null;
    }
    const ln = this._cut.lines[this._idx];
    const dur = lineDur(ln, this._fills) + (this._idx === this._cut.lines.length - 1 ? SETTLE_S : 0);
    if (this._age >= dur) {
      if (this._idx >= this._cut.lines.length - 1) this._finish(false);
      else this._advanceTo(this._idx + 1);
    }
    return this.active;
  }

  /** Hit test Skip chip vs Next chip / canvas tap. */
  pointerDown(x, y) {
    if (!this._cut) return false;
    if (hitRect(this._boxes.skip, x, y, 8)) {
      this.skip();
      return 'skip';
    }
    if (hitRect(this._boxes.next, x, y, 8)) {
      this.next();
      return 'next';
    }
    this.next();
    return 'next';
  }

  onKey(code) {
    if (!this._cut) return false;
    if (SKIP_KEYS.has(code)) {
      this.skip();
      return true;
    }
    if (NEXT_KEYS.has(code)) {
      this.next();
      return true;
    }
    return false;
  }

  // -- Drawing ---------------------------------------------------------------------------

  _drawCast(ctx, c, ln, W, H, mode, reduced, alphaScale = 1, settled = false) {
    const port = mode === 'port';
    const short = mode === 'short';
    const t = this._t;
    const enter = reduced || settled ? 1 : Math.min(1, this._age / 0.28);
    const ease = 1 - Math.pow(1 - enter, 3);
    const floorY = port ? H * 0.67 : H * 0.94;

    // Kabir (left side, full-body KabirRig)
    const kSpec = ln.who === 'kabir'
      ? { pose: ln.pose || 'stand', expr: ln.expr || 'neutral', face: ln.face || 1, prop: ln.prop || null, speaking: true }
      : ln.kabir
        ? { pose: ln.kabir.pose || 'watch', expr: ln.kabir.expr || 'neutral', face: ln.kabir.face || 1, prop: null, speaking: false }
        : null;

    if (kSpec) {
      const kh = port ? Math.min(H * 0.29, 215) : short ? Math.min(H * 0.56, 200) : Math.min(H * 0.48, 256);
      const kx = (port ? W * 0.24 : W * 0.20) - (1 - ease) * (kSpec.speaking ? 24 : 0);
      const pose = kabirPose(kSpec.pose, reduced ? 0 : t);
      ctx.save();
      ctx.globalAlpha *= (kSpec.speaking ? 1 : 0.88) * alphaScale;
      drawKabirBody(ctx, c, kx, floorY, kh, pose, { face: kSpec.face, expr: kSpec.expr, t: reduced ? 0 : t, blink: !reduced });
      if (kSpec.prop) {
        const hand = kabirHand(pose, kh, { face: kSpec.face });
        drawKabirProp(ctx, c, kSpec.prop, kx + hand.x, floorY + hand.y, kh);
      }
      ctx.restore();
    }

    // Ajji (right side, verified full-body cutout from story/cast/cutouts/)
    const aSpec = ln.who === 'ajji'
      ? { body: ln.body, head: ln.head, prop: ln.prop || null, speaking: true }
      : ln.ajji
        ? { body: ln.ajji.body, head: ln.ajji.head, prop: ln.ajji.prop || null, speaking: false }
        : null;

    if (aSpec && aSpec.body) {
      const bodyImg = this._img(aSpec.body);
      if (bodyImg) {
        const maxH = port ? Math.min(H * 0.30, 225) : short ? Math.min(H * 0.60, 215) : Math.min(H * 0.54, 290);
        const maxW = port ? W * 0.42 : W * 0.28;
        let ah = maxH;
        let aw = ah * (bodyImg.naturalWidth / Math.max(1, bodyImg.naturalHeight));
        if (aw > maxW) {
          ah *= maxW / aw;
          aw = maxW;
        }
        const bob = reduced ? 0 : Math.sin(t * 1.8) * 2.5;
        const ax = W - aw - (port ? W * 0.04 : W * 0.05) + (1 - ease) * (aSpec.speaking ? 24 : 0);
        const ay = floorY - ah + 6 + bob;
        ctx.save();
        ctx.globalAlpha *= (aSpec.speaking ? 1 : 0.88) * alphaScale;
        ctx.drawImage(bodyImg, ax, ay, aw, ah);
        if (aSpec.prop) {
          drawKabirProp(ctx, c, aSpec.prop, ax + aw * 0.14, ay + ah * 0.47, ah);
        }
        ctx.restore();
      }
    }
  }

  _drawSolidBubble(ctx, c, ln, W, H, mode) {
    const text = fillLine(ln.text, this._fills);
    if (!text) return;
    const port = mode === 'port';
    const short = mode === 'short';
    const isCap = ln.kind === 'cap' || !ln.who;
    const textSize = port ? 15 : short ? 15 : 18;
    const lead = textSize * 1.32;
    const padX = port ? 16 : 20;
    const padY = port ? 12 : 14;
    const headImg = ln.who === 'ajji' && ln.head ? this._img(ln.head) : null;
    const portSize = headImg ? (port ? 46 : 52) : 0;
    const portGap = portSize ? 12 : 0;

    const maxW = port ? W - 28 : Math.min(W * (short ? 0.56 : 0.54), 540);
    ctx.font = (isCap ? 'italic ' : '') + font(c, isCap ? 600 : 700, textSize, false);
    const rows = wrapLines(ctx, text, maxW - padX * 2 - portSize - portGap);
    const headH = ln.who ? 20 : 0;
    const textBlockH = headH + rows.length * lead - (lead - textSize);
    const bh = Math.max(portSize + padY * 1.6, textBlockH + padY * 2);
    const bw = maxW;

    let bx = (W - bw) * 0.5;
    let by;
    if (port) {
      by = H - bh - 58;
    } else if (isCap) {
      by = short ? 58 : 74;
    } else {
      by = H - bh - (short ? 14 : 22);
      if (ln.who === 'kabir') bx = Math.max(W * 0.27, Math.min(W - bw - 18, (W - bw) * 0.52));
      if (ln.who === 'ajji') bx = Math.max(18, Math.min(W * 0.72 - bw, (W - bw) * 0.46));
    }

    ctx.save();
    // Solid drop lip (comic weight)
    rr(ctx, bx, by + 4, bw, bh, isCap ? 8 : 16);
    ctx.fillStyle = darken(c.bgSurface, 0.35);
    ctx.fill();

    // Solid comic bubble fill (NEVER translucent) + 2 px c.stroke outline
    rr(ctx, bx, by, bw, bh, isCap ? 8 : 16);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Speech tail toward speaker (solid fill, crisp stroke)
    if (!isCap) {
      const onLeft = ln.who === 'kabir';
      const tx = onLeft ? bx + (port ? bw * 0.24 : 26) : bx + bw - (port ? bw * 0.24 : 26);
      const ty = port ? by : by + bh * 0.58;
      ctx.beginPath();
      if (port) {
        ctx.moveTo(tx - 10, ty + 1);
        ctx.lineTo(tx + (onLeft ? -14 : 14), ty - 14);
        ctx.lineTo(tx + 10, ty + 1);
      } else if (onLeft) {
        ctx.moveTo(bx + 1, ty - 9);
        ctx.lineTo(bx - 16, ty + 2);
        ctx.lineTo(bx + 1, ty + 11);
      } else {
        ctx.moveTo(bx + bw - 1, ty - 9);
        ctx.lineTo(bx + bw + 16, ty + 2);
        ctx.lineTo(bx + bw - 1, ty + 11);
      }
      ctx.closePath();
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = c.stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
      // Cover seam inside bubble
      ctx.fillStyle = c.bgSurface;
      if (port) ctx.fillRect(tx - 10, ty, 20, 4);
      else if (onLeft) ctx.fillRect(bx, ty - 8, 4, 18);
      else ctx.fillRect(bx + bw - 4, ty - 8, 4, 18);
    } else {
      // Narrator caption accent stripe
      rr(ctx, bx + 2, by + 2, 6, bh - 4, 3);
      ctx.fillStyle = c.accent;
      ctx.fill();
    }

    // Verified Ajji head cutout medallion inside her solid bubble
    let textX = bx + padX;
    if (headImg && portSize > 0) {
      const mx = bx + padX + portSize * 0.5;
      const my = by + bh * 0.5;
      const r = portSize * 0.5;
      ctx.save();
      ctx.beginPath(); ctx.arc(mx, my, r, 0, TAU);
      ctx.fillStyle = c.raised; ctx.fill();
      ctx.clip();
      const sc = (portSize * 1.08) / Math.max(1, Math.min(headImg.naturalWidth, headImg.naturalHeight));
      const dw = headImg.naturalWidth * sc;
      const dh = headImg.naturalHeight * sc;
      ctx.drawImage(headImg, mx - dw * 0.5, my - dh * 0.46, dw, dh);
      ctx.restore();
      ctx.beginPath(); ctx.arc(mx, my, r, 0, TAU);
      ctx.strokeStyle = c.good; ctx.lineWidth = 2; ctx.stroke();
      textX += portSize + portGap;
    }

    // Speaker header + solid c.label text
    let yy = by + (bh - textBlockH) * 0.5;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    if (ln.who) {
      ctx.font = font(c, 800, minFont(12), true);
      ctx.fillStyle = ln.who === 'kabir' ? c.s8 : c.good;
      ctx.fillText(SPEAKER_NAME[ln.who] || String(ln.who).toUpperCase(), textX, yy);
      yy += headH;
    }
    ctx.font = (isCap ? 'italic ' : '') + font(c, isCap ? 600 : 700, textSize, false);
    ctx.fillStyle = c.label;
    for (const r of rows) {
      ctx.fillText(r, textX, yy);
      yy += lead;
    }
    ctx.restore();
  }

  _drawChrome(ctx, c, W, H, mode) {
    const port = mode === 'port';
    const short = mode === 'short';
    const n = this._cut.lines.length;
    const isLast = this._idx >= n - 1;

    // Top-left title chip + progress dots
    const titleText = this._cut.clock + ' - ' + this._cut.title;
    const tb = chip(ctx, c, titleText, 12, 24, {
      bg: c.bgSurface,
      ink: c.label,
      size: minFont(port ? 12 : 13),
      align: 'left',
    });
    for (let k = 0; k < n; k++) {
      ctx.beginPath();
      ctx.arc(tb.x + 10 + k * 14, tb.y + tb.h + 11, k === this._idx ? 4.5 : 3.2, 0, TAU);
      ctx.fillStyle = k <= this._idx ? c.warning : alpha(c.label, 0.35);
      ctx.fill();
    }

    // Top-right Skip chip (>= 44 px hit area via pointerDown pad)
    const sb = chip(ctx, c, 'Skip', W - 12, 24, {
      bg: c.raised,
      ink: c.label,
      size: minFont(port ? 14 : 15),
      align: 'right',
    });

    // Bottom-right Next / Play chip (strictly inside logical W x H)
    const nextLabel = isLast ? 'Continue' : 'Next';
    const nextSize = minFont(port ? 14 : 15);
    const ny = Math.min(H - Math.ceil((nextSize + 14) / 2) - 10, port ? H - 24 : short ? H - 24 : H - 26);
    const nb = chip(ctx, c, nextLabel, W - 14, ny, {
      bg: c.accent,
      ink: c.bgDeep,
      size: nextSize,
      align: 'right',
    });

    // Subtle key hint on desktop / short landscape
    if (!port) {
      ctx.save();
      const hint = 'Space: next   Esc: skip';
      ctx.font = font(c, 700, minFont(14), false);
      const hw = ctx.measureText(hint).width;
      const hx = W - 14;
      const hy = sb.y + sb.h + 18;
      rr(ctx, hx - hw - 18, hy - 12, hw + 18, 24, 12);
      ctx.fillStyle = alpha(c.bgSurface, 0.85);
      ctx.fill();
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(hint, hx - 9, hy + 1);
      ctx.restore();
    }

    this._boxes = { skip: sb, next: nb };
  }

  draw(ctx, c, W, H, isLight, opts = {}) {
    if (!this._cut) return;
    const light = isLight != null ? !!isLight : detectLight(c);
    const mode = opts.shape || (W < 520 || H > W * 1.15 ? 'port' : H <= 400 ? 'short' : 'land');
    const ln = this._cut.lines[this._idx];
    const reduced = this.reduced;

    ctx.save();
    // 1. Code-drawn tone-panel background + per-bg dim veil
    drawComicBg(ctx, c, this._cut.bg, W, H, { isLight: light, dim: true });
    // 2. Subtle atmospheric motion (off in reduced motion)
    drawAtmos(ctx, c, this._cut.bg, W, H, this._t, reduced);
    // 3. Cast & 4. Solid comic bubble (smooth panel-advance crossfade, off in reduced motion)
    if (this._prevLn && this._xfade < 1 && !reduced) {
      const u = this._xfade * this._xfade * (3 - 2 * this._xfade);
      this._drawCast(ctx, c, this._prevLn, W, H, mode, reduced, 1 - u, true);
      this._drawCast(ctx, c, ln, W, H, mode, reduced, u, false);
      // Dip-crossfade bubbles so previous & next text never overlap on the same frame
      if (u < 0.5) {
        ctx.save();
        ctx.globalAlpha = 1 - u * 2;
        this._drawSolidBubble(ctx, c, this._prevLn, W, H, mode);
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = (u - 0.5) * 2;
        this._drawSolidBubble(ctx, c, ln, W, H, mode);
        ctx.restore();
      }
    } else {
      this._drawCast(ctx, c, ln, W, H, mode, reduced, 1, false);
      this._drawSolidBubble(ctx, c, ln, W, H, mode);
    }
    // 5. Chrome: title, dots, Skip & Next hit targets
    this._drawChrome(ctx, c, W, H, mode);
    ctx.restore();
  }
}
