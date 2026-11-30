/**
 * LightTillDawnStory - the Light Till Dawn cutscenes, played on the scene canvas as short animated
 * films in the lesson-opener style (design section 11). The films are LightTillDawnFilms.js; the
 * lines are LightTillDawnStoryData.js; fin-in is the ghost replay (LightTillDawnFinale.js).
 *
 * API for the scene (LightTillDawnGame.js wires it; unchanged from the comic player):
 *   const st = new LightTillDawnStory(scene, { id, fills, onDone, replayDraw, ghost, reduced })
 *     id          a cut id from STORY_ORDER (h1-in ... h5-out, fin-in, fin-out)
 *     fills       { v, ma, job, heat, left, eff, st, njob, nheat } (finaleFills(best) gives them;
 *                 a missing key falls back to the design numbers)
 *     onDone      ({ id, skipped }) once, when the film ends or on skip
 *     replayDraw  optional (ctx, c, R, age, freeze, t) -> { head } for fin-in; without it fin-in builds
 *                 FinaleReplay from o.ghost (the saved ghost; null = the design's fallback night)
 *     reduced     reduced motion (default: FlagshipKit reducedMotion()): no shake, no flash, no
 *                 slides; cross-fades only
 *   st.update(dt)                      dt in s; each line lasts max(2.5 s, 0.35 s per word) + hold,
 *                                      the film = the lines + 1 s settle
 *   st.draw(ctx, c, W, H, shape, o)    shape 'land' | 'port' | 'short', logical px;
 *                                      o { css (CSS px per logical px, default 1), keys (show key help), t }
 *   st.pointer(x, y)                   a tap / click: the Skip chip -> skip, anywhere else -> next line
 *   st.key(k)                          ' ' | 'Space' | 'Enter' | 'ArrowRight' | 'next' -> next line;
 *                                      'Escape' | 'Esc' | 'skip' | 'pause' -> skip. Returns true if used.
 *   st.done, st.state                  state { id, panel (line index), panels, panelId, done, skipped, age }
 *   st.next(), st.skip()               the same as the keys
 * Next jumps the film time to the next line's start (the animation carries on from there); on the
 * last line it ends the cut.
 * Layout (whole screen, one pass): land / short = the film full screen, the subtitle in a calm band
 * low in the middle (the cast stands in the lower corners, faces above the band); port = the film
 * above, a solid subtitle band below (as tall as the cut's longest line, so the frame never jumps).
 * No speech bubbles, no tails. Colours: sim tokens only.
 */
import { alpha, mix, font, rr } from '../shared/StoryKit.js';
import { chip, loadImages, reducedMotion } from '../shared/FlagshipKit.js';
import { STORY, fillLine, lineDur } from './LightTillDawnStoryData.js';
import { FinaleReplay } from './LightTillDawnFinale.js';
import { FILMS, filmArt, drawFilm, tones } from './LightTillDawnFilms.js';

const TAU = Math.PI * 2;
const SETTLE = 1;
const NEXT_KEYS = new Set([' ', 'Space', 'Spacebar', 'Enter', 'ArrowRight', 'next', 'jump', 'go', 'act']);
const SKIP_KEYS = new Set(['Escape', 'Esc', 'skip', 'pause']);
const NAMES = { kabir: 'Kabir', ajji: 'Ajji', radio: 'Radio' };

function isLight(c) {
  const m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(mix(c.bgDeep, c.bgDeep, 0));
  return !!m && (+m[1] + +m[2] + +m[3]) / 3 > 140;
}
function wrap(ctx, text, maxW) {
  const out = []; let cur = '';
  for (const w of String(text).split(/\s+/).filter(Boolean)) {
    const tr = cur ? cur + ' ' + w : w;
    if (cur && ctx.measureText(tr).width > maxW) { out.push(cur); cur = w; } else cur = tr;
  }
  if (cur) out.push(cur);
  return out;
}
const speakerCol = (c, who) => (who === 'kabir' ? c.s8 : who === 'ajji' ? c.good : c.accent);

