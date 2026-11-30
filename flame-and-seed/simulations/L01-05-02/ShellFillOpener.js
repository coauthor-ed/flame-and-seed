// hand-tuned (P-105-01): three atoms drawn on the wall chart; electrons fill inner rings first, the lone outer ones light together
/**
 * ShellFillOpener - lesson 01-05-02 opener (motif: fill-shells). Three atoms fill up, shell by shell, and each ends with one lonely outer electron.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';
const Y = 295;
const ATOMS = [
  { x: 500, shells: [28, 48], fill: [2, 1] },
  { x: 672, shells: [22, 40, 58], fill: [2, 8, 1] },
  { x: 850, shells: [18, 32, 48, 64], fill: [2, 8, 8, 1] },
];
// every electron: its place, and when it drops in (shell by shell, inner first, across the three atoms)
const ELS = [];
for (let s = 0; s < 4; s++) {
  for (const a of ATOMS) {
    const n = a.fill[s];
    if (!n) continue;
    for (let j = 0; j < n; j++) {
      const ang = n === 1 ? -0.7 : -Math.PI / 2 + (2 * Math.PI * j) / n;
      ELS.push({ x: a.x + Math.cos(ang) * a.shells[s], y: Y + Math.sin(ang) * a.shells[s], lone: n === 1 });
    }
  }
}
ELS.forEach((e, i) => { e.t0 = 1 + (2.8 * i) / ELS.length; });
const LONE = ELS.filter((e) => e.lone);

export class ShellFillOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Three atoms of different sizes sit side by side. Electrons drop into '
    + 'their rings, filling the inner rings first. Each atom ends with one lonely electron '
    + 'in its outer ring, and those three light up together. Kabir counts on his fingers. '
    + 'The question appears: Why are lithium, sodium and potassium all fizzy?';
  static OPEN = opener({
    backdrop: '../../media/L01-05-02/open-bg.jpg',
    question: 'Why are lithium, sodium and potassium all fizzy?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 330, 1.15], [6.4, 672, 330, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      { id: 'atoms', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
        for (const a of ATOMS) {
          ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5; ctx.globalAlpha *= 0.45;
          for (const r of a.shells) { ctx.beginPath(); ctx.arc(a.x, Y, r, 0, Math.PI * 2); ctx.stroke(); }
          ctx.globalAlpha /= 0.45;
          ctx.fillStyle = tones.flame; ctx.beginPath(); ctx.arc(a.x, Y, 9, 0, Math.PI * 2); ctx.fill();
        }
        for (const e of ELS) {
          const u = Math.min(1, (t - e.t0) / 0.35);
          if (u < 0) continue;
          const y = 150 + (e.y - 150) * u * u;
          const glow = e.lone ? Math.max(0, Math.min(1, (t - 4.4) / 0.3)) : 0;
          ctx.fillStyle = glow > 0 ? tones.gold : tones.water;
          ctx.save(); ctx.globalAlpha *= Math.min(1, u * 3);
          ctx.beginPath(); ctx.arc(e.x, y, 6 + 3 * glow + 1.5 * glow * Math.sin(t * 6), 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      } },
      ...LONE.flatMap((e) => ring([e.x, e.y], { t0: 4.4, r: 26, tone: 'gold' })).map((L, i) => ({ ...L, id: 'lone' + i })),
      ...cast('kabir-count-fingers', 'right', { t: 5, h: 0.4 }),
    ],
  });
}
