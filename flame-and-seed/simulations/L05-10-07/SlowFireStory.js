/**
 * SlowFireStory - the Slow Fire cutscenes, played on the scene canvas as short animated films in
 * the lesson-opener style (story spec section 7; the same player as Light Till Dawn). The films are
 * SlowFireFilms.js, the lines SlowFireStoryData.js; fin-in is the ghost replay (SlowFireFinale.js).
 *
 *   const sp = new StoryPlayer(repaint)
 *   sp.start(id, { fills, reduced, custom, onDone })   play a cutscene; custom draws the fin-in replay:
 *                                                    (ctx, c, R, age, freeze, t), R { x, y, W, H, mode, css }
 *   sp.update(d); sp.draw(ctx, c, L, t)              L: { W, H, mode: land | port | short, css, keys }
 *   sp.next(); sp.skip(); sp.hit(p)                  Enter/Space/tap -> next, Esc -> skip
 *   sp.active, sp.id, sp.cut, sp.i, sp.pAge          (pAge = time on the current line; settable)
 *   drawStoryMenu(ctx, c, L, o)                      the pause menu: Levels and Story rows
 *
 * Pace: each line max(2.5 s, 0.35 s per word) + hold, the film = the lines + 1 s settle. Next jumps
 * the film time to the next line's start (the animation carries on from there); on the last line
 * it ends the cut.
 * Layout (whole screen, one pass): land / short = the film full screen, the subtitle in a calm band
 * low in the middle (Ajji stands in the lower left, Kabir acts in the picture); port = the film
 * above, a solid subtitle band below (as tall as the cut's longest line, so the frame never jumps).
 * fin-in: line 1 is a title film, then the replay fills the screen between a top strip (Skip) and
 * the band. No speech bubbles. Colours: sim tokens only.
 */
import { alpha, darken, mix, font, rr } from '../shared/StoryKit.js';
import { chip, loadImages } from '../shared/FlagshipKit.js';
import { drawGlyph } from './SlowFireRunKit.js';
import { STORY, STORY_ORDER, STORY_CHIP, fillLine, lineDur } from './SlowFireStoryData.js';
import { FILMS, filmArt, drawFilm, tones } from './SlowFireFilms.js';

export { BG_ANCHORS } from './SlowFireFilms.js';

const TAU = Math.PI * 2;
const SETTLE = 1;
const NAMES = { kabir: 'Kabir', ajji: 'Ajji' };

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

export class StoryPlayer {
  constructor(repaint) {
    this.repaint = repaint || null;
    this.cut = null;
    this.id = null;
    this.ft = 0;              // film time, s
    this.T = null;
    this.ages = [];           // kept for the test hooks (storyAt writes it); unused by the films
    this.boxes = {};
    this.veil = {};
    this.replay = false;      // set by the run while a pause-menu replay plays
  }

  get active() { return !!this.cut; }
  /** The line on screen now. */
  get i() {
    if (!this.cut || !this.T) return 0;
    let i = 0;
    while (i < this.T.s.length - 1 && this.ft >= this.T.s[i + 1]) i++;
    return i;
  }
  /** Seconds on the current line; setting it seeks inside the line. */
  get pAge() { return this.cut && this.T ? this.ft - this.T.s[this.i] : 0; }
  set pAge(v) { if (this.cut && this.T) this.ft = this.T.s[this.i] + Math.max(0, +v || 0); }
  get panel() { return this.cut ? this.cut.lines[this.i] : null; }

