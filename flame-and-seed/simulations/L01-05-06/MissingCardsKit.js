/**
 * MissingCardsKit - drawing-only shared kit for "The Missing Cards" (L01-05-06).
 * No rules, no game state. Every colour comes from the resolved StoryKit palette
 * `c` (tokens only, ZERO hex literals).
 *
 * Exports:
 *   AJJI_HUD_ART, isLight, wrapText, backdropPalette
 *   flameCol(c, elKey)
 *   computeLayout(W, H, mode)
 *   drawTableFrame(ctx, c, rect, stampedSet, activeAct, pulseT, opts)
 *   drawCauseGauge(ctx, c, rect, act, data)
 *   drawGlassBubble(ctx, c, rect, text, opts)
 *   drawModalCard(ctx, c, W, H, card)
 *   drawTouchPad(ctx, c, layout, opts)
 *   drawEdgeArrows(ctx, c, W, H, targets)
 *   makeParallaxCache(key, W, H, themeKey, drawLayersFn)
 *   drawParallax(ctx, cache, camX, opts)
 *   drawHudPortrait, drawPauseChip, drawObjectiveBar, drawSignPost, drawGlyph, drawMiniCard, drawGlassVessel
 */
import { alpha, mix, darken, lighten, font, rr, ellipse, sparkle } from '../shared/StoryKit.js';
import { chip } from '../shared/FlagshipKit.js';
import { TABLE, FAMS, cardAt } from '../L01-05-01/MendeleevKit.js';
import { spectrumCol, uOf, NM_LO, NM_HI, inStrip } from '../L01-03-04/ShellLadderKit.js';
import { MISSING_NINE, LADDER_ELEMENTS, PAR_TESTS } from './MissingCardsRules.js';

const TAU = Math.PI * 2;

export const AJJI_HUD_ART = {
  default: new URL('../../media/cast/ajji-default.png', import.meta.url).href,
  explain: new URL('../../media/cast/ajji-explain.png', import.meta.url).href,
  think: new URL('../../media/cast/ajji-think.png', import.meta.url).href,
  happy: new URL('../../media/cast/ajji-happy.png', import.meta.url).href,
};

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function popScale(age, d = 0.32) {
  const u = clamp01((age ?? 1) / d);
  return u >= 1 ? 1 : 1 + 2.5 * Math.pow(u - 1, 3) + 1.5 * Math.pow(u - 1, 2);
}

export function isLight(c) {
  const m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(mix(c.bgDeep, c.bgDeep, 0));
  if (!m) return false;
  return (+m[1] + +m[2] + +m[3]) / 3 > 140;
}

export function wrapText(ctx, text, maxW) {
  const out = [];
  let cur = '';
  for (const w of String(text || '').split(' ')) {
    const next = cur ? cur + ' ' + w : w;
    if (ctx.measureText(next).width > maxW && cur) {
      out.push(cur);
      cur = w;
    } else {
      cur = next;
    }
  }
  if (cur) out.push(cur);
  return out;
}

/** Dedicated muted backdrop palette for dark and light themes (lower contrast than play props). */
export function backdropPalette(c) {
  const lt = isLight(c);
  if (lt) {
    return {
      lt: true,
      sky0: mix(c.bgSurface, c.s1, 0.22),
      sky1: mix(c.bgSurface, c.stroke, 0.26),
      far: mix(c.bgSurface, c.labelMuted, 0.32),
      mid: mix(c.bgSurface, c.stroke, 0.42),
      near: mix(c.bgSurface, c.label, 0.22),
      wall: mix(c.bgSurface, c.wood, 0.14),
      wallDark: mix(c.bgSurface, c.stroke, 0.28),
      floor: mix(c.stroke, c.wood, 0.35),
      water0: mix(c.bgSurface, c.water, 0.25),
      water1: mix(c.bgSurface, c.s1, 0.38),
      // Dives (P-139): deeper than the rooms so the light-theme dives are not pale.
      space0: mix(mix(c.bgSurface, c.s5, 0.44), c.label, 0.06),
      space1: mix(c.bgSurface, c.stroke, 0.5),
      core0: mix(mix(c.bgSurface, c.s8, 0.4), c.label, 0.06),
      core1: mix(c.bgSurface, c.stroke, 0.48),
    };
  }
  return {
    lt: false,
    sky0: mix(c.bgDeep, c.s1, 0.16),
    sky1: mix(c.bgDeep, c.s5, 0.22),
    far: mix(c.bgDeep, c.stroke, 0.32),
    mid: mix(c.bgDeep, c.raised, 0.55),
    near: mix(c.bgDeep, c.labelMuted, 0.24),
    wall: mix(c.bgDeep, c.raised, 0.55),
    wallDark: mix(c.bgDeep, c.bgSurface, 0.65),
    floor: mix(c.bgSurface, c.wood, 0.24),
    water0: mix(c.bgDeep, c.water, 0.26),
    water1: mix(c.bgDeep, c.s1, 0.14),
    space0: mix(c.bgDeep, c.s5, 0.22),
    space1: mix(c.bgDeep, c.bgSurface, 0.35),
    core0: mix(c.bgDeep, c.s8, 0.24),
    core1: mix(c.bgDeep, c.bgSurface, 0.35),
  };
}

/** Single canonical flame token lookup shared by rooms, colour scraps, and Shell Dive. */
export function flameCol(c, elKey) {
  if (elKey === 'dirty') return c.warning;
  const el = LADDER_ELEMENTS[elKey];
  if (el && c[el.flame]) return c[el.flame];
  return c.warning;
}

// -- Responsive Layout (Section 5.1) ------------------------------------------

// CSS px per logical px, kept from the last computeLayout() so cards and labels
// can floor tap targets (44 CSS px) and text (13 CSS px) without new parameters.
let CSS_K = 1;
let LAYOUT_W = 0;
let LAYOUT_H = 0;
// Screen rects the mentor (hint) bubble must not cover this frame: the hero and
// key labels. Acts set them while drawing; stale lists (other acts) are ignored.
let AVOID = [];
let AVOID_T = -1;
/** Acts call this each frame with [{ x, y, w, h }] for the hero and key labels. */
export function setBubbleAvoid(list) {
  AVOID = Array.isArray(list) ? list.filter((r) => r && r.w > 0 && r.h > 0) : [];
  AVOID_T = (globalThis.performance ? performance.now() : Date.now());
}
function overlapArea(a, b) {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}
/** Move the mentor bubble off the hero / labels; candidates stay under the HUD (never over a gauge). */
function placeMentor(rect) {
  const now = globalThis.performance ? performance.now() : Date.now();
  if (!rect.mentor || !AVOID.length || now - AVOID_T > 250) return rect;
  const cands = [rect];
  if (LAYOUT_W) cands.push({ ...rect, x: LAYOUT_W - rect.x - rect.w });
  const yMax = (rect.yMax || LAYOUT_H - 70) - rect.h;
  for (let k = 1; k <= 6; k++) {
    const y = rect.y + k * (rect.h + 10);
    if (y > yMax) break;
    cands.push({ ...rect, y });
    if (LAYOUT_W) cands.push({ ...rect, y, x: LAYOUT_W - rect.x - rect.w });
  }
  let best = rect;
  let bestA = Infinity;
  for (const cand of cands) {
    let a = 0;
    for (const r of AVOID) a += overlapArea(cand, r);
    if (a < bestA - 1) {
      bestA = a;
      best = cand;
    }
    if (a === 0) break;
  }
  return best;
}
/** Logical px that render as at least 44 CSS px. */
export function tapH() {
  return Math.ceil(44 / Math.min(1, CSS_K));
}
/** Font size floored to 13 CSS px. */
export function minFont(px) {
  return Math.max(px, Math.ceil((13 / Math.min(1, CSS_K)) * 2) / 2);
}
/**
 * Set ctx.font at the 13 CSS px floor and return the first of texts that fits
 * in maxW (a long name, then shorter ones), or '' when none fits: the label is
 * then dropped (the hover label still names the object). Never overlaps.
 */
export function fitLabel(ctx, c, weight, px, texts, maxW) {
  ctx.font = font(c, weight, minFont(px), true);
  for (const t of texts) if (t && ctx.measureText(t).width <= maxW) return t;
  return '';
}
function symFits(ctx, c, weight, t, maxW) {
  ctx.font = font(c, weight, minFont(11), true);
  return ctx.measureText(t).width <= maxW - 2;
}
function btnY(cy, ch) {
  return cy + ch - Math.max(26, tapH() / 2 + 8);
}

