/**
 * OpenerKit - presets for lesson openers (ColdOpenScene configs, format: ColdOpenScene.md,
 * section "Lesson openers"). Course-local; no engine code. Each preset returns layers (an array),
 * so a scene is `layers: [...cast('kabir-peer', 'right'), ...flame([672, 552])]`.
 *
 * World units are the backdrop's pixels (1344 x 768). Every backdrop prompt asks for one plain
 * empty surface across the width with its top edge at SURF (72 % down), so presets that stand
 * on "the table" use y = SURF unless told otherwise.
 *
 * Rules: tokens only (the `tones` the scene hands to draw), no clock, no Math.random. Everything
 * drawn is a pure function of the film time t.
 */

export const WORLD = [1344, 768];
export const SURF = 552;
export const MID = 672;
const ART = '../../media/cold-open/';
export const art = (name) => ART + name + '.webp';

// -- small maths -----------------------------------------------------------------------------

const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
export const hz = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };

/** Value of a number or keys [[t, v], ...] at time t (smooth between keys). */
export function kv(keys, t, dflt = 0) {
  if (keys == null) return dflt;
  if (typeof keys === 'number') return keys;
  if (!keys.length) return dflt;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t <= b[0]) return lerp(a[1], b[1], sm(cl((t - a[0]) / Math.max(1e-6, b[0] - a[0]))));
  }
  return keys[keys.length - 1][1];
}

function blob(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }

// -- the film ----------------------------------------------------------------------------------

/**
 * The OPEN config for a lesson opener. `question` is the closing line (<= 9 words); it is split
 * into two balanced lines and its last word is set in gold. Default length 10 s + 2 s tail.
 */
export function opener({ backdrop, question, duration = 10, tail = 2, camera, night, layers, letters = {} }) {
  const words = question.split(/\s+/).filter(Boolean);
  let cut = words.length, best = 1e9;
  if (words.length > 3) {
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' ').length, b = words.slice(i).join(' ').length;
      if (Math.abs(a - b) < best) { best = Math.abs(a - b); cut = i; }
    }
  }
  const tag = (w, i) => (i === words.length - 1 ? [w, 'gold'] : [w]);
  const all = words.map(tag);
  const lines = cut < words.length ? [all.slice(0, cut), all.slice(cut)] : [all];
  return {
    world: WORLD,
    backdrop,
    duration,
    tail,
    camera: camera || [[0, MID, 400, 1.0]],
    night: night || [[0, 0]],
    layers,
    letters: { at: [0.5, 0.15], size: 46, t0: duration - 2.3, per: 0.13, lines, ...letters },
  };
}

// -- cast and props (the owner's cutouts, as they are) ------------------------------------------

/**
 * A cast cutout that slides in from a frame edge at time t and sits on the bottom edge.
 * side 'left' | 'right'; h = fraction of the frame height. `swap: [pose, t]` crossfades to a
 * second pose at t (same place); `out` fades the cast away at that time.
 */
export function cast(pose, side = 'right', { t = 0.6, h = 0.42, swap, out, id } = {}) {
  const r = side !== 'left';
  const base = {
    space: 'screen', at: [r ? 1 : 0, 1], anchor: [r ? 1 : 0, 1], h,
    x: [[t, r ? 0.5 : -0.5], [t + 0.8, 0, 'back']],
  };
  const fade = (from, to) => [[from - 0.25, from === 0 ? 1 : 0], [from, 1], ...(to ? [[to - 0.2, 1], [to, 0]] : [])];
  const L = [{ ...base, id: id || 'cast-' + pose, src: art(pose), alpha: swap ? [[swap[1] - 0.15, 1], [swap[1], 0]] : (out ? fade(0, out) : 1) }];
  if (swap) L.push({ ...base, id: (id || 'cast-' + pose) + '-2', src: art(swap[0]), alpha: [[swap[1] - 0.15, 0], [swap[1], 1]] });
  return L;
}

/** A prop cutout in the world. Extra motion keys (x, y, scale, rot, alpha, bob) pass through. */
export function prop(name, at, { h = 120, anchor = [0.5, 1], ...rest } = {}) {
  return [{ id: 'prop-' + name, src: art(name), at, anchor, h, ...rest }];
}

// -- flame: the diya, its flame lit at t0 ---------------------------------------------------------

/** The owner's diya, standing at `at` (bottom middle). The flame is the art's own, flickering. */
export function flame(at, { t0 = 0.4, h = 90, light = 300, out = null } = {}) {
  const bodyH = h * 0.57;   // the crop below the flame
  // out: the time the flame dies (it shrinks, its glow fades, a wisp of smoke rises)
  const glowA = [[t0, 0], [t0 + 0.5, 1], ...(out != null ? [[out, 1], [out + 0.5, 0]] : [])];
  const sc = [[t0, 0], [t0 + 0.45, 1, 'back'], ...(out != null ? [[out, 1], [out + 0.45, 0]] : [])];
  const L = [
    { id: 'diya', src: art('prop-diya'), crop: [0, 0.43, 1, 1], at, anchor: [0.5, 1], h: bodyH },
    { id: 'diya-glow', kind: 'glow', front: true, at: [at[0], at[1] - bodyH * 0.95], r: h * 2.6, tone: 'warm',
      alpha: glowA },
    { id: 'diya-flame', front: true, src: art('prop-diya'), crop: [0.377, 0.02, 0.658, 0.43],
      on: ['diya', 0.5175, 0.04], anchor: [0.5, 1], h: h * 0.72, flicker: 1, light, lightAt: 0.5,
      scale: sc },
  ];
  if (out != null) L.push({ id: 'diya-smoke', kind: 'smoke', front: true, at: [at[0] + h * 0.02, at[1] - bodyH * 1.05], t0: out + 0.2, dur: 2.4, rise: h * 1.6 });
  return L;
}

// -- drops: oil, water, ghee ---------------------------------------------------------------------

/**
 * Drops that fall from `from` (y above) onto a surface at `at` and then STAY as beads on it,
 * drifting a little and never spreading (oil on water). xs = landing offsets, one per time.
 */
