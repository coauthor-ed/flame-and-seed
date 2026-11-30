/**
 * MissingCardsBgs - code-drawn tone-panel comic backgrounds for The Missing Cards (L01-05-06).
 *
 * Tokens ONLY (StoryKit c.<key> + mix / darken / lighten / alpha) -- ZERO hex literals,
 * ZERO external image fetches, ASCII-only, deterministic PRNG (mulberry32).
 *
 * Exports:
 *   BG_IDS                                  all 6 comic background ids
 *   BG_DIM                                  per-bg { dark, light } veil strength
 *   BG_PICK                                 selected candidate ('A' | 'B'), defaults 'A'
 *   drawComicBg(ctx, c, bgId, W, H, opts)   draws cached offscreen tone panel + dim veil
 *   drawContactSheet(ctx, c, W, H, isLight) draws all 6 pairs (A vs B) side-by-side
 */
import { alpha, darken, lighten, mix, font, rr, ellipse, mulberry32 } from '../shared/StoryKit.js';

const TAU = Math.PI * 2;

export const BG_IDS = [
  'kitch-rain',
  'kitch-bowl',
  'stove-low',
  'loft-nest',
  'loft-lamp',
  'kitch-morn',
];

export const BG_DIM = {
  'kitch-rain': { dark: 0.26, light: 0.18 },
  'kitch-bowl': { dark: 0.24, light: 0.16 },
  'stove-low':  { dark: 0.22, light: 0.16 },
  'loft-nest':  { dark: 0.28, light: 0.18 },
  'loft-lamp':  { dark: 0.24, light: 0.16 },
  'kitch-morn': { dark: 0.20, light: 0.14 },
};

export const BG_PICK = {
  'kitch-rain': 'A',
  'kitch-bowl': 'A',
  'stove-low':  'A',
  'loft-nest':  'B',
  'loft-lamp':  'A',
  'kitch-morn': 'A',
};

const BG_USED_BY = {
  'kitch-rain': 'a1-in',
  'kitch-bowl': 'a1-out',
  'stove-low':  'a2-in, a2-out',
  'loft-nest':  'a3-in',
  'loft-lamp':  'a3-out',
  'kitch-morn': 'fin-out',
};

// The 9 missing slots in the 8x5 periodic table frame (col, row, sym, act).
const MISSING_SLOTS = [
  { col: 0, row: 0, sym: 'H',  n: 1 },
  { col: 5, row: 1, sym: 'O',  n: 2 },
  { col: 0, row: 2, sym: 'Na', n: 3 },
  { col: 0, row: 3, sym: 'K',  n: 4 },
  { col: 1, row: 3, sym: 'Ca', n: 5 },
  { col: 7, row: 2, sym: 'Cu', n: 6 },
  { col: 5, row: 4, sym: 'Te', n: 7 },
  { col: 6, row: 4, sym: 'I',  n: 8 },
  { col: 2, row: 3, sym: 'Ga', n: 9 },
];

// -- Palette derivation (tokens only, dark + light aware) --------------------------------

function luma(col) {
  const m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(mix(col, col, 0));
  if (!m) return 0.2;
  return (0.2126 * +m[1] + 0.7152 * +m[2] + 0.0722 * +m[3]) / 255;
}

export function detectLight(c) {
  return luma(c.bgDeep) > 0.5;
}

function makePal(c, isLight) {
  const ink = isLight ? c.label : c.bgDeep;
  const paper = isLight ? c.bgDeep : c.label;
  const wallDark = isLight ? mix(c.bgSurface, c.stroke, 0.26) : mix(c.bgDeep, c.bgSurface, 0.72);
  const wallWarm = isLight ? mix(c.bgSurface, c.wood, 0.22) : mix(c.bgSurface, c.wood, 0.14);
  const wood = isLight ? darken(mix(c.wood, c.waste, 0.38), 0.22) : darken(mix(c.wood, c.waste, 0.35), 0.42);
  const woodHi = lighten(wood, 0.22);
  const woodLo = darken(wood, 0.32);
  const stone = isLight ? mix(c.raised, c.stroke, 0.22) : mix(c.bgDeep, c.raised, 0.8);
  const metal = isLight ? mix(c.stroke, c.glass, 0.35) : mix(c.raised, c.glass, 0.32);
  const skyNight = isLight ? darken(mix(c.s1, c.stroke, 0.55), 0.38) : darken(mix(c.bgDeep, c.s1, 0.34), 0.15);
  const skyMorn = isLight ? lighten(mix(c.s1, c.warning, 0.25), 0.35) : mix(c.s1, c.warning, 0.32);
  const line = alpha(ink, isLight ? 0.55 : 0.78);
  return { ink, paper, wallDark, wallWarm, wood, woodHi, woodLo, stone, metal, skyNight, skyMorn, line };
}

// -- Shared architectural & prop helpers -------------------------------------------------

