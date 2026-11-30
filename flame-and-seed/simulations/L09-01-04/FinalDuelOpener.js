// hand-tuned (P-105-09): the diya is lit on the dusk hearth; four attack cards fly in from Kabir's side and land face up, two either side of the flame, then Ajji watches
/**
 * FinalDuelOpener - lesson 09-01-04 opener (motif: light-diya). At dusk the diya on the hearth is
 * lit. Kabir slides in with his arms folded, and four cards fly in from his side and land on the
 * hearth, two either side of the flame. Each card shows a ring of beads with one bead broken: an
 * attack on the loop. Ajji watches from the other side.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, flame, ball } from '../shared/OpenerKit.js';

const SY = 490, CW = 96, CH = 128;
// card: landing x, land time, tone of the broken bead, tilt
const CARDS = [[440, 2.8, 'flame', -0.1], [548, 3.2, 'water', 0.06], [796, 3.6, 'leaf', -0.05], [904, 4.0, 'gold', 0.09]];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function card(ctx, tones, broken) {
  ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(-CW / 2, -CH, CW, CH, 10); ctx.fill(); ctx.stroke();
  for (let k = 0; k < 6; k++) {
    const a = -Math.PI / 2 + k * Math.PI / 3, x = Math.cos(a) * 26, y = -CH / 2 + Math.sin(a) * 26;
    ball(ctx, tones, x, y, k === 0 ? 9 : 7, k === 0 ? broken : 'glass');
  }
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-3, -CH / 2 - 36); ctx.lineTo(3, -CH / 2 - 26); ctx.lineTo(-2, -CH / 2 - 18); ctx.stroke();
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  for (const [x, t0, tone, tilt] of CARDS) {
    const u = cl((t - (t0 - 0.6)) / 0.6);
    if (u <= 0) continue;
    const e = sm(u), cx = lerp(-120, x, e), cy = lerp(SY - 260, SY, e) - Math.sin(e * Math.PI) * 90;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(lerp(-1.2, tilt, e));
    ctx.globalAlpha = A * 0.3; ctx.fillStyle = tones.dark; ctx.fillRect(-CW / 2 + 4, -4, CW, 6);
    ctx.globalAlpha = A; card(ctx, tones, tone);
    ctx.restore();
  }
  ctx.globalAlpha = A;
} };

export class FinalDuelOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. At dusk the diya on the hearth is lit. Kabir slides in with his '
    + 'arms folded, and four cards fly in from his side and land on the hearth, two either side of the '
    + 'flame. Each card shows a ring of beads with one bead cracked. Ajji watches. The question '
    + 'appears: Can you answer the last duel from the Ledger?';
  static OPEN = opener({
    backdrop: '../../media/L02-04-02/open-bg.jpg',
    question: 'Can you answer the last duel from the Ledger?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 384, 1.15], [6.5, 672, 388, 1.15], [8, 672, 384, 1]],
    night: [[0, 0.5]],
    layers: [
      ...flame([672, SY], { t0: 1.0, h: 120 }),
      film,
      ...ring([672, SY - 90], { t0: 5.8, r: 320, tone: 'gold' }),
      ...cast('kabir-arms-crossed', 'left', { t: 2.0, h: 0.43 }),
      ...cast('ajji-stand-watch', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
