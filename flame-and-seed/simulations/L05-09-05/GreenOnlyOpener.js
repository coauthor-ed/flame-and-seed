// hand-tuned (P-105-05 part 2): the coloured panes and the day-night flicker; the plants are kit seedlings
/**
 * GreenOnlyOpener - lesson 05-09-05 opener (motif: three-trays). Three seedlings stand on the window
 * sill, each behind its own pane of coloured glass: red, green, blue. Days pass, light and dark. The
 * seedlings behind red and blue grow taller; the one behind green droops and pales.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, seedling } from '../shared/OpenerKit.js';

const SY = 490, XS = [450, 640, 830], H = 170;
const PANE = ['flame', 'leaf', 'water'];
const sun = [[1.4, 0], [2.4, 0.35], [3.4, 0], [4.4, 0.35], [5.4, 0]];
const tall = [[1.4, 1], [4.6, 1.2]];
const plant = (i) => ({
  ...seedling([XS[i], SY], { h: H, droop: i === 1 ? [[1.6, 0], [4.6, 1]] : 0 })[0],
  id: 'plant' + i, scale: i === 1 ? 1 : tall,
});

const panes = { id: 'panes', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, w = 150, h = 300;
  XS.forEach((x, i) => {
    ctx.globalAlpha = A * 0.3; ctx.fillStyle = tones[PANE[i]];
    ctx.fillRect(x - w / 2, SY - h, w, h);
    ctx.globalAlpha = A * 0.8; ctx.strokeStyle = tones[PANE[i]]; ctx.lineWidth = 5;
    ctx.strokeRect(x - w / 2, SY - h, w, h);
    ctx.globalAlpha = A * 0.5; ctx.strokeStyle = tones.lite; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x - w / 2 + 16, SY - h + 30); ctx.lineTo(x - w / 2 + 40, SY - h + 10); ctx.stroke();
  });
  // the middle seedling pales: a light wash over its leaves as it droops
  const p = Math.max(0, Math.min(1, (t - 2.4) / 2.2));
  if (p > 0) {
    ctx.globalAlpha = A * 0.45 * p; ctx.fillStyle = tones.lite;
    ctx.beginPath(); ctx.ellipse(XS[1] + 40, SY - H * 0.36 - H * 0.55, 70, 60, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
} };

export class GreenOnlyOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Three seedlings stand on the window sill, each behind its own pane '
    + 'of coloured glass: red, green and blue. Days pass, light and dark. The seedlings behind red and '
    + 'blue grow taller. The one behind green droops and turns pale. Kabir folds his arms. The '
    + 'question appears: Which seedling lives under green light alone?';
  static OPEN = opener({
    backdrop: '../../media/L02-01-02/open-bg.jpg',
    question: 'Which seedling lives under green light alone?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 660, 340, 1.25], [6.5, 660, 344, 1.25], [8, 672, 384, 1]],
    night: sun,
    layers: [
      plant(0), plant(1), plant(2),
      panes,
      ...ring([XS[1], SY - 140], { t0: 5.8, r: 120, tone: 'leaf' }),
      ...cast('kabir-arms-crossed', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