export function drops(at, { times = [1, 1.8, 2.6], xs = [-60, 30, 90], from = 260, r = 14, tone = 'gold', stay = true } = {}) {
  const L = times.map((t0, i) => ({
    id: 'drop' + i, kind: 'drops', at: [at[0] + xs[i % xs.length], at[1] - from], to: [0, from],
    times: [t0], dur: 0.55, r, tone,
  }));
  if (stay) {
    L.push({ id: 'beads', kind: 'draw', at, draw(ctx, { t, tones }) {
      times.forEach((t0, i) => {
        const age = t - t0 - 0.55;
        if (age < 0) return;
        const grow = sm(cl(age / 0.4));
        const x = xs[i % xs.length] + Math.sin(t * 0.9 + i * 2) * 6;
        const rr = r * (0.7 + 0.5 * grow);
        ctx.fillStyle = tones[tone] || tones.gold;
        ctx.beginPath(); ctx.ellipse(x, 0, rr * 1.25, rr * 0.55, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = tones.lite; ctx.globalAlpha *= 0.55;
        ctx.beginPath(); ctx.ellipse(x - rr * 0.4, -rr * 0.15, rr * 0.3, rr * 0.14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha /= 0.55;
      });
    } });
  }
  return L;
}

// -- vessels and pouring -------------------------------------------------------------------------

/** A jar drawn at `at` (bottom middle), filled to `level` (0..1, number or keys) in `tone`. */
export function vessel(id, at, { w = 120, h = 150, level = 1, tone = 'gold' } = {}) {
  return [{ id, kind: 'draw', at, draw(ctx, { t, tones }) {
    const f = cl(kv(level, t, 1));
    const glass = tones.glass, r = w * 0.12;
    if (f > 0.005) {
      ctx.fillStyle = tones[tone] || tones.gold;
      ctx.fillRect(-w / 2 + 6, -6 - (h - 18) * f, w - 12, (h - 18) * f);
    }
    ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.strokeStyle = glass;
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h); ctx.lineTo(-w / 2, -r); ctx.quadraticCurveTo(-w / 2, 0, -w / 2 + r, 0);
    ctx.lineTo(w / 2 - r, 0); ctx.quadraticCurveTo(w / 2, 0, w / 2, -r); ctx.lineTo(w / 2, -h);
    ctx.stroke();
    ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-w / 2 - 6, -h); ctx.lineTo(w / 2 + 6, -h); ctx.stroke();
  } }];
}

/**
 * A stream that falls from `from` to `to` (world points) while `on` is true: on = [[t0, t1], ...].
 * Grains (or a liquid thread with `liquid: true`) in `tone`.
 */
export function pour(id, from, to, { on = [[1, 2]], tone = 'gold', liquid = false, n = 14 } = {}) {
  return [{ id, kind: 'draw', front: false, at: from, draw(ctx, { t, tones }) {
    const dx = to[0] - from[0], dy = to[1] - from[1];
    ctx.fillStyle = tones[tone] || tones.gold;
    ctx.strokeStyle = ctx.fillStyle;
    for (const [t0, t1] of on) {
      if (t < t0 || t > t1 + 0.5) continue;
      if (liquid) {
        const head = cl((t - t0) / 0.5), tailU = cl((t - t1) / 0.5);
        ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(dx * tailU * tailU * 0.3, dy * tailU * tailU);
        ctx.quadraticCurveTo(dx * 0.15, dy * 0.4 * Math.max(head, tailU), dx * head, dy * head * head);
        ctx.stroke();
        continue;
      }
      for (let i = 0; i < n; i++) {
        const u = ((t - t0) * 1.6 + i / n) % 1;
        const born = t0 + (i / n) / 1.6;
        if (t < born || t - u / 1.6 > t1) continue;
        const e = u * u;
        blob(ctx, dx * e * 0.6 + dx * 0.4 * u + (hz(i, 1) - 0.5) * 10, dy * e, 4 + 2 * hz(i, 2));
      }
    }
  } }];
}

// -- weigh: a two-pan balance with tokens on its pans ----------------------------------------------

const beamTilt = (left, right, full, t) => Math.max(-1, Math.min(1, (kv(left, t) - kv(right, t)) / full)) * 0.24;

/**
 * Where a pan of `weigh(at, opts)` is at time t: the world point of the pan's floor (things
 * standing on that pan stand there). side -1 = left, 1 = right. Use it in a draw layer so a
 * glass, a jar or a seed rides the pan as the beam tips.
 */
export function panAt(at, { w = 420, left = 0, right = 0, full = 6 } = {}, side = -1, t = 0) {
  const tilt = beamTilt(left, right, full, t);
  const ex = Math.cos(tilt) * w / 2, ey = Math.sin(tilt) * w / 2;
  return side < 0 ? [at[0] - ex, at[1] - 230 + ey + 120] : [at[0] + ex, at[1] - 230 - ey + 120];
}

/**
 * A beam balance standing on `at`. left / right: token counts on each pan (number or keys).
 * The beam tips toward the heavier pan, saturating at `full` tokens of difference.
 * coins: false draws no coins (the scene puts glasses or a seed on the pans with panAt).
 */