function drawDiamondTile(ctx, c, P, x, y, w, h, step = 36, k = 0.09) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = alpha(c.wood, k);
  for (let row = 0; row * step < h + step; row++) {
    for (let col = -1; col * step < w + step; col++) {
      const cx = x + col * step + (row % 2) * (step * 0.5);
      const cy = y + row * step;
      const r = step * 0.16;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy);
      ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawWindow(ctx, c, P, x, y, w, h, opts = {}) {
  const { morning = false, arched = false, rain = true, seed = 11 } = opts;
  ctx.save();
  const path = () => {
    ctx.beginPath();
    if (arched) {
      const r = w * 0.5;
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + r);
      ctx.arc(x + r, y + r, r, Math.PI, 0);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
    } else {
      rr(ctx, x, y, w, h, 8);
    }
  };
  path();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (morning) {
    g.addColorStop(0, lighten(c.s1, 0.35));
    g.addColorStop(0.65, mix(c.warning, P.paper, 0.52));
    g.addColorStop(1, mix(c.s2, P.paper, 0.4));
  } else {
    g.addColorStop(0, darken(P.skyNight, 0.25));
    g.addColorStop(0.7, P.skyNight);
    g.addColorStop(1, mix(P.skyNight, c.s5, 0.25));
  }
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  path();
  ctx.clip();
  // Distant palm fronds & horizon roof silhouette
  ctx.fillStyle = morning ? alpha(c.mold, 0.28) : alpha(P.ink, 0.45);
  ctx.beginPath();
  ctx.moveTo(x - 10, y + h);
  ctx.quadraticCurveTo(x + w * 0.35, y + h * 0.72, x + w * 0.65, y + h * 0.84);
  ctx.lineTo(x + w + 10, y + h * 0.76);
  ctx.lineTo(x + w + 10, y + h);
  ctx.closePath();
  ctx.fill();
  // Palm crown silhouette
  const px = x + w * 0.72, py = y + h * 0.58;
  ctx.strokeStyle = morning ? alpha(darken(c.mold, 0.2), 0.45) : alpha(P.ink, 0.55);
  ctx.lineWidth = Math.max(2, w * 0.025);
  ctx.beginPath(); ctx.moveTo(px + w * 0.08, y + h); ctx.quadraticCurveTo(px + w * 0.03, py + h * 0.2, px, py); ctx.stroke();
  for (let a = -2.4; a <= 0.6; a += 0.62) {
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + Math.cos(a) * w * 0.16, py + Math.sin(a) * h * 0.08, px + Math.cos(a) * w * 0.28, py + Math.sin(a) * h * 0.16 + h * 0.07);
    ctx.stroke();
  }
  // Rain streaks (strictly omitted when morning === true)
  if (rain && !morning) {
    const rnd = mulberry32(seed);
    ctx.strokeStyle = alpha(c.glass, 0.45);
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 34; i++) {
      const rx = x + rnd() * (w + 30) - 10;
      const ry = y + rnd() * h;
      const rl = 14 + rnd() * 24;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - rl * 0.28, ry + rl); ctx.stroke();
    }
  } else if (morning) {
    // Soft bright sun disc in clear morning sky
    ctx.beginPath(); ctx.arc(x + w * 0.28, y + h * 0.28, w * 0.14, 0, TAU);
    ctx.fillStyle = alpha(lighten(c.warning, 0.45), 0.75); ctx.fill();
  }
  ctx.restore();
  // Window mullions & grill bars
  ctx.strokeStyle = P.woodLo;
  ctx.lineWidth = Math.max(3, w * 0.03);
  path(); ctx.stroke();
  ctx.lineWidth = Math.max(2, w * 0.016);
  ctx.beginPath();
  ctx.moveTo(x + w * 0.5, y); ctx.lineTo(x + w * 0.5, y + h);
  ctx.moveTo(x, y + h * 0.52); ctx.lineTo(x + w, y + h * 0.52);
  ctx.stroke();
  if (!arched) {
    ctx.strokeStyle = alpha(P.ink, 0.45);
    ctx.lineWidth = 1.8;
    for (let i = 1; i <= 3; i++) {
      const gx = x + (w * i) / 4;
      ctx.beginPath(); ctx.moveTo(gx, y + 4); ctx.lineTo(gx, y + h - 4); ctx.stroke();
    }
  }
  // Wooden sill
  rr(ctx, x - 8, y + h - 4, w + 16, 12, 4);
  ctx.fillStyle = P.wood; ctx.fill();
  ctx.strokeStyle = P.line; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

/**
 * Wall periodic table frame (8x5 grid).
 * stampedCount: 0 (all 9 missing), 2 (H, O stamped), 6 (H..Cu), or 9 (all 9 stamped).
 */
function drawWallTableFrame(ctx, c, P, x, y, w, h, stampedCount = 0) {
  ctx.save();
  // Soft shadow
  rr(ctx, x + 3, y + 5, w, h, 8);
  ctx.fillStyle = alpha(P.ink, 0.28); ctx.fill();
  // Wooden frame
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = P.wood; ctx.fill();
  ctx.strokeStyle = P.line; ctx.lineWidth = 2; ctx.stroke();
  const pad = Math.max(5, w * 0.045);
  rr(ctx, x + pad, y + pad, w - pad * 2, h - pad * 2, 4);
  ctx.fillStyle = mix(c.bgSurface, P.ink, 0.12); ctx.fill();
  const cols = 8, rows = 5;
  const gx = x + pad + 4, gy = y + pad + 4;
  const cw = (w - pad * 2 - 8) / cols, ch = (h - pad * 2 - 8) / rows;
  const famCols = [c.s1, c.s2, c.s3, c.s4, c.s5, c.s6, c.s7, c.s8];
  const missMap = new Map(MISSING_SLOTS.map((s) => [s.col + ',' + s.row, s]));

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      // Top row only has col 0 (H) and col 7 (He-slot empty in Mendeleev 8-col)
      if (r === 0 && col > 0) continue;
      const cx = gx + col * cw + 1.5, cy = gy + r * ch + 1.5;
      const sw = cw - 3, sh = ch - 3;
      const m = missMap.get(col + ',' + r);
      if (col === 3 && r === 3) {
        // Non-target eka-silicon dim empty socket (not a 10th dashed gap)
        rr(ctx, cx, cy, sw, sh, 2);
        ctx.fillStyle = alpha(c.stroke, 0.2); ctx.fill();
      } else if (m) {
        if (m.n <= stampedCount) {
          // Stamped card glowing green/good
          rr(ctx, cx, cy, sw, sh, 2.5);
          ctx.fillStyle = mix(c.good, famCols[col], 0.35); ctx.fill();
          ctx.strokeStyle = c.good; ctx.lineWidth = 1.6; ctx.stroke();
          if (sw >= 13) {
            ctx.fillStyle = P.ink;
            ctx.font = font(c, 800, Math.min(10, sh * 0.62), true);
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(m.sym, cx + sw * 0.5, cy + sh * 0.52);
          }
        } else {
          // Dashed empty gap socket
          ctx.save();
          ctx.setLineDash([3, 2]);
          rr(ctx, cx, cy, sw, sh, 2);
          ctx.fillStyle = alpha(c.accent, 0.12); ctx.fill();
          ctx.strokeStyle = c.accent; ctx.lineWidth = 1.3; ctx.stroke();
          ctx.restore();
        }
      } else {
        // Regular existing card in Ajji's deck
        rr(ctx, cx, cy, sw, sh, 2);
        ctx.fillStyle = alpha(famCols[col], 0.45); ctx.fill();
      }
    }
  }
  // Tiny status header strip at top of frame
  const badgeW = w * 0.42, badgeH = Math.max(12, h * 0.14);
  rr(ctx, x + w - badgeW - pad, y - badgeH * 0.45, badgeW, badgeH, badgeH * 0.5);
  ctx.fillStyle = stampedCount >= 9 ? c.good : stampedCount > 0 ? c.warning : c.accent;
  ctx.fill();
  ctx.fillStyle = P.ink;
  ctx.font = font(c, 800, Math.max(8, badgeH * 0.68), true);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(stampedCount + '/9', x + w - badgeW * 0.5 - pad, y - badgeH * 0.45 + badgeH * 0.52);
  ctx.restore();
}

function drawFourColourScraps(ctx, c, P, x, y, s = 1, vertical = false) {
  const cols = [c.warning, c.s5, c.s8, c.s3]; // yellow (Na), lilac (K), brick red (Ca), blue-green (Cu)
  ctx.save();
  cols.forEach((col, i) => {
    const sx = vertical ? x + (i % 2) * 34 * s : x + i * 32 * s;
    const sy = vertical ? y + Math.floor(i / 2) * 42 * s : y + (i % 2) * 6 * s;
    const rot = (i - 1.5) * 0.08;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rot);
    // Jagged chewed paper card corner
    ctx.beginPath();
    ctx.moveTo(-12 * s, -16 * s);
    ctx.lineTo(12 * s, -15 * s);
    ctx.lineTo(13 * s, 9 * s);
    ctx.lineTo(5 * s, 14 * s);
    ctx.lineTo(0, 10 * s);
    ctx.lineTo(-6 * s, 16 * s);
    ctx.lineTo(-13 * s, 11 * s);
    ctx.closePath();
    ctx.fillStyle = mix(P.paper, c.wood, 0.22); ctx.fill();
    ctx.strokeStyle = P.line; ctx.lineWidth = 1.6; ctx.stroke();
    // Vivid colour stripe across scrap
    ctx.fillStyle = col;
    ctx.fillRect(-10 * s, -4 * s, 20 * s, 8 * s);
    // Pin head
    ctx.beginPath(); ctx.arc(0, -11 * s, 2.5 * s, 0, TAU);
    ctx.fillStyle = c.s6; ctx.fill();
    ctx.restore();
  });
  ctx.restore();
}

