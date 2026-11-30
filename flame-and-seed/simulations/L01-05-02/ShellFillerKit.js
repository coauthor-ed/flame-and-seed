/**
 * ShellFillerKit - the shared model and drawing for L01-05-02 (Why the columns
 * repeat): the first twenty elements and where their electrons sit, the shells
 * and the electrons on them, the numbered nucleus dot the Lens promises, the
 * short-form chart on the wall with its columns, and the shell model the three
 * scenes drive (one electron added, a shell filled, a run to twenty).
 *
 * Not a scene: no scene class here, only model and drawing.
 *
 * Colours come from the theme. Every element wears the colour of its column, as
 * the atoms in shared/TugKit.js do, so a metal is the same colour everywhere in
 * the course. Electrons and the slate come from L01-03-03, where the learner
 * first built one, so an atom looks the same here as it did there.
 *
 * The shells are drawn as rings, exactly as the Lens admits: a way to count, not
 * a path. Electrons do not orbit; each one sits at a fixed angle, so an electron
 * arriving never nudges the ones already there.
 */
import { font, rr, ellipse, mix, darken, lighten, alpha, stadium, outBack } from '../shared/StoryKit.js';
import { drawBall, drawSlate, drawReadout } from '../L01-03-03/AtomKit.js';

export { drawSlate, drawReadout };

/**
 * How many electrons each shell holds in this course's model: two, then eight,
 * then eight again. That is the slide's own rule ("the inner shell holds two and
 * no more ... the second shell holds eight, then the third starts") and it is
 * also the right answer for the first twenty elements, which is as far as this
 * lesson goes: shell three is already full at argon, so potassium and calcium
 * come out 2,8,8,1 and 2,8,8,2. Scandium, at 21, is the first element this model
 * gets wrong, because 3d starts filling there: the real answer is 2,8,9,2 and
 * the model says 2,8,8,3. Shells past the third are not needed here.
 */
export const SHELL_CAP = [2, 8, 8, 8];
export const MAX_Z = 20;
export const FLY_S = 0.4;

/** The chart is the short form: groups 1, 2 and 13 to 18, periods 1 to 4. */
export const GROUPS = [1, 2, 13, 14, 15, 16, 17, 18];

const ROW = [
  [1, 'H', 'hydrogen', 1, 1, 'h'],
  [2, 'He', 'helium', 18, 1, 'n'],
  [3, 'Li', 'lithium', 1, 2, 's5'],
  [4, 'Be', 'beryllium', 2, 2, 's7'],
  [5, 'B', 'boron', 13, 2, 's8'],
  [6, 'C', 'carbon', 14, 2, 's2'],
  [7, 'N', 'nitrogen', 15, 2, 's1'],
  [8, 'O', 'oxygen', 16, 2, 's6'],
  [9, 'F', 'fluorine', 17, 2, 's3'],
  [10, 'Ne', 'neon', 18, 2, 'n'],
  [11, 'Na', 'sodium', 1, 3, 's5'],
  [12, 'Mg', 'magnesium', 2, 3, 's7'],
  [13, 'Al', 'aluminium', 13, 3, 's8'],
  [14, 'Si', 'silicon', 14, 3, 's2'],
  [15, 'P', 'phosphorus', 15, 3, 's1'],
  [16, 'S', 'sulphur', 16, 3, 's6'],
  [17, 'Cl', 'chlorine', 17, 3, 's3'],
  [18, 'Ar', 'argon', 18, 3, 'n'],
  [19, 'K', 'potassium', 1, 4, 's5'],
  [20, 'Ca', 'calcium', 2, 4, 's7'],
];

/** The twenty elements: { z, sym, name, group, period, key }. */
export const ELEMENTS = ROW.map(([z, sym, name, group, period, key]) => ({ z, sym, name, group, period, key }));
export const elem = (z) => ELEMENTS[z - 1] ?? null;
export const symOf = (z) => elem(z)?.sym ?? '?';
export const nameOf = (z) => elem(z)?.name ?? 'nothing';

