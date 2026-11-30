/**
 * MissingCardsFinale - Finale Ghost Replay ("fin-in": The deck is whole) for
 * "The Missing Cards" (L01-05-06).
 *
 * Implements MissingCardsGame.design.md Sections 7.2 & 9.6:
 *   - export const REPLAY_S = 14
 *   - export function buildFinaleData(save)
 *   - export class MissingCardsFinale
 *       start(save, onDone), update(dt), draw(ctx, c, W, H, isLight),
 *       pointerDown(x, y), onKey(code), next(), skip(), active, state
 *
 * Quiet side-by-side comparison:
 *   - Left ghost: learner's Act 3 mass-sorted table (I 126.9 under O/S/Se,
 *     Te 127.6 under F/Cl/Br, subtle clash outline).
 *   - Right solid: 9/9 full proton-sorted table with stamp icon/badge per card
 *     (split / flame / dings / predict).
 *   - Bottom strip: learner's Pre-Act 1 pick, Gallium dials, total tests used.
 *   - Book II hand-off line:
 *     "Same column, same outer electrons. Now, what do they do with them?"
 *   - ZERO verdict text (no praise, no pass/fail judgement -- the learner's own
 *     numbers and column alignment carry it).
 *   - Clean fallback record when deep-linked (?lvl=4).
 *
 * ASCII-only, zero hex literals (StoryKit tokens only), deterministic, zero
 * sister-game imports.
 */
import { alpha, mix, darken, lighten, font, rr, ellipse } from '../shared/StoryKit.js';
import { chip, reducedMotion } from '../shared/FlagshipKit.js';
import { TABLE, FAMS, cardAt } from '../L01-05-01/MendeleevKit.js';
import { STORAGE_KEY, MISSING_NINE, PRE_PREDICT, GALLIUM_DATA } from './MissingCardsRules.js';
import { isLight as detectLight, flameCol, wrapText, drawGlyph, minFont } from './MissingCardsKit.js';

// Stack a "part | part | part" footer into as few lines as fit maxW (the
// first wording that fits in 2 lines wins; else the last one, stacked).
function footLines(ctx, texts, maxW) {
  let out = [];
  for (const text of texts) {
    const parts = text.split('|').map((p) => p.trim());
    out = [];
    let cur = '';
    for (const p of parts) {
      const t = cur ? cur + '  |  ' + p : p;
      if (!cur || ctx.measureText(t).width <= maxW) cur = t;
      else { out.push(cur); cur = p; }
    }
    if (cur) out.push(cur);
    if (out.length <= 2) return out;
  }
  return out;
}

export const REPLAY_S = 14;

export const BOOK_II_HANDOFF = 'Same column, same outer electrons. Now, what do they do with them?';

const NEXT_KEYS = new Set([' ', 'Space', 'Spacebar', 'Enter', 'ArrowRight']);
const SKIP_KEYS = new Set(['Escape', 'Esc']);
const BEAT_TIMES = [0, 4.5, 9.5, REPLAY_S];

const STAMP_BADGES = {
  H: { kind: 'split', tag: 'POP', elKey: null },
  O: { kind: 'split', tag: 'RELIT', elKey: null },
  Na: { kind: 'flame', tag: '589nm', elKey: 'sodium' },
  K: { kind: 'flame', tag: '405nm', elKey: 'potassium' },
  Ca: { kind: 'flame', tag: '616nm', elKey: 'calcium' },
  Cu: { kind: 'flame', tag: '515nm', elKey: 'copper' },
  Te: { kind: 'dings', tag: '52p+', elKey: null },
  I: { kind: 'dings', tag: '53p+', elKey: null },
  Ga: { kind: 'predict', tag: '29.8C', elKey: null },
};

const MISSING_CELL_MAP = new Map(MISSING_NINE.map((m) => [m.col + ',' + m.row, m]));

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function hitRect(r, x, y, pad = 8) {
  return !!r && x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
}