export function weigh(at, { w = 420, left = 0, right = 0, full = 6, tone = 'gold', coins = true } = {}) {
  return [{ id: 'balance', kind: 'draw', at, draw(ctx, { t, tones }) {
    const nl = Math.round(kv(left, t)), nr = Math.round(kv(right, t));
    const tilt = beamTilt(left, right, full, t);
    const post = 230, arm = w / 2, pan = w * 0.34;
    const ink = tones.dark, metal = tones.glass;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // base and post
    ctx.fillStyle = metal;
    ctx.beginPath(); ctx.ellipse(0, -6, 70, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-7, -post, 14, post - 8);
    // beam
    const ex = Math.cos(tilt) * arm, ey = Math.sin(tilt) * arm;
    ctx.strokeStyle = metal; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(-ex, -post + ey); ctx.lineTo(ex, -post - ey); ctx.stroke();
    ctx.fillStyle = tones[tone] || tones.gold; blob(ctx, 0, -post, 11);
    // pans hang straight down from each end
    const hang = 120;
    for (const [sx, sy, n] of [[-ex, -post + ey, nl], [ex, -post - ey, nr]]) {
      ctx.strokeStyle = metal; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - pan / 2, sy + hang); ctx.moveTo(sx, sy); ctx.lineTo(sx + pan / 2, sy + hang); ctx.stroke();
      ctx.fillStyle = metal;
      ctx.beginPath(); ctx.ellipse(sx, sy + hang, pan / 2 + 8, 14, 0, 0, Math.PI); ctx.fill();
      // tokens: a heap of coins, flat ellipses stacked in a mound (coins: false = the pans carry
      // other things, drawn by the scene at panAt(); the counts then only tip the beam)
      for (let i = 0; i < (coins ? n : 0); i++) {
        const row = Math.floor(Math.sqrt(i * 1.6)), k = i - Math.floor(row * row / 1.6);
        const x = sx + (hz(i, 3) - 0.5) * (pan - 30 - row * 22);
        const y = sy + hang - 6 - row * 9 - k * 0.2;
        ctx.fillStyle = ink; ctx.globalAlpha *= 0.5;
        ctx.beginPath(); ctx.ellipse(x, y + 3, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha /= 0.5;
        ctx.fillStyle = tones[tone] || tones.gold;
        ctx.beginPath(); ctx.ellipse(x, y, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  } }];
}

// -- cells: one cell that splits 1 -> 2 -> 4 -> 8 -----------------------------------------------

/**
 * Cells at `at` that split at each time in `splits` (1, 2, 4, 8 ...). threads > 0 draws that
 * many coloured threads in each cell; before a split they double, line up, and pull apart, so
 * each daughter gets one of every colour.
 */
export function cells(at, { r = 90, splits = [3], threads = 0, gap = 2.4, tone = 'leaf' } = {}) {
  const TH = ['flame', 'water', 'gold', 'lite'];
  return [{ id: 'cells', kind: 'draw', at, draw(ctx, { t, tones }) {
    let gen = 0;
    while (gen < splits.length && t >= splits[gen] + 1.2) gen++;
    const n = 1 << gen;
    const s = splits[gen];
    const u = s == null ? 0 : sm(cl((t - s) / 1.2));        // split in progress, eased
    const prep = s == null ? 0 : cl((t - (s - gap)) / gap); // copy + line up, before the split
    const last = gen > 0 ? splits[gen - 1] + 1.2 : -1e9;
    const relax = 1 - sm(cl((t - last) / 1.2));             // threads loosen after a split
    const rr = r / Math.pow(Math.SQRT2, gen), rN = rr / Math.SQRT2;
    const span = rr * 2.3, spanN = rN * 2.3;
    const col = tones[tone] || tones.leaf;
    for (let c = 0; c < n; c++) {
      const cx = (c - (n - 1) / 2) * span;
      // the two lobes slide to where the next generation's cells sit, shrinking to their size
      const lobes = [0, 1].map((j) => lerp(0, (2 * c + j - (2 * n - 1) / 2) * spanN - cx, u));
      const lr = lerp(rr, rN, u);
      const shape = () => {
        ctx.beginPath();
        if (u <= 0) ctx.arc(cx, 0, rr, 0, Math.PI * 2);
        else for (const d of lobes) { ctx.moveTo(cx + d + lr, 0); ctx.arc(cx + d, 0, lr, 0, Math.PI * 2); }
      };
      shape();
      ctx.fillStyle = col; ctx.globalAlpha *= 0.35; ctx.fill(); ctx.globalAlpha /= 0.35;
      shape();
      ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.stroke();
      // the threads
      ctx.lineCap = 'round'; ctx.lineWidth = Math.max(4, rr * 0.09);
      for (let k = 0; k < threads; k++) {
        ctx.strokeStyle = tones[TH[k % TH.length]];
        const len = rr * 0.42;
        const lx = (hz(c * 7 + k, 1) - 0.5) * rr * 0.9, ly = (hz(c * 7 + k, 2) - 0.5) * rr * 0.9;
        const line = Math.max(sm(cl(prep * 2 - 0.8)), relax);
        const y = lerp(ly, (k - (threads - 1) / 2) * rr * 0.4, line);
        const x0 = lerp(lx, 0, line);
        const twin = sm(cl(prep * 2.2));
        for (const side of twin > 0.02 ? [-1, 1] : [0]) {
          const off = side * lerp(3, 6, line) + (side ? lobes[side > 0 ? 1 : 0] : 0);
          const a = (hz(c * 7 + k, 3) - 0.5) * 1.6 * (1 - line);
          const fade = side === 1 ? Math.max(0.02, twin) : 1;
          ctx.globalAlpha *= fade;
          ctx.beginPath();
          ctx.moveTo(cx + x0 + off - Math.sin(a) * len / 2 * (1 - line), y - Math.cos(a) * len / 2 * (1 - line));
          ctx.lineTo(cx + x0 + off + Math.sin(a) * len / 2 * (1 - line), y + Math.cos(a) * len / 2 * (1 - line));
          if (line > 0) { ctx.moveTo(cx + x0 + off, y - len * 0.22 * line); ctx.lineTo(cx + x0 + off, y + len * 0.22 * line); }
          ctx.stroke();
          ctx.globalAlpha /= fade;
        }
      }
    }
  } }];
}

// -- zip: a fast signal racing along a nerve-like curve --------------------------------------------

/** A bright pulse that runs from `from` to `to` (world points) in dur seconds, from t0, along a
 *  gentle curve, leaving a fading trail; the path shows faintly from t0 - 0.4 and fades after the run. */
export function zip(id, from, to, { t0 = 3, dur = 0.5, bend = -80, tone = 'gold', back = false } = {}) {
  const pt = (u) => {
    const mx = (from[0] + to[0]) / 2, my = (from[1] + to[1]) / 2 + bend;
    const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u;
    return [a * from[0] + b * mx + c * to[0] - from[0], a * from[1] + b * my + c * to[1] - from[1]];
  };
  return [{ id, kind: 'draw', front: true, at: from, draw(ctx, { t, tones }) {
    const end = t0 + dur * (back ? 2 : 1) + 0.15;
    const seen = cl((t - t0 + 0.4) / 0.4) * (1 - cl((t - end - 0.3) / 0.6));   // the path fades after the run
    if (seen <= 0) return;
    ctx.strokeStyle = tones.lite; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.globalAlpha *= 0.35 * seen;
    ctx.beginPath();
    for (let i = 0; i <= 30; i++) { const [x, y] = pt(i / 30); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.stroke();
    ctx.globalAlpha /= 0.35 * seen;
    const runs = back ? [[t0, false], [t0 + dur + 0.15, true]] : [[t0, false]];
    for (const [s, rev] of runs) {
      const u = (t - s) / dur;
      if (u < 0 || u > 1.6) continue;
      for (let j = 0; j < 10; j++) {
        const uj = u - j * 0.035;
        if (uj < 0 || uj > 1) continue;
        const [x, y] = pt(rev ? 1 - uj : uj);
        ctx.fillStyle = tones[tone] || tones.gold;
        ctx.globalAlpha *= (1 - j / 10) * cl(1.6 - u);
        blob(ctx, x, y, 11 - j * 0.8);
        ctx.globalAlpha /= (1 - j / 10) * cl(1.6 - u) || 1;
      }
    }
  } }];
}

// -- seedling: a young plant in a pot that wilts and stands again ---------------------------------

/** A seedling in a clay pot standing at `at`. droop 0 = upright, 1 = wilted (number or keys). */
export function seedling(at, { h = 220, droop = 0 } = {}) {
  return [{ id: 'seedling', kind: 'draw', at, draw(ctx, { t, tones }) {
    const d = cl(kv(droop, t));
    const pw = h * 0.55, ph = h * 0.36;
    // stem: a curve that bends over as it droops
    const tipX = lerp(0, h * 0.42, d), tipY = lerp(-ph - h, -ph - h * 0.48, d);
    const cX = lerp(0, h * 0.05, d), cY = -ph - h * lerp(0.55, 0.75, d);
    ctx.strokeStyle = tones.leaf; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -ph + 4); ctx.quadraticCurveTo(cX, cY, tipX, tipY); ctx.stroke();
    // two leaves at the tip: held out, or hanging
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(tipX, tipY); ctx.rotate(s * lerp(1.0, 2.5, d) + lerp(0, 0.5, d));
      ctx.fillStyle = tones.leaf;
      ctx.beginPath(); ctx.ellipse(0, -h * 0.17, h * 0.07, h * 0.17, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // the pot
    ctx.fillStyle = tones.warm;
    ctx.beginPath(); ctx.moveTo(-pw / 2, -ph); ctx.lineTo(pw / 2, -ph); ctx.lineTo(pw * 0.38, 0); ctx.lineTo(-pw * 0.38, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = tones.dark; ctx.globalAlpha *= 0.25;
    ctx.fillRect(-pw / 2 - 6, -ph - 4, pw + 12, 18);
    ctx.globalAlpha /= 0.25;
    ctx.fillStyle = tones.warm; ctx.fillRect(-pw / 2 - 6, -ph - 8, pw + 12, 14);
  } }];
}

// -- bowl: a wide steel bowl seen from the front, its liquid surface at `at` --------------------

/** A wide bowl whose liquid surface (an ellipse) is centred on `at`; the bowl hangs below it. */
export function bowl(at, { w = 420, deep = 120, tone = 'gold' } = {}) {
  return [{ id: 'bowl', kind: 'draw', at, draw(ctx, { tones }) {
    ctx.fillStyle = tones[tone] || tones.gold;
    ctx.globalAlpha *= 0.8;
    ctx.beginPath(); ctx.ellipse(0, 0, w / 2 - 10, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha /= 0.8;
    ctx.fillStyle = tones.glass;
    ctx.beginPath();
    ctx.moveTo(-w / 2, -6);
    ctx.bezierCurveTo(-w / 2 + 10, deep, w / 2 - 10, deep, w / 2, -6);
    ctx.bezierCurveTo(w / 4, 34, -w / 4, 34, -w / 2, -6);
    ctx.fill();
    ctx.strokeStyle = tones.lite; ctx.globalAlpha *= 0.5; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-w * 0.36, 30); ctx.quadraticCurveTo(-w * 0.3, deep * 0.62, -w * 0.18, deep * 0.72); ctx.stroke();
    ctx.globalAlpha /= 0.5;
  } }];
}

// -- sun and ring --------------------------------------------------------------------------------

/** The sun (a warm glow) moving along keys [[t, x, y], ...] in world px. alpha < 1: a patch of light. */
export function sun(path, { r = 260, tone = 'gold', alpha = 1 } = {}) {
  return [{ id: 'sun', kind: 'glow', front: true, at: [0, 0], r, tone, alpha,
    x: path.map(([t, x]) => [t, x]), y: path.map(([t, , y]) => [t, y]) }];
}

/** A ring that opens once at t0 around `at`: "look here". */
export function ring(at, { t0 = 5, r = 120, tone = 'gold' } = {}) {
  return [{ id: 'ring-' + t0, kind: 'ring', front: true, at, t0, r, tone }];
}

/** A gust of air crossing `at` from t0 for dur seconds (n light strokes over `spread` px). */
export function gust(at, { t0 = 3, dur = 1.4, span = 700, spread = 220, n = 5 } = {}) {
  return [{ id: 'gust-' + t0, kind: 'wind', front: true, at, t0, dur, span, spread, n }];
}

// -- bubbles: gas rising through a liquid ---------------------------------------------------------

/**
 * Bubbles born at `at` (world px, e.g. the floor of a glass) from t0 for `dur` seconds, across the
 * width `w`. Each climbs `rise` px with a small sway and a little growth, then pops. n bubbles.
 */
export function bubbles(at, { t0 = 1, dur = 3, n = 12, r = 9, rise = 150, w = 90, tone = 'lite' } = {}) {
  return [{ id: 'bubbles-' + t0, kind: 'draw', at, draw(ctx, { t, tones }) {
    const T = rise / 240;   // seconds per climb
    const A = ctx.globalAlpha;
    for (let i = 0; i < n; i++) {
      const u = (t - t0 - hz(i, 11) * dur) / T;
      if (u < 0 || u > 1) continue;
      const rr = r * (0.45 + 0.55 * hz(i, 13)) * (0.7 + 0.3 * u);
      const x = (hz(i, 12) - 0.5) * w + Math.sin(u * 6 + i * 1.7) * 7 * u;
      const y = -rise * (0.15 * u * u + 0.85 * u);
      const a = A * Math.min(1, u / 0.12) * Math.min(1, (1 - u) / 0.1);
      ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2);
      ctx.fillStyle = tones[tone] || tones.lite; ctx.globalAlpha = a * 0.25; ctx.fill();
      ctx.strokeStyle = tones.lite; ctx.lineWidth = 2.5; ctx.globalAlpha = a * 0.85; ctx.stroke();
      ctx.fillStyle = tones.lite; ctx.globalAlpha = a;
      ctx.beginPath(); ctx.arc(x - rr * 0.3, y - rr * 0.3, rr * 0.25, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = A;
  } }];
}

// -- steam: vapour rising while something is hot, or drying ---------------------------------------

/**
 * Wisps of vapour rising from `at` from t0 until t1 (the last ones finish their climb). n wisps
 * over the width `w`; each is reborn every `period` seconds, climbing `rise` px as it thins out.
 */
export function steam(at, { t0 = 1, t1 = 5, n = 5, rise = 120, w = 120, period = 1.6, a = 0.4 } = {}) {
  return [{ id: 'steam-' + t0, kind: 'draw', at, draw(ctx, { t, tones }) {
    const A = ctx.globalAlpha;
    ctx.fillStyle = tones.lite;
    for (let i = 0; i < n; i++) {
      const start = t0 + hz(i, 21) * period;
      if (t < start) continue;
      const age = (t - start) % period;
      if (t - age > t1) continue;
      const u = age / period;
      const k = a * Math.sin(Math.PI * Math.min(1, u * 1.15));
      for (let j = 0; j < 3; j++) {
        const uj = Math.max(0, u - j * 0.09);
        ctx.globalAlpha = A * k * (1 - j * 0.25);
        ctx.beginPath(); ctx.arc((hz(i, 22) - 0.5) * w + Math.sin(uj * 4.5 + i * 2) * 12 * uj, -rise * uj, 5 + 11 * uj, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = A;
  } }];
}

// -- sticks: a ball-and-stick model with one centre and any number of arms --------------------

/** The four arms of a tetrahedron seen from the side: [angle in degrees, length in the picture]
 *  (0 = right, 90 = down). Up, lower-left, lower-right, and one toward the viewer (shorter). */
export const TETRA = [[-90, 1], [158, 0.94], [22, 0.94], [112, 0.6]];

/**
 * A centre ball (radius r in `tone`) with arms. Each arm:
 *   { a, len, show, r, tone, w, stick, cloud, front }
 * a: its angle in degrees (a number or keys); len: its length; show: 0..1 (number or keys): the
 * arm grows out of the ball; r: a ball at its tip (omit for a bare stick) in `tone`; w, stick:
 * the stick's width and tone; cloud: a fat pale lobe instead of a stick (an unshared pair);
 * front: drawn over the centre ball (the arm that points at the viewer).
 * Other layer fields (alpha, x, y) pass through.
 */
export function sticks(at, { r = 34, tone = 'water', arms = [], ...rest } = {}) {
  const order = arms.map((a, i) => [a.front ? 2 : 0, i]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  return [{ id: 'sticks', kind: 'draw', at, ...rest, draw(ctx, { t, tones }) {
    const A = ctx.globalAlpha;
    const grow = (a) => cl(kv(a.show, t, 1));
    const tip = (a) => { const d = Math.PI * kv(a.a, t, 0) / 180, L = a.len * grow(a); return [Math.cos(d) * L, Math.sin(d) * L]; };
    const arm = (a) => {
      const g = grow(a);
      if (g <= 0.01) return;
      const [x, y] = tip(a);
      ctx.globalAlpha = A * g;
      ctx.lineCap = 'round';
      if (a.cloud) {
        const L = Math.hypot(x, y);
        ctx.save(); ctx.rotate(Math.atan2(y, x));
        // a pale lobe with a grey edge, so it reads on a light wall and on a dark one
        ctx.fillStyle = tones.lite; ctx.globalAlpha = A * g * 0.7;
        ctx.beginPath(); ctx.ellipse(L * 0.62, 0, L * 0.5, L * 0.3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = A * g * 0.5; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.stroke();
        ctx.restore();
        return;
      }
      const w = a.w || 12;
      ctx.strokeStyle = tones.dark; ctx.lineWidth = w + 5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(x, y); ctx.stroke();
      ctx.strokeStyle = tones[a.stick || 'lite']; ctx.lineWidth = w; ctx.stroke();
      if (a.r) {
        const col = tones[a.tone || tone] || tones.water;
        ctx.fillStyle = tones.dark; ctx.globalAlpha = A * g * 0.35; blob(ctx, x, y + 2, a.r + 3);
        ctx.globalAlpha = A * g; ctx.fillStyle = col; blob(ctx, x, y, a.r);
        ctx.fillStyle = tones.lite; ctx.globalAlpha = A * g * 0.5; blob(ctx, x - a.r * 0.3, y - a.r * 0.3, a.r * 0.28);
      }
    };
    for (const [, i] of order) if (!arms[i].front) arm(arms[i]);
    const col = tones[tone] || tones.water;
    ctx.fillStyle = tones.dark; ctx.globalAlpha = A * 0.35; blob(ctx, 0, 3, r + 3);
    ctx.globalAlpha = A; ctx.fillStyle = col; blob(ctx, 0, 0, r);
    ctx.fillStyle = tones.lite; ctx.globalAlpha = A * 0.45; blob(ctx, -r * 0.3, -r * 0.32, r * 0.26);
    for (const [, i] of order) if (arms[i].front) arm(arms[i]);
    ctx.globalAlpha = A;
  } }];
}

// -- heat: a bed of fire under a row of pots --------------------------------------------------------

/**
 * A bed of fire along the width `w` with its base at `at` (world px): n tongues of flame that
 * flicker (a pure function of t), lit from t0. Five warm glows along the bed also open holes in
 * the night (`light`), so the fire lights whatever stands over it.
 */
export function heat(at, { w = 600, t0 = 0.3, h = 70, n = 14, tone = 'flame', light = 260 } = {}) {
  const L = [{ id: 'heat', kind: 'draw', front: true, at, draw(ctx, { t, tones }) {
    const on = cl((t - t0) / 0.5);
    if (on <= 0.01) return;
    const A = ctx.globalAlpha;
    ctx.fillStyle = tones.warm; ctx.globalAlpha = A * on * 0.5;
    ctx.beginPath(); ctx.ellipse(0, 0, w / 2 + 10, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A * on;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (w * i) / (n - 1) + (hz(i, 33) - 0.5) * 10;
      const H = h * (0.45 + 0.55 * hz(i, 34)) * (0.62 + 0.38 * Math.abs(Math.sin(t * (5 + 3 * hz(i, 31)) + hz(i, 32) * 6.28)));
      const lean = Math.sin(t * 3.1 + i) * 0.12, hw = 9 + 5 * hz(i, 35);
      const tongue = (hh, k) => {
        ctx.beginPath(); ctx.moveTo(x - hw * k, 0);
        ctx.quadraticCurveTo(x - hw * k + lean * hh, -hh * 0.55, x + lean * hh * 1.6, -hh);
        ctx.quadraticCurveTo(x + hw * k + lean * hh, -hh * 0.55, x + hw * k, 0);
        ctx.fill();
      };
      ctx.fillStyle = tones[tone] || tones.flame; tongue(H, 1);
      ctx.fillStyle = tones.gold; tongue(H * 0.55, 0.5);
    }
    ctx.globalAlpha = A;
  } }];
  for (let k = 0; k < 5; k++) {
    L.push({ id: 'heat-light' + k, kind: 'glow', front: true, at: [at[0] - w / 2 + (w * k) / 4, at[1] - h * 0.4], r: 190, tone: 'warm', lightAt: 0, light, alpha: [[t0, 0], [t0 + 0.5, 1]] });
  }
  return L;
}

// -- thermo: a glass thermometer whose column rises with `level` ------------------------------------

/**
 * A thermometer standing at `at` (the bottom of its bulb), h tall. level: 0..1 (number or keys) =
 * the column's height. mark: a fraction where a gold tick sits (a reading to compare), or null.
 */
export function thermo(at, { h = 200, level = 0.2, tone = 'flame', mark = null, id = 'thermo' } = {}) {
  return [{ id, kind: 'draw', at, draw(ctx, { t, tones }) {
    const f = cl(kv(level, t, 0.2)), br = h * 0.09, tw = h * 0.07, top = -h, low = -br * 1.6;
    ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.glass; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-tw, low); ctx.lineTo(-tw, top + tw); ctx.arc(0, top + tw, tw, Math.PI, 0); ctx.lineTo(tw, low);
    ctx.arc(0, -br, br * 1.25, -Math.PI / 2 + 0.75, -Math.PI / 2 - 0.75 + Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = tones[tone] || tones.flame;
    blob(ctx, 0, -br, br * 0.85);
    const y1 = low - (low - top - tw * 1.5) * f;
    ctx.fillRect(-tw * 0.45, y1, tw * 0.9, -br - y1);
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 2; ctx.globalAlpha *= 0.4;
    for (let i = 1; i < 8; i++) { const y = low + (top + tw * 1.5 - low) * i / 8; ctx.beginPath(); ctx.moveTo(tw, y); ctx.lineTo(tw + 8, y); ctx.stroke(); }
    ctx.globalAlpha /= 0.4;
    if (mark != null) {
      const y = low + (top + tw * 1.5 - low) * mark;
      ctx.strokeStyle = tones.gold; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-tw - 12, y); ctx.lineTo(tw + 12, y); ctx.stroke();
    }
  } }];
}

// -- ledCircuit: the owner's LED and battery, wired by hand, with an optional gap in a glass --------

/**
 * The owner's prop-led-battery cut in two (LED, battery; its painted rays left out) and wired
 * here, so the loop can be broken. led = world point under the LED legs, bat = battery centre.
 * probes = [[ax, ay], [bx, by]]: the loop runs LED -> probe a ... probe b -> battery, the gap
 * being whatever the probe tips stand in (a glass); null closes the loop. px: x keys that move
 * both probe tips together (one glass to the next), py: y keys that lift them out. lit: 0..1 keys for the LED's glow and rays.
 */
export function ledCircuit(led, bat, { ledH = 96, batW = 230, probes = null, px = 0, py = 0, lit = 0 } = {}) {
  const lw = ledH * 0.579, bh = batW / 3.62;
  const legL = [led[0] + (0.267 - 0.5) * lw, led[1]], legR = [led[0] + (0.713 - 0.5) * lw, led[1]];
  const plus = [bat[0] - batW * 0.485, bat[1] + bh * 0.085], minus = [bat[0] + batW * 0.485, bat[1] + bh * 0.085];
  const bulb = [led[0], led[1] - ledH * 0.74];
  const wire = (ctx, a, b, sag) => {
    ctx.beginPath(); ctx.moveTo(a[0], a[1]);
    ctx.quadraticCurveTo((a[0] + b[0]) / 2, Math.max(a[1], b[1]) + sag, b[0], b[1]); ctx.stroke();
  };
  return [
    { id: 'battery', src: art('prop-led-battery'), crop: [0.07, 0.69, 0.93, 0.94], at: bat, anchor: [0.5, 0.5], h: bh },
    { id: 'wires', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
      ctx.lineCap = 'round'; ctx.lineWidth = 6;
      const dx = kv(px, t), dy = kv(py, t);
      const left = [plus[0] - 18, plus[1]];
      ctx.strokeStyle = tones.flame;
      ctx.beginPath(); ctx.moveTo(plus[0], plus[1]); ctx.lineTo(left[0], left[1]);
      ctx.quadraticCurveTo(left[0] - 10, legL[1] - 10, legL[0], legL[1]); ctx.stroke();
      ctx.strokeStyle = tones.dark;
      if (!probes) { wire(ctx, legR, [minus[0] + 18, minus[1]], 40); return; }
      const a = [probes[0][0] + dx, probes[0][1] + dy], b = [probes[1][0] + dx, probes[1][1] + dy];
      wire(ctx, legR, [a[0], a[1] - 90], -30); ctx.beginPath(); ctx.moveTo(a[0], a[1] - 90); ctx.lineTo(a[0], a[1]); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[0], b[1] - 90); ctx.stroke();
      wire(ctx, [b[0], b[1] - 90], minus, 30);
      // bare probe tips
      ctx.strokeStyle = tones.glass; ctx.lineWidth = 8;
      for (const q of [a, b]) { ctx.beginPath(); ctx.moveTo(q[0], q[1] - 26); ctx.lineTo(q[0], q[1]); ctx.stroke(); }
    } },
    { id: 'led', src: art('prop-led-battery'), crop: [0.42, 0.125, 0.615, 0.48], at: led, anchor: [0.5, 1], h: ledH },
    { id: 'led-glow', kind: 'glow', front: true, at: bulb, r: ledH * 2.2, tone: 'flame', alpha: lit },
    { id: 'led-rays', kind: 'draw', front: true, at: bulb, draw(ctx, { t, tones }) {
      const k = cl(kv(lit, t));
      if (k <= 0.02) return;
      ctx.strokeStyle = tones.gold; ctx.lineCap = 'round'; ctx.lineWidth = 6; ctx.globalAlpha *= k;
      for (const a of [-2.4, -1.95, -1.57, -1.19, -0.74]) {
        const r0 = ledH * 0.42, r1 = ledH * (0.55 + 0.12 * k);
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke();
      }
    } },
  ];
}

// -- ball, rod, chain: ball-and-stick pieces for draw layers (P-105-04) ---------------------------

/** One shaded ball at (x, y), radius r, in `tone` (a tones key), drawn into ctx with alpha a. */
export function ball(ctx, tones, x, y, r, tone = 'water', a = 1) {
  const A = ctx.globalAlpha;
  ctx.globalAlpha = A * a * 0.35; ctx.fillStyle = tones.dark; blob(ctx, x, y + 2, r + 3);
  ctx.globalAlpha = A * a; ctx.fillStyle = tones[tone] || tones.water; blob(ctx, x, y, r);
  ctx.globalAlpha = A * a * 0.5; ctx.fillStyle = tones.lite; blob(ctx, x - r * 0.3, y - r * 0.3, r * 0.28);
  ctx.globalAlpha = A;
}

/** A stick from (x0, y0) to (x1, y1): a dark edge with a `tone` core, w wide, alpha a. */
export function rod(ctx, tones, x0, y0, x1, y1, w = 8, tone = 'lite', a = 1) {
  const A = ctx.globalAlpha;
  ctx.globalAlpha = A * a; ctx.lineCap = 'round';
  ctx.strokeStyle = tones.dark; ctx.lineWidth = w + 5;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = tones[tone] || tones.lite; ctx.lineWidth = w; ctx.stroke();
  ctx.globalAlpha = A;
}

/** An energy coin at (x, y), radius r, alpha a (P-105-05 part 2). flat > 0 squashes it toward a
 *  coin lying on a surface (0 = face-on, 1 = flat); spin turns it (0..1 = a full turn). Gold, dark rim. */
export function coin(ctx, tones, x, y, r = 12, a = 1, { flat = 0, spin = 0 } = {}) {
  if (a <= 0) return;
  const A = ctx.globalAlpha;
  const sx = Math.max(0.15, Math.abs(Math.cos(spin * Math.PI * 2))), sy = 1 - 0.62 * cl(flat);
  ctx.globalAlpha = A * a * 0.4; ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.ellipse(x, y + 3, r * sx + 2, r * sy + 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A * a; ctx.fillStyle = tones.gold;
  ctx.beginPath(); ctx.ellipse(x, y, r * sx, r * sy, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = tones.warm; ctx.lineWidth = Math.max(1.5, r * 0.16);
  ctx.beginPath(); ctx.ellipse(x, y, r * sx * 0.68, r * sy * 0.68, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = A * a * 0.6; ctx.fillStyle = tones.lite;
  ctx.beginPath(); ctx.ellipse(x - r * sx * 0.35, y - r * sy * 0.4, r * sx * 0.22, r * sy * 0.14, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A;
}

/** Blend between shapes: shapes = [[x, y], ...] lists of equal length; keys [[t, k]] pick shape k
 *  (fractional k blends k and k + 1). Returns the n points at time t. */
export function morph(shapes, keys, t) {
  const k = Math.max(0, Math.min(shapes.length - 1, kv(keys, t, 0)));
  const i = Math.min(shapes.length - 2, Math.floor(k)), u = sm(cl(k - i));
  if (shapes.length === 1) return shapes[0].map((q) => q.slice());
  return shapes[i].map((q, j) => [lerp(q[0], shapes[i + 1][j][0], u), lerp(q[1], shapes[i + 1][j][1], u)]);
}

/**
 * A chain of n beads joined by sticks, its bead positions a function of t (world px, relative to
 * `at`): pos(t) returns [[x, y], ...]. tone: one tone, or toneOf(i, t) per bead. show(i, t) 0..1
 * fades/grows each bead in (default all shown); a stick shows when both its ends do. close(t) 0..1
 * draws the stick from the last bead back to the first (a ring). w: stick width; link: 0..1 or
 * link(i, t) (the stick from bead i to i + 1; i = n - 1 is the closing one): 0 = no stick.
 */
export function chain(at, { pos, r = 16, tone = 'water', toneOf = null, show = null, close = null, w = 7, link = 1, id = 'chain', front = false } = {}) {
  return [{ id, kind: 'draw', at, front, draw(ctx, { t, tones }) {
    const P = pos(t), n = P.length;
    const s = (i) => (show ? cl(show(i, t)) : 1);
    const la = (i) => cl(typeof link === 'function' ? link(i, t) : link);
    if (link) {
      for (let i = 0; i + 1 < n; i++) {
        const a = Math.min(s(i), s(i + 1)) * la(i);
        if (a > 0.01) rod(ctx, tones, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], w, 'lite', a);
      }
      const c = close ? cl(close(t)) * Math.min(s(0), s(n - 1)) * la(n - 1) : 0;
      if (c > 0.01) rod(ctx, tones, P[n - 1][0], P[n - 1][1], P[0][0], P[0][1], w, 'lite', c);
    }
    for (let i = 0; i < n; i++) {
      const a = s(i);
      if (a > 0.01) ball(ctx, tones, P[i][0], P[i][1], r * (0.6 + 0.4 * a), toneOf ? toneOf(i, t) : tone, a);
    }
  } }];
}

// -- track, foam (P-105-03 part 2) ----------------------------------------------------------------

/**
 * A ball on a curved track. f(x) = the track's height at x (world px, relative to `at`, up is
 * negative), drawn from x0 to x1 as a thick rail with a filled base down to y = 0 (`base: false`
 * leaves the base out). bx: the ball's x keys (relative); it sits on the rail and rolls (its shine
 * turns with the distance). r: ball radius; tone: ball tone; fill: the base's tone.
 */
export function track(at, { f, x0 = -300, x1 = 300, bx = 0, r = 22, tone = 'water', fill = 'glass', base = true, id = 'track' } = {}) {
  return [{ id, kind: 'draw', at, draw(ctx, { t, tones }) {
    const A = ctx.globalAlpha, N = 60;
    ctx.beginPath(); ctx.moveTo(x0, f(x0));
    for (let i = 1; i <= N; i++) { const x = x0 + (x1 - x0) * i / N; ctx.lineTo(x, f(x)); }
    if (base) {
      ctx.lineTo(x1, 0); ctx.lineTo(x0, 0); ctx.closePath();
      ctx.fillStyle = tones[fill] || tones.glass; ctx.globalAlpha = A * 0.75; ctx.fill(); ctx.globalAlpha = A;
      ctx.beginPath(); ctx.moveTo(x0, f(x0));
      for (let i = 1; i <= N; i++) { const x = x0 + (x1 - x0) * i / N; ctx.lineTo(x, f(x)); }
    }
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
    const x = kv(bx, t), e = 2, d = (f(x + e) - f(x - e)) / (2 * e), n = Math.hypot(1, d);
    const cx = x + (r + 4) * d / n, y = f(x) - (r + 4) / n;   // on the rail's upper normal
    ball(ctx, tones, cx, y, r, tone);
    // a stripe that turns as it rolls
    ctx.strokeStyle = tones.lite; ctx.lineWidth = 3; ctx.globalAlpha = A * 0.7;
    const a = x / r;
    ctx.beginPath(); ctx.arc(cx, y, r * 0.62, a, a + 1.2); ctx.stroke();
    ctx.globalAlpha = A;
  } }];
}

/**
 * Foam that swells up out of a rim at `at` (the middle of the rim, world px) from t0, w wide: a heap
 * of white bubbles that rises `up` px over `grow` s and, with `spill`, runs down both sides by
 * `spill` px. Bubble sizes and places are fixed per index (hz), so the heap is a function of t.
 */
export function foam(at, { t0 = 2, grow = 1.2, w = 160, up = 90, spill = 0, n = 34, fade = null, id } = {}) {
  return [{ id: id || 'foam-' + t0, kind: 'draw', at, draw(ctx, { t, tones }) {
    const g = sm(cl((t - t0) / grow));
    if (g <= 0) return;
    const A = ctx.globalAlpha * (fade == null ? 1 : 1 - sm(cl((t - fade) / 1.2)));
    for (let i = 0; i < n; i++) {
      const u = hz(i, 31), v = hz(i, 32), side = i % 2 ? 1 : -1;
      let x = (u - 0.5) * w, y = -v * up * g;
      if (spill && i % 3 === 0) { x = side * (w / 2 + 6 + 8 * v); y = spill * g * u * sm(cl((t - t0 - grow * 0.5) / grow)); }
      const r = (8 + 10 * hz(i, 33)) * (0.5 + 0.5 * g) + Math.sin(t * 3 + i) * 1.2;
      ctx.globalAlpha = A; ctx.fillStyle = tones.lite;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = A * 0.35; ctx.strokeStyle = tones.glass; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.globalAlpha = A;
  } }];
}

// -- lens (P-105-05) ------------------------------------------------------------------------------

/**
 * A magnified view: a round window of radius r centred on `at` (world px) that opens at t0 out of
 * the point `from` (the spot being looked at, e.g. a root tip on the table). Two faint lines join
 * the spot to the window. inner(ctx, { t, tones, r }) draws the view, centred on 0,0, clipped to
 * the window; it runs only while the window is open. tone: the pale fill behind the view.
 */
export function lens(at, { r = 150, from = null, t0 = 1, open = 0.7, tone = 'lite', inner = null, id = 'lens' } = {}) {
  return [{ id, kind: 'draw', at, front: true, draw(ctx, { t, tones }) {
    const g = sm(cl((t - t0) / open));
    if (g <= 0) return;
    const A = ctx.globalAlpha, R = r * g;
    if (from) {   // the lines from the spot to the window's sides
      const fx = from[0] - at[0], fy = from[1] - at[1], d = Math.hypot(fx, fy) || 1;
      const nx = -fy / d, ny = fx / d;
      ctx.strokeStyle = tones.lite; ctx.lineWidth = 3; ctx.globalAlpha = A * 0.55 * g;
      ctx.setLineDash([10, 9]);
      ctx.beginPath();
      ctx.moveTo(fx, fy); ctx.lineTo(nx * R, ny * R);
      ctx.moveTo(fx, fy); ctx.lineTo(-nx * R, -ny * R);
      ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = A * g; ctx.fillStyle = tones.lite; blob(ctx, fx, fy, 6);
    }
    ctx.globalAlpha = A * 0.88; ctx.fillStyle = tones[tone] || tones.lite; blob(ctx, 0, 0, R);
    ctx.globalAlpha = A;
    if (inner) {
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.clip();
      ctx.scale(g, g); inner(ctx, { t, tones, r }); ctx.restore();
    }
    ctx.globalAlpha = A; ctx.strokeStyle = tones.dark; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = tones.glass; ctx.lineWidth = 6; ctx.stroke();
    if (R > 20) {
      ctx.globalAlpha = A * 0.45; ctx.strokeStyle = tones.lite; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, R - 14, -2.5, -1.7); ctx.stroke();
    }
    ctx.globalAlpha = A;
  } }];
}

// -- tape, machine (P-105-06) ---------------------------------------------------------------------

/** The four letters in the course's colours (A blue, T/U amber, G green, C pink); '-' a grey junk
 *  stretch; ' ' or '.' a plain blank box. */
export const LETTER = { A: 'water', T: 'gold', U: 'gold', G: 'leaf', C: 'flame', '-': 'glass' };

/**
 * A tape of letter boxes, its left end centred on (x, y): codes is a string (or array) of letters
 * from LETTER, each one box `cell` wide and h tall. each(i) may return { a, dx, dy, tone, glow, rot }
 * per box (alpha, offset, a tone name in place of the letter's, a gold outline 0..1, a tilt).
 */
export function tape(ctx, tones, x, y, codes, { cell = 26, h = 30, a = 1, each = null } = {}) {
  if (a <= 0) return;
  const A = ctx.globalAlpha;
  const list = typeof codes === 'string' ? codes.split('') : codes;
  const w = cell - 3;
  list.forEach((c, i) => {
    const o = (each && each(i)) || {};
    const ca = a * (o.a == null ? 1 : o.a);
    if (ca <= 0.01) return;
    const cx = x + i * cell + cell / 2 + (o.dx || 0), cy = y + (o.dy || 0);
    ctx.save(); ctx.translate(cx, cy); if (o.rot) ctx.rotate(o.rot);
    ctx.globalAlpha = A * ca * 0.35; ctx.fillStyle = tones.dark; ctx.fillRect(-w / 2, -h / 2 + 3, w, h);
    ctx.globalAlpha = A * ca; ctx.fillStyle = tones.lite; ctx.fillRect(-w / 2, -h / 2, w, h);
    const tn = o.tone || LETTER[c];
    if (tn) { ctx.fillStyle = tones[tn] || tones.glass; ctx.fillRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6); }
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 2; ctx.strokeRect(-w / 2, -h / 2, w, h);
    if (o.glow) {
      ctx.globalAlpha = A * ca * cl(o.glow); ctx.strokeStyle = tones.gold; ctx.lineWidth = 5;
      ctx.strokeRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8);
    }
    ctx.restore();
  });
  ctx.globalAlpha = A;
}

/**
 * The bead-building machine (a ribosome): a big pale upper lump and a smaller green lower lump that
 * close round a thread running at y. open 0..1 parts the halves; s scales it (1 = 150 px wide).
 */
export function machine(ctx, tones, x, y, { s = 1, open = 0, a = 1, top = 'lite', bottom = 'leaf' } = {}) {
  if (a <= 0) return;
  const A = ctx.globalAlpha, g = open * 40 * s;
  const lump = (cy, rx, ry, tone, up) => {
    ctx.globalAlpha = A * a * 0.3; ctx.fillStyle = tones.dark;
    ctx.beginPath(); ctx.ellipse(x, cy + 4, rx + 3, ry + 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A * a; ctx.fillStyle = tones[tone] || tones.lite;
    ctx.beginPath(); ctx.ellipse(x, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 4; ctx.stroke();
    ctx.globalAlpha = A * a * 0.45; ctx.fillStyle = tones.lite;
    ctx.beginPath(); ctx.ellipse(x - rx * 0.35, cy - ry * 0.4 * up, rx * 0.25, ry * 0.18, -0.4, 0, Math.PI * 2); ctx.fill();
  };
  lump(y - 46 * s - g, 75 * s, 46 * s, top, 1);
  lump(y + 30 * s + g, 58 * s, 28 * s, bottom, 1);
  ctx.globalAlpha = A;
}

// -- ant (P-105-07) ------------------------------------------------------------------------------

/**
 * One ant at (x, y) (its feet), seen from the side, facing dir (1 right, -1 left), s scale (1 = 30 px
 * long). step: the walk phase (any number; legs swing with it). a: alpha. Dark body, three parts.
 */
export function ant(ctx, tones, x, y, { dir = 1, s = 1, step = 0, a = 1 } = {}) {
  if (a <= 0.01) return;
  const A = ctx.globalAlpha;
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
  ctx.globalAlpha = A * a; ctx.strokeStyle = tones.dark; ctx.fillStyle = tones.dark;
  ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const sw = Math.sin(step * Math.PI * 2 + k * 2.1) * 3.5;
    ctx.beginPath(); ctx.moveTo(-3 + k * 4, -6); ctx.lineTo(-6 + k * 5 + sw, 0); ctx.stroke();
  }
  ctx.beginPath(); ctx.ellipse(-8, -7, 6.5, 4.6, -0.15, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -7, 4, 2.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(7, -8, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(9, -10); ctx.quadraticCurveTo(13, -16, 15, -13); ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = A;
}
