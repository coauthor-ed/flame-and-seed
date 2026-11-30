// hand-tuned (P-105-03): the gas jar, the falling lump, the flash and the white crystals are drawn here
/**
 * SodiumOpener - lesson 03-03-02 opener (motif: burst). A lump of metal drops into a jar of pale
 * green gas with no air in it, flashes yellow, and leaves white crystals on the glass.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, hz, kv, ring } from '../shared/OpenerKit.js';

const S = 580, X = 672, W = 200, H = 300;
const jar = { id: 'jar', kind: 'draw', at: [X, S], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the gas: pale green, fading as it is used up
  ctx.fillStyle = tones.leaf; ctx.globalAlpha = A * kv([[2.0, 0.4], [3.6, 0.08]], t);
  ctx.fillRect(-W / 2 + 6, -H + 30, W - 12, H - 36);
  // the lump falls from above the lid (the lid lifts and drops back)
  const lid = kv([[1.0, 0], [1.3, -40], [1.9, -40], [2.1, 0]], t);
  const y = kv([[1.3, -H - 60], [1.9, -24, 'in']], t);
  if (t > 1.1 && t < 2.3) {
    ctx.globalAlpha = A * kv([[2.0, 1], [2.3, 0]], t);
    ctx.fillStyle = tones.smoke; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, y, 18, 13, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // white crystals settle on the floor and cling to the walls after the flash
  const c = kv([[2.2, 0], [4.0, 1]], t);
  if (c > 0) {
    ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.smoke; ctx.lineWidth = 1.5;
    for (let i = 0; i < 46; i++) {
      const wall = i < 26, s = 4 + 5 * hz(i, 1);
      const x = wall ? (i % 2 ? 1 : -1) * (W / 2 - 10 - hz(i, 2) * 14) : (hz(i, 3) - 0.5) * (W - 30);
      const yy = wall ? -20 - hz(i, 4) * (H - 70) : -8 - hz(i, 5) * 14;
      ctx.globalAlpha = A * Math.max(0, Math.min(1, c * 2 - hz(i, 6)));
      ctx.save(); ctx.translate(x, yy); ctx.rotate(0.785); ctx.fillRect(-s / 2, -s / 2, s, s); ctx.strokeRect(-s / 2, -s / 2, s, s); ctx.restore();
    }
  }
  // the glass jar and its lid
  ctx.globalAlpha = A; ctx.strokeStyle = tones.glass; ctx.lineWidth = 6; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-W / 2, -H + 24); ctx.lineTo(-W / 2, -12); ctx.quadraticCurveTo(-W / 2, 0, -W / 2 + 12, 0);
  ctx.lineTo(W / 2 - 12, 0); ctx.quadraticCurveTo(W / 2, 0, W / 2, -12); ctx.lineTo(W / 2, -H + 24); ctx.stroke();
  ctx.fillStyle = tones.glass; ctx.fillRect(-W / 2 - 10, -H + lid, W + 20, 18);
  ctx.fillStyle = tones.lite; ctx.globalAlpha = A * 0.35; ctx.fillRect(-W / 2 + 16, -H + 50, 12, H - 90);
  ctx.globalAlpha = A;
} };

export class SodiumOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. In a dim room a glass jar full of pale green gas stands on the floor. The '
    + 'lid lifts and a grey lump of metal drops in. A bright yellow flash fills the jar, the green '
    + 'fades, and white crystals settle on the glass. Ajji holds up a hand. The question '
    + 'appears: How does a metal burn with no oxygen?';
  static OPEN = opener({
    backdrop: '../../media/L03-03-02/open-bg.jpg',
    question: 'How does a metal burn with no oxygen?',
    duration: 10,
    camera: [[0,672,384,1],[1,672,468,1.35],[6.5,672,468,1.35],[8,672,384,1]],
    night: [[0,0.55]],
    layers: [
      jar,
      { id: 'flash', kind: 'glow', front: true, at: [X, S - 40], r: 260, tone: 'gold', light: 320,
        alpha: [[1.9, 0], [2.05, 1], [2.6, 0.7], [3.4, 0]] },
      ...ring([X, S - 150], { t0: 2.1, r: 170, tone: 'flame' }),
      ...cast('ajji-hold-up', 'left', { t: 4.5, h: 0.44 }),
    ],
  });
}
