// hand-tuned (P-105-07): the small tree, the fungal threads, the fungus patch and the two-way trade are drawn here
/**
 * TradeUndergroundOpener - lesson 07-04-03 opener (motif: two-way-threads). A small tree stands on the
 * mossy log. Fine pale threads grow from its roots along the log to a patch of fungus. A gold drop of
 * sugar runs down the threads to the fungus, which swells; a blue drop of minerals runs back up to the
 * tree, which brightens. Then both go at once, passing each other.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, zip, hz } from '../shared/OpenerKit.js';

const SY = 608, TX = 470, FX = 830;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const THREADS = Array.from({ length: 6 }, (_, k) => ({ dy: -4 + k * 3.2, wob: 4 + hz(k, 7) * 6, ph: hz(k, 8) * 6 }));
const SUGAR_IN = [2.6, 5.1], MIN_IN = [4.1, 5.1];

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = cl((t - 0.1) / 0.4);
  const grow = sm(cl((t - 0.4) / 1.0)), xEnd = TX + (FX - TX) * grow;
  // the threads
  ctx.globalAlpha = A * seen * 0.9; ctx.strokeStyle = tones.lite; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  for (const th of THREADS) {
    ctx.beginPath();
    for (let x = TX; x <= xEnd; x += 8) {
      const y = SY + th.dy + Math.sin((x - TX) / 40 + th.ph) * th.wob;
      if (x === TX) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // the fungus patch: swells a little each time sugar arrives
  const fs = 1 + 0.18 * SUGAR_IN.reduce((s, t0) => s + Math.sin(Math.PI * cl((t - t0) / 0.5)), 0);
  ctx.globalAlpha = A * cl((t - 0.8) / 0.4);
  [[-34, 8, 13], [-12, 2, 17], [12, 6, 14], [32, 9, 11], [0, 12, 10]].forEach(([dx, dy, r]) => {
    ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(FX + dx * fs, SY - dy * fs, r * fs, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  });
  // the tree: roots, trunk, crown; the crown brightens when minerals arrive
  const lift = MIN_IN.reduce((s, t0) => s + Math.sin(Math.PI * cl((t - t0) / 0.6)), 0);
  ctx.globalAlpha = A * seen; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
  for (const r of [-24, -8, 10, 26]) { ctx.beginPath(); ctx.moveTo(TX, SY - 4); ctx.lineTo(TX + r, SY + 8); ctx.stroke(); }
  ctx.fillStyle = tones.warm; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(TX - 13, SY); ctx.lineTo(TX - 7, SY - 150); ctx.lineTo(TX + 7, SY - 150); ctx.lineTo(TX + 13, SY); ctx.closePath(); ctx.fill(); ctx.stroke();
  [[0, -220, 62], [-48, -180, 46], [48, -180, 46]].forEach(([dx, dy, r]) => {
    ctx.fillStyle = tones.leaf; ctx.strokeStyle = tones.dark;
    ctx.beginPath(); ctx.arc(TX + dx, SY + dy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });
  if (lift > 0.01) {
    ctx.globalAlpha = A * lift * 0.45; ctx.fillStyle = tones.gold;
    ctx.beginPath(); ctx.arc(TX, SY - 205, 92, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
} };

export class TradeUndergroundOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A small tree stands on the mossy log. Fine pale threads grow from its '
    + 'roots along the log to a patch of fungus. A gold drop of sugar runs down the threads to the fungus, '
    + 'which swells. A blue drop of minerals runs back up to the tree, which brightens. Then both go at '
    + 'once and pass each other. Ajji watches. The question appears: What does a tree trade with the '
    + 'fungus?';
  static OPEN = opener({
    backdrop: '../../media/L07-04-03/open-bg.jpg',
    question: 'What does a tree trade with the fungus?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 660, 460.8, 1.25], [6.5, 660, 460.8, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...zip('sugar', [TX + 10, SY - 4], [FX - 30, SY - 4], { t0: 1.4, dur: 1.2, tone: 'gold', bend: -30 }),
      ...zip('min', [FX - 30, SY + 4], [TX + 10, SY + 4], { t0: 2.9, dur: 1.2, tone: 'water', bend: 30 }),
      ...zip('sugar2', [TX + 10, SY - 4], [FX - 30, SY - 4], { t0: 3.9, dur: 1.2, tone: 'gold', bend: -30 }),
      ...zip('min2', [FX - 30, SY + 4], [TX + 10, SY + 4], { t0: 3.9, dur: 1.2, tone: 'water', bend: 30 }),
      ...ring([650, SY - 60], { t0: 5.8, r: 260, tone: 'gold' }),
      ...cast('ajji-stand-watch', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