export class LightTillDawnStory {
  constructor(scene, o = {}) {
    const repaint = () => { try { (scene && (scene.refreshTheme || scene.requestRender || scene.render))?.call(scene); } catch (_) { /* repaint is best effort */ } };
    this.scene = scene;
    this.id = o.id;
    this.t = 0;
    this.ft = 0;              // film time, s
    this._done = false;
    this.skipped = false;
    this.boxes = {};
    this.veil = {};
    this.onDone = o.onDone || null;
    this.reduced = !!(o.reduced ?? reducedMotion());
    this.fills = o.fills || {};
    const cut = STORY[o.id];
    if (!cut) { this._done = true; this.cut = null; o.onDone?.({ skipped: false, id: o.id }); return; }
    this.cut = cut;
    this.lines = cut.lines;
    const d = this.lines.map((l) => lineDur(l, this.fills));
    const s = []; let acc = 0;
    for (const x of d) { s.push(acc); acc += x; }
    this.T = { s, d, end: acc + SETTLE, fills: this.fills };
    this.ready = false;
    this.wait = 0;
    if (cut.replay) {
      let custom = o.replayDraw || null;
      if (!custom) {
        const fin = new FinaleReplay(o.ghost || null);
        this.fin = fin;
        custom = (ctx, c, R, age, freeze, t) => fin.draw(ctx, c, R, Math.max(0, age - 0.6), t, { light: isLight(c), reduced: this.reduced, freeze });
      }
      this.custom = custom;
      this.ready = true;
      this.img = () => null;
    } else {
      this.spec = FILMS[o.id] ? FILMS[o.id](this.T) : { bg: [], cam: [[0, 672, 384, 1]] };
      this.img = loadImages(filmArt(this.spec), () => { this.ready = true; repaint(); });
    }
  }

  get done() { return this._done; }
  /** The line on screen now. */
  get i() {
    if (!this.cut) return -1;
    let i = 0;
    while (i < this.T.s.length - 1 && this.ft >= this.T.s[i + 1]) i++;
    return i;
  }
  get state() {
    const i = this.i, ln = this.cut ? this.lines[i] : null;
    return { id: this.id, panel: this._done ? -1 : i, panels: this.cut ? this.lines.length : 0, panelId: ln ? ln.id : null, done: this._done, skipped: this.skipped, age: ln ? +(this.ft - this.T.s[i]).toFixed(3) : 0 };
  }

  _finish(skipped) {
    if (this._done) return;
    this._done = true;
    this.skipped = !!skipped;
    const cb = this.onDone; this.onDone = null;
    cb?.({ skipped: this.skipped, id: this.id });
  }

  update(dt) {
    if (this._done) return;
    this.t += dt;
    // a film runs longer than the host's short animateFor windows: keep the frame loop awake while it plays
    try { this.scene?.animateFor?.(800); } catch (_) { /* best effort */ }
    // hold the first frame until the pictures have decoded (1.5 s at most)
    if (!this.ready && this.ft === 0 && this.wait < 1.5) { this.wait += dt; return; }
    this.ft += dt;
    if (this.ft >= this.T.end) this._finish(false);
  }
  next() {
    if (this._done) return;
    const i = this.i;
    if (i >= this.lines.length - 1) { this._finish(false); return; }
    this.ft = this.T.s[i + 1];
    this.ready = true;
  }
  skip() { this._finish(true); }
  pointer(x, y) {
    if (this._done) return false;
    const b = this.boxes.skip;
    if (b && x >= b.x - 8 && x <= b.x + b.w + 8 && y >= b.y - 8 && y <= b.y + b.h + 8) this.skip(); else this.next();
    return true;
  }
  key(k) {
    if (this._done) return false;
    if (SKIP_KEYS.has(k)) { this.skip(); return true; }
    if (NEXT_KEYS.has(k)) { this.next(); return true; }
    return false;
  }

