/**
 * ControlsCard - the How-to-play card shared by the flagship games (Light Till Dawn, The Slow Fire).
 * Drawing only: no state, no rules. Colours come in as the scene's StoryKit palette `c` (tokens).
 *
 *   drawControlsCard(ctx, c, L, age, o)   the full card, or a one-row "new this level" card
 *   drawKeyCap(ctx, c, x, y, label, o)    a flat keyboard key with a lip (a word, or an arrow name)
 *
 * The game passes its own painters, so each card looks like that game's play screen:
 *   o.pad(ctx, c, b, name, { primary })   a touch pad as drawn in play; b = { x, y, r, visible, pressed }
 *   o.ajji(ctx, x, y, r)                  the mentor's round portrait (the hint button)
 * Moved here from LightTillDawnKit.js (2026-11-27); that kit re-exports it with its own pad painter.
 */
import { alpha, mix, darken, font, rr } from './StoryKit.js';
import { chip } from './FlagshipKit.js';

const TAU = Math.PI * 2;

function clamp01(v) { return Math.max(0, Math.min(1, v)); }
function popScale(age, d = 0.35) {
  const u = clamp01(age / d);
  return u >= 1 ? 1 : 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);
}
function wrapText(ctx, text, maxW) {
  const out = []; let cur = '';
  for (const w of String(text).split(' ')) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur);
  return out;
}
/** Light theme: the deep background is the lighter colour. */
function isLight(c) {
  const m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(mix(c.bgDeep, c.bgDeep, 0));
  if (!m) return false;
  return (+m[1] + +m[2] + +m[3]) / 3 > 140;
}
function cardFrame(ctx, c, x, y, w, h, rim) {
  rr(ctx, x, y + 6, w, h, 18); ctx.fillStyle = darken(c.bgSurface, 0.4); ctx.fill();
  rr(ctx, x, y, w, h, 18); ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = rim || c.accent; ctx.lineWidth = 3; ctx.stroke();
}
/** An arrow (filled triangle) for an arrow key cap. */
function arrow(ctx, name, x, y, r, col) {
  const a = { right: 0, left: Math.PI, up: -Math.PI / 2, down: Math.PI / 2 }[name];
  ctx.save();
  ctx.translate(x, y); ctx.rotate(a);
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(r * 0.55, 0); ctx.lineTo(-r * 0.35, -r * 0.6); ctx.lineTo(-r * 0.35, r * 0.6); ctx.closePath(); ctx.fill();
  ctx.restore();
}

/**
 * A keyboard key cap: a flat raised key with a lip. label: a word ('E', 'Space') or an arrow name
 * ('left' | 'right' | 'up' | 'down'). (x, y) = left edge, vertical centre. Returns its width.
 */
export function drawKeyCap(ctx, c, x, y, label, o = {}) {
  const h = o.h || 28;
  const glyph = label === 'left' || label === 'right' || label === 'up' || label === 'down';
  ctx.save();
  ctx.font = font(c, 900, Math.round(h * 0.5), true);
  const w = glyph ? h : Math.max(h, ctx.measureText(label).width + h * 0.6);
  const face = o.face || c.raised, ink = o.ink || c.label;
  rr(ctx, x, y - h / 2 + 3, w, h, h * 0.24); ctx.fillStyle = darken(face, 0.4); ctx.fill();
  rr(ctx, x, y - h / 2, w, h, h * 0.24); ctx.fillStyle = face; ctx.fill();
  ctx.strokeStyle = alpha(ink, 0.35); ctx.lineWidth = 1.5; ctx.stroke();
  if (glyph) arrow(ctx, label, x + w / 2, y, h * 0.36, ink);
  else { ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, x + w / 2, y + 1); }
  ctx.restore();
  return w;
}