export function computeLayout(W, H, mode, cssScale = 1) {
  CSS_K = cssScale > 0 ? cssScale : 1;
  LAYOUT_W = W;
  LAYOUT_H = H;
  const shape = mode === 'port' ? 'port' : mode === 'short' ? 'short' : 'land';
  const inv = cssScale > 0 && cssScale < 1 ? 1 / cssScale : 1;
  if (shape === 'port') {
    const r = Math.ceil(Math.max(24, 23 * inv)); // >= 48 CSS px at portW=390
    const rSm = Math.ceil(Math.max(23, 22.5 * inv)); // >= 46 CSS px
    const btnS = Math.ceil(Math.max(45, 45 * inv));
    const btnR = btnS / 2;
    const padY = H - 54;
    const padTop = padY - r;
    const trayH = 54;
    const trayRoomY = padTop - 12 - trayH; // >=12 px clear above frosted room touch pad
    return {
      shape,
      W,
      H,
      viewKH: { w: 3.4, h: 5.2 },
      hudRect: { x: 0, y: 0, w: W, h: 132 },
      actChipRect: { x: 8, y: 4, w: 120, h: 34 },
      ajjiBtn: { x: W - btnS * 2 - 12, y: 1, w: btnS, h: btnS, cx: W - btnS * 2 - 12 + btnR, cy: 1 + btnR, r: btnR },
      pauseBtn: { x: W - btnS - 6, y: 1, w: btnS, h: btnS, cx: W - btnS - 6 + btnR, cy: 1 + btnR, r: btnR },
      heroGaugeRect: { x: 8, y: 48, w: 140, h: 42 },
      causeGaugeRect: { x: 158, y: 48, w: Math.max(120, W - 166), h: 42 },
      objectiveRect: { x: 8, y: 96, w: W - 16, h: 32 },
      mentorRect: { x: 14, y: 136, w: W - 28, h: 70, mentor: true, yMax: trayRoomY - 8 },
      trayRect: { x: 8, y: H - 202, w: W - 16, h: trayH },
      trayRectRoom: { x: 8, y: trayRoomY, w: W - 16, h: trayH },
      padBoxes: {
        left: { id: 'left', x: 38, y: padY, r },
        right: { id: 'right', x: 100, y: padY, r },
        up: { id: 'up', x: 69, y: padY - 54, r: rSm },
        down: { id: 'down', x: 162, y: padY, r: rSm }, // own spot: it overlapped left/right
        hand: { id: 'hand', x: W - 102, y: padY, r },
        jump: { id: 'jump', x: W - 38, y: padY, r, primary: true },
      },
    };
  }
  if (shape === 'short') {
    const r = Math.ceil(Math.max(24, 23.5 * inv)); // >= 48 logical (>= 46.5 CSS px on 844x390)
    const btnS = Math.ceil(Math.max(46, 46.5 * inv)); // >= 46 CSS px on 844x390
    const btnR = btnS / 2;
    const hudH = Math.max(52, btnS + 4);
    const pauseX = W - btnS - 6;
    const ajjiX = pauseX - btnS - 6;
    const causeW = Math.min(190, Math.max(156, Math.round(W * 0.22)));
    const causeX = ajjiX - 8 - causeW;
    const objX = 218;
    const padY = H - r - 4;
    const padSide = r * 4 + 32;
    const shortTrayW = Math.min(360, Math.max(180, W - padSide * 2));
    const shortTrayX = Math.round((W - shortTrayW) / 2);
    return {
      shape,
      W,
      H,
      viewKH: { w: 10.8, h: 5.0 },
      hudRect: { x: 0, y: 0, w: W, h: hudH },
      actChipRect: { x: 8, y: 7, w: 68, h: hudH - 14 },
      heroGaugeRect: { x: 82, y: 4, w: 128, h: hudH - 8 },
      objectiveRect: { x: objX, y: 6, w: Math.max(180, causeX - objX - 8), h: hudH - 12 },
      causeGaugeRect: { x: causeX, y: 4, w: causeW, h: hudH - 8 },
      ajjiBtn: { x: ajjiX, y: 2, w: btnS, h: btnS, cx: ajjiX + btnR, cy: 2 + btnR, r: btnR },
      pauseBtn: { x: pauseX, y: 2, w: btnS, h: btnS, cx: pauseX + btnR, cy: 2 + btnR, r: btnR },
      mentorRect: { x: Math.max(440, W - 312), y: hudH + 6, w: Math.min(300, W - 452), h: 64, mentor: true, yMax: H - 52 },
      trayRect: { x: shortTrayX, y: H - 48, w: shortTrayW, h: 44 },
      trayRectRoom: { x: shortTrayX, y: H - 48, w: shortTrayW, h: 44 },
      padBoxes: {
        left: { id: 'left', x: r + 8, y: padY, r },
        right: { id: 'right', x: r * 3 + 20, y: padY, r },
        up: { id: 'up', x: r * 2 + 14, y: padY - (r * 2 + 6), r },
        down: { id: 'down', x: r * 5 + 32, y: padY, r },
        hand: { id: 'hand', x: W - (r * 3 + 20), y: padY, r },
        jump: { id: 'jump', x: W - (r + 8), y: padY, r, primary: true },
      },
    };
  }
  // land (960 x 540)
  const r = 24;
  const padY = H - 42;
  const objX = 286;
  const causeX = W - 108 - 224;
  const trayW = Math.min(520, W - 32);
  return {
    shape: 'land',
    W,
    H,
    viewKH: { w: 8.9, h: 5.0 },
    hudRect: { x: 0, y: 0, w: W, h: 54 },
    actChipRect: { x: 10, y: 7, w: 84, h: 40 },
    heroGaugeRect: { x: 106, y: 5, w: 168, h: 44 },
    objectiveRect: { x: objX, y: 7, w: Math.max(160, causeX - objX - 12), h: 40 },
    causeGaugeRect: { x: causeX, y: 5, w: 220, h: 44 },
    ajjiBtn: { x: W - 102, y: 5, w: 44, h: 44, cx: W - 80, cy: 27, r: 22 },
    pauseBtn: { x: W - 52, y: 5, w: 44, h: 44, cx: W - 30, cy: 27, r: 22 },
    mentorRect: { x: Math.max(300, W - 350), y: 64, w: Math.min(334, W - 316), h: 76, mentor: true, yMax: H - 62 },
    trayRect: { x: Math.round((W - trayW) / 2), y: H - 58, w: trayW, h: 52 },
    trayRectRoom: { x: Math.round((W - trayW) / 2), y: H - 58, w: trayW, h: 52 },
    padBoxes: {
      left: { id: 'left', x: 40, y: padY, r },
      right: { id: 'right', x: 102, y: padY, r },
      up: { id: 'up', x: 71, y: padY - 52, r: 22 },
      down: { id: 'down', x: 160, y: padY, r: 22 },
      hand: { id: 'hand', x: W - 104, y: padY, r },
      jump: { id: 'jump', x: W - 40, y: padY, r, primary: true },
    },
  };
}

// -- Hero Gauge: 9-Gap Table Frame --------------------------------------------

const MISSING_CELL_MAP = new Map(MISSING_NINE.map((m) => [m.col + ',' + m.row, m]));

/**
 * Draw the 8x5 periodic table hero gauge. Dashes ONLY the 9 MISSING_NINE slots;
 * cell (3,3) (Ge) renders as a plain dim empty socket, never a 10th dashed gap.
 */