  start(id, o = {}) {
    const cut = STORY[id];
    if (!cut) { o.onDone?.({ skipped: false, id }); return false; }
    this.cut = cut;
    this.id = id;
    this.lines = cut.lines;
    this.fills = o.fills || {};
    this.reduced = !!o.reduced;
    this.onDone = o.onDone || null;
    this.custom = o.custom || null;
    this.ft = 0;
    this.wait = 0;
    this.ages = [0];
    this.veil = {};
    this._bandKey = null;
    const d = this.lines.map((l) => lineDur(l, id, this.fills));
    const s = []; let acc = 0;
    for (const x of d) { s.push(acc); acc += x; }
    this.T = { s, d, end: acc + SETTLE, fills: this.fills, id };
    this.spec = FILMS[id] ? FILMS[id](this.T) : { bg: [], cam: [[0, 800, 450, 1]] };
    this.ready = false;
    const tok = (this._tok = (this._tok || 0) + 1);
    this.img = loadImages(filmArt(this.spec), () => { if (this._tok === tok) { this.ready = true; this.repaint?.(); } });
    return true;
  }

  next() {
    if (!this.cut) return;
    const i = this.i;
    if (i >= this.lines.length - 1) { this._finish(false); return; }
    this.ft = this.T.s[i + 1];
    this.ages[i + 1] = 0;
    this.ready = true;
  }

  skip() { if (this.cut) this._finish(true); }

  _finish(skipped) {
    const id = this.id, cb = this.onDone;
    this.cut = null;
    this.onDone = null;
    cb?.({ skipped, id });
  }

  update(d) {
    if (!this.cut) return;
    // hold the first frame until the pictures have decoded (1.5 s at most)
    if (!this.ready && this.ft === 0 && this.wait < 1.5) { this.wait += d; return; }
    this.ft += d;
    if (this.ft >= this.T.end) this._finish(false);
  }