/** Element colour, from the theme only. */
export function elCol(c, z) {
  const key = elem(z)?.key;
  if (key === 'h') return lighten(c.labelMuted, 0.7);
  if (key === 'n') return c.labelMuted;
  return c[key] ?? c.s4;
}

/**
 * A rounded rect drawn as arcs, not as roundRect(): a cushion shade is a
 * shadow under a thing, not a panel behind its text, and the legibility check
 * pairs text with the smallest drawn rect around it. rr() stays for the fills
 * that really are the text's background.
 */
export function rrect(ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

/** Relative luminance of a resolved colour, WCAG weights. */
function lum(col) {
  const s = String(col);
  let m = /^#([0-9a-f]{6})/i.exec(s);
  let r, g, b;
  if (m) {
    r = parseInt(m[1].slice(0, 2), 16) / 255;
    g = parseInt(m[1].slice(2, 4), 16) / 255;
    b = parseInt(m[1].slice(4, 6), 16) / 255;
  } else {
    m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
    if (!m) return 0.5;
    r = +m[1] / 255; g = +m[2] / 255; b = +m[3] / 255;
  }
  const f = (v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

/**
 * Ink for a number or symbol that sits on an element's own colour. Element
 * colours are bright in one theme and deep in the other, so neither theme ink
 * always wins: take whichever of the two reads better on this fill.
 */
export function inkOn(c, col) {
  const lf = lum(col);
  const ratio = (li) => (Math.max(li, lf) + 0.05) / (Math.min(li, lf) + 0.05);
  return ratio(lum(c.label)) > ratio(lum(c.bgDeep)) ? c.label : c.bgDeep;
}

/** How n electrons sit in the shells: [2, 8, 1] and so on. */
export function shellsFor(n) {
  const out = [];
  let left = Math.max(0, Math.round(n));
  for (const cap of SHELL_CAP) {
    if (left <= 0) break;
    const take = Math.min(cap, left);
    out.push(take);
    left -= take;
  }
  return out;
}

/** Electrons in the outermost shell: the number the whole lesson turns on. */
export function outerOf(n) {
  const sh = shellsFor(n);
  return sh.length ? sh[sh.length - 1] : 0;
}

/** Every electron as { zi, j }: shell index and place on that ring. */
export function slotsOf(n) {
  const out = [];
  for (let zi = 0; zi < SHELL_CAP.length && out.length < n; zi++) {
    for (let j = 0; j < SHELL_CAP[zi] && out.length < n; j++) out.push({ zi, j });
  }
  return out;
}

/** The outer counts of the first twenty, in proton order: 1 2 1 2 3 4 5 6 7 8 1 ... */
export const OUTER = ELEMENTS.map((a) => outerOf(a.z));

/** The electron count that leaves shell zi full: 2, 10, 28, 60. */
export function filledAt(zi) {
  let n = 0;
  for (let k = 0; k <= zi; k++) n += SHELL_CAP[k];
  return n;
}

/** What the chart prints on a tile: the noble gases say "full", the rest a number. */
export function outerLabel(z) {
  return elem(z)?.group === 18 ? 'full' : String(outerOf(z));
}

/** Fixed angle for place j on ring zi, so no electron ever moves once placed. */
export function slotAngle(zi, j) {
  if (SHELL_CAP[zi] === 2) return -Math.PI / 2 + j * Math.PI;
  return -Math.PI / 2 + (j * Math.PI * 2) / 8;
}
export const ringR = (zi, r0, dr) => r0 + zi * dr;

// -- the chart on the wall --------------------------------------------------------

export function chartSlot(z, x, y, s, gap) {
  const a = elem(z);
  const ci = GROUPS.indexOf(a.group);
  return { x: x + ci * (s + gap), y: y + (a.period - 1) * (s + gap), w: s, h: s };
}

/** The element under a point, or 0. */
export function chartHit(p, x, y, s, gap) {
  for (const a of ELEMENTS) {
    const r = chartSlot(a.z, x, y, s, gap);
    if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) return a.z;
  }
  return 0;
}

/**
 * The chart: one tile per element, coloured by column, symbol centred.
 * o: { sel, cols (groups to band), colCount (print the outer count), ghost (empty
 *      groups drawn as a dashed slot), small (symbol only), k (a scale for tiles in
 *      flight, so a moving tile never pairs with its own resting box) }
 */
export function drawChart(ctx, c, x, y, s, o = {}) {
  const gap = o.gap ?? Math.max(4, Math.round(s * 0.18));
  if (o.cols) {
    for (const g of o.cols) {
      const ci = GROUPS.indexOf(g);
      const bx = x + ci * (s + gap) - 7, by = y - 7;
      const bw = s + 14, bh = 3 * (s + gap) + s + 14;
      rr(ctx, bx, by, bw, bh, 9);
      ctx.fillStyle = mix(c.bgSurface, elCol(c, ELEMENTS.find((a) => a.group === g).z), 0.22);
      ctx.fill();
    }
  }
  if (o.spot != null) {
    // A lit column, for the beat that walks the chart looking for the rule: an
    // outline, so the tiles inside it keep their own colour.
    const ci = o.spot;
    const bx = x + ci * (s + gap) - 5, by = y - 5;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(bx, by, s + 10, 3 * (s + gap) + s + 10, 10) : ctx.rect(bx, by, s + 10, 3 * (s + gap) + s + 10);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 4;
    ctx.stroke();
    const mx = x + ci * (s + gap) + s / 2;
    ctx.beginPath();
    ctx.moveTo(mx, by - 12);
    ctx.lineTo(mx - 9, by - 2);
    ctx.lineTo(mx + 9, by - 2);
    ctx.closePath();
    ctx.fillStyle = c.warning;
    ctx.fill();
  }
  if (o.ghost) {
    for (let ci = 0; ci < GROUPS.length; ci++) {
      if (ELEMENTS.some((a) => a.group === GROUPS[ci])) continue;
      for (let row = 0; row < 4; row++) {
        const gx = x + ci * (s + gap), gy = y + row * (s + gap);
        ctx.save();
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = alpha(c.labelMuted, 0.3);
        ctx.lineWidth = 2;
        rr(ctx, gx, gy, s, s, 7);
        ctx.stroke();
        ctx.restore();
      }
    }
  }
  for (const a of ELEMENTS) {
    const r = chartSlot(a.z, x, y, s, gap);
    const k = o.k?.[a.z] ?? 1;
    const w = s * k, h = s * k;
    const cx = r.x + s / 2, cy = r.y + s / 2;
    const bx = cx - w / 2, by = cy - h / 2;
    const col = elCol(c, a.z);
    const sel = o.sel === a.z;
    rrect(ctx, bx, by + 3, w, h, 7);
    ctx.fillStyle = darken(col, 0.32);
    ctx.fill();
    rr(ctx, bx, by, w, h, 7);
    ctx.fillStyle = col;
    ctx.fill();
    if (sel) {
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    const fs = Math.max(14, Math.round(15 * Math.max(0.86, k)));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const two = o.colCount && !o.small;
    const ink = inkOn(c, col);
    if (two) {
      const tag = outerLabel(a.z);
      const tw = tag.length * 14 * 0.55 + 10;
      rr(ctx, cx - tw / 2, cy + 1, tw, 18, 6);
      ctx.fillStyle = mix(col, c.bgDeep, 0.72);
      ctx.fill();
      ctx.fillStyle = inkOn(c, mix(col, c.bgDeep, 0.72));
      ctx.font = font(c, 800, 14, true);
      ctx.textBaseline = 'middle';
      ctx.fillText(tag, cx, cy + 10);
    }
    ctx.fillStyle = ink;
    ctx.font = font(c, 800, fs, true);
    ctx.textBaseline = 'middle';
    ctx.fillText(a.sym, cx, two ? cy - 9 : cy + 1);
  }
  return { w: GROUPS.length * (s + gap) - gap, h: 3 * (s + gap) + s };
}

// -- one atom ---------------------------------------------------------------------

/** The nucleus the Lens promises: a dot with the proton count on it. */
export function drawNucleus(ctx, c, x, y, z, o = {}) {
  const r = o.nr ?? 17;
  const col = elCol(c, z);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rrect(ctx, x - r, y - r + 3, 2 * r, 2 * r, r);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.36, y - r * 0.4, r * 0.26, r * 0.15, -0.5);
  ctx.fillStyle = lighten(col, 0.6); ctx.fill();
  // A plate the size of the number, inside the dot: the number needs a real
  // background of its own, and this one is invisible.
  if (o.face) {
    // A bigger nucleus wears a face instead of a number, on the beats where the
    // atom is the character rather than a count.
    const ink = darken(col, 0.72);
    const er = r * 0.2, ex = r * 0.34, ey = -r * 0.1;
    for (const sd of [-1, 1]) {
      ellipse(ctx, x + sd * ex, y + ey, er, er * 1.15);
      ctx.fillStyle = lighten(col, 0.9);
      ctx.fill();
      ellipse(ctx, x + sd * ex + er * 0.3, y + ey + er * 0.3, er * 0.55, er * 0.6);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.beginPath();
    if (o.mood === 'happy') ctx.arc(x, y + r * 0.18, r * 0.26, 0.15 * Math.PI, 0.85 * Math.PI);
    else ctx.arc(x, y + r * 0.46, r * 0.22, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
    return;
  }
  const fs = Math.max(14, Math.round(r * 0.95));
  const pw = Math.min(r * 1.3, String(z).length * fs * 0.55 + 8);
  const ph = fs * 1.36;
  rr(ctx, x - pw / 2, y + 1 - ph / 2, pw, ph, 5);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.fillStyle = inkOn(c, col);
  ctx.font = font(c, 800, fs, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(z), x, y + 1);
  ctx.restore();
}

/**
 * Rings, electrons and the nucleus, drawn the way the Lens admits: a ring is a
 * way to count. o: { r0, dr, er, nr, alpha, ghost, outerHi, dim, flying }
 */
export function drawModel(ctx, c, x, y, z, e, o = {}) {
  const r0 = o.r0 ?? 44, dr = o.dr ?? 34;
  const sh = shellsFor(e);
  const n = sh.length + (o.ghost ?? 0);
  const outer = sh.length - 1;
  for (let i = 0; i < n; i++) {
    const rad = ringR(i, r0, dr);
    const full = i < sh.length && sh[i] >= SHELL_CAP[i];
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    if (i > outer) {
      ctx.setLineDash([5, 8]);
      ctx.strokeStyle = alpha(c.labelMuted, 0.3);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (o.dim) {
      ctx.strokeStyle = alpha(c.labelMuted, 0.3);
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (full) {
      ctx.strokeStyle = o.fullCol ?? c.good;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (o.outerHi && i === outer) {
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      ctx.strokeStyle = alpha(c.labelMuted, 0.45);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }
  const flying = o.flying ?? [];
  for (const s of slotsOf(e)) {
    const f = flying.find((q) => q.zi === s.zi && q.j === s.j);
    const ang = slotAngle(s.zi, s.j);
    const rad = ringR(s.zi, r0, dr);
    if (f) {
      const u = outBack(f.t / FLY_S);
      drawBall(ctx, c, x + Math.cos(ang) * rad * u, y + Math.sin(ang) * rad * u, (o.er ?? 6) * 0.8, 'e', { alpha: o.alpha });
    } else {
      drawBall(ctx, c, x + Math.cos(ang) * rad, y + Math.sin(ang) * rad, o.er ?? 6, 'e', { alpha: o.alpha });
    }
  }
  if (z > 0) drawNucleus(ctx, c, x, y, z, o);
  return n ? ringR(n - 1, r0, dr) : 0;
}

// -- the shell record --------------------------------------------------------------

/**
 * One row of the fill record: which shell, how full, and a tick when it cannot
 * take another. Drawn inside a card the caller has already laid down.
 */
export function drawShellRow(ctx, c, x, y, w, zi, n, o = {}) {
  const cap = SHELL_CAP[zi];
  const col = o.col ?? c.water;
  ctx.fillStyle = n >= cap ? c.good : c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.label ?? `shell ${zi + 1}`, x, y);
  const x0 = x + (o.labelW ?? 58), x1 = x + w - (o.textW ?? 58);
  stadium(ctx, x0, y - 9, x1 - x0, 18);
  ctx.fillStyle = c.raised;
  ctx.fill();
  // The pips shrink with the track, so a card this narrow still shows all eight.
  const step = Math.min(14, (x1 - x0 - 12) / Math.max(3, cap));
  const pr = Math.max(2.4, Math.min(5, step * 0.36));
  for (let j = 0; j < n; j++) {
    const px = x0 + pr + 3 + j * step;
    if (px > x1 - pr - 2) break;
    ctx.beginPath();
    ctx.arc(px, y, pr, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.textAlign = 'right';
  ctx.font = font(c, 800, 14);
  ctx.fillStyle = n >= cap ? c.good : c.label;
  ctx.fillText(n >= cap ? `${n} full` : `${n} / ${cap}`, x + w, y);
}

/** The fill record for the outermost shells an atom has, plus the next one. */
export function drawShellRows(ctx, c, x, y, w, z, e, o = {}) {
  const sh = shellsFor(e);
  const total = Math.min(SHELL_CAP.length, sh.length + (o.next ?? 1));
  const from = Math.max(0, total - 3);
  for (let i = from; i < total; i++) {
    drawShellRow(ctx, c, x, y + 14 + (i - from) * 26, w, i, i < sh.length ? sh[i] : 0, { col: o.col });
  }
  return (total - from) * 26 + 28;
}

// -- the model the builder drives ---------------------------------------------------

/**
 * One atom being filled: protons decide the element, electrons decide the
 * shells. Nothing here ever moves on its own; the learner adds, or a run walks
 * the elements in turn. step() is a no-op once nothing is happening, so a parked
 * loop and a running one agree.
 */
export class ShellAtom {
  constructor() { this.reset(1, 1); }

  reset(z = 1, e = 1) {
    this.z = z;
    this.e = e;
    this.flying = [];
    this.runZ = 0;
    this.end = 0;
    this.spawn = 0;
    this.hold = 0;
    return this;
  }

  get shells() { return shellsFor(this.e); }
  get outer() { return outerOf(this.e); }
  get busy() { return this.flying.length > 0 || this.runZ > 0; }
  get outerFull() { const sh = this.shells; return sh.length > 0 && sh[sh.length - 1] >= SHELL_CAP[sh.length - 1]; }

  /** Where a new electron lands, or null when the atom is as big as this lesson gets. */
  _nextSlot() {
    if (this.e >= MAX_Z) return null;
    const s = slotsOf(this.e + 1);
    return s[this.e] ?? null;
  }

  /** One more electron, flying out to its place. */
  add() {
    const s = this._nextSlot();
    if (!s) return false;
    this.e += 1;
    this.flying.push({ zi: s.zi, j: s.j, t: 0 });
    return true;
  }

  /**
   * Fill the shell the atom is on: keep adding elements (a proton each) until
   * that shell cannot take another. Hydrogen fills shell one; helium is already
   * full, so it starts shell two and runs on to neon.
   */
  fill() {
    if (this.busy) return false;
    const sh = this.shells;
    const zi = sh.length && sh[sh.length - 1] < SHELL_CAP[sh.length - 1] ? sh.length - 1 : sh.length;
    return this.runTo(filledAt(zi));
  }

  /** Move to an element: as many protons as electrons, all at once. */
  setElement(z) {
    const zz = Math.max(1, Math.min(MAX_Z, Math.round(z)));
    this.z = zz;
    this.e = zz;
    this.flying = [];
    this.runZ = 0;
  }

  /** Walk the elements on from here, one at a time, up to end. */
  runTo(end = MAX_Z) {
    if (this.busy) return false;
    this.end = Math.min(MAX_Z, Math.round(end));
    if (this.z + 1 > this.end) return false;
    this.runZ = this.z + 1;
    this.hold = 0;
    return true;
  }

  step(d) {
    if (!this.busy) return null;
    for (const f of this.flying) f.t = Math.min(FLY_S, f.t + d);
    this.flying = this.flying.filter((f) => f.t < FLY_S);
    if (this.runZ > 0) {
      this.hold += d;
      if (this.hold >= (this.flying.length ? 0.1 : 0.4)) {
        this.hold = 0;
        if (this.runZ > this.end) { this.runZ = 0; return 'done'; }
        this.z = this.runZ;
        const s = this._nextSlot();
        if (s) { this.e += 1; this.flying.push({ ...s, t: 0 }); }
        this.runZ += 1;
      }
    }
    return null;
  }
}

// -- the one-shell world (the what-if) -------------------------------------------------

/** With no shell limit every electron is on the outside, so the count is the whole atom. */
export function oneShellOuter(z) { return z; }

/**
 * The ring a one-shell atom needs to hold n electrons on it. The slope is set
 * by the largest atom the lesson draws, potassium at 19: its ring has to fit
 * between the name chip and the shelf in ShellFillerScene-no-shells, so 44 is
 * about as big as it can be while lithium's is still a ring you can see.
 */
export const oneShellR = (n) => 10 + n * 1.8;

/** Where the chart tiles sit once the columns have collapsed into one long row. */
export function rowSlot(i, x, y, w, s, gap) {
  const pitch = s + gap;
  return { x: x + i * pitch, y, w: s, h: s, cx: x + i * pitch + s / 2 };
}
export const rowPitch = (s, gap) => s + gap;

/** The same chart, laid out as one long row: no columns, nothing to line up. */
export function drawRow(ctx, c, x, y, s, k, o = {}) {
  const gap = o.gap ?? 4;
  for (const a of ELEMENTS) {
    const r = rowSlot(a.z - 1, x, y, o.w ?? 0, s, gap);
    const kk = k?.[a.z] ?? 1;
    const w = s * kk, h = (s + 12) * kk;
    const bx = r.cx - w / 2, by = y - 6 * kk;
    const col = elCol(c, a.z);
    rrect(ctx, bx, by + 3, w, h, 7);
    ctx.fillStyle = darken(col, 0.32);
    ctx.fill();
    rr(ctx, bx, by, w, h, 7);
    ctx.fillStyle = col;
    ctx.fill();
    if (o.sel === a.z) {
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const badge = mix(col, c.bgDeep, 0.72);
    rr(ctx, r.cx - 13, by + h - 19, 26, 15, 5);
    ctx.fillStyle = badge;
    ctx.fill();
    ctx.fillStyle = inkOn(c, badge);
    ctx.font = font(c, 800, 14, true);
    ctx.fillText(String(oneShellOuter(a.z)), r.cx, by + h - 11);
    ctx.fillStyle = inkOn(c, col);
    ctx.font = font(c, 800, Math.max(14, Math.round(14 * Math.max(0.86, kk))), true);
    ctx.fillText(a.sym, r.cx, by + 9);
  }
  return { h: s + 12, pitch: rowPitch(s, gap) };
}