export function drawTableFrame(ctx, c, rect, stampedSet, activeAct = 0, pulseT = 0, opts = {}) {
  if (!ctx || !rect) return;
  const { x, y, w, h } = rect;
  const stamped = stampedSet instanceof Set ? stampedSet : new Set(stampedSet || []);
  let count = 0;
  for (const m of MISSING_NINE) if (stamped.has(m.sym)) count += 1;

  ctx.save();
  rr(ctx, x, y + 2, w, h, 10);
  ctx.fillStyle = alpha(darken(c.bgSurface, 0.4), 0.72);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = alpha(c.bgSurface, opts.alpha ?? 0.92);
  ctx.fill();
  ctx.strokeStyle = c.wood;
  ctx.lineWidth = 2;
  ctx.stroke();

  const compact = h <= 48;
  ctx.fillStyle = c.label;
  // Header at the 13 CSS px floor; shorter wording where the frame is narrow.
  const stFs = minFont(compact ? 10 : 12);
  const stTxt = fitLabel(ctx, c, 800, stFs, ['Stamped: ' + count + ' / 9', 'Stamped ' + count + '/9', count + '/9'], w - 14);
  const headerH = Math.max(compact ? 13 : 18, stFs + 3);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(stTxt, x + 7, y + headerH / 2 + 1);

  const gx = x + 6;
  const gy = y + headerH + 2;
  const gw = w - 12;
  const gh = h - headerH - 6;
  const cols = TABLE.cols;
  const rows = TABLE.rows;
  const gap = compact ? 1.5 : 3;
  const cw = (gw - gap * (cols - 1)) / cols;
  const ch = (gh - gap * (rows - 1)) / rows;
  const pulse = 0.5 + 0.5 * Math.sin(pulseT * 4);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const cx = gx + col * (cw + gap);
      const cy = gy + row * (ch + gap);
      const m = MISSING_CELL_MAP.get(col + ',' + row);
      const famCol = c[FAMS[col].key] || c.s4;
      if (m) {
        if (stamped.has(m.sym)) {
          rr(ctx, cx, cy, cw, ch, compact ? 2 : 4);
          ctx.fillStyle = famCol;
          ctx.fill();
          ctx.strokeStyle = c.good;
          ctx.lineWidth = compact ? 1.2 : 2;
          ctx.stroke();
          if (!compact && ch >= minFont(11) + 1 && symFits(ctx, c, 900, m.sym, cw)) {
            ctx.fillStyle = c.bgDeep;
            ctx.font = font(c, 900, minFont(11), true);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(m.sym, cx + cw / 2, cy + ch / 2 + 0.5);
          }
        } else {
          const isCur = activeAct && m.act === activeAct;
          rr(ctx, cx, cy, cw, ch, compact ? 2 : 4);
          ctx.fillStyle = alpha(c.accent, isCur ? 0.14 + 0.18 * pulse : 0.08);
          ctx.fill();
          ctx.setLineDash(compact ? [2, 1.5] : [4, 3]);
          ctx.strokeStyle = isCur ? c.accent : alpha(c.accent, 0.72);
          ctx.lineWidth = isCur ? 1.6 : 1.1;
          ctx.stroke();
          ctx.setLineDash([]);
          if (!compact && ch >= minFont(11) + 1 && symFits(ctx, c, 800, '?', cw)) {
            ctx.fillStyle = c.accent;
            ctx.font = font(c, 800, minFont(11), true);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('?', cx + cw / 2, cy + ch / 2 + 0.5);
          }
        }
      } else if (cardAt(col, row)) {
        rr(ctx, cx, cy, cw, ch, compact ? 1.5 : 3);
        ctx.fillStyle = alpha(famCol, 0.48);
        ctx.fill();
      } else {
        // Empty socket (including Ge at (3,3)): plain dim socket, NEVER dashed.
        rr(ctx, cx, cy, cw, ch, compact ? 1.5 : 3);
        ctx.fillStyle = alpha(c.stroke, 0.25);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// -- Cause Gauges (Acts 1, 2, 3) ----------------------------------------------

export function drawCauseGauge(ctx, c, rect, act, data = {}) {
  if (!ctx || !rect) return;
  const { x, y, w, h } = rect;
  ctx.save();
  rr(ctx, x, y + 2, w, h, 10);
  ctx.fillStyle = alpha(darken(c.bgSurface, 0.4), 0.7);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = alpha(c.bgSurface, 0.92);
  ctx.fill();
  ctx.strokeStyle = alpha(c.accent, 0.85);
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const compact = h <= 44;
  ctx.textBaseline = 'middle';

  if (act === 1) {
    const nW = data.nWater ?? 6;
    const cH = data.collectedH ?? 0;
    const cO = data.collectedO ?? 0;
    const eH = data.expectedH ?? 2 * nW;
    const eO = data.expectedO ?? nW;
    const lost = data.lost ?? 0;
    const tubesW = 36;
    const tx = x + 8;
    const fs = minFont(11);
    const tw = w - tubesW - 14;
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.fillText(fitLabel(ctx, c, 800, fs, ['ATOM TALLY (LOST: ' + lost + ')', 'ATOMS (LOST ' + lost + ')', 'LOST ' + lost], tw), tx, y + fs / 2 + 4);
    ctx.fillStyle = c.label;
    ctx.fillText(fitLabel(ctx, c, 800, fs, ['H2O:' + nW + '  H:' + cH + '/' + eH + '  O:' + cO + '/' + eO, 'H ' + cH + '/' + eH + '  O ' + cO + '/' + eO, cH + '/' + eH + ' ' + cO + '/' + eO], tw), tx, y + h - fs / 2 - 4);

    // Two mini vertical gas tubes filling at 2:1 height.
    const tBase = y + h - 5;
    const tMaxH = h - 10;
    const hTubeX = x + w - tubesW;
    const oTubeX = x + w - 16;
    const hFrac = clamp01(eH > 0 ? cH / eH : 0);
    const oFrac = clamp01(eO > 0 ? cO / eO : 0);
    for (const [bx, frac, col, maxH] of [
      [hTubeX, hFrac, c.s1, tMaxH],
      [oTubeX, oFrac, c.s6, tMaxH * 0.55],
    ]) {
      rr(ctx, bx, tBase - tMaxH, 10, tMaxH, 3);
      ctx.fillStyle = alpha(c.bgDeep, 0.55);
      ctx.fill();
      if (frac > 0.01) {
        const fh = Math.max(3, maxH * frac);
        rr(ctx, bx + 1, tBase - fh, 8, fh, 2);
        ctx.fillStyle = col;
        ctx.fill();
      }
      ctx.strokeStyle = alpha(c.glass, 0.8);
      ctx.lineWidth = 1;
      rr(ctx, bx, tBase - tMaxH, 10, tMaxH, 3);
      ctx.stroke();
    }
  } else if (act === 2) {
    const label = data.label || (data.nm ? (data.nm + ' nm ' + (data.colourWord || '')) : 'COLOUR STRIP (380-740 nm)');
    const fs = minFont(compact ? 10 : 11);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.fillText(fitLabel(ctx, c, 800, fs, [label, label.replace(/\s*\(.*\)\s*/, ' ').trim(), label.split(':')[0], 'nm'], w - 16), x + 8, y + fs / 2 + 3);
    const bx = x + 8;
    const by = y + fs + 6;
    const bw = w - 16;
    const bh = Math.max(8, h - (by - y) - 5);
    ctx.save();
    rr(ctx, bx, by, bw, bh, 4);
    ctx.clip();
    const steps = 24;
    ctx.lineWidth = bw / steps + 1;
    for (let i = 0; i < steps; i++) {
      const sx = bx + (i + 0.5) * (bw / steps);
      ctx.beginPath();
      ctx.moveTo(sx, by);
      ctx.lineTo(sx, by + bh);
      ctx.strokeStyle = spectrumCol(c, (i + 0.5) / steps);
      ctx.stroke();
    }
    ctx.restore();
    rr(ctx, bx, by, bw, bh, 4);
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.lineWidth = 1.2;
    ctx.stroke();

    if (data.targetNm && inStrip(data.targetNm)) {
      const ux = bx + clamp01(uOf(data.targetNm)) * bw;
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ux, by - 3);
      ctx.lineTo(ux, by + bh + 3);
      ctx.stroke();
    }
    if (data.nm && inStrip(data.nm)) {
      const mx = bx + clamp01(uOf(data.nm)) * bw;
      ctx.beginPath();
      ctx.arc(mx, by + bh / 2, 4, 0, TAU);
      ctx.fillStyle = c.bgDeep;
      ctx.fill();
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  } else {
    // Act 3: Proton vs Mass meter OR 1871 Neighbours strip (NEVER Ge).
    if (data.phase === 'dials') {
      const fs = minFont(11);
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'left';
      ctx.fillText(fitLabel(ctx, c, 800, fs, ['1871 NEIGHBOURS -> GAP DIALS', '1871 NEIGHBOURS', 'NEIGHBOURS'], w - 16), x + 8, y + fs / 2 + 4);
      ctx.fillStyle = c.label;
      ctx.fillText(fitLabel(ctx, c, 800, fs, ['Al(27) Zn(65) As(75) In(115)', 'Al Zn As In'], w - 16), x + 8, y + h - fs / 2 - 4);
    } else {
      const zText = data.z != null ? String(data.z) : '?';
      const massText = data.mass != null ? String(data.mass) : '126..128';
      const clash = data.clash === true;
      const ok = data.aligned === true;
      const fs = minFont(11);
      const badgeText = clash ? 'CLASH' : ok ? 'OK' : 'CHECK';
      const badgeCol = clash ? c.bad : ok ? c.good : c.stroke;
      ctx.font = font(c, 900, fs, true);
      const tw = w - 16 - ctx.measureText(badgeText).width - 8;
      ctx.textAlign = 'right';
      ctx.fillStyle = badgeCol;
      ctx.fillText(badgeText, x + w - 8, y + h / 2);
      ctx.textAlign = 'left';
      ctx.fillStyle = c.s6;
      ctx.fillText(fitLabel(ctx, c, 800, fs, ['Protons (Z): ' + zText, 'Protons ' + zText, 'Z ' + zText], tw), x + 8, y + fs / 2 + 4);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText(fitLabel(ctx, c, 700, fs, ['Mass: ' + massText, 'Mass ' + massText.split(' ')[0], massText.split(' ')[0]], tw), x + 8, y + h - fs / 2 - 4);
    }
  }
  ctx.restore();
}

// -- Glass In-Game Bubbles (0.78 alpha, solid text) ---------------------------

export function drawGlassBubble(ctx, c, rect, text, opts = {}) {
  if (!ctx || !rect || !text) return null;
  const placed = placeMentor(rect);
  const { x, w } = placed;
  let { y, h } = placed;
  const fillAlpha = opts.alpha ?? 0.78;
  const rim = opts.rim || c.stroke;
  const size = minFont(opts.size || 13);
  const spk = minFont(11);

  ctx.save();
  // At the text floor the words may need more lines than the box was given:
  // grow it (upward when the tail points down) rather than cut the last line.
  ctx.font = font(c, 700, minFont(size), true);
  const needH = (opts.speaker ? spk + 11 : 10) + wrapText(ctx, text, w - 24).length * (size + 4) + 6;
  if (needH > h) {
    if (opts.tailAt && opts.tailAt.y > y + h) y -= needH - h;
    h = needH;
  }
  rr(ctx, x, y + 3, w, h, 12);
  ctx.fillStyle = alpha(darken(c.bgSurface, 0.4), 0.35);
  ctx.fill();
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = alpha(c.bgSurface, fillAlpha);
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (opts.tailAt) {
    const tx = Math.max(x + 16, Math.min(x + w - 16, opts.tailAt.x));
    const top = opts.tailAt.y < y;
    const ty = top ? y : y + h;
    ctx.beginPath();
    ctx.moveTo(tx - 7, ty);
    ctx.lineTo(opts.tailAt.x, opts.tailAt.y);
    ctx.lineTo(tx + 7, ty);
    ctx.closePath();
    ctx.fillStyle = alpha(c.bgSurface, fillAlpha);
    ctx.fill();
  }

  let bodyY = y + 10;
  if (opts.speaker) {
    ctx.fillStyle = opts.speakerCol || c.accent;
    ctx.font = font(c, 800, minFont(spk), true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(opts.speaker, x + 12, y + 7);
    bodyY = y + spk + 11;
  }

  // Solid high-contrast text (globalAlpha stays 1).
  ctx.fillStyle = c.label;
  ctx.font = font(c, 700, minFont(size), true);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const lines = wrapText(ctx, text, w - 24);
  const lh = size + 4;
  const maxLines = Math.max(1, Math.floor((y + h - bodyY - 6) / lh));
  lines.slice(0, maxLines).forEach((line, i) => {
    ctx.fillText(line, x + 12, bodyY + i * lh);
  });
  ctx.restore();
  return { x, y, w, h };
}

// -- Vector Glyphs & Goal Pictures --------------------------------------------

export function drawGlyph(ctx, c, name, x, y, r, col) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = col || c.label;
  ctx.strokeStyle = col || c.label;
  ctx.lineWidth = Math.max(2, r * 0.24);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const tri = (ang) => {
    ctx.save();
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(r * 0.55, 0);
    ctx.lineTo(-r * 0.35, -r * 0.58);
    ctx.lineTo(-r * 0.35, r * 0.58);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  if (name === 'right') tri(0);
  else if (name === 'left') tri(Math.PI);
  else if (name === 'up' || name === 'jump') tri(-Math.PI / 2);
  else if (name === 'down') tri(Math.PI / 2);
  else if (name === 'pause') {
    rr(ctx, -r * 0.42, -r * 0.5, r * 0.3, r, 2.5);
    ctx.fill();
    rr(ctx, r * 0.12, -r * 0.5, r * 0.3, r, 2.5);
    ctx.fill();
  } else if (name === 'hand' || name === 'act') {
    ctx.lineWidth = Math.max(1.8, r * 0.2);
    rr(ctx, -r * 0.4, -r * 0.05, r * 0.8, r * 0.62, r * 0.22);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const fx = -r * 0.3 + i * r * 0.2;
      ctx.beginPath();
      ctx.moveTo(fx, 0);
      ctx.lineTo(fx, -r * (0.52 + (i === 1 || i === 2 ? 0.12 : 0)));
      ctx.stroke();
    }
  } else if (name === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr2 = i % 2 ? r * 0.44 : r;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr2, Math.sin(a) * rr2);
      else ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2);
    }
    ctx.closePath();
    ctx.fill();
  } else if (name === 'tick') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, r * 0.05);
    ctx.lineTo(-r * 0.12, r * 0.5);
    ctx.lineTo(r * 0.6, -r * 0.5);
    ctx.stroke();
  } else if (name === 'cross') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, -r * 0.45);
    ctx.lineTo(r * 0.45, r * 0.45);
    ctx.moveTo(r * 0.45, -r * 0.45);
    ctx.lineTo(-r * 0.45, r * 0.45);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGoalPicture(ctx, c, kind, cx, cy, s) {
  ctx.save();
  if (kind === 'a1-sieve') {
    drawGlassVessel(ctx, c, cx, cy + s * 0.28, s * 0.72, s * 0.44, { fill: c.water });
    drawGlyph(ctx, c, 'cross', cx + s * 0.26, cy - s * 0.22, s * 0.16, c.bad);
  } else if (kind === 'a1-split') {
    drawGlassVessel(ctx, c, cx, cy + s * 0.28, s * 0.76, s * 0.46, { fill: c.water });
    ctx.strokeStyle = c.waste;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.16, cy - s * 0.26);
    ctx.lineTo(cx - s * 0.16, cy + s * 0.12);
    ctx.moveTo(cx + s * 0.16, cy - s * 0.26);
    ctx.lineTo(cx + s * 0.16, cy + s * 0.12);
    ctx.stroke();
    rr(ctx, cx - s * 0.18, cy - s * 0.36, s * 0.36, s * 0.14, 3);
    ctx.fillStyle = c.s2;
    ctx.fill();
  } else if (kind === 'a1-dive') {
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.18, 0, TAU);
    ctx.fillStyle = c.s6;
    ctx.fill();
    for (const dx of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s * 0.26, cy - s * 0.18, s * 0.11, 0, TAU);
      ctx.fillStyle = c.s1;
      ctx.fill();
    }
  } else if (kind === 'a1-splint') {
    drawMiniCard(ctx, c, cx - s * 0.34, cy - s * 0.24, s * 0.3, s * 0.48, { sym: 'H', col: c.s1 }, { tested: true });
    drawMiniCard(ctx, c, cx + s * 0.04, cy - s * 0.24, s * 0.3, s * 0.48, { sym: 'O', col: c.s6 }, { tested: true });
  } else if (kind === 'a2-clean') {
    drawGlassVessel(ctx, c, cx - s * 0.12, cy + s * 0.26, s * 0.46, s * 0.36, { fill: c.glass });
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + s * 0.32, cy - s * 0.32);
    ctx.lineTo(cx + s * 0.02, cy + s * 0.02);
    ctx.stroke();
    sparkle(ctx, cx + s * 0.22, cy - s * 0.16, s * 0.14, c.accent);
  } else if (kind === 'a2-stove') {
    ellipse(ctx, cx, cy + s * 0.24, s * 0.32, s * 0.1);
    ctx.fillStyle = c.accent;
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const el = ['sodium', 'potassium', 'calcium', 'copper'][i];
      ctx.beginPath();
      ctx.arc(cx + (i - 1.5) * s * 0.2, cy - s * 0.08, s * 0.1, 0, TAU);
      ctx.fillStyle = flameCol(c, el);
      ctx.fill();
    }
  } else if (kind === 'a2-dive') {
    for (let i = 0; i < 3; i++) {
      const ly = cy + s * 0.26 - i * s * 0.24;
      rr(ctx, cx - s * 0.32 + i * s * 0.1, ly, s * 0.46, 5, 2.5);
      ctx.fillStyle = i === 0 ? c.stroke : c.warning;
      ctx.fill();
    }
    ctx.strokeStyle = c.s5;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + s * 0.1, cy - s * 0.18);
    ctx.lineTo(cx + s * 0.1, cy + s * 0.2);
    ctx.stroke();
  } else if (kind === 'a2-cards') {
    const syms = [['Na', c.warning], ['K', c.s5], ['Ca', c.s8], ['Cu', c.s3]];
    syms.forEach(([sym, col], i) => {
      drawMiniCard(ctx, c, cx - s * 0.42 + i * s * 0.22, cy - s * 0.2, s * 0.2, s * 0.4, { sym, col }, { tested: true });
    });
  } else if (kind === 'a3-clash') {
    drawMiniCard(ctx, c, cx - s * 0.36, cy - s * 0.22, s * 0.3, s * 0.44, { sym: 'I', col: c.s7 }, { clash: true });
    drawMiniCard(ctx, c, cx + s * 0.06, cy - s * 0.22, s * 0.3, s * 0.44, { sym: 'Te', col: c.s6 }, { clash: true });
  } else if (kind === 'a3-dive') {
    rr(ctx, cx - s * 0.34, cy - s * 0.06, s * 0.3, s * 0.2, 6);
    ctx.fillStyle = c.s6;
    ctx.fill();
    rr(ctx, cx + s * 0.04, cy + s * 0.06, s * 0.3, s * 0.18, 6);
    ctx.fillStyle = c.waste;
    ctx.fill();
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 900, minFont(Math.max(9, Math.round(s * 0.16))), true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+p', cx - s * 0.19, cy + s * 0.04);
  } else if (kind === 'a3-swap') {
    drawMiniCard(ctx, c, cx - s * 0.34, cy - s * 0.22, s * 0.3, s * 0.44, { sym: 'Te', col: c.s6 }, { tested: true });
    drawMiniCard(ctx, c, cx + s * 0.04, cy - s * 0.22, s * 0.3, s * 0.44, { sym: 'I', col: c.s7 }, { tested: true });
  } else {
    // a3-ga
    drawMiniCard(ctx, c, cx - s * 0.16, cy - s * 0.26, s * 0.34, s * 0.48, { sym: 'Ga', col: c.s3 }, { tested: true });
    ellipse(ctx, cx, cy + s * 0.3, s * 0.24, s * 0.08);
    ctx.fillStyle = c.accent;
    ctx.fill();
  }
  ctx.restore();
}

