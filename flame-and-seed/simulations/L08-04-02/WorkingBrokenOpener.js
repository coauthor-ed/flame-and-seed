// hand-tuned (P-105-08): three cards flip to show two beads each (gold works, grey broken); a flower rises over each
/**
 * WorkingBrokenOpener - lesson 08-04-02 opener (motif: fill-the-square). On the store-room counter
 * three cards flip over one by one. Each shows two beads: gold and gold, gold and grey, grey and grey.
 * Over each card a flower rises: red, red, and white. One gold bead is enough for colour.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball } from '../shared/OpenerKit.js';

const SY = 440, XS = [500, 672, 844], CW = 120, CH = 150, CY = SY - CH / 2 - 4;
const BEADS = [['gold', 'gold'], ['gold', 'glass'], ['glass', 'glass']], RED = [true, true, false];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

function flower(ctx, tones, x, y, red, g) {
  if (g <= 0) return;
  ctx.strokeStyle = tones.leaf; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 90 * g); ctx.stroke();
  const fy = y - 90 * g, r = 15 * g;
  for (let k = 0; k < 5; k++) {
    const a = k * Math.PI * 2 / 5 - Math.PI / 2;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, fy + Math.sin(a) * r, r * 0.85, 0, Math.PI * 2);
    ctx.fillStyle = red ? tones.flame : tones.lite; ctx.fill(); ctx.strokeStyle = tones.dark; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(x, fy, r * 0.55, 0, Math.PI * 2); ctx.fill();
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.2) / 0.4));
  XS.forEach((x, i) => {
    const f = cl((t - 1.0 - i * 0.8) / 0.5), sx = Math.abs(Math.cos(f * Math.PI)), face = f > 0.5;
    flower(ctx, tones, x, CY - CH / 2, RED[i], sm(cl((t - 3.4 - i * 0.25) / 0.8)));
    ctx.save(); ctx.translate(x, CY); ctx.scale(Math.max(0.04, sx), 1);
    ctx.globalAlpha = A * seen; ctx.fillStyle = face ? tones.lite : tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-CW / 2, -CH / 2, CW, CH, 12); ctx.fill(); ctx.stroke();
    if (face) { ball(ctx, tones, -26, 0, 20, BEADS[i][0]); ball(ctx, tones, 26, 0, 20, BEADS[i][1]); }
    ctx.restore();
  });
  ctx.globalAlpha = A;
} };

export class WorkingBrokenOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the store-room counter three cards flip over one by one. Each '
    + 'shows two beads: gold and gold, gold and grey, grey and grey. Over each card a flower rises: red, '
    + 'red, and white. Kabir peers at them. The question appears: Which allele works and which is broken?';
  static OPEN = opener({
    backdrop: '../../media/L01-05-04/open-bg.jpg',
    question: 'Which allele works and which is broken?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 350, 1.25], [6.5, 672, 350, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([672, SY - 150], { t0: 5.8, r: 260, tone: 'gold' }),
      ...cast('kabir-peer', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