  /** 'skip' | 'next' for a pointer at p (logical px). */
  hit(p) {
    const b = this.boxes.skip;
    if (b && p.x >= b.x - 8 && p.x <= b.x + b.w + 8 && p.y >= b.y - 8 && p.y <= b.y + b.h + 8) return 'skip';
    return 'next';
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

  _filled(ln) { return ln ? { ...ln, text: fillLine(ln.text, this.id, this.fills) } : null; }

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

  _chrome(ctx, c, W, H, mode, css, keys, replayRow) {
    const px = (v) => v / css;
    const port = mode === 'port';
    const size = px(port ? 14 : 15);
    const sb = chip(ctx, c, 'Skip', W - px(12), px(22), { bg: c.raised, ink: c.label, size, align: 'right' });
    this.boxes = { skip: sb };
    // the cut's title and line dots, top left
    const tb = chip(ctx, c, this.cut.clock + '  \u00b7  ' + this.cut.title, px(12), px(22), { bg: alpha(c.bgSurface, 0.9), ink: c.label, size: px(port ? 13 : 14), align: 'left' });
    if (!replayRow) {
      const n = this.lines.length, i = this.i;
      for (let k = 0; k < n; k++) {
        ctx.beginPath(); ctx.arc(tb.x + px(10) + k * px(14), tb.y + tb.h + px(12), k === i ? px(4.5) : px(3.2), 0, TAU);
        ctx.fillStyle = k <= i ? c.warning : alpha(c.label, 0.35); ctx.fill();
      }
    }
    ctx.save();
    ctx.font = font(c, 700, px(port ? 12 : 13)); ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    const hint = keys ? 'Space: next   Esc: skip' : 'Tap: next';
    // the replay keeps the hint on the Skip row (a strip of its own above it); a film puts it under Skip
    const row = replayRow && !port;
    const hw = ctx.measureText(hint).width, hx = row ? sb.x - px(10) : W - px(14), hy = row ? sb.y + sb.h / 2 : sb.y + sb.h + px(16);
    if (!(replayRow && port)) {
      rr(ctx, hx - hw - px(10), hy - px(11), hw + px(20), px(22), px(11)); ctx.fillStyle = alpha(c.bgDeep, 0.55); ctx.fill();
      ctx.fillStyle = alpha(c.label, 0.85); ctx.fillText(hint, hx, hy + 1);
    }
    ctx.restore();
  }

  draw(ctx, c, L, t) {
    if (!this.cut) return;
    const W = L.W, H = L.H, mode = L.mode || 'land', css = L.css || 1, keys = L.keys ?? mode !== 'port';
    const ft = this.ft, i = this.i, ln = this._filled(this.lines[i]);
    const M = this._sub(c, W, H, mode, css);
    const port = mode === 'port';
    const fadeIn = Math.min(1, (ft - this.T.s[i]) / (this.reduced ? 0.35 : 0.25));
    const o = { img: this.img, reduced: this.reduced, fills: this.fills, veil: this.veil, id: this.id };
    ctx.save();
    ctx.fillStyle = tones(c).dark; ctx.fillRect(0, 0, W, H);
    const bandMax = this._bandH(ctx, c, M, mode + '|' + W + '|' + css);
    if (this.cut.replay && i >= 1 && this.custom) {
      // fin-in: the split replay fills the screen between a top strip (Skip) and the band
      ctx.fillStyle = c.bgDeep; ctx.fillRect(0, 0, W, H);
      const foot = bandMax + M.pad * 2, strip = (port ? 80 : 44) / css;
      ctx.save(); ctx.translate(0, strip);
      this.custom(ctx, c, { x: 0, y: 0, W, H: H - foot - strip, mode, css }, ft - this.T.s[1], i >= 2, t);
      ctx.restore();
      const bw = Math.min(W - 24, M.maxW);
      this._subtitle(ctx, c, ln, M, (W - bw) / 2, H - foot + M.pad * 0.5, bw, bandMax, fadeIn, false);
      this._chrome(ctx, c, W, H, mode, css, keys, true);
      ctx.restore();
      return;
    }
    if (port) {
      const bh = bandMax + M.pad;
      drawFilm(ctx, c, this.spec, ft, { x: 0, y: 0, w: W, h: H - bh, mode }, o);
      ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.25); ctx.fillRect(0, H - bh, W, bh);
      ctx.fillStyle = alpha(c.label, 0.12); ctx.fillRect(0, H - bh, W, 1.5);
      this._subtitle(ctx, c, ln, M, 0, H - bh, W, bh, fadeIn, true);
    } else {
      drawFilm(ctx, c, this.spec, ft, { x: 0, y: 0, w: W, h: H, mode }, o);
      const bw = M.maxW, bh = bandMax, by = H - bh - (mode === 'short' ? 8 : 18) / css;
      this._subtitle(ctx, c, ln, M, (W - bw) / 2, by, bw, bh, fadeIn, false);
    }
    this._chrome(ctx, c, W, H, mode, css, keys, false);
    ctx.restore();
  }
}