// -- Modal Cards (Honesty, Predict, Goal, Cause, Isotope, End, Pause) ---------

function drawCardFrame(ctx, c, x, y, w, h, rim) {
  rr(ctx, x, y + 5, w, h, 16);
  ctx.fillStyle = darken(c.bgSurface, 0.38);
  ctx.fill();
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = rim || c.accent;
  ctx.lineWidth = 2.8;
  ctx.stroke();
}

/**
 * Draw any modal card and return interactive hit boxes.
 * card.kind: 'honesty' | 'predict' | 'goal' | 'cause' | 'isotope' | 'end' | 'pause'
 */
export function drawModalCard(ctx, c, W, H, card) {
  if (!ctx || !card) return {};
  const port = W < 500;
  const short = !port && H <= 400;
  const age = card.age ?? 1;
  const out = { opts: [], items: [], primary: null, secondary: null, close: null };

  ctx.save();
  ctx.fillStyle = alpha(c.bgDeep, 0.68);
  ctx.fillRect(0, 0, W, H);

  const s = popScale(age, 0.3);
  const kind = card.kind || 'cause';

  if (kind === 'honesty') {
    const rows = card.rows || [];
    const cw = Math.min(W - 24, port ? 366 : 620);
    const fs = short ? 13 : port ? 14 : 15;
    ctx.font = font(c, 700, minFont(fs));
    const wrapped = rows.map((r) => wrapText(ctx, r, cw - 68));
    const lh = fs + 5;
    const gap = short ? 6 : 10;
    const ch = Math.min(H - 16, 62 + wrapped.reduce((a, l) => a + l.length * lh + gap, 0) + 52 + Math.max(0, tapH() - 28));
    const cx = (W - cw) / 2;
    const cy = Math.max(8, (H - ch) / 2);
    ctx.translate(W / 2, cy + ch / 2);
    ctx.scale(s, s);
    ctx.translate(-W / 2, -(cy + ch / 2));
    drawCardFrame(ctx, c, cx, cy, cw, ch, c.accent);
    chip(ctx, c, card.title || 'Through Ajji\'s Lens', cx + 18, cy + 26, { bg: c.accent, size: 14, align: 'left' });
    let yy = cy + 54;
    wrapped.forEach((ls, i) => {
      ctx.beginPath();
      ctx.arc(cx + 24, yy + lh / 2, 5, 0, TAU);
      ctx.fillStyle = [c.s1, c.warning, c.s3, c.flame][i % 4];
      ctx.fill();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 700, minFont(fs));
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ls.forEach((line, j) => ctx.fillText(line, cx + 38, yy + lh / 2 + j * lh));
      yy += ls.length * lh + gap;
    });
    const b = chip(ctx, c, card.cta || 'Continue', W / 2, btnY(cy, ch), { bg: c.good, size: 14, minH: tapH() });
    out.primary = { x: b.x0, y: b.y0, w: b.w, h: b.h };
    out.close = out.primary;
  } else if (kind === 'predict') {
    const options = card.options || [];
    const cw = Math.min(W - 24, port ? 366 : 640);
    const qSize = short ? 15 : port ? 15 : 18;
    ctx.font = font(c, 800, minFont(qSize), true);
    const qLines = wrapText(ctx, card.question || '', cw - 36);
    const headH = 38 + qLines.length * (qSize + 4) + 12;
    const optH = port ? 56 : short ? 54 : 68;
    const optGap = 8;
    const ch = Math.min(H - 16, headH + options.length * (optH + optGap) + 34);
    const cx = (W - cw) / 2;
    const cy = Math.max(8, (H - ch) / 2);
    ctx.translate(W / 2, cy + ch / 2);
    ctx.scale(s, s);
    ctx.translate(-W / 2, -(cy + ch / 2));
    drawCardFrame(ctx, c, cx, cy, cw, ch, c.s4);
    chip(ctx, c, card.title || 'Predict first', cx + 18, cy + 22, { bg: c.s4, size: 13, align: 'left' });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, minFont(qSize), true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    qLines.forEach((line, i) => ctx.fillText(line, cx + 18, cy + 40 + i * (qSize + 4)));
    let oy = cy + headH;
    options.forEach((opt, i) => {
      const bx = cx + 16;
      const bw = cw - 32;
      const on = card.selected === opt.id;
      rr(ctx, bx, oy, bw, optH, 12);
      ctx.fillStyle = on ? mix(c.raised, c.s4, 0.35) : c.raised;
      ctx.fill();
      ctx.strokeStyle = on ? c.s4 : c.stroke;
      ctx.lineWidth = on ? 2.6 : 1.5;
      ctx.stroke();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, minFont(port ? 14 : 15), true);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const ls = wrapText(ctx, (i + 1) + '. ' + opt.label, bw - 24);
      ls.forEach((line, j) => {
        ctx.fillText(line, bx + 14, oy + optH / 2 + (j - (ls.length - 1) / 2) * 17);
      });
      out.opts.push({ id: opt.id, x: bx, y: oy, w: bw, h: optH });
      oy += optH + optGap;
    });
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, minFont(12), true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Pick one to test -- no grade, just compare later.', W / 2, cy + ch - 16);
  } else if (kind === 'goal') {
    const panels = card.panels || [];
    const cw = Math.min(W - 24, port ? 366 : 740);
    const n = Math.max(1, panels.length);
    const ch = port ? Math.min(H - 16, 460) : short ? Math.min(H - 16, 260) : 300;
    const cx = (W - cw) / 2;
    const cy = Math.max(8, (H - ch) / 2);
    ctx.translate(W / 2, cy + ch / 2);
    ctx.scale(s, s);
    ctx.translate(-W / 2, -(cy + ch / 2));
    drawCardFrame(ctx, c, cx, cy, cw, ch, c.good);
    ctx.fillStyle = c.label;
    const tSize = short ? 16 : port ? 17 : 19;
    ctx.font = font(c, 800, minFont(tSize), true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Wrap the title (phone: 'Act 1: The Kitchen Bowl - ...' is wider than the card).
    const tLines = wrapText(ctx, card.title || 'Your investigation', cw - 32).slice(0, 2);
    tLines.forEach((line, i) => ctx.fillText(line, W / 2, cy + 26 + i * (tSize + 4)));
    const tExtra = (tLines.length - 1) * (tSize + 4);

    const oy = cy + 48 + tExtra;
    const bodyH = ch - 102 - tExtra - Math.max(0, tapH() - 28);
    if (port) {
      const rowH = bodyH / n;
      panels.forEach((p, i) => {
        const px = cx + 14;
        const py = oy + i * rowH;
        const pw = cw - 28;
        const ph = rowH - 8;
        rr(ctx, px, py, pw, ph, 10);
        ctx.fillStyle = c.raised;
        ctx.fill();
        drawGoalPicture(ctx, c, p.kind, px + 44, py + ph / 2, Math.min(ph * 0.9, 64));
        ctx.fillStyle = c.label;
        ctx.font = font(c, 800, minFont(13), true);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const ls = wrapText(ctx, p.caption, pw - 96);
        ls.forEach((line, j) => ctx.fillText(line, px + 88, py + ph / 2 + (j - (ls.length - 1) / 2) * 16));
      });
    } else {
      const gap = 18;
      const pw = (cw - 28 - gap * (n - 1)) / n;
      panels.forEach((p, i) => {
        const px = cx + 14 + i * (pw + gap);
        rr(ctx, px, oy, pw, bodyH, 10);
        ctx.fillStyle = c.raised;
        ctx.fill();
        drawGoalPicture(ctx, c, p.kind, px + pw / 2, oy + bodyH * 0.4, Math.min(pw * 0.72, bodyH * 0.56));
        ctx.fillStyle = c.label;
        ctx.font = font(c, 800, minFont(short ? 11.5 : 13), true);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const ls = wrapText(ctx, p.caption, pw - 12);
        ls.forEach((line, j) => ctx.fillText(line, px + pw / 2, oy + bodyH * 0.78 + (j - (ls.length - 1) / 2) * 15));
        if (i < n - 1) drawGlyph(ctx, c, 'right', px + pw + gap / 2, oy + bodyH * 0.42, 7, c.good);
      });
    }
    const b = chip(ctx, c, card.cta || 'Start act', W / 2, btnY(cy, ch), { bg: c.good, size: 14, minH: tapH() });
    out.primary = { x: b.x0, y: b.y0, w: b.w, h: b.h };
    out.close = out.primary;
  } else if (kind === 'cause' || kind === 'isotope') {
    const isIso = kind === 'isotope';
    const rim = isIso ? c.good : c.bad;
    const cw = Math.min(W - 28, port ? 356 : 520);
    const fs = port ? 15 : 16;
    ctx.font = font(c, 700, minFont(fs));
    const lines = wrapText(ctx, card.text || '', cw - 40);
    const ch = Math.min(H - 20, 82 + lines.length * (fs + 6) + 56 + Math.max(0, tapH() - 28));
    const cx = (W - cw) / 2;
    const cy = Math.max(10, (H - ch) / 2);
    ctx.translate(W / 2, cy + ch / 2);
    ctx.scale(s, s);
    ctx.translate(-W / 2, -(cy + ch / 2));
    drawCardFrame(ctx, c, cx, cy, cw, ch, rim);
    chip(ctx, c, isIso ? 'BONUS DISCOVERY (NO PENALTY)' : 'WHY IT HAPPENED', cx + 18, cy + 24, { bg: rim, size: 12, align: 'left' });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, minFont(port ? 17 : 20), true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.title || (isIso ? 'Isotope check' : 'Check the science'), cx + 18, cy + 54);
    ctx.font = font(c, 700, minFont(fs));
    lines.forEach((line, i) => ctx.fillText(line, cx + 18, cy + 84 + i * (fs + 6)));
    const b = chip(ctx, c, card.cta || (isIso ? 'Keep exploring' : 'Rewind & try again'), W / 2, btnY(cy, ch), { bg: isIso ? c.good : c.accent, size: 14, minH: tapH() });
    out.primary = { x: b.x0, y: b.y0, w: b.w, h: b.h };
    out.close = out.primary;
  } else if (kind === 'end') {
    const cw = Math.min(W - 24, port ? 366 : 680);
    const ch = Math.min(H - 16, port ? 492 : short ? 344 : 412);
    const cx = (W - cw) / 2;
    const cy = Math.max(8, (H - ch) / 2);
    ctx.translate(W / 2, cy + ch / 2);
    ctx.scale(s, s);
    ctx.translate(-W / 2, -(cy + ch / 2));
    drawCardFrame(ctx, c, cx, cy, cw, ch, c.warning);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, minFont(short ? 17 : 21), true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.title || 'Act complete', W / 2, cy + 28);

    // Stars (1..3)
    const stars = card.stars ?? 0;
    const sr = short ? 13 : 17;
    const sy = cy + (short ? 56 : 66);
    for (let i = 0; i < 3; i++) {
      const on = i < stars;
      drawGlyph(ctx, c, 'star', W / 2 + (i - 1) * sr * 2.5, sy, sr, on ? c.warning : c.raised);
    }
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, minFont(12), true);
    const keyLh = minFont(12) + 4;
    const par = PAR_TESTS[card.actId];
    const parTxt = par ? ('  (3 stars: ' + par.par3 + ' tests or fewer, 2 stars: ' + par.par2 + ' or fewer)') : '';
    const keyLines = wrapText(ctx, 'Tests used: ' + (card.testsUsed ?? 0) + parTxt, cw - 36);
    keyLines.forEach((line, i) => ctx.fillText(line, W / 2, sy + sr + 13 + i * keyLh));

    // Learner's prediction echo from the Act Predict card
    let yy = sy + sr + (short ? 30 : 34) + (keyLines.length - 1) * keyLh;
    if (card.prediction) {
      const predFs = minFont(short ? 11.5 : port ? 12.5 : 13);
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, minFont(predFs), true);
      const predLines = wrapText(ctx, 'Your prediction: ' + card.prediction, cw - 36);
      predLines.forEach((line) => {
        ctx.fillText(line, W / 2, yy);
        yy += predFs + 4;
      });
      yy += short ? 3 : 5;
    }

    // Big compare line (numbers from rules/sim)
    const cmpFs = minFont(short ? 12.5 : port ? 14 : 15);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, minFont(cmpFs), true);
    const cmpLines = wrapText(ctx, card.compareLine || '', cw - 36);
    cmpLines.forEach((line) => {
      ctx.fillText(line, W / 2, yy);
      yy += cmpFs + 5;
    });

    // Try differently line
    yy += short ? 5 : 8;
    ctx.fillStyle = c.accent;
    const tryFs = minFont(short ? 12 : 14);
    ctx.font = font(c, 800, minFont(tryFs), true);
    const tryLines = wrapText(ctx, 'Try differently: ' + (card.tryDifferently || ''), cw - 36);
    tryLines.forEach((line) => {
      ctx.fillText(line, W / 2, yy);
      yy += tryFs + 4;
    });

    // Stamped card badges
    // Stamped cards fill the space between the text and the buttons (no empty lower half).
    const syms = card.stamped || [];
    if (syms.length) {
      const btnTop = btnY(cy, ch) - tapH() / 2 - 8;
      const room = Math.max(40, btnTop - yy);
      const capFs = minFont(12);
      const bh = Math.max(36, Math.min(short ? 52 : 74, room - capFs - 14));
      const bw = Math.min(bh * 0.86, (cw - 40 - (syms.length - 1) * 10) / syms.length);
      const gap = 10;
      const startX = W / 2 - (syms.length * bw + (syms.length - 1) * gap) / 2;
      const blockH = capFs + 8 + bh;
      const top = Math.min(yy + Math.max(2, (room - blockH) / 2), btnTop - blockH);
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, minFont(capFs), true);
      ctx.fillText('Cards stamped in this act', W / 2, top + capFs / 2);
      syms.forEach((sym, i) => {
        drawMiniCard(ctx, c, startX + i * (bw + gap), top + capFs + 8, bw, bh, { sym, col: c.good }, { tested: true });
      });
    }

    const by = btnY(cy, ch);
    const b1 = chip(ctx, c, card.replayLabel || 'Replay act', W / 2 - 86, by, { bg: c.raised, ink: c.label, size: 14, minH: tapH() });
    const b2 = chip(ctx, c, card.nextLabel || 'Continue', W / 2 + 86, by, { bg: c.good, size: 14, minH: tapH() });
    out.secondary = { x: b1.x0, y: b1.y0, w: b1.w, h: b1.h };
    out.primary = { x: b2.x0, y: b2.y0, w: b2.w, h: b2.h };
  } else if (kind === 'pause') {
    const cw = Math.min(W - 24, port ? 360 : 520);
    const ch = Math.min(H - 16, port ? 456 : short ? 336 : 404);
    const cx = (W - cw) / 2;
    const cy = Math.max(8, (H - ch) / 2);
    drawCardFrame(ctx, c, cx, cy, cw, ch, c.accent);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, minFont(19), true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Paused', W / 2, cy + 28);
    const items = card.items || [];
    let iy = cy + (short ? 50 : 56);
    const bh = short ? 32 : 38;
    const bgap = short ? 6 : 8;
    items.forEach((it) => {
      const bx = cx + 20;
      const bw = cw - 40;
      rr(ctx, bx, iy, bw, bh, 10);
      ctx.fillStyle = it.locked ? alpha(c.raised, 0.45) : c.raised;
      ctx.fill();
      ctx.strokeStyle = it.active ? c.accent : c.stroke;
      ctx.lineWidth = it.active ? 2 : 1.2;
      ctx.stroke();
      ctx.fillStyle = it.locked ? c.labelMuted : c.label;
      ctx.font = font(c, 800, minFont(short ? 13 : 14), true);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(it.label + (it.locked ? ' (locked)' : ''), bx + 14, iy + bh / 2);
      out.items.push({ id: it.id, locked: !!it.locked, x: bx, y: iy, w: bw, h: bh });
      iy += bh + bgap;
    });
    const b1 = chip(ctx, c, 'Resume', W / 2 - 74, btnY(cy, ch), { bg: c.good, size: 14, minH: tapH() });
    const b2 = chip(ctx, c, 'Restart act', W / 2 + 78, btnY(cy, ch), { bg: c.raised, ink: c.label, size: 14, minH: tapH() });
    out.primary = { x: b1.x0, y: b1.y0, w: b1.w, h: b1.h };
    out.secondary = { x: b2.x0, y: b2.y0, w: b2.w, h: b2.h };
    out.close = out.primary;
  }

  ctx.restore();
  return out;
}