function drawGasStove(ctx, c, P, cx, baseY, w, lit = true) {
  const h = w * 0.28;
  ctx.save();
  // Steel stove body
  rr(ctx, cx - w * 0.5, baseY - h, w, h, 8);
  ctx.fillStyle = P.metal; ctx.fill();
  ctx.strokeStyle = P.line; ctx.lineWidth = 2; ctx.stroke();
  // Front highlight + knob
  ctx.fillStyle = alpha(P.paper, 0.16);
  ctx.fillRect(cx - w * 0.45, baseY - h + 4, w * 0.9, 4);
  ctx.beginPath(); ctx.arc(cx + w * 0.28, baseY - h * 0.45, h * 0.22, 0, TAU);
  ctx.fillStyle = darken(P.metal, 0.35); ctx.fill();
  ctx.strokeStyle = P.line; ctx.lineWidth = 1.5; ctx.stroke();
  // Burner stand / grate
  rr(ctx, cx - w * 0.32, baseY - h - 10, w * 0.64, 10, 3);
  ctx.fillStyle = darken(P.metal, 0.45); ctx.fill();
  // Blue gas flame ring ONLY when lit === true (strictly OFF in kitch-morn)
  if (lit) {
    const gr = ctx.createRadialGradient(cx, baseY - h - 18, 4, cx, baseY - h - 18, w * 0.58);
    gr.addColorStop(0, alpha(c.accent, 0.45));
    gr.addColorStop(0.5, alpha(c.s1, 0.16));
    gr.addColorStop(1, alpha(c.s1, 0));
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(cx, baseY - h - 18, w * 0.58, 0, TAU); ctx.fill();
    for (let i = -4; i <= 4; i++) {
      const fx = cx + i * (w * 0.058);
      const fh = 16 + (4 - Math.abs(i)) * 2.5;
      ctx.beginPath();
      ctx.moveTo(fx - 4, baseY - h - 9);
      ctx.quadraticCurveTo(fx, baseY - h - 9 - fh, fx + 4, baseY - h - 9);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? c.accent : c.s1;
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawElectrolysisBowl(ctx, c, P, cx, baseY, s = 1) {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(s, s);
  // Glass bowl water fill
  ctx.beginPath();
  ctx.moveTo(-88, -46);
  ctx.quadraticCurveTo(-84, 0, -48, 0);
  ctx.lineTo(48, 0);
  ctx.quadraticCurveTo(84, 0, 88, -46);
  ctx.closePath();
  ctx.fillStyle = alpha(c.water, 0.44); ctx.fill();
  // Two inverted test tubes with clear 2:1 gas columns!
  // Left tube (H2): 2 parts gas at top (tall bright gas column)
  const drawTube = (tx, gasFrac, col) => {
    const tw = 28, th = 104, topY = -126;
    rr(ctx, tx - tw * 0.5, topY, tw, th, 12);
    ctx.fillStyle = alpha(c.glass, 0.28); ctx.fill();
    // Water column in lower part
    const waterH = th * (1 - gasFrac);
    ctx.fillStyle = alpha(c.water, 0.55);
    ctx.fillRect(tx - tw * 0.42, topY + th - waterH, tw * 0.84, waterH);
    // Gas space highlight in upper part
    rr(ctx, tx - tw * 0.42, topY + 3, tw * 0.84, th * gasFrac - 4, 9);
    ctx.fillStyle = alpha(col, 0.32); ctx.fill();
    // Glass outline
    rr(ctx, tx - tw * 0.5, topY, tw, th, 12);
    ctx.strokeStyle = c.glass; ctx.lineWidth = 2.5; ctx.stroke();
    // Rising bubbles
    ctx.fillStyle = alpha(P.paper, 0.72);
    for (let b = 0; b < 4; b++) {
      ctx.beginPath(); ctx.arc(tx + (b % 2 ? 4 : -4), -24 - b * 14, 2.6, 0, TAU); ctx.fill();
    }
  };
  drawTube(-32, 0.66, c.s1); // 2 parts Hydrogen
  drawTube(32, 0.33, c.s6);  // 1 part Oxygen
  // Two graphite pencils angled into bowl
  const drawPencil = (x0, y0, x1, y1) => {
    ctx.strokeStyle = c.warning; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = c.waste; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + (x1 - x0) * 0.14, y1 + (y1 - y0) * 0.14); ctx.stroke();
  };
  drawPencil(-66, -78, -32, -16);
  drawPencil(66, -78, 32, -16);
  // Bowl outer rim
  ctx.beginPath();
  ctx.moveTo(-92, -62);
  ctx.quadraticCurveTo(-88, 2, -48, 2);
  ctx.lineTo(48, 2);
  ctx.quadraticCurveTo(88, 2, 92, -62);
  ctx.strokeStyle = c.glass; ctx.lineWidth = 3.5; ctx.stroke();
  // Torch battery beside bowl
  rr(ctx, 102, -44, 28, 44, 4);
  ctx.fillStyle = c.s2; ctx.fill();
  ctx.strokeStyle = P.line; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = c.s6; ctx.fillRect(102, -44, 28, 12);
  // Wires to pencils
  ctx.strokeStyle = c.s6; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(116, -44); ctx.quadraticCurveTo(96, -92, 66, -78); ctx.stroke();
  ctx.restore();
}

function drawMouse(ctx, c, P, x, y, s = 1, dir = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * dir, s);
  // Curled tail
  ctx.strokeStyle = c.s4; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-16, 4); ctx.bezierCurveTo(-30, 8, -32, -8, -42, -4); ctx.stroke();
  // Body
  ellipse(ctx, 0, 0, 17, 11, 0);
  ctx.fillStyle = c.waste; ctx.fill();
  ctx.strokeStyle = P.line; ctx.lineWidth = 1.6; ctx.stroke();
  // Ear
  ctx.beginPath(); ctx.arc(8, -10, 6.5, 0, TAU);
  ctx.fillStyle = c.waste; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(8, -10, 3.8, 0, TAU);
  ctx.fillStyle = c.s4; ctx.fill();
  // Eye + nose
  ctx.beginPath(); ctx.arc(12, -3, 2, 0, TAU);
  ctx.fillStyle = P.ink; ctx.fill();
  ctx.beginPath(); ctx.arc(17, 0, 2.2, 0, TAU);
  ctx.fillStyle = c.s4; ctx.fill();
  ctx.restore();
}