/** The pause menu: Levels and Story rows (unchanged from the comic player). */
export function drawStoryMenu(ctx, c, L, o = {}) {
  const css = L.css || 1;
  const port = L.mode === 'port';
  ctx.save();
  ctx.fillStyle = alpha(c.bgDeep, 0.72);
  ctx.fillRect(0, 0, L.W, L.H);
  const w = Math.min(L.W - 24, port ? 420 : 560);
  const seen = STORY_ORDER.filter((id) => (o.seen instanceof Set ? o.seen.has(id) : (o.seen || []).includes(id)));
  const size = port ? 15 : 15;
  const levelW = port ? (w - 40 - 10) / 2 : (w - 40 - 30) / 4;
  const rowsL = port ? 2 : 1;
  const storyCols = port ? 3 : 4;
  const sRows = Math.max(1, Math.ceil(seen.length / storyCols));
  const h = 64 + 28 + rowsL * 48 + 34 + sRows * 44 + 66;
  const x = (L.W - w) / 2, y = Math.max(10, (L.H - h) / 2);
  rr(ctx, x, y + 6, w, h, 18); ctx.fillStyle = darken(c.bgSurface, 0.4); ctx.fill();
  rr(ctx, x, y, w, h, 18); ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = c.accent; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = c.label; ctx.font = font(c, 700, 26, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('Paused', L.W / 2, y + 34);
  const out = [];
  let fi = 0;
  const focusRing = (b) => { if (o.focus === fi) { ctx.save(); rr(ctx, b.x - 4, b.y - 4, b.w + 8, b.h + 8, (b.h + 8) / 2); ctx.strokeStyle = c.warning; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); } fi++; };
  const head = (txt, yy) => { ctx.font = font(c, 800, 13); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'left'; ctx.fillText(txt, x + 20, yy); };
  let yy = y + 72;
  head('LEVELS', yy);
  yy += 30;
  const LV = [[1, '1 Glycolysis'], [2, '2 With oxygen'], [3, '3 No oxygen'], [4, 'Finale']];
  LV.forEach(([n, label], i) => {
    const col = port ? i % 2 : i, row = port ? Math.floor(i / 2) : 0;
    const bx = x + 20 + col * (levelW + 10), by = yy + row * 48;
    const locked = !(o.unlocked && o.unlocked[n]);
    const cur = o.level === n;
    rr(ctx, bx, by - 17 + 4, levelW, 34, 17); ctx.fillStyle = darken(locked ? c.raised : cur ? c.accent : c.s3, 0.35); ctx.fill();
    rr(ctx, bx, by - 17, levelW, 34, 17); ctx.fillStyle = locked ? c.raised : cur ? c.accent : c.s3; ctx.fill();
    ctx.font = font(c, 800, size - 1, true); ctx.textAlign = 'center';
    ctx.fillStyle = locked ? alpha(c.label, 0.55) : c.bgDeep;
    ctx.fillText(label, bx + levelW / 2 + (locked ? 9 : 0), by + 1);
    if (locked) padlock(ctx, c, bx + 16, by, alpha(c.label, 0.6));
    const b = { kind: 'level', n, locked, x: bx, y: by - 17, w: levelW, h: 34 };
    focusRing(b);
    out.push(b);
  });
  yy += rowsL * 48 + 8;
  head('STORY', yy);
  yy += 30;
  if (!seen.length) {
    ctx.font = font(c, 700, 14); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'left'; ctx.fillText('(none seen yet)', x + 20, yy);
  }
  const sw = (w - 40 - (storyCols - 1) * 10) / storyCols;
  seen.forEach((id, i) => {
    const bx = x + 20 + (i % storyCols) * (sw + 10), by = yy + Math.floor(i / storyCols) * 44;
    rr(ctx, bx, by - 16 + 4, sw, 32, 16); ctx.fillStyle = darken(c.s5, 0.35); ctx.fill();
    rr(ctx, bx, by - 16, sw, 32, 16); ctx.fillStyle = c.s5; ctx.fill();
    drawGlyph(ctx, c, 'right', bx + 16, by, 7, c.bgDeep);
    ctx.font = font(c, 800, size - 1, true); ctx.fillStyle = c.bgDeep; ctx.textAlign = 'center';
    ctx.fillText(STORY_CHIP[id], bx + sw / 2 + 7, by + 1);
    const b = { kind: 'story', id, x: bx, y: by - 16, w: sw, h: 32 };
    focusRing(b);
    out.push(b);
  });
  const ry = y + h - 34;
  const rb = chip(ctx, c, 'Play on', L.W / 2, ry, { bg: c.good, size: 16 });
  const b = { kind: 'resume', ...rb };
  focusRing(b);
  out.push(b);
  if (o.keys) { ctx.font = font(c, 700, 12); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'right'; ctx.fillText('Arrows + Enter pick \u00b7 Space plays on', x + w - 16, ry + 1); }
  ctx.restore();
  void css;
  return out;
}

function padlock(ctx, c, x, y, col) {
  ctx.save();
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(x, y - 3, 4.5, Math.PI, 0); ctx.stroke();
  rr(ctx, x - 6.5, y - 3, 13, 10, 2); ctx.fill();
  ctx.restore();
}