// -- Frosted Touch Pad (44-48 CSS px, live play ONLY) -------------------------

export function drawTouchPad(ctx, c, layout, opts = {}) {
  if (!ctx || !layout || !opts.padOn) return [];
  const lt = isLight(c);
  const glass = lt ? c.bgSurface : c.bgDeep;
  const pressed = opts.pressed || {};
  const list = [];
  const pb = layout.padBoxes || {};

  const ids = ['left', 'right', 'hand'];
  if (opts.showJump) ids.push('jump');
  if (opts.showVertical) ids.push('up', 'down');
  else if (opts.showDown) ids.push('down');

  ctx.save();
  for (const id of ids) {
    const b = pb[id];
    if (!b) continue;
    const isDown = !!pressed[id];
    const r = b.r * (isDown ? 0.94 : 1);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fillStyle = b.primary
      ? alpha(c.accent, isDown ? 0.8 : (lt ? 0.66 : 0.46))
      : alpha(glass, isDown ? 0.72 : (lt ? 0.56 : 0.36));
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = b.primary
      ? alpha(lt ? darken(c.accent, 0.2) : lighten(c.accent, 0.35), 0.85)
      : alpha(c.label, isDown ? 0.75 : 0.42);
    ctx.stroke();
    const gCol = b.primary ? (lt ? c.bgSurface : c.label) : c.label;
    drawGlyph(ctx, c, id, 0, 0, r * 0.48, alpha(gCol, 0.92));
    ctx.restore();
    list.push({ id, x: b.x - b.r, y: b.y - b.r, w: b.r * 2, h: b.r * 2, cx: b.x, cy: b.y, r: b.r });
  }
  ctx.restore();
  return list;
}

