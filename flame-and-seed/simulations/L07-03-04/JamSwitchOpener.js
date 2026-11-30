// hand-tuned (P-105-07): five cells with switch levers, the signals, and the jamming beads are drawn here
/**
 * JamSwitchOpener - lesson 07-03-04 opener (motif: deaf-jam). On the science fair table five cells each
 * have a small switch lever. Gold signals arrive and every lever flips up with a glow, then drops back.
 * A red bead settles into the pocket of each switch. The next gold signals arrive, bounce off, and the
 * levers stay down.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball } from '../shared/OpenerKit.js';

const SY = 490, R = 36, XS = [440, 555, 670, 785, 900];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = cl((t - 0.1) / 0.4);
  const flip = sm(cl((t - 1.15) / 0.2)) * (1 - sm(cl((t - 2.1) / 0.3)));
  XS.forEach((x, i) => {
    const cy = SY - R, py = cy - R - 4;
    ctx.globalAlpha = A * seen * 0.35; ctx.fillStyle = tones.leaf;
    ctx.beginPath(); ctx.arc(x, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A * seen; ctx.strokeStyle = tones.leaf; ctx.lineWidth = 5; ctx.stroke();
    // the lever: lying flat, up when flipped
    const ang = lerp(-0.2, -1.35, flip);
    if (flip > 0.05) {
      ctx.globalAlpha = A * flip * 0.5; ctx.fillStyle = tones.gold;
      ctx.beginPath(); ctx.arc(x, cy, R + 10, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = A * seen;
    }
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, py); ctx.lineTo(x + Math.cos(ang) * 34, py + Math.sin(ang) * 34); ctx.stroke();
    ctx.strokeStyle = tones.lite; ctx.lineWidth = 5; ctx.stroke();
    // the pocket, and the jamming bead that settles into it at 2.6 s
    ctx.fillStyle = tones.glass; ctx.beginPath(); ctx.arc(x, py, 9, 0, Math.PI * 2); ctx.fill();
    const j = sm(cl((t - 2.4 - i * 0.06) / 0.45));
    ball(ctx, tones, x, lerp(py - 160, py, j), 8, 'flame', cl((t - 2.3 - i * 0.06) / 0.15));
    // the signals: the first set lands, the second set bounces off
    [[0.8, false], [3.3, true]].forEach(([t0, bounce]) => {
      const u = cl((t - t0 - i * 0.04) / 0.35);
      if (u <= 0) return;
      const back = bounce ? sm(cl((t - t0 - i * 0.04 - 0.35) / 0.5)) : 0;
      const a = bounce ? 1 - back : 1 - cl((t - t0 - 0.35) / 0.2);
      if (a <= 0.01) return;
      const sx = x + 50 + back * 40, sy = lerp(py - 170, py - 10, sm(u)) - back * 90;
      ball(ctx, tones, sx - 50 * sm(u), sy, 9, 'gold', a);
    });
  });
  ctx.globalAlpha = A;
} };

export class JamSwitchOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the science fair table five cells each have a small switch lever. '
    + 'Gold signals arrive and every lever flips up with a glow, then drops back. A red bead settles into '
    + 'the pocket of each switch. The next gold signals arrive and bounce off, and the levers stay down. '
    + 'Kabir puts his hands on his hips. The question appears: What if a medicine jams the colony switch?';
  static OPEN = opener({
    backdrop: '../../media/L03-07-02/open-bg.jpg',
    question: 'What if a medicine jams the colony switch?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 670, 400, 1.2], [6.5, 670, 404, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([670, 420], { t0: 5.8, r: 280, tone: 'flame' }),
      ...cast('kabir-hands-hips', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