  // -- Drawing ---------------------------------------------------------------------------

  /** Subtitle metrics for a mode (logical px). */
  _sub(c, W, H, mode, css) {
    const px = (v) => v / css;
    const port = mode === 'port', short = mode === 'short';
    const text = Math.min(px(port ? 18 : short ? 17 : 22), port ? W * 0.055 : H * 0.06);
    const name = text * 0.72;
    const maxW = port ? W - px(40) : Math.min(W * (short ? 0.5 : 0.52), px(720));
    return { text, name, maxW, pad: px(port ? 14 : 12), lead: text * 1.3 };
  }

  _lineBox(ctx, c, ln, M) {
    ctx.font = font(c, ln.kind === 'think' || ln.kind === 'cap' ? 600 : 700, M.text, false);
    const rows = wrap(ctx, ln.text, M.maxW - M.pad * 2);
    const head = ln.who ? M.name * 1.5 : 0;
    return { rows, h: head + rows.length * M.lead + M.pad * 2 - (M.lead - M.text) };
  }

  _filled(ln) { return { ...ln, text: fillLine(ln.text, this.fills) }; }

  /** The tallest subtitle of this cut, so the port frame never jumps. */
  _bandH(ctx, c, M, key) {
    if (this._bandKey === key) return this._bandMax;
    let h = 0;
    for (const ln of this.lines) if (ln.text) h = Math.max(h, this._lineBox(ctx, c, this._filled(ln), M).h);
    this._bandKey = key; this._bandMax = h;
    return h;
  }

  _subtitle(ctx, c, ln, M, x, y, w, h, a, solid) {
    if (!ln || !ln.text || a <= 0.01) return;
    const box = this._lineBox(ctx, c, ln, M);
    ctx.save();
    if (!solid) {
      rr(ctx, x, y, w, h, M.text * 0.7);
      ctx.fillStyle = alpha(mix(c.bgSurface, c.bgDeep, 0.25), 0.88 * Math.max(a, 0.6)); ctx.fill();
      ctx.strokeStyle = alpha(c.label, 0.14); ctx.lineWidth = 1.5; ctx.stroke();
    }
    ctx.globalAlpha = a;
    let yy = y + (h - box.h) / 2 + M.pad;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    if (ln.who) {
      ctx.font = font(c, 800, M.name, true);
      ctx.fillStyle = speakerCol(c, ln.who);
      ctx.fillText((NAMES[ln.who] || ln.who).toUpperCase() + (ln.kind === 'think' ? '  (thinking)' : ''), x + w / 2, yy);
      yy += M.name * 1.5;
    }
    ctx.font = (ln.kind === 'think' || ln.kind === 'cap' ? 'italic ' : '') + font(c, ln.kind === 'think' || ln.kind === 'cap' ? 600 : 700, M.text, false);
    ctx.fillStyle = c.label;
    for (const r of box.rows) { ctx.fillText(r, x + w / 2, yy); yy += M.lead; }
    ctx.restore();
  }