function loadAct3Companion() {
  try {
    const raw = globalThis.sessionStorage?.getItem(STORAGE_KEY + ':a3');
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

/**
 * Normalize save record into clean Finale replay data (safe when deep-linked
 * via ?lvl=4 with an empty or partial save).
 */
export function buildFinaleData(save = null) {
  const s = save && typeof save === 'object' ? save : {};
  const comp = loadAct3Companion() || {};

  // Learner's Act 3 mass-sorted snapshot (clean fallback: Te/I mass swap ['I', 'Te'])
  const rawMass = s.massSortedSnapshot || comp.massSortedSnapshot || null;
  const order = Array.isArray(rawMass?.order) && rawMass.order.length === 2
    ? [...rawMass.order]
    : ['I', 'Te'];
  const hadRecordedMassSwap = !!rawMass;

  // Stamped cards (in Finale, all 9 missing cards are shown in the whole deck)
  const stampedSet = new Set(Array.isArray(s.stamped) && s.stamped.length ? s.stamped : MISSING_NINE.map((m) => m.sym));
  for (const m of MISSING_NINE) stampedSet.add(m.sym);

  const cards = MISSING_NINE.map((m) => ({
    ...m,
    badge: STAMP_BADGES[m.sym] || { kind: 'predict', tag: 'OK', elKey: null },
  }));

  // Pre-Act 1 prediction echo
  const preId = s.guesses?.pre || null;
  const preOpt = PRE_PREDICT.options.find((o) => o.id === preId) || null;
  const preGuessLabel = preOpt ? preOpt.label : 'A real test that proves the claim';

  // Gallium dials echo
  const rawDials = s.userDials || comp.userDials || null;
  const userDials = {
    mass: rawDials?.mass ?? GALLIUM_DATA.predMass,
    metal: rawDials?.metal === false || rawDials?.metal === 'non-metal' ? 'non-metal' : 'metal',
    oxide: rawDials?.oxide ?? GALLIUM_DATA.predOxide,
  };

  // Total tests across Acts 1-3 (fallback 14 matching Section 7.2)
  const best = s.best || {};
  const sumTests = [1, 2, 3].reduce((acc, k) => acc + (Number(best[k]?.testsUsed) || 0), 0);
  const testsTotal = sumTests > 0 ? sumTests : 14;

  return {
    massGhost: {
      order,
      col5: order[0] || 'I',
      col6: order[1] || 'Te',
      recorded: hadRecordedMassSwap,
    },
    cards,
    stampedSet,
    stampedCount: MISSING_NINE.length,
    preGuessId: preId,
    preGuessLabel,
    userDials,
    testsTotal,
    isotopeSeen: !!(s.isotopeSeen || comp.isotopeSeen),
    handoffLine: BOOK_II_HANDOFF,
  };
}

function drawStampIcon(ctx, c, badge, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  if (badge.kind === 'split') {
    // Two little rising gas dots (electrolysis split)
    ctx.beginPath();
    ctx.arc(-r * 0.45, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = c.s1;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r * 0.45, 0, r * 0.48, 0, Math.PI * 2);
    ctx.fillStyle = c.s6;
    ctx.fill();
  } else if (badge.kind === 'flame') {
    // Teardrop flame dot in exact canonical element flame colour
    const col = flameCol(c, badge.elKey || 'sodium');
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.95);
    ctx.quadraticCurveTo(r * 0.85, r * 0.1, 0, r * 0.85);
    ctx.quadraticCurveTo(-r * 0.85, r * 0.1, 0, -r * 0.95);
    ctx.fillStyle = col;
    ctx.fill();
  } else if (badge.kind === 'dings') {
    // Glowing proton "+" ring
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.fillStyle = c.s6;
    ctx.fill();
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = Math.max(1.2, r * 0.28);
    ctx.beginPath();
    ctx.moveTo(-r * 0.38, 0);
    ctx.lineTo(r * 0.38, 0);
    ctx.moveTo(0, -r * 0.38);
    ctx.lineTo(0, r * 0.38);
    ctx.stroke();
  } else {
    // Gallium predicted + molten droplet
    ellipse(ctx, 0, r * 0.15, r * 0.82, r * 0.46);
    ctx.fillStyle = c.accent;
    ctx.fill();
  }
  ctx.restore();
}

export class MissingCardsFinale {
  constructor(opts = {}) {
    const fn = typeof opts === 'function' ? opts : opts.repaint || null;
    this._repaint = fn;
    this._reducedOverride = typeof opts === 'object' && opts && opts.reduced != null ? !!opts.reduced : null;
    this._active = false;
    this._age = 0;
    this._data = buildFinaleData(null);
    this._onDone = null;
    this._boxes = {};
  }

  get active() {
    return this._active;
  }

  get reduced() {
    return this._reducedOverride != null ? this._reducedOverride : reducedMotion();
  }

  get state() {
    const beat = this._age < BEAT_TIMES[1] ? 0 : this._age < BEAT_TIMES[2] ? 1 : 2;
    return {
      id: 'fin-in',
      active: this._active,
      beat,
      age: +this._age.toFixed(3),
      total: REPLAY_S,
      data: this._data,
    };
  }

  start(save, onDone = null) {
    this._data = buildFinaleData(save);
    this._onDone = typeof onDone === 'function' ? onDone : null;
    this._active = true;
    this._age = this.reduced ? BEAT_TIMES[2] : 0;
    this._boxes = {};
    this._repaint?.();
    return true;
  }

  _finish(skipped) {
    if (!this._active) return;
    this._active = false;
    this._boxes = {};
    const cb = this._onDone;
    this._onDone = null;
    cb?.({ id: 'fin-in', skipped: !!skipped });
  }

  next() {
    if (!this._active) return false;
    if (this._age < BEAT_TIMES[1]) {
      this._age = BEAT_TIMES[1];
      this._repaint?.();
      return true;
    }
    if (this._age < BEAT_TIMES[2]) {
      this._age = BEAT_TIMES[2];
      this._repaint?.();
      return true;
    }
    this._finish(false);
    return true;
  }

  skip() {
    if (!this._active) return false;
    this._finish(true);
    return true;
  }

  update(dt) {
    if (!this._active) return false;
    const step = Math.max(0, Math.min(0.1, Number(dt) || 0));
    this._age += step;
    if (this._age >= REPLAY_S) {
      this._finish(false);
    }
    return this._active;
  }

  pointerDown(x, y) {
    if (!this._active) return false;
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
    if (!this._active) return false;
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

  // -- Drawing ----------------------------------------------------------------

  _drawGhostMassTable(ctx, c, rect, alphaIn) {
    const { x, y, w, h } = rect;
    const d = this._data;
    const compact = h < 190 || w < 260;

    ctx.save();
    ctx.globalAlpha = 0.86 * alphaIn;
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.72);
    ctx.fill();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = alpha(c.bad, 0.78);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, minFont(compact ? 10.5 : 12.5), true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('ACT 3 MASS ORDER (GHOST)', x + 12, y + 16);

    ctx.fillStyle = c.bad;
    ctx.font = font(c, 700, minFont(compact ? 10 : 11.5), true);
    ctx.textAlign = 'right';
    ctx.fillText('I 126.9 | Te 127.6', x + w - 12, y + 16);

    // Draw muted 8x5 ghost grid with I in col 5 row 4 and Te in col 6 row 4 highlighted in clash outline
    const gx = x + 10;
    const gy = y + 30;
    const gw = w - 20;
    ctx.font = font(c, 700, minFont(compact ? 10 : 11.5), true);
    const foot = footLines(ctx, ['Group VI (O fam): I   |   Group VII (Cl fam): Te', 'Grp VI (O fam): I  |  Grp VII (Cl fam): Te'], w - 20);
    const footLh = minFont(compact ? 10 : 11.5) + 3;
    const gh = h - 56 - (foot.length - 1) * footLh;
    const cols = TABLE.cols;
    const rows = TABLE.rows;
    const gap = compact ? 2 : 3.5;
    const cw = (gw - gap * (cols - 1)) / cols;
    const ch = (gh - gap * (rows - 1)) / rows;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const cx = gx + col * (cw + gap);
        const cy = gy + row * (ch + gap);
        const isSwap5 = col === 5 && row === 4;
        const isSwap6 = col === 6 && row === 4;
        const famCol = c[FAMS[col].key] || c.s4;
        if (isSwap5 || isSwap6) {
          const sym = isSwap5 ? d.massGhost.col5 : d.massGhost.col6;
          rr(ctx, cx, cy, cw, ch, 4);
          ctx.fillStyle = alpha(c.bad, 0.24);
          ctx.fill();
          ctx.strokeStyle = c.bad;
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.fillStyle = c.label;
          ctx.font = font(c, 900, Math.min(minFont(13), Math.max(9, Math.floor(ch * 0.62))), true);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(sym, cx + cw / 2, cy + ch / 2);
        } else if (cardAt(col, row) || MISSING_CELL_MAP.has(col + ',' + row)) {
          rr(ctx, cx, cy, cw, ch, 3);
          ctx.fillStyle = alpha(famCol, 0.24);
          ctx.fill();
        } else {
          rr(ctx, cx, cy, cw, ch, 3);
          ctx.fillStyle = alpha(c.stroke, 0.14);
          ctx.fill();
        }
      }
    }

    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, minFont(compact ? 10 : 11.5), true);
    ctx.textAlign = 'center';
    foot.forEach((line, i) => ctx.fillText(line, x + w / 2, y + h - 13 - (foot.length - 1 - i) * footLh));
    ctx.restore();
  }

  _drawProtonWholeTable(ctx, c, rect, alphaIn, colGleam) {
    const { x, y, w, h } = rect;
    const compact = h < 200 || w < 320;

    ctx.save();
    ctx.globalAlpha = alphaIn;
    rr(ctx, x, y + 4, w, h, 14);
    ctx.fillStyle = alpha(darken(c.bgSurface, 0.4), 0.72);
    ctx.fill();
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = c.good;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, minFont(compact ? 11 : 13), true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('PROTON ORDER (Z) -- 9 / 9 STAMPED', x + 12, y + 17);

    const gx = x + 10;
    const gy = y + 32;
    const gw = w - 20;
    ctx.font = font(c, 800, minFont(compact ? 10 : 11.5), true);
    const foot = footLines(ctx, ['Group VI (O fam): Te 52  |  Group VII (Cl fam): I 53  |  Group III: Ga 31', 'Grp VI: Te 52 | Grp VII: I 53 | Grp III: Ga 31'], w - 20);
    const footLh = minFont(compact ? 10 : 11.5) + 3;
    const gh = h - 58 - (foot.length - 1) * footLh;
    const cols = TABLE.cols;
    const rows = TABLE.rows;
    const gap = compact ? 2.5 : 4;
    const cw = (gw - gap * (cols - 1)) / cols;
    const ch = (gh - gap * (rows - 1)) / rows;

    // Gentle vertical column gleam in beat 2 ("Same column, same outer electrons")
    if (colGleam > 0) {
      for (const col of [0, 2, 5, 6]) {
        const cx = gx + col * (cw + gap) - 1;
        rr(ctx, cx, gy - 2, cw + 2, gh + 4, 6);
        ctx.fillStyle = alpha(c[FAMS[col].key] || c.accent, 0.14 * colGleam);
        ctx.fill();
      }
    }

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const cx = gx + col * (cw + gap);
        const cy = gy + row * (ch + gap);
        const m = MISSING_CELL_MAP.get(col + ',' + row);
        const famCol = c[FAMS[col].key] || c.s4;
        if (m) {
          const badge = STAMP_BADGES[m.sym];
          rr(ctx, cx, cy, cw, ch, 5);
          ctx.fillStyle = mix(c.raised, famCol, 0.46);
          ctx.fill();
          ctx.strokeStyle = c.good;
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = c.label;
          ctx.font = font(c, 900, Math.min(minFont(13), Math.max(9.5, Math.floor(ch * 0.56))), true);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(m.sym, cx + cw * 0.38, cy + ch * 0.44);

          if (badge) {
            drawStampIcon(ctx, c, badge, cx + cw * 0.78, cy + ch * 0.36, Math.min(cw, ch) * 0.22);
            // Tag only where it can be drawn at the 13 CSS px floor.
            if (!compact && ch * 0.3 >= minFont(9)) {
              ctx.fillStyle = c.label;
              ctx.font = font(c, 700, minFont(9), true);
              ctx.fillText(badge.tag, cx + cw / 2, cy + ch * 0.80);
            }
          }
        } else if (cardAt(col, row)) {
          const base = cardAt(col, row);
          rr(ctx, cx, cy, cw, ch, 4);
          ctx.fillStyle = alpha(famCol, 0.34);
          ctx.fill();
          if (cw >= 24 && ch >= 18) {
            ctx.fillStyle = alpha(c.label, 0.72);
            ctx.font = font(c, 700, Math.min(minFont(10.5), Math.max(8, Math.floor(ch * 0.5))), true);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(base.sym, cx + cw / 2, cy + ch / 2);
          }
        } else {
          // Empty socket (including Ge at (3,3)): plain dim socket
          rr(ctx, cx, cy, cw, ch, 4);
          ctx.fillStyle = alpha(c.stroke, 0.16);
          ctx.fill();
        }
      }
    }

    ctx.fillStyle = c.good;
    ctx.font = font(c, 800, minFont(compact ? 10 : 11.5), true);
    ctx.textAlign = 'center';
    foot.forEach((line, i) => ctx.fillText(line, x + w / 2, y + h - 13 - (foot.length - 1 - i) * footLh));
    ctx.restore();
  }

  draw(ctx, c, W, H, isLightArg) {
    if (!this._active || !ctx) return;
    const lt = isLightArg != null ? !!isLightArg : detectLight(c);
    const port = W < 500;
    const short = !port && H <= 400;
    const d = this._data;

    ctx.save();
    // Calm studio backdrop (dark & light dedicated mixes)
    const g = ctx.createLinearGradient(0, 0, 0, H);
    if (lt) {
      g.addColorStop(0, mix(c.bgSurface, c.s1, 0.12));
      g.addColorStop(1, mix(c.bgSurface, c.wood, 0.16));
    } else {
      g.addColorStop(0, mix(c.bgDeep, c.s5, 0.16));
      g.addColorStop(1, mix(c.bgDeep, c.bgSurface, 0.38));
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Top bar: Title + Skip chip
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, port ? 16 : short ? 15 : 20, true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('The Deck Is Whole (9 / 9)', 18, short ? 22 : 28);

    const sk = chip(ctx, c, 'Skip', W - 44, short ? 22 : 28, { bg: c.raised, ink: c.label, size: minFont(13) });
    this._boxes.skip = { x: sk.x0, y: sk.y0, w: sk.w, h: sk.h };

    // Staged reveal alphas
    const aGhost = this.reduced ? 1 : clamp01(this._age / 0.8);
    const aSolid = this.reduced ? 1 : clamp01((this._age - 3.6) / 1.0);
    const colGleam = this.reduced ? 1 : clamp01((this._age - 8.6) / 1.0);

    // Tables layout (side-by-side on land/short; stacked on port)
    const topY = short ? 44 : 54;
    const bottomReserve = port ? 208 : short ? 104 : 138;
    const midH = Math.max(160, H - topY - bottomReserve);

    if (port) {
      const gh = Math.round(midH * 0.40);
      const sh = midH - gh - 10;
      this._drawGhostMassTable(ctx, c, { x: 14, y: topY, w: W - 28, h: gh }, aGhost);
      this._drawProtonWholeTable(ctx, c, { x: 14, y: topY + gh + 10, w: W - 28, h: sh }, Math.max(0.18, aSolid), colGleam);
    } else {
      const gap = 14;
      const leftW = Math.round((W - 36 - gap) * 0.42);
      const rightW = W - 36 - gap - leftW;
      this._drawGhostMassTable(ctx, c, { x: 18, y: topY, w: leftW, h: midH }, aGhost);
      this._drawProtonWholeTable(ctx, c, { x: 18 + leftW + gap, y: topY, w: rightW, h: midH }, Math.max(0.18, aSolid), colGleam);
    }

    // Bottom data strip (learner's own numbers -- ZERO verdict text!)
    const stripY = topY + midH + (short ? 8 : 10);
    const stripH = short ? 36 : port ? 66 : 44;
    rr(ctx, 18, stripY, W - 36, stripH, 10);
    ctx.fillStyle = alpha(c.bgSurface, 0.88);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const summaryText =
      'Pre-Act 1 pick: "' + d.preGuessLabel + '"  |  ' +
      'Tests used: ' + d.testsTotal + '  |  ' +
      'Ga dials: ' + d.userDials.mass + ', ' + d.userDials.metal + ', ' + d.userDials.oxide +
      (d.isotopeSeen ? '  |  Isotope Te-126/128' : '');
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, minFont(port ? 11.5 : short ? 11 : 12.5), true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const sLines = wrapText(ctx, summaryText, W - 60).slice(0, port ? 3 : 2);
    sLines.forEach((line, i) => {
      ctx.fillText(line, W / 2, stripY + stripH / 2 + (i - (sLines.length - 1) / 2) * 16);
    });

    // Book II hand-off line + Next/Continue chip (>= 16 px breathing room on portrait)
    const handY = stripY + stripH + (short ? 12 : port ? 10 : 16);
    const handH = Math.max(port ? 98 : 36, H - handY - 12);
    const handAlpha = this.reduced ? 1 : Math.max(0.25, colGleam);
    ctx.save();
    ctx.globalAlpha = handAlpha;
    rr(ctx, 18, handY, W - 36, handH, 12);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2;
    ctx.stroke();

    const btnReserve = port ? 10 : 120;
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, port ? 13 : short ? 13 : 16, true);
    ctx.textAlign = port ? 'center' : 'left';
    ctx.textBaseline = 'middle';
    const hLines = wrapText(ctx, d.handoffLine, W - 52 - (port ? 0 : btnReserve)).slice(0, 2);
    const hLineStep = port ? 18 : 19;
    const hCenterY = port ? handY + 26 : handY + handH / 2;
    hLines.forEach((line, i) => {
      ctx.fillText(line, port ? W / 2 : 34, hCenterY + (i - (hLines.length - 1) / 2) * hLineStep);
    });
    ctx.restore();

    // Next / Continue chip (also works via Space / Enter / canvas tap)
    const nx = chip(
      ctx,
      c,
      this._age >= BEAT_TIMES[2] ? 'Continue' : 'Next',
      port ? W / 2 : W - 74,
      port ? handY + handH - 22 : handY + handH / 2,
      { bg: c.good, size: minFont(short ? 13 : 13.5) }
    );
    this._boxes.next = { x: nx.x0, y: nx.y0, w: nx.w, h: nx.h };

    // Quiet stamp legend dots on land (split / flame / dings / predict)
    if (!port && !short) {
      const legY = 28;
      const items = [
        { kind: 'split', label: 'split' },
        { kind: 'flame', label: 'flame', elKey: 'copper' },
        { kind: 'dings', label: 'dings' },
        { kind: 'predict', label: 'predict' },
      ];
      let lx = W - 360;
      for (const it of items) {
        drawStampIcon(ctx, c, it, lx, legY, 7);
        ctx.fillStyle = c.labelMuted;
        ctx.font = font(c, 700, minFont(11), true);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(it.label, lx + 11, legY + 0.5);
        lx += 70;
      }
    }

    ctx.restore();
  }
}