function drawNewspaperBox(ctx, c, P, x, y, w, h, withMouse = true) {
  ctx.save();
  // Back wall of box
  rr(ctx, x, y - h * 0.25, w, h * 0.45, 4);
  ctx.fillStyle = darken(c.wood, 0.25); ctx.fill();
  ctx.strokeStyle = P.line; ctx.lineWidth = 1.8; ctx.stroke();
  // Folded newspaper strips inside
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.translate(x + w * (0.18 + i * 0.16), y - h * 0.08);
    ctx.rotate((i - 2) * 0.16);
    rr(ctx, -10, -14, 20, 22, 2);
    ctx.fillStyle = mix(P.paper, c.wood, 0.18); ctx.fill();
    ctx.strokeStyle = alpha(P.ink, 0.35); ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = alpha(P.ink, 0.35);
    ctx.fillRect(-7, -9, 14, 2);
    ctx.fillRect(-7, -4, 10, 2);
    ctx.restore();
  }
  if (withMouse) drawMouse(ctx, c, P, x + w * 0.56, y - h * 0.12, 0.85, -1);
  // Front cardboard panel
  rr(ctx, x - 2, y, w + 4, h, 5);
  ctx.fillStyle = mix(c.wood, c.broth, 0.3); ctx.fill();
  ctx.strokeStyle = P.line; ctx.lineWidth = 2; ctx.stroke();
  // Open side flaps
  ctx.beginPath();
  ctx.moveTo(x - 2, y); ctx.lineTo(x - 14, y + h * 0.25); ctx.lineTo(x - 2, y + h * 0.32);
  ctx.fillStyle = darken(c.wood, 0.15); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawLabBoxAndGallium(ctx, c, P, bx, by, wx, wy, s = 1) {
  ctx.save();
  // Open brass-clasp lab box
  const bw = 96 * s, bh = 54 * s;
  // Open lid tilted up
  ctx.beginPath();
  ctx.moveTo(bx - bw * 0.5, by - bh);
  ctx.lineTo(bx - bw * 0.42, by - bh * 1.85);
  ctx.lineTo(bx + bw * 0.42, by - bh * 1.85);
  ctx.lineTo(bx + bw * 0.5, by - bh);
  ctx.closePath();
  ctx.fillStyle = P.woodLo; ctx.fill();
  ctx.strokeStyle = P.line; ctx.lineWidth = 2; ctx.stroke();
  // Velvet/tray interior
  rr(ctx, bx - bw * 0.44, by - bh, bw * 0.88, bh * 0.34, 4);
  ctx.fillStyle = mix(c.s5, P.ink, 0.35); ctx.fill();
  // Box base
  rr(ctx, bx - bw * 0.5, by - bh * 0.72, bw, bh * 0.72, 5);
  ctx.fillStyle = P.wood; ctx.fill();
  ctx.strokeStyle = P.line; ctx.lineWidth = 2; ctx.stroke();
  // Brass clasp
  rr(ctx, bx - 9 * s, by - bh * 0.76, 18 * s, 14 * s, 3);
  ctx.fillStyle = c.warning; ctx.fill(); ctx.stroke();

  // Watch glass dish + shiny MOLTEN silver gallium droplet (never an intact solid bar)
  ellipse(ctx, wx, wy, 48 * s, 14 * s);
  ctx.fillStyle = alpha(c.glass, 0.32); ctx.fill();
  ctx.strokeStyle = c.glass; ctx.lineWidth = 2.2; ctx.stroke();
  // Shimmering molten puddle
  ctx.beginPath();
  ctx.moveTo(wx - 28 * s, wy + 2 * s);
  ctx.bezierCurveTo(wx - 26 * s, wy - 12 * s, wx - 4 * s, wy - 14 * s, wx + 6 * s, wy - 8 * s);
  ctx.bezierCurveTo(wx + 24 * s, wy - 10 * s, wx + 32 * s, wy + 2 * s, wx + 22 * s, wy + 7 * s);
  ctx.bezierCurveTo(wx + 4 * s, wy + 11 * s, wx - 22 * s, wy + 10 * s, wx - 28 * s, wy + 2 * s);
  ctx.closePath();
  ctx.fillStyle = lighten(mix(c.glass, c.stroke, 0.35), 0.35); ctx.fill();
  ctx.strokeStyle = c.accent; ctx.lineWidth = 1.8; ctx.stroke();
  // Liquid specular glint
  ellipse(ctx, wx - 9 * s, wy - 4 * s, 10 * s, 3.2 * s, -0.2);
  ctx.fillStyle = alpha(P.paper, 0.85); ctx.fill();
  ctx.restore();
}

function drawCardTin(ctx, c, P, x, y, overturned = false) {
  ctx.save();
  ctx.translate(x, y);
  if (overturned) ctx.rotate(-0.55);
  rr(ctx, -28, -22, 56, 32, 5);
  ctx.fillStyle = P.metal; ctx.fill();
  ctx.strokeStyle = P.line; ctx.lineWidth = 2; ctx.stroke();
  // Open hinged lid
  ctx.beginPath();
  ctx.moveTo(-28, -22); ctx.lineTo(-42, -46); ctx.lineTo(14, -46); ctx.lineTo(28, -22);
  ctx.closePath();
  ctx.fillStyle = lighten(P.metal, 0.16); ctx.fill(); ctx.stroke();
  // Remaining deck edge inside
  ctx.fillStyle = mix(P.paper, c.wood, 0.2);
  ctx.fillRect(-20, -18, 40, 10);
  ctx.restore();
}

function drawChewedCorners(ctx, c, P, pts) {
  ctx.save();
  pts.forEach(([x, y, rot], i) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(-9, -7); ctx.lineTo(9, -6); ctx.lineTo(7, 6);
    ctx.lineTo(2, 3); ctx.lineTo(-3, 8); ctx.lineTo(-9, 4);
    ctx.closePath();
    ctx.fillStyle = mix(P.paper, c.wood, 0.25); ctx.fill();
    ctx.strokeStyle = P.line; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = i % 2 ? c.s1 : c.s8;
    ctx.fillRect(-5, -3, 8, 3);
    ctx.restore();
  });
  ctx.restore();
}