// -- Off-Screen Target Edge Arrows --------------------------------------------

export function drawEdgeArrows(ctx, c, W, H, targets = []) {
  if (!ctx || !Array.isArray(targets) || !targets.length) return;
  const pad = 26;
  ctx.save();
  for (const tgt of targets) {
    let side = tgt.side;
    let ax = tgt.sx;
    let ay = tgt.sy;
    if (!side && typeof ax === 'number' && typeof ay === 'number') {
      if (ax < 10) side = 'left';
      else if (ax > W - 10) side = 'right';
      else if (ay < 60) side = 'top';
      else if (ay > H - 10) side = 'bottom';
      else continue;
    }
    if (!side) continue;
    const x = side === 'left' ? pad : side === 'right' ? W - pad : Math.max(60, Math.min(W - 60, ax ?? W / 2));
    const y = side === 'top' ? 68 : side === 'bottom' ? H - pad : Math.max(80, Math.min(H - 60, ay ?? H / 2));
    const gName = side === 'top' ? 'up' : side === 'bottom' ? 'down' : side;

    ctx.beginPath();
    ctx.arc(x, y, 16, 0, TAU);
    ctx.fillStyle = alpha(c.bgSurface, 0.86);
    ctx.fill();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawGlyph(ctx, c, gName, x, y, 9, c.accent);
    if (tgt.label) {
      ctx.font = font(c, 800, minFont(11), true);
      ctx.fillStyle = c.label;
      ctx.textAlign = side === 'left' ? 'left' : side === 'right' ? 'right' : 'center';
      ctx.textBaseline = 'middle';
      const lx = side === 'left' ? x + 22 : side === 'right' ? x - 22 : x;
      const ly = side === 'top' ? y + 24 : side === 'bottom' ? y - 24 : y;
      ctx.fillText(tgt.label, lx, ly);
    }
  }
  ctx.restore();
}