  _chrome(ctx, c, W, H, mode, css, keys, top) {
    const px = (v) => v / css;
    const port = mode === 'port';
    const size = px(port ? 14 : 15);
    const sb = chip(ctx, c, 'Skip', W - px(12), top + px(22), { bg: c.raised, ink: c.label, size, align: 'right' });
    this.boxes = { skip: sb };
    // the cut's title and line dots, top left
    if (!this.cut.replay) {
      const tb = chip(ctx, c, this.cut.clock + '  \u00b7  ' + this.cut.title, px(12), top + px(22), { bg: alpha(c.bgSurface, 0.9), ink: c.label, size: px(port ? 13 : 14), align: 'left' });
      const n = this.lines.length, i = this.i;
      for (let k = 0; k < n; k++) {
        ctx.beginPath(); ctx.arc(tb.x + px(10) + k * px(14), tb.y + tb.h + px(12), k === i ? px(4.5) : px(3.2), 0, TAU);
        ctx.fillStyle = k <= i ? c.warning : alpha(c.label, 0.35); ctx.fill();
      }
    }
    // the input hint, under the Skip chip
    ctx.save();
    ctx.font = font(c, 700, px(port ? 12 : 13)); ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    const hint = keys ? 'Space: next   Esc: skip' : 'Tap: next';
    // fin-in keeps the hint on the Skip row (a strip of its own above the replay); a film puts it under Skip
    const row = this.cut.replay && !port;
    const hw = ctx.measureText(hint).width, hx = row ? sb.x - px(10) : W - px(14), hy = row ? sb.y + sb.h / 2 : sb.y + sb.h + px(16);
    rr(ctx, hx - hw - px(10), hy - px(11), hw + px(20), px(22), px(11)); ctx.fillStyle = alpha(c.bgDeep, 0.55); ctx.fill();
    ctx.fillStyle = alpha(c.label, 0.85); ctx.fillText(hint, hx, hy + 1);
    ctx.restore();
  }

  draw(ctx, c, W, H, shape, o = {}) {
    if (this._done || !this.cut) return;
    const mode = shape || 'land', css = o.css || 1, keys = o.keys ?? mode !== 'port';
    const t = this.ft, i = this.i, ln = this._filled(this.lines[i]);
    const M = this._sub(c, W, H, mode, css);
    const port = mode === 'port';
    const fadeIn = this.reduced ? Math.min(1, (t - this.T.s[i]) / 0.35) : Math.min(1, (t - this.T.s[i]) / 0.25);
    ctx.save();
    ctx.fillStyle = tones(c).dark; ctx.fillRect(0, 0, W, H);
    const bandMax = this._bandH(ctx, c, M, mode + '|' + W + '|' + css);
    if (this.cut.replay) {
      // fin-in: the house timeline fills the screen above a band for the closing line
      ctx.fillStyle = c.bgDeep; ctx.fillRect(0, 0, W, H);
      // a strip of its own on top for Skip and the key hint, so they never sit on the replay's header or house
      const foot = bandMax + M.pad * 2, strip = (port ? 80 : 44) / css;
      ctx.save(); ctx.translate(0, strip);
      this.custom(ctx, c, { x: 0, y: 0, W, H: H - foot - strip, mode, css }, t, i >= 1, o.t ?? this.t);
      ctx.restore();
      this._subtitle(ctx, c, ln, M, (W - Math.min(W - 24, M.maxW)) / 2, H - foot + M.pad * 0.5, Math.min(W - 24, M.maxW), bandMax, fadeIn, false);
      this._chrome(ctx, c, W, H, mode, css, keys, 0);
      ctx.restore();
      return;
    }
    if (port) {
      const bh = bandMax + M.pad;
      const V = { x: 0, y: 0, w: W, h: H - bh, mode };
      drawFilm(ctx, c, this.spec, t, V, { img: this.img, reduced: this.reduced, fills: this.fills, veil: this.veil });
      ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.25); ctx.fillRect(0, H - bh, W, bh);
      ctx.fillStyle = alpha(c.label, 0.12); ctx.fillRect(0, H - bh, W, 1.5);
      this._subtitle(ctx, c, ln, M, 0, H - bh, W, bh, fadeIn, true);
    } else {
      const V = { x: 0, y: 0, w: W, h: H, mode };
      drawFilm(ctx, c, this.spec, t, V, { img: this.img, reduced: this.reduced, fills: this.fills, veil: this.veil });
      const bw = M.maxW, bh = bandMax, by = H - bh - (mode === 'short' ? 8 : 18) / css;
      this._subtitle(ctx, c, ln, M, (W - bw) / 2, by, bw, bh, fadeIn, false);
    }
    this._chrome(ctx, c, W, H, mode, css, keys, 0);
    ctx.restore();
  }
}