function drawLampCone(ctx, c, lx, ly, w, h, k = 0.24) {
  const g = ctx.createRadialGradient(lx, ly, 8, lx, ly + h * 0.4, h);
  g.addColorStop(0, alpha(c.warning, k));
  g.addColorStop(0.55, alpha(c.warning, k * 0.35));
  g.addColorStop(1, alpha(c.warning, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(lx - 18, ly);
  ctx.lineTo(lx + 18, ly);
  ctx.lineTo(lx + w * 0.5, ly + h);
  ctx.lineTo(lx - w * 0.5, ly + h);
  ctx.closePath();
  ctx.fill();
}

// -- The 6 scenes x 2 candidates (A and B) -----------------------------------------------

function paintKitchRain(ctx, c, P, W, H, variant) {
  // Base wall
  ctx.fillStyle = P.wallDark;
  ctx.fillRect(0, 0, W, H);
  drawDiamondTile(ctx, c, P, 0, 0, W, H * 0.78, 34, 0.08);
  // Floor
  ctx.fillStyle = P.stone;
  ctx.fillRect(0, H * 0.78, W, H * 0.22);
  ctx.fillStyle = P.line;
  ctx.fillRect(0, H * 0.78, W, 2.5);

  if (variant === 'A') {
    // A: Barred kitchen window right, wooden loft stairs left-centre, open metal tin on stair step, empty 9-gap frame centre-left
    drawWindow(ctx, c, P, W * 0.66, H * 0.12, W * 0.26, H * 0.44, { rain: true, seed: 101 });
    // Loft stairs descending left-to-middle
    for (let s = 0; s < 5; s++) {
      const sx = W * (0.04 + s * 0.065), sy = H * (0.34 + s * 0.09);
      rr(ctx, sx, sy, W * 0.13, H * 0.06, 4);
      ctx.fillStyle = s % 2 ? P.wood : P.woodHi; ctx.fill();
      ctx.strokeStyle = P.line; ctx.lineWidth = 2; ctx.stroke();
    }
    drawWallTableFrame(ctx, c, P, W * 0.32, H * 0.14, W * 0.25, H * 0.30, 0);
    drawCardTin(ctx, c, P, W * 0.21, H * 0.54, false);
    drawChewedCorners(ctx, c, P, [
      [W * 0.28, H * 0.62, 0.3], [W * 0.34, H * 0.69, -0.4],
      [W * 0.42, H * 0.75, 0.5], [W * 0.50, H * 0.80, -0.2], [W * 0.57, H * 0.82, 0.7],
    ]);
    drawLampCone(ctx, c, W * 0.45, H * 0.04, W * 0.6, H * 0.75, 0.16);
  } else {
    // B: Wide loft-to-kitchen corner, tall arched monsoon rain pane right, overturned tin with mouse tail behind jar, frame upper-left
    drawWindow(ctx, c, P, W * 0.70, H * 0.08, W * 0.24, H * 0.52, { arched: true, rain: true, seed: 202 });
    // Kitchen counter & upper shelf
    rr(ctx, 0, H * 0.64, W * 0.66, H * 0.14, 4);
    ctx.fillStyle = P.woodLo; ctx.fill();
    ctx.strokeStyle = P.line; ctx.lineWidth = 2; ctx.stroke();
    rr(ctx, W * 0.36, H * 0.38, W * 0.28, 12, 5);
    ctx.fillStyle = P.wood; ctx.fill();
    // Spice jars + disappearing mouse tail behind right jar
    for (let j = 0; j < 3; j++) {
      const jx = W * (0.40 + j * 0.075), jy = H * 0.38;
      rr(ctx, jx, jy - 34, 24, 34, 5);
      ctx.fillStyle = j === 1 ? c.s8 : c.s2; ctx.fill();
      ctx.strokeStyle = P.line; ctx.lineWidth = 1.6; ctx.stroke();
    }
    // Counter jar with mouse tail disappearing behind it
    ctx.strokeStyle = c.s4; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(W * 0.53, H * 0.63); ctx.bezierCurveTo(W * 0.56, H * 0.59, W * 0.58, H * 0.66, W * 0.61, H * 0.61); ctx.stroke();
    rr(ctx, W * 0.48, H * 0.53, 36, 46, 7);
    ctx.fillStyle = c.s7; ctx.fill(); ctx.strokeStyle = P.line; ctx.lineWidth = 2; ctx.stroke();
    drawWallTableFrame(ctx, c, P, W * 0.06, H * 0.12, W * 0.25, H * 0.30, 0);
    drawCardTin(ctx, c, P, W * 0.33, H * 0.63, true);
    drawChewedCorners(ctx, c, P, [
      [W * 0.39, H * 0.63, -0.3], [W * 0.44, H * 0.65, 0.6],
      [W * 0.28, H * 0.79, 0.2], [W * 0.40, H * 0.83, -0.5],
    ]);
  }
}

function paintKitchBowl(ctx, c, P, W, H, variant) {
  ctx.fillStyle = P.wallWarm;
  ctx.fillRect(0, 0, W, H);
  drawDiamondTile(ctx, c, P, 0, 0, W, H * 0.68, 32, 0.09);
  // Counter slab
  ctx.fillStyle = P.stone;
  ctx.fillRect(0, H * 0.68, W, H * 0.32);
  ctx.fillStyle = P.woodHi;
  ctx.fillRect(0, H * 0.68, W, 8);
  ctx.fillStyle = P.line;
  ctx.fillRect(0, H * 0.68, W, 2);

  if (variant === 'A') {
    // A: Close tone-panel of glass bowl + 2:1 tubes centre-left, wall frame upper-right with 2 stamped (H, O)
    drawWindow(ctx, c, P, W * 0.05, H * 0.10, W * 0.20, H * 0.36, { rain: true, seed: 303 });
    drawWallTableFrame(ctx, c, P, W * 0.62, H * 0.12, W * 0.30, H * 0.34, 2);
    // Baking soda jar on small shelf
    rr(ctx, W * 0.30, H * 0.40, W * 0.22, 10, 4);
    ctx.fillStyle = P.wood; ctx.fill();
    rr(ctx, W * 0.35, H * 0.31, 34, 38, 5);
    ctx.fillStyle = c.raised; ctx.fill(); ctx.strokeStyle = P.line; ctx.lineWidth = 1.8; ctx.stroke();
    drawElectrolysisBowl(ctx, c, P, W * 0.44, H * 0.74, Math.min(W, H) / 460);
    drawLampCone(ctx, c, W * 0.44, H * 0.02, W * 0.52, H * 0.78, 0.18);
  } else {
    // B: Angled bench silhouette, glowing bowl left, wall frame right with 2 stamped (H, O), calm dusk wall
    drawWallTableFrame(ctx, c, P, W * 0.58, H * 0.16, W * 0.33, H * 0.36, 2);
    // Quiet saucepan & brass sieve silhouette mid-counter
    rr(ctx, W * 0.46, H * 0.62, 54, 26, 4);
    ctx.fillStyle = alpha(P.metal, 0.75); ctx.fill(); ctx.strokeStyle = P.line; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.beginPath(); ctx.arc(W * 0.55, H * 0.66, 18, 0, Math.PI);
    ctx.fillStyle = alpha(c.warning, 0.55); ctx.fill(); ctx.stroke();
    // Soft glow behind electrolysis bowl
    const g = ctx.createRadialGradient(W * 0.26, H * 0.62, 8, W * 0.26, H * 0.62, W * 0.22);
    g.addColorStop(0, alpha(c.water, 0.32)); g.addColorStop(1, alpha(c.water, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(W * 0.26, H * 0.62, W * 0.22, 0, TAU); ctx.fill();
    drawElectrolysisBowl(ctx, c, P, W * 0.26, H * 0.74, Math.min(W, H) / 480);
  }
}

function paintStoveLow(ctx, c, P, W, H, variant) {
  // Low-lit dusk kitchen so blue burner ring & 4 colour scraps shine vividly
  ctx.fillStyle = darken(P.wallDark, 0.12);
  ctx.fillRect(0, 0, W, H);
  drawDiamondTile(ctx, c, P, 0, H * 0.20, W, H * 0.48, 30, 0.06);
  // Counter
  ctx.fillStyle = darken(P.stone, 0.14);
  ctx.fillRect(0, H * 0.68, W, H * 0.32);
  ctx.fillStyle = P.line; ctx.fillRect(0, H * 0.68, W, 2.5);

  if (variant === 'A') {
    // A: Blue stove centred, 4 sample jars on upper shelf, cobalt-blue bangle on wall nail, 4 colour scraps pinned right
    rr(ctx, W * 0.12, H * 0.26, W * 0.46, 12, 5);
    ctx.fillStyle = P.wood; ctx.fill();
    const jarCols = [P.paper, c.s5, lighten(c.broth, 0.3), c.s8];
    jarCols.forEach((jc, idx) => {
      const jx = W * (0.16 + idx * 0.10), jy = H * 0.26;
      rr(ctx, jx, jy - 34, 28, 34, 5);
      ctx.fillStyle = jc; ctx.fill(); ctx.strokeStyle = P.line; ctx.lineWidth = 1.6; ctx.stroke();
    });
    // Cobalt-blue glass bangle on wall nail
    ctx.beginPath(); ctx.arc(W * 0.24, H * 0.46, 20, 0, TAU);
    ctx.strokeStyle = c.s1; ctx.lineWidth = 7; ctx.stroke();
    ctx.strokeStyle = c.accent; ctx.lineWidth = 2; ctx.stroke();
    // Lit blue stove
    drawGasStove(ctx, c, P, W * 0.48, H * 0.72, W * 0.28, true);
    // 4 chewed colour-stripe scraps pinned right of stove
    drawFourColourScraps(ctx, c, P, W * 0.76, H * 0.34, Math.min(W, H) / 460, true);
  } else {
    // B: Wide dusk counter, blue flame ring left-centre, 4 scraps pinned across backsplash, faint rainbow sheen, calm middle
    // Subtle spectral backsplash glow
    const sp = ctx.createLinearGradient(W * 0.36, H * 0.34, W * 0.86, H * 0.34);
    sp.addColorStop(0, alpha(c.warning, 0.12));
    sp.addColorStop(0.35, alpha(c.s5, 0.14));
    sp.addColorStop(0.7, alpha(c.s8, 0.12));
    sp.addColorStop(1, alpha(c.s3, 0.14));
    ctx.fillStyle = sp;
    ctx.fillRect(W * 0.36, H * 0.24, W * 0.54, H * 0.22);
    // Lit blue stove left-centre
    drawGasStove(ctx, c, P, W * 0.28, H * 0.72, W * 0.26, true);
    // 4 colour-stripe scraps in a horizontal row on backsplash
    drawFourColourScraps(ctx, c, P, W * 0.54, H * 0.35, Math.min(W, H) / 440, false);
    // Vinegar dish + blue glass bangle on right counter
    rr(ctx, W * 0.74, H * 0.62, 42, 20, 6);
    ctx.fillStyle = alpha(c.glass, 0.5); ctx.fill(); ctx.strokeStyle = c.glass; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.beginPath(); ctx.arc(W * 0.84, H * 0.65, 16, 0, TAU);
    ctx.strokeStyle = c.s1; ctx.lineWidth = 6; ctx.stroke();
  }
}

function paintLoftNest(ctx, c, P, W, H, variant) {
  ctx.fillStyle = darken(P.wallWarm, 0.12);
  ctx.fillRect(0, 0, W, H);
  // Wooden floorboards
  ctx.fillStyle = P.woodLo;
  ctx.fillRect(0, H * 0.74, W, H * 0.26);
  ctx.strokeStyle = alpha(P.ink, 0.35); ctx.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    const fy = H * (0.74 + i * 0.065);
    ctx.beginPath(); ctx.moveTo(0, fy); ctx.lineTo(W, fy); ctx.stroke();
  }

  const drawNestAndCards = (nx, ny, cx, cy) => {
    // Shredded-paper mouse nest
    ellipse(ctx, nx, ny, 70, 26);
    ctx.fillStyle = mix(c.wood, c.broth, 0.35); ctx.fill();
    ctx.strokeStyle = P.line; ctx.lineWidth = 2; ctx.stroke();
    for (let i = -4; i <= 4; i++) {
      ctx.save();
      ctx.translate(nx + i * 11, ny - 6 + Math.abs(i) * 2);
      ctx.rotate(i * 0.22);
      ctx.fillStyle = mix(P.paper, c.wood, 0.2);
      ctx.fillRect(-7, -11, 14, 16);
      ctx.restore();
    }
    drawMouse(ctx, c, P, nx + 6, ny - 16, 1.0, -1);
    // Scattered Te, I, and blank '?' cards
    const cards = [
      { dx: -44, dy: 8, rot: -0.18, sym: 'Te', col: c.s6 },
      { dx: 12,  dy: 14, rot: 0.14,  sym: 'I',  col: c.s7 },
      { dx: 64,  dy: 6, rot: -0.08, sym: '?',  col: c.accent },
    ];
    cards.forEach((cd) => {
      ctx.save();
      ctx.translate(cx + cd.dx, cy + cd.dy);
      ctx.rotate(cd.rot);
      rr(ctx, -18, -22, 36, 44, 4);
      ctx.fillStyle = mix(P.paper, cd.col, 0.22); ctx.fill();
      ctx.strokeStyle = cd.col; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = P.ink;
      ctx.font = font(c, 800, 15, true);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(cd.sym, 0, 1);
      ctx.restore();
    });
  };

  if (variant === 'A') {
    // A: Steep triangular rafters, hanging brass lamp cone over mouse nest lower-right, Te & I cards on planks
    ctx.strokeStyle = P.wood; ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.34); ctx.lineTo(W * 0.5, H * 0.02); ctx.lineTo(W, H * 0.34);
    ctx.moveTo(W * 0.14, H * 0.24); ctx.lineTo(W * 0.86, H * 0.24);
    ctx.stroke();
    drawWindow(ctx, c, P, W * 0.08, H * 0.26, W * 0.16, H * 0.24, { rain: true, seed: 404 });
    drawLampCone(ctx, c, W * 0.64, H * 0.22, W * 0.52, H * 0.64, 0.26);
    // Hanging brass lamp shade
    ctx.beginPath(); ctx.moveTo(W * 0.64, 0); ctx.lineTo(W * 0.64, H * 0.20);
    ctx.strokeStyle = P.line; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(W * 0.64, H * 0.22, 22, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = c.warning; ctx.fill(); ctx.stroke();
    drawNestAndCards(W * 0.74, H * 0.74, W * 0.45, H * 0.78);
  } else {
    // B: Side cross-section of loft beams, stacked tin trunks left, rain gable high left, nest & cards right, table frame leaning
    ctx.fillStyle = P.wood;
    ctx.fillRect(0, H * 0.08, W, 14);
    for (let b = 0; b < 4; b++) ctx.fillRect(W * (0.12 + b * 0.26), H * 0.08, 12, H * 0.66);
    drawWindow(ctx, c, P, W * 0.16, H * 0.16, W * 0.16, H * 0.22, { rain: true, seed: 505 });
    // Stacked tin trunks left
    rr(ctx, W * 0.05, H * 0.54, W * 0.18, H * 0.20, 5);
    ctx.fillStyle = P.metal; ctx.fill(); ctx.strokeStyle = P.line; ctx.lineWidth = 2; ctx.stroke();
    rr(ctx, W * 0.07, H * 0.42, W * 0.14, H * 0.12, 4);
    ctx.fillStyle = mix(P.metal, c.s5, 0.25); ctx.fill(); ctx.stroke();
    // Leaning table frame against beam
    ctx.save();
    ctx.translate(W * 0.46, H * 0.46);
    ctx.rotate(-0.08);
    drawWallTableFrame(ctx, c, P, -W * 0.12, -H * 0.15, W * 0.24, H * 0.28, 6);
    ctx.restore();
    drawNestAndCards(W * 0.76, H * 0.74, W * 0.60, H * 0.78);
  }
}

function paintLoftLamp(ctx, c, P, W, H, variant) {
  ctx.fillStyle = P.wallWarm;
  ctx.fillRect(0, 0, W, H);
  // Subtle wood wall planks
  ctx.strokeStyle = alpha(P.ink, 0.14); ctx.lineWidth = 1.5;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(0, H * i * 0.13); ctx.lineTo(W, H * i * 0.13); ctx.stroke();
  }
  // Workbench
  ctx.fillStyle = P.wood;
  ctx.fillRect(0, H * 0.68, W, H * 0.32);
  ctx.fillStyle = P.woodHi;
  ctx.fillRect(0, H * 0.68, W, 9);
  ctx.fillStyle = P.line;
  ctx.fillRect(0, H * 0.68, W, 2.5);

  const s = Math.min(W, H) / 480;
  if (variant === 'A') {
    // A: Desk lamp pool right, open lab box + molten gallium droplet on watch glass, 1871 notebook, 9-stamped frame upper-left
    drawWallTableFrame(ctx, c, P, W * 0.07, H * 0.12, W * 0.30, H * 0.34, 9);
    drawLampCone(ctx, c, W * 0.68, H * 0.24, W * 0.54, H * 0.60, 0.28);
    // Brass desk lamp
    ctx.strokeStyle = c.warning; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(W * 0.84, H * 0.69); ctx.lineTo(W * 0.82, H * 0.32); ctx.lineTo(W * 0.68, H * 0.24); ctx.stroke();
    ctx.beginPath(); ctx.arc(W * 0.68, H * 0.26, 20, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = c.warning; ctx.fill(); ctx.strokeStyle = P.line; ctx.lineWidth = 2; ctx.stroke();
    // Open 1871 notebook silhouette left on workbench
    rr(ctx, W * 0.14, H * 0.72, W * 0.19, H * 0.14, 4);
    ctx.fillStyle = mix(P.paper, c.wood, 0.18); ctx.fill();
    ctx.strokeStyle = P.line; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W * 0.235, H * 0.72); ctx.lineTo(W * 0.235, H * 0.86); ctx.stroke();
    // Open lab box + molten silver gallium droplet on watch glass
    drawLabBoxAndGallium(ctx, c, P, W * 0.49, H * 0.74, W * 0.68, H * 0.76, s);
  } else {
    // B: Prominent 9-stamped frame centre-back, open lab box left-centre, molten gallium droplet + Ajji's spectacles right
    drawWallTableFrame(ctx, c, P, W * 0.34, H * 0.10, W * 0.32, H * 0.36, 9);
    drawLampCone(ctx, c, W * 0.50, H * 0.02, W * 0.74, H * 0.84, 0.20);
    drawLabBoxAndGallium(ctx, c, P, W * 0.28, H * 0.75, W * 0.56, H * 0.76, s);
    // Ajji's round spectacles resting beside watch glass
    ctx.strokeStyle = P.line; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(W * 0.74, H * 0.76, 13 * s, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(W * 0.80, H * 0.76, 13 * s, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W * 0.74 + 13 * s, H * 0.76); ctx.lineTo(W * 0.80 - 13 * s, H * 0.76); ctx.stroke();
  }
}

function paintKitchMorn(ctx, c, P, W, H, variant) {
  // Bright morning warmth (rain stopped, cold unlit stove, newspaper box with mouse, 9/9 stamped frame)
  ctx.fillStyle = mix(P.wallWarm, P.skyMorn, 0.18);
  ctx.fillRect(0, 0, W, H);
  drawDiamondTile(ctx, c, P, 0, 0, W, H * 0.70, 34, 0.08);
  // Counter / floor
  ctx.fillStyle = mix(P.stone, P.woodHi, 0.25);
  ctx.fillRect(0, H * 0.70, W, H * 0.30);
  ctx.fillStyle = P.line; ctx.fillRect(0, H * 0.70, W, 2);

  if (variant === 'A') {
    // A: Soft morning sunbeams through wet-free clear window right, 9-stamped frame upper-left, cold unlit stove + newspaper box with mouse
    drawWindow(ctx, c, P, W * 0.66, H * 0.08, W * 0.26, H * 0.44, { morning: true, rain: false });
    // Diagonal morning sunbeams
    const sb = ctx.createLinearGradient(W * 0.80, H * 0.12, W * 0.30, H * 0.85);
    sb.addColorStop(0, alpha(c.warning, 0.24));
    sb.addColorStop(1, alpha(c.warning, 0));
    ctx.fillStyle = sb;
    ctx.beginPath();
    ctx.moveTo(W * 0.66, H * 0.14); ctx.lineTo(W * 0.92, H * 0.22);
    ctx.lineTo(W * 0.56, H * 0.96); ctx.lineTo(W * 0.24, H * 0.96);
    ctx.closePath(); ctx.fill();
    drawWallTableFrame(ctx, c, P, W * 0.08, H * 0.12, W * 0.32, H * 0.36, 9);
    // Cold unlit stove (lit = false!)
    drawGasStove(ctx, c, P, W * 0.46, H * 0.74, W * 0.24, false);
    // Newspaper-lined cardboard box with happy mouse beside cold stove
    drawNewspaperBox(ctx, c, P, W * 0.64, H * 0.70, W * 0.18, H * 0.14, true);
  } else {
    // B: Morning veranda-kitchen doorway left with clear sky, 9-stamped frame centre-right, cold stove left-mid, newspaper box beside it
    drawWindow(ctx, c, P, W * 0.06, H * 0.08, W * 0.24, H * 0.56, { arched: true, morning: true, rain: false });
    const sb = ctx.createLinearGradient(W * 0.18, H * 0.14, W * 0.64, H * 0.85);
    sb.addColorStop(0, alpha(c.warning, 0.22));
    sb.addColorStop(1, alpha(c.warning, 0));
    ctx.fillStyle = sb;
    ctx.beginPath();
    ctx.moveTo(W * 0.08, H * 0.22); ctx.lineTo(W * 0.30, H * 0.14);
    ctx.lineTo(W * 0.72, H * 0.96); ctx.lineTo(W * 0.42, H * 0.96);
    ctx.closePath(); ctx.fill();
    drawWallTableFrame(ctx, c, P, W * 0.54, H * 0.12, W * 0.34, H * 0.36, 9);
    // Cold unlit stove (lit = false!)
    drawGasStove(ctx, c, P, W * 0.42, H * 0.74, W * 0.22, false);
    // Newspaper box beside cold stove
    drawNewspaperBox(ctx, c, P, W * 0.62, H * 0.71, W * 0.18, H * 0.14, true);
    // Morning tea mug on counter
    rr(ctx, W * 0.84, H * 0.64, 24, 26, 4);
    ctx.fillStyle = c.s8; ctx.fill(); ctx.strokeStyle = P.line; ctx.lineWidth = 1.8; ctx.stroke();
  }
}

const PAINTERS = {
  'kitch-rain': paintKitchRain,
  'kitch-bowl': paintKitchBowl,
  'stove-low':  paintStoveLow,
  'loft-nest':  paintLoftNest,
  'loft-lamp':  paintLoftLamp,
  'kitch-morn': paintKitchMorn,
};

// -- Offscreen cache + dim veil ----------------------------------------------------------

const bgCache = new Map();
const MAX_CACHE = 24;

function getCachedCanvas(c, bgId, variant, W, H, isLight) {
  const key = [bgId, variant, Math.round(W), Math.round(H), isLight ? 'L' : 'D', c.bgDeep, c.accent].join('|');
  const hit = bgCache.get(key);
  if (hit) return hit;
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(W));
  cv.height = Math.max(1, Math.round(H));
  const g = cv.getContext('2d');
  const P = makePal(c, isLight);
  const paint = PAINTERS[bgId] || paintKitchRain;
  paint(g, c, P, cv.width, cv.height, variant);
  if (bgCache.size >= MAX_CACHE) {
    const first = bgCache.keys().next().value;
    bgCache.delete(first);
  }
  bgCache.set(key, cv);
  return cv;
}

/**
 * Draw a cached code-drawn comic background with optional per-bg dim veil
 * (desaturate + ink veil) so Kabir and Ajji pop in both dark and light themes.
 * opts: { variant: 'A'|'B', isLight: boolean, dim: boolean|number }
 */
export function drawComicBg(ctx, c, bgId, W, H, opts = {}) {
  const id = PAINTERS[bgId] ? bgId : 'kitch-rain';
  const variant = opts.variant || BG_PICK[id] || 'A';
  const isLight = opts.isLight != null ? !!opts.isLight : detectLight(c);
  const dimSpec = BG_DIM[id] || { dark: 0.24, light: 0.16 };
  const dimAmt = opts.dim === false ? 0 : typeof opts.dim === 'number' ? opts.dim : (isLight ? dimSpec.light : dimSpec.dark);
  const cv = getCachedCanvas(c, id, variant, W, H, isLight);

  ctx.save();
  if (dimAmt > 0 && 'filter' in ctx) {
    ctx.filter = 'saturate(' + (1 - 0.55 * dimAmt).toFixed(2) + ')';
  }
  if (cv) {
    ctx.drawImage(cv, 0, 0, W, H);
  } else {
    const P = makePal(c, isLight);
    (PAINTERS[id] || paintKitchRain)(ctx, c, P, W, H, variant);
  }
  if ('filter' in ctx) ctx.filter = 'none';
  if (dimAmt > 0) {
    const veilCol = isLight ? c.bgDeep : c.bgDeep;
    ctx.fillStyle = alpha(veilCol, dimAmt);
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

/**
 * Render all 6 comic backgrounds (Candidate A vs Candidate B) on one contact sheet
 * for lead/owner review.
 */
export function drawContactSheet(ctx, c, W, H, isLight = false) {
  const light = isLight != null ? !!isLight : detectLight(c);
  const P = makePal(c, light);
  ctx.save();
  ctx.fillStyle = c.bgDeep;
  ctx.fillRect(0, 0, W, H);

  const headH = 54;
  ctx.fillStyle = c.bgSurface;
  ctx.fillRect(0, 0, W, headH);
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 20, true);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('The Missing Cards (L01-05-06) -- Comic Background Candidates (A vs B)', 20, headH * 0.5);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 13, false);
  ctx.textAlign = 'right';
  ctx.fillText('Tokens only (zero hex) | Theme: ' + (light ? 'light' : 'dark'), W - 20, headH * 0.5);

  const pad = 16;
  const cols = 2;
  const rows = BG_IDS.length;
  const cellW = (W - pad * (cols + 1)) / cols;
  const cellH = (H - headH - pad * (rows + 1)) / rows;

  BG_IDS.forEach((id, r) => {
    ['A', 'B'].forEach((variant, col) => {
      const x = pad + col * (cellW + pad);
      const y = headH + pad + r * (cellH + pad);
      ctx.save();
      ctx.beginPath();
      rr(ctx, x, y, cellW, cellH, 10);
      ctx.clip();
      ctx.translate(x, y);
      drawComicBg(ctx, c, id, cellW, cellH, { variant, isLight: light, dim: false });
      ctx.restore();
      rr(ctx, x, y, cellW, cellH, 10);
      ctx.strokeStyle = c.stroke;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Clear corner badge: "id / A" or "id / B"
      const tag = id + ' / ' + variant;
      ctx.font = font(c, 800, 14, true);
      const tw = ctx.measureText(tag).width + 20;
      rr(ctx, x + 10, y + 10, tw, 26, 13);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = variant === 'A' ? c.accent : c.warning;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = c.label;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(tag, x + 20, y + 23);

      // Used-by + dim badge on bottom-right
      const dimVal = BG_DIM[id][light ? 'light' : 'dark'];
      const sub = (BG_USED_BY[id] || '') + '  |  dim ' + dimVal.toFixed(2);
      ctx.font = font(c, 700, 11, false);
      const sw = ctx.measureText(sub).width + 16;
      rr(ctx, x + cellW - sw - 8, y + cellH - 28, sw, 20, 10);
      ctx.fillStyle = alpha(c.bgSurface, 0.92);
      ctx.fill();
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'right';
      ctx.fillText(sub, x + cellW - 16, y + cellH - 18);
    });
  });
  void P;
  ctx.restore();
}