// -- 3-Layer Offscreen Parallax Cache Helper ----------------------------------

const PARALLAX_STORE = new Map();

function makeOffscreen(w, h) {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(w));
  cv.height = Math.max(1, Math.round(h));
  return cv;
}

/**
 * Cache 3 offscreen layers (far, mid, near) per (key, W, H, themeKey).
 * drawLayersFn receives ({ far, mid, near, tileW, H }).
 */
export function makeParallaxCache(key, W, H, themeKey, drawLayersFn) {
  const sig = key + '|' + Math.round(W) + 'x' + Math.round(H) + '|' + String(themeKey);
  const prev = PARALLAX_STORE.get(key);
  if (prev && prev.sig === sig) return prev;

  const tileW = Math.max(640, Math.round(W * 1.25));
  const far = makeOffscreen(tileW, H);
  const mid = makeOffscreen(tileW, H);
  const near = makeOffscreen(tileW, H);
  if (far && mid && near && typeof drawLayersFn === 'function') {
    drawLayersFn({
      far: far.getContext('2d'),
      mid: mid.getContext('2d'),
      near: near.getContext('2d'),
      tileW,
      H,
    });
  }
  const cache = { sig, key, W, H, tileW, themeKey, far, mid, near, drawLayersFn, dev: null };
  PARALLAX_STORE.set(key, cache);
  return cache;
}

function blitTiled(ctx, cv, tileW, H, viewW, offsetPx) {
  if (!cv) return;
  const off = ((Math.round(offsetPx) % tileW) + tileW) % tileW;
  for (let x = -off; x < viewW; x += tileW) {
    ctx.drawImage(cv, x, 0, tileW, H);
  }
}

// P-139 perf: phones are fill-rate bound. Scaled blits of three tile-wide
// layers cost about 10 screens of resampled pixels per frame. Re-render each
// layer once at device scale, find its painted box, and copy only that box
// 1:1 at whole device pixels (no resampling, no transparent rows).
function paintedBox(cv) {
  const w = cv.width;
  const h = cv.height;
  let data;
  try { data = cv.getContext('2d').getImageData(0, 0, w, h).data; } catch (_) { return { x0: 0, y0: 0, x1: w, y1: h }; }
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) {
    const row = y * w * 4;
    for (let x = 0; x < w; x++) {
      if (data[row + x * 4 + 3]) {
        if (x < x0) x0 = x;
        if (x >= x1) x1 = x + 1;
        if (y < y0) y0 = y;
        y1 = y + 1;
      }
    }
  }
  if (x1 <= x0 || y1 <= y0) return null;
  return { x0, y0, x1, y1 };
}

function devLayers(cache, s) {
  if (cache.dev && Math.abs(cache.dev.s - s) < 0.005) return cache.dev;
  const tw = Math.max(1, Math.round(cache.tileW * s));
  const th = Math.max(1, Math.round(cache.H * s));
  const cvs = { far: makeOffscreen(tw, th), mid: makeOffscreen(tw, th), near: makeOffscreen(tw, th) };
  if (!cvs.far || !cvs.mid || !cvs.near) return null;
  const cx = {};
  for (const k of ['far', 'mid', 'near']) {
    cx[k] = cvs[k].getContext('2d');
    cx[k].setTransform(tw / cache.tileW, 0, 0, th / cache.H, 0, 0);
  }
  if (typeof cache.drawLayersFn === 'function') {
    cache.drawLayersFn({ far: cx.far, mid: cx.mid, near: cx.near, tileW: cache.tileW, H: cache.H });
  } else {
    for (const k of ['far', 'mid', 'near']) if (cache[k]) cx[k].drawImage(cache[k], 0, 0, cache.tileW, cache.H);
  }
  const layers = ['far', 'mid', 'near'].map((k) => ({ cv: cvs[k], box: paintedBox(cvs[k]) }));
  cache.dev = { s, tw, th, layers };
  return cache.dev;
}