/**
 * The How-to-play card (and the one-row "new this level" card): rows of pictures + plain words.
 * o: { title, sections: [{ head, rows: [{ icons, text, strong, tag }] }], foot, go, css, t, pad, ajji }
 * icons: { key: 'E' | 'left' | ... } | { pad: name, primary } | { ajji: true } | { word: 'or' }
 * The pads sit on a small night-coloured well, so they look as they do over the world in play.
 * Returns the card's box.
 */
export function drawControlsCard(ctx, c, L, age, o = {}) {
  ctx.fillStyle = alpha(c.bgDeep, Math.min(0.72, 0.5 + age * 2));
  ctx.fillRect(0, 0, L.W, L.H);
  const port = L.mode === 'port', short = L.mode === 'short';
  const css = o.css || 1;
  const secs = (o.sections || []).filter((q) => q && q.rows && q.rows.length);
  const two = secs.length > 1;
  const size = Math.max(short ? 13 : 15, Math.round(13.5 / css));
  const iconH = short ? 30 : 36;
  const lh = size + 4, rowGap = short ? 5 : 9;
  const total = secs.reduce((a, q) => a + q.rows.length, 0);
  const cw = Math.min(L.W - 24, port ? 420 : two ? 940 : total > 3 ? 860 : 620);
  const padIn = port ? 16 : 22;
  // columns: the two sections side by side (stacked on a phone); one long section in two columns
  let cols;
  if (two && !port) cols = secs.map((q) => ({ head: q.head, rows: q.rows }));
  else if (two) cols = [{ rows: secs.flatMap((q, k) => [{ head: q.head, gapTop: k > 0 }, ...q.rows]) }];
  else if (secs.length && !port && secs[0].rows.length > 3) { const r = secs[0].rows, n = Math.ceil(r.length / 2); cols = [{ rows: r.slice(0, n) }, { rows: r.slice(n) }]; }
  else cols = secs.length ? [{ rows: secs[0].rows }] : [];
  const cg = 20;
  const colW = (cw - padIn * 2 - cg * (cols.length - 1)) / Math.max(1, cols.length);
  ctx.save();
  const keyH = iconH - 6;
  const iconW = (ic) => {
    if (ic.key) { ctx.font = font(c, 900, Math.round(keyH * 0.5), true); return /^(left|right|up|down)$/.test(ic.key) ? keyH : Math.max(keyH, ctx.measureText(ic.key).width + keyH * 0.6); }
    if (ic.pad || ic.ajji) return iconH + 4;
    if (ic.word) { ctx.font = font(c, 700, size - 2, true); return ctx.measureText(ic.word).width; }
    return 0;
  };
  const rowIconsW = (r) => (r.icons || []).reduce((a, ic, i) => a + iconW(ic) + (i ? 6 : 0), 0);
  // measure every column: icon column width, wrapped text, row heights
  for (const col of cols) {
    col.iw = Math.max(0, ...col.rows.filter((r) => !r.head).map(rowIconsW));
    col.h = col.head ? 26 : 0;
    ctx.font = font(c, 700, size, true);
    for (const r of col.rows) {
      if (r.head) { r.h = 24 + (r.gapTop ? 10 : 0); col.h += r.h; continue; }
      // a tag chip (size 10) sits at the row's right: o.tagRoom keeps the words clear of it
      let tagW = r.tag && !o.tagRoom ? 40 : 0;
      if (r.tag && o.tagRoom) { ctx.font = font(c, 800, 10, true); tagW = ctx.measureText(r.tag).width + 26 + 10; ctx.font = font(c, 700, size, true); }
      r.lines = wrapText(ctx, r.text, colW - col.iw - 14 - tagW);
      r.h = Math.max(iconH, r.lines.length * lh) + 8;
      col.h += r.h + rowGap;
    }
  }
  const titleH = short ? 40 : 52;
  ctx.font = font(c, 700, size - 1, true);
  const foot = o.foot ? wrapText(ctx, o.foot, cw - padIn * 2) : [];
  const footH = foot.length ? foot.length * (size + 2) + 8 : 0;
  const goH = short ? 38 : 50;
  const bodyH = Math.max(0, ...cols.map((q) => q.h));
  const ch = titleH + bodyH + footH + goH;
  const cx = (L.W - cw) / 2, cy = Math.max(6, (L.H - ch) / 2);
  const s = popScale(age, 0.35);
  ctx.translate(L.W / 2, cy + ch / 2); ctx.scale(s, s); ctx.translate(-L.W / 2, -(cy + ch / 2));
  cardFrame(ctx, c, cx, cy, cw, ch, c.s1);
  ctx.fillStyle = c.label; ctx.font = font(c, 800, short ? 17 : 21, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(o.title || 'How to play', L.W / 2, cy + titleH / 2 + 2);
  const well = isLight(c) ? mix(c.bgDeep, c.stroke, 0.55) : mix(c.bgDeep, c.s1, 0.14);
  const drawIcons = (r, x, yc) => {
    let xx = x;
    (r.icons || []).forEach((ic, i) => {
      if (i) xx += 6;
      const w = iconW(ic);
      if (ic.key) drawKeyCap(ctx, c, xx, yc, ic.key, { h: keyH });
      else if (ic.pad) {
        const rr0 = iconH / 2;
        ctx.beginPath(); ctx.arc(xx + w / 2, yc, rr0 + 1, 0, TAU); ctx.fillStyle = well; ctx.fill();
        if (o.pad) o.pad(ctx, c, { x: xx + w / 2, y: yc, r: rr0 - 2, visible: true, pressed: false }, ic.pad, { primary: !!ic.primary });
      } else if (ic.ajji && o.ajji) o.ajji(ctx, xx + w / 2 - 2, yc, iconH / 2 - 2);
      else if (ic.word) { ctx.font = font(c, 700, size - 2, true); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(ic.word, xx, yc + 1); }
      xx += w;
    });
  };
  const y0 = cy + titleH;
  cols.forEach((col, k) => {
    const x = cx + padIn + k * (colW + cg);
    let y = y0;
    const head = (text, yy) => {
      ctx.font = font(c, 900, 12, true); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(text, x, yy + 9);
      ctx.fillStyle = alpha(c.label, 0.14); ctx.fillRect(x, yy + 19, colW, 1.5);
    };
    if (col.head) { head(col.head, y); y += 26; }
    col.rows.forEach((r, i) => {
      if (r.head) { head(r.head, y + (r.gapTop ? 10 : 0)); y += r.h; return; }
      const ra = clamp01((age - 0.25 - i * 0.08) / 0.3);
      ctx.save(); ctx.globalAlpha *= ra;
      if (r.strong) { rr(ctx, x - 6, y - 2, colW + 12, r.h + 2, 12); ctx.fillStyle = alpha(c.warning, 0.16); ctx.fill(); ctx.strokeStyle = alpha(c.warning, 0.7); ctx.lineWidth = 1.5; ctx.stroke(); }
      const yc = y + r.h / 2 - 2;
      drawIcons(r, x + 2, yc);
      const tx = x + col.iw + 14;
      ctx.font = font(c, r.strong ? 800 : 700, size, true); ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      r.lines.forEach((l, j) => ctx.fillText(l, tx, yc + (j - (r.lines.length - 1) / 2) * lh + 1));
      if (r.tag) chip(ctx, c, r.tag, x + colW - 4, y + 12, { bg: c.s1, size: 10, align: 'right' });
      ctx.restore();
      y += r.h + rowGap;
    });
  });
  if (foot.length) {
    ctx.font = font(c, 700, size - 1, true); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    foot.forEach((l, j) => ctx.fillText(l, L.W / 2, y0 + bodyH + 4 + (size + 2) / 2 + j * (size + 2)));
  }
  chip(ctx, c, o.go || 'Tap to play', L.W / 2, cy + ch - goH / 2 - 2, { bg: c.good, size: 15, alpha: clamp01((age - 0.6) / 0.4) });
  ctx.restore();
  return { x: cx, y: cy, w: cw, h: ch };
}