function blitTiledDev(ctx, L, tw, viewDevW, ox, oy, offsetDev) {
  const b = L.box;
  if (!b) return;
  const off = ((Math.round(offsetDev) % tw) + tw) % tw;
  for (let x = -off; x < viewDevW; x += tw) {
    const sx0 = Math.max(b.x0, -x);
    const sx1 = Math.min(b.x1, viewDevW - x);
    if (sx1 <= sx0) continue;
    const sh = b.y1 - b.y0;
    ctx.drawImage(L.cv, sx0, b.y0, sx1 - sx0, sh, ox + x + sx0, oy + b.y0, sx1 - sx0, sh);
  }
}

export function drawParallax(ctx, cache, camX = 0, opts = {}) {
  if (!ctx || !cache) return;
  const viewW = opts.W || cache.W;
  const scalePx = opts.pxPerUnit ?? 1;
  const px = camX * scalePx;
  const T = typeof ctx.getTransform === 'function' ? ctx.getTransform() : null;
  const s = T ? T.a : 0;
  if (T && T.b === 0 && T.c === 0 && s > 0 && Math.abs(T.d - s) < 1e-6) {
    const dev = devLayers(cache, s);
    if (dev) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      const ox = Math.round(T.e);
      const oy = Math.round(T.f);
      const vw = Math.round(viewW * s);
      const rates = [0.15, 0.45, 0.8];
      for (let i = 0; i < 3; i++) blitTiledDev(ctx, dev.layers[i], dev.tw, vw, ox, oy, px * rates[i] * s);
      ctx.restore();
      return;
    }
  }
  blitTiled(ctx, cache.far, cache.tileW, cache.H, viewW, px * 0.15);
  blitTiled(ctx, cache.mid, cache.tileW, cache.H, viewW, px * 0.45);
  blitTiled(ctx, cache.near, cache.tileW, cache.H, viewW, px * 0.80);
}

// -- Shared HUD & Room Props --------------------------------------------------

export function drawHudPortrait(ctx, c, btn, img, opts = {}) {
  if (!ctx || !btn) return;
  const { cx, cy, r } = btn;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy + 2, r, 0, TAU);
  ctx.fillStyle = darken(c.stroke, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.s4, 0.2);
  ctx.fill();
  if (img) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, 0, TAU);
    ctx.clip();
    ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
    ctx.restore();
  } else {
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, minFont(Math.round(r * 0.62)), true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Ajji', cx, cy);
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.strokeStyle = opts.active ? c.warning : c.accent;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // "?" hint badge
  const bx = cx + r * 0.68;
  const by = cy - r * 0.68;
  ctx.beginPath();
  ctx.arc(bx, by, Math.max(8, minFont(11) * 0.72), 0, TAU);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.fillStyle = c.bgDeep;
  ctx.font = font(c, 900, minFont(11), true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', bx, by + 0.5);
  ctx.restore();
}

export function drawPauseChip(ctx, c, btn) {
  if (!ctx || !btn) return;
  const { cx, cy, r } = btn;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy + 2, r, 0, TAU);
  ctx.fillStyle = darken(c.bgSurface, 0.38);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fillStyle = alpha(c.bgSurface, 0.92);
  ctx.fill();
  ctx.strokeStyle = c.stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
  drawGlyph(ctx, c, 'pause', cx, cy, r * 0.45, c.label);
  ctx.restore();
}

export function drawObjectiveBar(ctx, c, rect, text) {
  if (!ctx || !rect || !text) return;
  const { x, y, w, h } = rect;
  ctx.save();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = alpha(c.bgSurface, 0.86);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.85);
  ctx.lineWidth = 1.4;
  ctx.stroke();
  const fs = minFont(h <= 32 ? 11.5 : 13);
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, fs, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = wrapText(ctx, text, w - 16).slice(0, 2);
  const lh = fs + 3;
  lines.forEach((line, i) => {
    ctx.fillText(line, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * lh);
  });
  ctx.restore();
}

export function drawSignPost(ctx, c, x, y, text, opts = {}) {
  if (!ctx || !text) return;
  const size = minFont(opts.size || 12);
  ctx.save();
  ctx.font = font(c, 800, minFont(size), true);
  const lines = wrapText(ctx, text, Math.max(opts.maxW || 170, size * 9));
  const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const lh = size + 3;
  const bw = tw + 18;
  const bh = lines.length * lh + 10;
  // Keep the sign inside the visible play area: skip it when its anchor is off
  // screen, clamp it when only part of the box would show (phone camera pans).
  const SW = opts.W || LAYOUT_W;
  if (SW && (x < -bw * 0.25 || x > SW + bw * 0.25)) {
    ctx.restore();
    return;
  }
  let bx = SW ? Math.max(6, Math.min(Math.max(6, SW - bw - 6), x - bw / 2)) : x - bw / 2;
  x = bx + bw / 2;
  let by = y - bh;
  // opts.avoid: rects already drawn (signs, captions). If this sign covers one,
  // take the smallest move (up, down, left or right of a blocker) that is clear.
  const avoid = opts.avoid || [];
  const hits = (ax, ay) => avoid.filter((r) => ax < r.x + r.w + 4 && ax + bw > r.x - 4 && ay < r.y + r.h + 4 && ay + bh > r.y - 4);
  if (avoid.length && hits(bx, by).length) {
    const cands = [];
    const maxX = SW ? Math.max(6, SW - bw - 6) : Infinity;
    for (const r of avoid) {
      cands.push([bx, r.y - bh - 5], [bx, r.y + r.h + 5], [r.x - bw - 5, by], [r.x + r.w + 5, by]);
    }
    let best = null;
    let bestD = Infinity;
    for (const [cx, cy] of cands) {
      if (cx < 6 || cx > maxX || cy < 50) continue;
      const d = Math.hypot(cx - bx, cy - by);
      if (d < bestD && !hits(cx, cy).length) {
        bestD = d;
        best = [cx, cy];
      }
    }
    if (best) {
      bx = best[0];
      by = best[1];
      x = bx + bw / 2;
    }
  }
  rr(ctx, bx, by + 2, bw, bh, 8);
  ctx.fillStyle = alpha(darken(c.bgSurface, 0.4), 0.7);
  ctx.fill();
  rr(ctx, bx, by, bw, bh, 8);
  ctx.fillStyle = alpha(c.bgSurface, 0.9);
  ctx.fill();
  ctx.strokeStyle = opts.col || c.wood;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => ctx.fillText(line, x, by + 5 + lh / 2 + i * lh));
  ctx.restore();
  return { x: bx, y: by, w: bw, h: bh + 2 };
}

export function drawGlassVessel(ctx, c, cx, yBot, w, h, opts = {}) {
  const x0 = cx - w / 2;
  const y0 = yBot - h;
  ctx.save();
  if (opts.fill) {
    const lv = opts.level ?? 0.68;
    rr(ctx, x0 + 2, yBot - h * lv, w - 4, h * lv - 2, 6);
    ctx.fillStyle = alpha(opts.fill, 0.55);
    ctx.fill();
  }
  rr(ctx, x0, y0, w, h, 8);
  ctx.fillStyle = alpha(c.glass, 0.16);
  ctx.fill();
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export function drawMiniCard(ctx, c, x, y, w, h, card, opts = {}) {
  const col = card.col || c.accent;
  ctx.save();
  // Symbol at the 13 CSS px floor; a small card grows around its centre to hold it.
  const symFs = minFont(Math.max(10, Math.floor(h * 0.42)));
  ctx.font = font(c, 800, symFs, true);
  const needW = ctx.measureText(card.sym || '?').width + 8;
  if (needW > w) { x -= (needW - w) / 2; w = needW; }
  if (symFs + 8 > h) { y -= (symFs + 8 - h) / 2; h = symFs + 8; }
  rr(ctx, x, y + 2, w, h, 6);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  rr(ctx, x, y, w, h, 6);
  ctx.fillStyle = mix(c.raised, col, 0.3);
  ctx.fill();
  ctx.strokeStyle = opts.clash ? c.bad : opts.tested ? c.good : col;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, symFs, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(card.sym || '?', x + w / 2, y + h * 0.5);
  if (opts.tested) {
    drawGlyph(ctx, c, 'tick', x + w - 6, y + 7, 4.5, c.good);
  } else if (opts.clash) {
    drawGlyph(ctx, c, 'cross', x + w - 6, y + 7, 4.5, c.bad);
  }
  ctx.restore();
}
