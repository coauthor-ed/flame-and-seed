/**
 * LightTillDawnGame - "Light Till Dawn", Book III's flagship game (L03-09-07), a side-view platformer
 * through one monsoon night in Ajji's house. Spec: LightTillDawnGame.design.md (P-120 WP-0).
 * Slice (WP-1): hour 1, 8 PM "Light your room". Hours 2-5 are presets in the rules module, not yet playable.
 *
 * Kabir runs, jumps and climbs the house (room, kitchen, loft, verandah, outside). At Ajji's bench he
 * builds fruit jars: two different metals make a Hill (volts); jars linked in a row add their Hills;
 * the LED on the lantern tray needs 1.8 V. He carries the lantern to the hook in his room and keeps it
 * lit till 10. Nothing says right or wrong: the numbers on the gauges and the jar labels show it.
 *
 * Rules: LightTillDawnLevels.js (pure, node-tested; every number on screen comes from it).
 * Drawing: LightTillDawnKit.js. Cutscenes are WP-2 (LightTillDawnStory.js); this file only keeps the
 * stub _ltdStory(id) and the story(id) hook wired to it.
 * Phases: intro (Lens card -> predict -> goal card) -> play (clock runs; the bench panel stops it)
 * -> end (stars, compare line, Try-again line, ledger strip).
 * Canvas: logical size per host box (FlagshipKit fitLogical), DPR-aware; world in Kabir heights (KH).
 * Comes to rest: CONTINUOUS = false; busy() while the night clock runs, cards spring in, or things move.
 * Test hooks: this.ltdTest (design section 9).
 */
import { StoryScene } from '../shared/StoryScene.js';
import { alpha, mix, darken, lighten, font, rr } from '../shared/StoryKit.js';
import {
  fitLogical, Keys, Button, Feel, Particles, Popups, loadImages, Puppet,
  seeded, Phases, reducedMotion, setReduced, chip,
} from '../shared/FlagshipKit.js';
import { drawKabirBody, kabirPose, blendPose } from '../shared/CastKit.js';
import { kabirHand } from '../shared/KabirRig.js';
import * as M from './LightTillDawnLevels.js';
import * as K from './LightTillDawnKit.js';
import { LightTillDawnStory } from './LightTillDawnStory.js';
import { STORY_ORDER, STORY_CHIP, cutFor } from './LightTillDawnStoryData.js';
import { ghostSample, GHOST_HZ, validGhost, capGhost, finaleFills } from './LightTillDawnFinale.js';

const BEAT_STEP_MAP = [[{ idx: 1, dwellMs: null }]];
const HOUSE = M.HOUSE;
const SAVE_KEY = 'coauthor:flame-and-seed:light-till-dawn:v1';
function loadSaved() { try { const t = globalThis.sessionStorage?.getItem(SAVE_KEY); return t ? JSON.parse(t) : null; } catch (_) { return null; } }
function writeSaved(st) { try { globalThis.sessionStorage?.setItem(SAVE_KEY, JSON.stringify(st)); } catch (_) { /* full or blocked: play on */ } }

/** ?lvl=1..6 picks the hour (6 = the finale); the harness passes it. */
function levelFromQuery() {
  try { const n = Number(new URLSearchParams(globalThis.location?.search || '').get('lvl')); return n >= 1 && n <= 6 ? Math.floor(n) : 1; } catch (_) { return 1; }
}
/** True when the page was opened on a deep link (?lvl=N): that hour's in-comic plays first. */
function deepLinked() {
  try { return !!new URLSearchParams(globalThis.location?.search || '').get('lvl'); } catch (_) { return false; }
}

const KEYMAP = {
  left: ['ArrowLeft', 'a', 'A'], right: ['ArrowRight', 'd', 'D'],
  up: ['ArrowUp', 'w', 'W'], down: ['ArrowDown', 's', 'S'],
  jump: [' ', 'Spacebar'], act: ['e', 'E', 'Enter'], hint: ['h', 'H'],
  pause: ['p', 'P', 'Escape'], restart: ['r', 'R'], ff: ['f', 'F'],
  one: ['1'], two: ['2'], three: ['3'], next: ['n', 'N'],
};

const HONESTY = [
  'Time runs fast: one hour in 40 seconds.',
  'Real fruit jars give tiny currents; real zinc lasts far longer.',
  'Electron beads show the path, not the speed.',
  'Copper sulfate: game only, do not try at home.',
  'Lemon and salt cells are safe to copy.',
];
const GOAL1 = [
  { k: 'two-metals', text: 'Two different metals' },
  { k: 'hill', text: 'make a Hill (volts)' },
  { k: 'hills', text: 'Three Hills in a row add up' },
  { k: 'room', text: '1.8 V lights the LED and the room' },
];
const GOAL2 = [
  { k: 'radio', text: 'The radio needs volts AND current' },
  { k: 'daniell', text: 'Bigger plates, Daniell jars, side by side' },
  { k: 'wire', text: 'Lay a wire to the radio' },
  { k: 'heard', text: 'The storm warning is heard' },
];
const GOAL3 = [
  { k: 'wall', text: 'A wall keeps the two halves apart' },
  { k: 'longway', text: 'Electrons go the long way, by the wire' },
  { k: 'heard', text: 'The radio gets the work' },
  { k: 'shortx', text: 'No wall or a bare wire: all heat' },
];
const GOAL4 = [
  { k: 'flat', text: 'Hills flatten as the jars run down' },
  { k: 'warm', text: 'Warm = brighter, but dies sooner' },
  { k: 'radio-off', text: 'Radio off, strings to the LED' },
  { k: 'clock4', text: 'Kabir\u2019s light till 4 AM' },
];
const GOAL5 = [
  { k: 'bike', text: 'Pedal the bicycle dynamo' },
  { k: 'uphill', text: 'Above the Hill: the zinc grows back' },
  { k: 'back-6', text: 'Always less back than you put in' },
  { k: 'room', text: 'Back to the LED till 6' },
];
const GOALS = { 1: GOAL1, 2: GOAL2, 3: GOAL3, 4: GOAL4, 5: GOAL5 };
const GOAL_TITLE = { 1: '8 PM: light your room', 2: '10 PM: the storm warning', 3: 'Midnight: Kabir\u2019s shortcuts', 4: '2 AM: make it last till morning', 5: '4 AM: charge it again' };
/** Predict cards per hour: question, the three ways (pictures), the right pick. */
const PREDICT = {
  1: { q: 'Ajji asks: one big jar or three small ones. Which lights the LED?', ways: null, guess: ['big', 'three', 'both'], right: 'three',
    text: { big: 'One big jar', three: 'Three small in a row', both: 'Both light it' } },
  2: { q: 'Three lemon jars light the LED. Will they play the radio?', guess: ['yes', 'crackle', 'no'], right: 'no',
    ways: [{ k: 'radio-plays', label: 'Yes, it plays', key: '1' }, { k: 'radio-crackle', label: 'It crackles', key: '2' }, { k: 'radio-silent', label: 'No sound', key: '3' }],
    text: { yes: 'It plays', crackle: 'It crackles', no: 'No sound' } },
  3: { q: 'A bare wire straight across the jars: what happens to the radio?', guess: ['louder', 'same', 'silent'], right: 'silent',
    ways: [{ k: 'radio-plays', label: 'Louder', key: '1' }, { k: 'radio-crackle', label: 'The same', key: '2' }, { k: 'radio-silent', label: 'Silent', key: '3' }],
    text: { louder: 'Louder', same: 'The same', silent: 'Silent' } },
  4: { q: 'Kabir sprinkles catalyst powder on a jar. Will it last longer?', guess: ['longer', 'same', 'shorter'], right: 'same',
    ways: [{ k: 'cat-longer', label: 'Longer', key: '1' }, { k: 'cat-same', label: 'The same', key: '2' }, { k: 'cat-shorter', label: 'Shorter', key: '3' }],
    text: { longer: 'Longer', same: 'The same', shorter: 'Shorter' } },
  5: { q: 'You crank 10 laddoos of effort. How much comes back into the jar?', guess: ['all', 'six', 'none'], right: 'six',
    ways: [{ k: 'back-10', label: 'All 10', key: '1' }, { k: 'back-6', label: 'About 6', key: '2' }, { k: 'back-0', label: 'None', key: '3' }],
    text: { all: 'All 10', six: 'About 6', none: 'None' } },
};
const GUESS = PREDICT[1].guess;
const GUESS_TEXT = PREDICT[1].text;
/** The route guess the test hooks use per hour (main = the right one). */
const ROUTE_GUESS = { 1: { main: 'three', tempt: 'both', fail: 'big' }, 2: { main: 'no', tempt: 'crackle', fail: 'yes' }, 3: { main: 'silent', tempt: 'same', fail: 'louder' },
  4: { main: 'same', tempt: 'longer', fail: 'shorter' }, 5: { main: 'six', tempt: 'all', fail: 'none' } };

/** Ajji's hints, 3 tiers per trigger (design section 7). touch: the words for a phone. */
const HINTS = {
  1: {
    idle: ['The jars will not walk to the bench by themselves.', 'The bench is where the work is.', 'Go to the bench and press Act.'],
    samemetal: ['Two cooks of the same hand make no quarrel.', 'Same metal, same pull. Nothing to fall down.', 'Put zinc on one side and copper on the other.'],
    sugar: ['Sweet in the tea, useless in the jar.', 'Sugar does not break into ions.', 'Use a lemon or salt water instead.'],
    onejar: ['One drum cannot make a band.', 'Each jar gives under 1 volt. The LED wants 1.8.', 'Link three jars in a row.'],
    twojars: ['Almost! Even my pressure cooker needs one more whistle.', '1.9 volts only flickers it.', 'Add a third jar to the row.'],
    nothang: ['A lamp in the kitchen is no use to a sleepy boy.', 'Kabir\u2019s room is still dark.', 'Carry the lantern to the hook in his room.'],
    touch: { idle: [null, null, 'Go to the bench and tap the hand.'] },
  },
  2: {
    idle: ['The jars will not walk to the bench by themselves.', 'The bench is where the work is.', 'Go to the bench and press Act.'],
    lemonradio: ['Lemons whisper. Radios want to be shouted at.', 'Volts are fine. Current is too small.', 'Use Daniell jars from the loft, or big plates in salt water.'],
    nowire: ['Electricity does not jump across my verandah.', 'The radio is not connected.', 'Pick up the spool end and run it to the radio.'],
    drip: ['My roof is giving your jar a bath.', 'The rain is watering down that jar.', 'Put the bucket under the drip.'],
    starve: ['Kabir is afraid of the dark, you know.', 'You took the room\u2019s jars.', 'Give the lantern its own three jars.'],
    fan: ['K:Come on, fan. Turn!', 'A fan eats more than all my jars can cook.', 'Unclip it. Wire the radio.'],
    touch: { idle: [null, null, 'Go to the bench and tap the hand.'] },
  },
  3: {
    idle: ['The jars will not walk to the bench by themselves.', 'The bench is where the work is.', 'Go to the bench and press Act.'],
    race: ['Kabir has an idea. That is never good.', 'He is going for the jars.', 'Stop him: press Act now.'],
    short: ['That wire is warmer than my tava.', 'A wire straight across takes the shortcut. The radio gets nothing.', 'Pick up the bare wire (Act on it).'],
    mixed: ['Mixing everything works for sambar, not for jars.', 'No wall: the copper coats the zinc, only heat.', 'Empty it and rebuild with a wall pot from the loft.'],
    touch: { idle: [null, null, 'Go to the bench and tap the hand.'], race: [null, null, 'Stop him: tap the hand now.'], short: [null, null, 'Pick up the bare wire (tap the hand on it).'] },
  },
  4: {
    idle: ['Two hours to four, and the jars are tired.', 'Look at the forecast at the top.', 'Switch the radio off, then run the spool to the lantern.'],
    warm: ['A hot jar is a hurried jar.', 'Warm jars run faster, not further. Same charge, used sooner.', 'Put the jar back, away from the stove.'],
    catalyst: ['Powder or no powder, zinc is zinc.', 'A catalyst only makes a reaction quicker. Same volts, same total.', 'Watch the forecast: nothing moved. Save zinc instead.'],
    forecast: ['The clock says Kabir\u2019s light will not see four.', 'The radio eats zinc too, and each Hill is flattening.', 'Switch the radio off, then run the spool to the lantern.'],
    touch: { idle: [null, null, 'Tap the radio to switch it off, then carry the spool to the lantern.'], forecast: [null, null, 'Tap the radio to switch it off, then carry the spool to the lantern.'] },
  },
  5: {
    idle: ['The bicycle is on the verandah.', 'Only the dynamo can push charge back.', 'Go to the bike and press Act.'],
    lemoncharge: ['A lemon cannot drink its juice back.', 'In a lemon jar the hydrogen has gone. Charging only makes bubbles.', 'Open the bench and take the lemon jar out first.'],
    slowcrank: ['Slow feet, flat jars.', 'Below the Hill nothing goes back. Push the dynamo volts past the line.', 'Press Left, Right, Left, Right, faster.'],
    notbike: ['The jars will not charge themselves.', 'Only the dynamo can push the zinc back.', 'Go to the bike on the verandah and press Act.'],
    touch: { idle: [null, null, 'Go to the bike and tap the hand.'], slowcrank: [null, null, 'Circle the wheel faster, or tap left, right, fast.'], notbike: [null, null, 'Go to the bike and tap the hand.'] },
  },
};
/** The How-to-play card (before hour 1's first play; Controls in the pause menu): pictures + plain words. */
const CTL_KEYS = [
  { icons: [{ key: 'left' }, { key: 'right' }, { word: 'or' }, { key: 'A' }, { key: 'D' }], text: 'Run' },
  { icons: [{ key: 'Space' }], text: 'Jump' },
  { icons: [{ key: 'up' }, { key: 'down' }], text: 'Climb the ladder' },
  { icons: [{ key: 'E' }], text: 'Act: open the bench, pick up, hang, clip, switch', strong: true },
  { icons: [{ key: 'H' }], text: 'Ask Ajji for a hint' },
  { icons: [{ key: 'P' }], text: 'Pause (Esc works too)' },
];
const CTL_TOUCH = [
  { icons: [{ pad: 'left' }, { pad: 'right' }], text: 'Run' },
  { icons: [{ pad: 'jump', primary: true }], text: 'Jump. At the ladder it climbs up, and a Down button shows.' },
  { icons: [{ pad: 'act' }], text: 'Act: open the bench, pick up, hang, clip, switch', strong: true },
  { icons: [{ ajji: true }], text: 'Ask Ajji for a hint' },
  { icons: [{ pad: 'pause' }], text: 'Pause' },
];
const CTL_FOOT = {
  keys: 'Or click where Kabir should go. At the bench: click a part, then a jar.',
  touch: 'Or tap where Kabir should go. At the bench: tap a part, then a jar.',
  both: 'Or tap or click where Kabir should go. At the bench: tap a part, then a jar.',
};
/** Later hours: one short card for the control that is new that hour. */
const CTL_NEW = {
  2: { keys: { icons: [{ key: 'up' }, { key: 'E' }], text: 'Up climbs the ladder to the loft. E picks up the wire spool: carry it to a socket and press E to clip it.' },
    touch: { icons: [{ pad: 'up', primary: true }, { pad: 'act' }], text: 'At the ladder, hold the jump button to climb. The hand picks up the wire spool: carry it to a socket and tap the hand to clip it.' } },
  3: { keys: { icons: [{ key: 'E' }], text: 'When Kabir runs for the jars, press E fast to stop him.' },
    touch: { icons: [{ pad: 'act' }], text: 'When Kabir runs for the jars, tap the hand fast to stop him.' } },
  4: { keys: { icons: [{ key: 'E' }], text: 'At the radio, E switches it off or on. At the bench, E can take a jar to the stove to warm it.' },
    touch: { icons: [{ pad: 'act' }], text: 'At the radio, the hand switches it off or on. At the bench, it can take a jar to the stove to warm it.' } },
  5: { keys: { icons: [{ key: 'left' }, { key: 'right' }], text: 'On the bike, press Left, Right, Left, Right fast to pedal (or hold E and circle the mouse). Tap E to get off.' },
    touch: { icons: [{ pad: 'left' }, { pad: 'right' }], text: 'On the bike, circle a finger round the wheel, or tap left, right, left, right fast. Tap the hand to get off.' } },
};
/** The bench coach: a TIP line inside the panel the first time an hour's new bench idea comes up. */
const COACH = {
  1: [{ until: 'jar', touch: 'Tap a part, then tap a jar. Each jar needs two different metals and one liquid.', keys: 'Click a part, then a jar. Each jar needs two different metals and one liquid.' },
    { until: 'link', touch: 'Tap the circle between two jars to join them. Once: in a row. Again: side by side.', keys: 'Click the circle between two jars to join them. Once: in a row. Again: side by side.' }],
  2: [{ until: 'close', touch: 'Daniell kits from the loft and the big plates are parts too. Jars side by side share the work.', keys: 'Daniell kits from the loft and the big plates are parts too. Jars side by side share the work.' }],
  3: [{ until: 'close', touch: 'A jar with no wall only gets hot. Tap a jar (no part picked) to empty it, then build it again.', keys: 'A jar with no wall only gets hot. Click a jar (no part picked) to empty it, then build it again.' }],
  4: [{ until: 'close', touch: 'Tap a jar (no part picked) to set it aside. Its charge stays in it.', keys: 'Click a jar (no part picked) to set it aside. Its charge stays in it.' }],
  5: [{ until: 'close', touch: 'Tap a jar (no part picked) to take it out of the charge set. Its charge stays in it.', keys: 'Click a jar (no part picked) to take it out of the charge set. Its charge stays in it.' }],
};
const COACH_KEYS = 'Keys: Tab jumps between rows, arrows move, Enter picks, Esc closes.';

/** Seconds a lasting trouble must hold before its first hint; the unasked gap; escalate after. */
const HINT_T = { idle: 8, onejar: 10, nothang: 12, samemetal: 0, sugar: 0, twojars: 0, lemonradio: 3, nowire: 12, drip: 2, starve: 2, fan: 1.2, race: 0, short: 1, mixed: 1.5, warm: 1, catalyst: 0, forecast: 15, lemoncharge: 4, slowcrank: 8, notbike: 10, more: 20, gap: 15 };
const HINT_ORDERS = {
  1: ['samemetal', 'sugar', 'twojars', 'onejar', 'nothang', 'idle'],
  2: ['starve', 'fan', 'lemonradio', 'drip', 'nowire', 'idle'],
  3: ['race', 'short', 'mixed', 'idle'],
  4: ['warm', 'catalyst', 'forecast', 'idle'],
  5: ['lemoncharge', 'slowcrank', 'notbike', 'idle'],
};
const HINT_ORDER = HINT_ORDERS[1];
/** World signs per hour (earlier hours' signs are hidden; 4 at most). [x, y, lines, colour key, post h] */
const SIGNS = {
  2: [[HOUSE.labBox, 4.55, ['Ajji\u2019s lab box'], 's4', 0, 'loft'], [HOUSE.radio, 1.75, ['Needs current,', 'not just volts'], 'bad', 0.1],
    [10.2, 2.25, ['Side by side:', 'share the work'], 's5', 0], [HOUSE.fan + 0.2, 1.3, ['Fan needs 300 mA'], 'warning', 0]],
  3: [[9.9, 2.3, ['Keep the halves apart'], 'accent', 0], [12.3, 2.0, ['The long way round'], 's1', 0], [HOUSE.labBox, 4.55, ['Walls and bridges'], 's4', 0, 'loft']],
  4: [[HOUSE.stove, 1.75, ['Warmer = faster,', 'not further'], 'flame', 0], [HOUSE.radio, 1.75, ['Switch off', 'to save zinc'], 'good', 0.1], [9.6, 2.45, ['Flat Hill = dead jar'], 'accent', 0]],
  5: [[HOUSE.dynamo + 0.1, 2.75, ['Push electrons uphill'], 'warning', 0], [9.6, 2.45, ['Zinc grows back'], 's4', 0], [HOUSE.radio - 0.9, 1.55, ['Always less back'], 'bad', 0]],
};
/** Crank input (hour 5): an alternation (Left then Right, or half a turn of the mouse or finger) adds
 * one count; the count decays (tau seconds); crank c = min(1, rate / ALT_FULL). */
const CRANK = { tau: 0.6, full: 3, turn: Math.PI * 0.75 };

const PHYS = { acc: 22, dec: 26, airAcc: 12, jumpV: 6.2, g: 20, climb: 2.6, skidV: 2.5 };
// view HEIGHT in KH (Kabir heights): a platformer camera, Kabir is the hero
const VIEW_H = { land: 5, port: 5.5, short: 4.5 };
const ZOOM_S = 1.5;   // establishing shot -> hero zoom, seconds
const WIDE = { x: 13.8, w: 28.5 };   // the establishing shot: centre and width (KH)
const smooth = (u) => { const q = Math.max(0, Math.min(1, u)); return q * q * (3 - 2 * q); };
const STATE_WORD = { dark: 'LED dark', faint: 'LED flickers', glow: 'LED glows', bright: 'LED bright' };
const LADDER_R = 0.45;
/** '3:10' from game hours (the clock without AM/PM, for the forecast). */
function clockShort(t) { return M.clockText(t).replace(/ [AP]M$/, ''); }
const BIKE_SEAT = { dx: 0.16, y: 0.42 };   // where Kabir's feet origin sits when he rides (tuned to the crank pose)

function approach(v, target, step) { return v < target ? Math.min(target, v + step) : Math.max(target, v - step); }
function inBox(p, b) { return !!b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; }

/** Particles in world units (KH, y up), seeded; drawn through the camera. */
class WorldParts {
  constructor(rnd) { this.p = []; this.rnd = rnd; }
  emit(kind, x, y, n = 8, o = {}) {
    const R = this.rnd, cols = o.cols || [o.col];
    for (let i = 0; i < n && this.p.length < 220; i++) {
      const a = (o.dir ?? Math.PI / 2) + (R() - 0.5) * (o.spread ?? (kind === 'sparkle' ? Math.PI * 2 : 2.2));
      const sp = (o.speed || 3) * (0.5 + R() * 0.7);
      this.p.push({ kind, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: kind === 'sparkle' ? 0 : kind === 'dust' ? -2 : -16, life: 0, max: (o.life || 0.5) * (0.6 + R() * 0.8), size: (o.size || 0.05) * (0.7 + R() * 0.6), col: cols[i % cols.length] });
    }
  }
  update(dt) {
    for (const q of this.p) {
      q.life += dt; q.vy += q.g * dt;
      if (q.kind !== 'drop') { q.vx *= Math.exp(-dt * 4); q.vy *= Math.exp(-dt * (q.kind === 'dust' ? 3 : 4)); }
      q.x += q.vx * dt; q.y += q.vy * dt;
    }
    if (this.p.length) this.p = this.p.filter((q) => q.life < q.max);
  }
  get count() { return this.p.length; }
  clear() { this.p = []; }
  draw(ctx, v) {
    for (const q of this.p) {
      const u = q.life / q.max, a = 1 - u * u;
      if (a <= 0.01) continue;
      ctx.globalAlpha = a; ctx.fillStyle = q.col;
      ctx.beginPath(); ctx.arc(v.X(q.x), v.Y(q.y), Math.max(1, q.size * v.S * (q.kind === 'sparkle' ? 1 - u * 0.5 : 1)), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

export class LightTillDawnGame extends StoryScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static WIDTH = 960;
  static HEIGHT = 540;
  static PORTRAIT_WIDTH = 440;
  static PORTRAIT_HEIGHT = 820;
  static CONTINUOUS = false;
  static DRAGGABLE = true;
  static CONTROLS = [];
  static ARIA_LABEL =
    'Light Till Dawn, hour 1, eight PM: light your room. A platformer in Ajji\u2019s house on a stormy night. ' +
    'Kabir runs to Ajji\u2019s bench and builds jars: two different metals in lemon juice make a Hill of about one volt. ' +
    'Jars linked in a row add their Hills; the LED on the lantern needs 1.8 volts. A gauge shows the volts at the LED ' +
    'with a red line at 1.8, and a stack shows each jar\u2019s Hill. Carry the lit lantern to the hook in Kabir\u2019s room ' +
    'and keep it lit till ten. Same-metal jars and sugar water give no volts; one big jar gives the same volts as a small one. ' +
    'Arrow keys or A and D run, Space jumps, Up and Down climb the ladder, E or Enter acts (open the bench, pick up, hang), ' +
    'H asks Ajji for a hint, P pauses. At the bench: pick a part, then a jar; Tab moves between parts, jars and links.';

  constructor(container, config) {
    super(container, config);
    this._ltdF = { W: 960, H: 540, mode: 'land', k: 1 };
    this._ltdForce = null;
    this._ltdCss = 1;
    this._ltdSeed = 11;
    this._ltdR = seeded(this._ltdSeed);
    this._ltdLvN = levelFromQuery();
    this._ltdKeys = new Keys(KEYMAP);
    this._ltdFeel = new Feel();
    this._ltdWParts = new WorldParts(() => this._ltdR.next());
    this._ltdSParts = new Particles(() => this._ltdR.next());
    this._ltdPops = new Popups();
    this._ltdAjji = new Puppet();
    this._ltdImg = () => null;
    this._ltdBack = new K.Backdrop();
    this._ltdHouse = new K.HouseCache();
    this._ltdBtn = {
      left: new Button('left', ''), right: new Button('right', ''), jump: new Button('jump', ''),
      act: new Button('act', ''), down: new Button('down', ''), pause: new Button('pause', ''),
    };
    this._ltdPid = new Map();
    this._ltdTouchSeen = false;
    this._ltdCoarseForce = null; this._ltdAvoid = []; this._ltdAvoidUsed = '';       // test hook override of the (pointer: coarse) media query
    this._ltdMqC = null; this._ltdMqAC = null;
    this._ltdVirt = { held: new Set(), edges: new Set() };
    this._ltdPrevBtnJump = false;
    this._ltdAuto = null;
    this._ltdReduced = false;
    this._ltdT = 0;                    // real play seconds (hints, idle)
    this._ltdLastIn = 0;               // _ltdT of the last input
    this._ltdLastInMs = 0;
    // cross-hour state (saved)
    this._ltdUnlocked = { 1: true };
    this._ltdSeen = {};
    this._ltdGuesses = {};
    this._ltdBest = {};
    this._ltdGhost = { v: 1 };
    this._ltdMenu = { focus: null, boxes: null, panel: null };
    this._ltdToast = null;
    this._ltdStoryState = { active: false, id: null, last: null, played: [] };
    this._ltdCut = null;               // the comic player while a cutscene plays
    this._ltdDeep = deepLinked();
    this._ltdResetHour();
    this.ltdTest = null;
    this._ltdInstallHooks();
  }

  // -- Lifecycle --------------------------------------------------------------------------

  async setup() {
    await super.setup();
    const cv = this.canvas;
    this._ltdKeys.attach(cv, () => this.colors?.accent || 'currentColor', (name, down) => this._ltdOnKey(name, down));
    this._ltdTab = (e) => {
      if (e.key !== 'Tab' || !this._ltdPanel.open) return;
      e.preventDefault(); e.stopPropagation();
      this._ltdPanelKey(e.shiftKey ? 'tabBack' : 'tab');
    };
    cv.addEventListener('keydown', this._ltdTab);
    this._ltdVis = () => { if (document.hidden && this._ltdPhase.is('play')) this._ltdSetPaused(true); };
    document.addEventListener('visibilitychange', this._ltdVis);
    if (typeof ResizeObserver !== 'undefined' && this.container) {
      this._ltdRO = new ResizeObserver(() => { if (this._ltdRefit()) this.refreshTheme(); });
      this._ltdRO.observe(this.container);
    }
    this._ltdMql = globalThis.matchMedia?.('(orientation: portrait)');
    this._ltdOrient = () => { if (this.config) this.config.isPortrait = !!this._ltdMql?.matches; if (this._ltdRefit()) this.refreshTheme(); };
    this._ltdMql?.addEventListener?.('change', this._ltdOrient);
    // a touch screen (phone, tablet) shows the pads and the touch words from the start; a touch laptop gets both
    try { this._ltdMqC = globalThis.matchMedia?.('(pointer: coarse)') || null; this._ltdMqAC = globalThis.matchMedia?.('(any-pointer: coarse)') || null; } catch (_) { this._ltdMqC = this._ltdMqAC = null; }
    this._ltdImg = loadImages(K.AJJI_ART, () => this.refreshTheme());
    this._ltdAjji.setPose('offer');
    this._ltdAjji.slideIn();
    this._ltdReduced = reducedMotion();
    this._ltdFeel.reduced = this._ltdReduced;
    this._ltdLastInMs = performance.now();
    const saved = loadSaved();
    if (saved) this.setState(saved);
    this.animateFor(3000);
  }

  destroy() {
    this._ltdSave();
    this._ltdKeys.detach();
    if (this.canvas && this._ltdTab) this.canvas.removeEventListener('keydown', this._ltdTab);
    if (this._ltdVis) document.removeEventListener('visibilitychange', this._ltdVis);
    this._ltdRO?.disconnect();
    this._ltdMql?.removeEventListener?.('change', this._ltdOrient);
    super.destroy();
  }

  // -- Input kind: keys, touch or both --------------------------------------------------------

  /** The primary pointer is a finger (phone, tablet). */
  _ltdCoarse() { return this._ltdCoarseForce != null ? this._ltdCoarseForce : !!(this._ltdMqC && this._ltdMqC.matches); }
  /** Keyboard words and key caps (a desktop or laptop, before any touch). */
  _ltdKeysUI() { const L = this._ltdL; return !this._ltdTouchSeen && !(L && L.mode === 'port') && !this._ltdCoarse(); }
  /** Touch words and pads: a touch was seen, a phone held upright, or a finger is the main pointer. */
  _ltdTouchUI() { const L = this._ltdL; return this._ltdTouchSeen || !!(L && L.mode === 'port') || this._ltdCoarse(); }
  /** For the How-to-play card: 'keys' | 'touch' | 'both' (a touch laptop: a fine main pointer plus a touch screen). */
  _ltdInputKind() {
    if (!this._ltdKeysUI()) return 'touch';
    const anyCoarse = this._ltdCoarseForce == null && !!(this._ltdMqAC && this._ltdMqAC.matches);
    return anyCoarse ? 'both' : 'keys';
  }

  /** Re-pick the logical size; true when it changed. */
  _ltdRefit() {
    if (!this.canvas) return false;
    const f = fitLogical(this, { force: this._ltdForce, footer: 90 });
    const r = this.canvas.getBoundingClientRect?.();
    const css = r && r.width ? r.width / f.W : f.k / (globalThis.devicePixelRatio || 1);
    const old = this._ltdF;
    const changed = !old || old.W !== f.W || old.H !== f.H || old.mode !== f.mode || Math.abs(css - this._ltdCss) > 0.01;
    this._ltdF = f;
    this._ltdCss = Math.max(0.3, css);
    this._ltdLayout();
    return changed;
  }

  /** HUD, world scale, pads and the bench card for the current size and mode (design section 4). */
  _ltdLayout() {
    const { W, H, mode } = this._ltdF;
    const cssPx = (px) => px / this._ltdCss;
    const port = mode === 'port', short = mode === 'short';
    const padH = port ? cssPx(150) : 0;
    const hudBot = port ? 182 : short ? 46 : 92;
    let S;
    if (port) S = (H - padH) / VIEW_H.port;
    else if (short) S = H / VIEW_H.short;
    else S = H / VIEW_H.land;
    const groundY = port ? H - padH - 0.3 * S : short ? H - 0.4 * S : H - 0.55 * S;
    const B = this._ltdBtn;
    const r = cssPx(27), pad = 14;
    const sy = port ? H - padH / 2 : H - pad - r;
    B.left.place(pad + r, sy, r);
    B.right.place(pad + r * 3 + 12, sy, r);
    B.down.place(pad + r * 2 + 6, sy - r * 2 - 8, r * 0.85);
    B.jump.place(W - pad - r * 1.1, sy, r * 1.1);
    B.act.place(W - pad - r * 3.3 - 12, sy, r);
    const rp = Math.max(18, cssPx(21));
    B.pause.place(W - 10 - rp, port ? 32 : short ? 24 : 32, rp);
    this._ltdL = { W, H, mode, S, groundY, hudBot, padH, viewKH: W / S, css: this._ltdCss, touch: false };
    this._ltdL.touch = this._ltdTouchUI();
    this._ltdLay = this._ltdBenchLay();
  }

  enter() {
    this._ltdRefit();
    this._ltdStartHour(this._ltdLvN, { cards: true, forceIn: this._ltdDeep });
  }

  // -- Hours, cards, saving -------------------------------------------------------------------

  /** A fresh hour: the night state, Kabir at the start, hints cleared. */
  _ltdResetHour() {
    const n = M.HOURS[this._ltdLvN] && M.HOURS[this._ltdLvN].ready ? this._ltdLvN : 1;
    this._ltdHour = n;
    this._ltdS = M.newNight(n);
    const sx = this._ltdS.start ?? HOUSE.start.x;
    this._ltdKab = { x: sx, y: 0, vx: 0, vy: 0, face: 1, ground: true, floor: 'ground', ladder: false, skid: 0, sq: 0, runPh: 0, climbPh: 0, expr: 'neutral' };
    this._ltdCam = { x: sx + 1.5, y: 0 };
    this._ltdLook = 0.4; this._ltdDustT = 0;
    this._ltdZoomK = reducedMotion() ? 1 : 0;   // 0 = the whole house (establishing), 1 = the hero view
    this._ltdPhase = new Phases('intro');
    this._ltdPaused = false;
    this._ltdCard = null; this._ltdCardAge = 0; this._ltdSel = null; this._ltdPredBoxes = null;
    this._ltdPanel = { open: false, age: 0, sel: null, focus: null, opened: 0, temptCu: false, temptSugar: false };
    this._ltdTempt = null;
    this._ltdSay = null;
    this._ltdEnd = null; this._ltdEndBoxes = null;
    this._ltdFF = false; this._ltdFFBox = null;
    this._ltdWalk = null;
    this._ltdRoomK = 0; this._ltdLedK = 0; this._ltdFlick = 1;
    this._ltdBolt = { next: 6, k: 0, frames: 0 };
    this._ltdOnce = {};
    this._ltdPrevState = 'dark';
    this._ltdGhostRec = []; this._ltdGhostT = 0;
    this._ltdRopes = []; this._ltdFanAng = 0; this._ltdRaceT = 0;
    this._ltdT = 0; this._ltdLastIn = 0;
    this._ltdHint = { tier: {}, at: {}, on: {}, want: {}, last: -99, log: [], badge: 0, shown: null };
    this._ltdWParts?.clear(); this._ltdSParts?.clear();
    this._ltdRw = null;
    this._ltdCrank = { a: 0, last: null, eHeld: false, eAng: 0, ang: null, pid: null, wheel: 0, c: 0 };
    this._ltdLaddoos = this._ltdS.laddoos || 0;
    this._ltdReadNow();
    if (this._ltdS.groups) {
      // the lantern already burns on its hook (since 8 PM): start lit, no "It lights!"
      this._ltdPrevState = this._ltdRd.state;
      this._ltdLedK = this._ltdRoomK = M.ROOM_LIGHT[this._ltdRd.state] || 0;
    }
    this._ltdHouseH = this._ltdS.groups ? { ...HOUSE, noBucket: true } : HOUSE;
    this._ltdCoachI = 0;
    if (this._ltdL) this._ltdLay = this._ltdBenchLay();
  }

  /** The bench card's boxes for this size, input and coach line. */
  _ltdBenchLay() {
    return K.benchLayout(this._ltdL, this._ltdS.stockOrder, this._ltdS.jars.length, { coach: !!this._ltdCoachNow() });
  }

  /** Both packs' readouts now (hours 2+: _ltdRd = the lantern, _ltdRw = the wire pack). */
  _ltdReadNow() {
    const s = this._ltdS;
    if (s.groups) { const R = M.readouts(s); this._ltdRd = R.lamp; this._ltdRw = R.wire; }
    else this._ltdRd = M.readout(s.jars, s.links, s.load);
  }

  /** Start an hour: o.cards opens Lens (first visit) -> predict -> goal; else straight into play. */
  _ltdStartHour(n, o = {}) {
    if (n === 6) {
      // the dawn finale over the last hour's house (the menu opens when it ends)
      this._ltdLvN = 5; this._ltdResetHour(); this._ltdPhase.set('play');
      this._ltdPlayFinale();
      return;
    }
    if (!(M.HOURS[n] && M.HOURS[n].ready)) { if (n !== 1) this._ltdToastSay('Hour ' + n + ' is still being built. Here is 8 PM.'); n = 1; }
    this._ltdLvN = n;
    this._ltdResetHour();
    const inId = cutFor(n, 'in');
    if (o.cards) {
      this._ltdCard = n === 1 ? (this._ltdSeen.lens || n === 1 ? 'lens' : 'predict') : 'predict';
      this._ltdCardAge = 0;
      // the hour's in-comic plays first on the first reach (and always on a ?lvl=N deep link)
      if (!this._ltdSeen[inId] || o.forceIn) this._ltdStory(inId);
    } else this._ltdPhase.set('play');
    this.animateFor(2500);
  }

  /** Play cutscene id over the scene (the world waits); then() runs once it ends or is skipped. */
  _ltdStory(id, then = null) {
    const played = [...(this._ltdStoryState.played || [])];
    if (this._ltdCut) this._ltdCut = null;
    let cut = null;
    try {
      cut = new LightTillDawnStory(this, {
        id, fills: finaleFills(this._ltdBest), ghost: validGhost(this._ltdGhost), reduced: this._ltdReduced,
        onDone: () => {},
      });
    } catch (_) { cut = null; }
    if (!cut || cut.done) { this._ltdStoryState = { active: false, id: null, last: id, played }; if (then) then(); return false; }
    played.push(id);
    this._ltdSeen[id] = true;
    this._ltdStoryFromMenu = !!this._ltdPaused;
    this._ltdCut = { st: cut, id, then };
    this._ltdStoryState = { active: true, id, last: id, played };
    for (const b of Object.values(this._ltdBtn)) b.pressed = false;
    this._ltdPid.clear(); this._ltdVirt.held.clear();
    this._ltdSave();
    this.animateFor(3000);
    return true;
  }

  /** The cutscene finished (or was skipped): hand back to the scene. */
  _ltdStoryEnd() {
    const C = this._ltdCut;
    if (!C) return;
    this._ltdCut = null;
    this._ltdStoryState = { ...this._ltdStoryState, active: false, id: null };
    this._ltdLastIn = this._ltdT;
    if (C.then) C.then();
    this.animateFor(2500);
  }

  /** The end card's Next chip: hN-out, then h(N+1)-in, then that hour (or back to the card at the last built hour). */
  _ltdNext() {
    const n = this._ltdHour, nx = n + 1;
    if (n === 5) { this._ltdPlayFinale(); return; }
    const ready = M.HOURS[nx] && M.HOURS[nx].ready;
    this._ltdStory(cutFor(n, 'out'), () => {
      if (!ready) return;
      this._ltdLvN = nx;
      this._ltdStartHour(nx, { cards: true, forceIn: true });
      this._ltdSave();
    });
  }

  /** The dawn: h5-out (if unseen) -> fin-in (the ghost replay) -> fin-out (dawn) -> the pause menu. */
  _ltdPlayFinale() {
    const back = () => { this._ltdSave(); this._ltdPaused = true; this._ltdMenu.focus = null; this.animateFor(2500); };
    const out = () => this._ltdStory('fin-out', back);
    const fin = () => this._ltdStory('fin-in', out);
    this._ltdUnlocked[6] = true;
    if (!this._ltdSeen['h5-out']) this._ltdStory('h5-out', fin); else fin();
  }

  _ltdLoadLevel(n, o = {}) {
    if (!(M.HOURS[n] && M.HOURS[n].ready) && n !== 6) { this._ltdToastSay('Hour ' + n + ' is still being built.'); return false; }
    this._ltdPaused = false;
    this._ltdCut = null;
    this._ltdStartHour(n, { cards: true, forceIn: !!o.forceIn });
    this._ltdSave();
    return true;
  }

  getState() {
    return {
      v: 1, unlocked: { ...this._ltdUnlocked }, seen: { ...this._ltdSeen }, guesses: { ...this._ltdGuesses },
      best: JSON.parse(JSON.stringify(this._ltdBest)), ghost: JSON.parse(JSON.stringify(this._ltdGhost)), level: this._ltdLvN,
    };
  }

  setState(s) {
    if (!s || s.v !== 1) return;
    this._ltdUnlocked = { 1: true, ...(s.unlocked || {}) };
    this._ltdSeen = { ...(s.seen || {}) };
    this._ltdGuesses = { ...(s.guesses || {}) };
    this._ltdBest = s.best ? JSON.parse(JSON.stringify(s.best)) : {};
    this._ltdGhost = validGhost(s.ghost) || { v: 1 };
  }

  _ltdSave() { writeSaved(this.getState()); }

  _ltdFoldCard() {
    if (this._ltdCard === 'lens') { this._ltdSeen.lens = true; this._ltdCard = 'predict'; this._ltdCardAge = 0; this._ltdSel = null; this._ltdAjji.setPose('think'); }
    else if (this._ltdCard === 'goal' && this._ltdCtlDue()) { this._ltdCard = 'controls'; this._ltdCardAge = 0; }
    else if (this._ltdCard === 'goal' || this._ltdCard === 'controls') {
      if (this._ltdCard === 'controls') { if (this._ltdCardAge < 0.5) return; this._ltdSeen['ctl' + this._ltdHour] = true; this._ltdSave(); }
      this._ltdCard = null; this._ltdPhase.set('play'); this._ltdLastIn = this._ltdT; this._ltdAjji.setPose('offer');
    }
    this.animateFor(2500);
  }

  /** The How-to-play card is due: hour 1 (the full card) or a later hour's new control, once each. */
  _ltdCtlDue() {
    const n = this._ltdHour;
    return (n === 1 || !!CTL_NEW[n]) && !this._ltdSeen['ctl' + n];
  }

  /** The card's rows: full = every control (hour 1, or the menu's Controls); else only this hour's new one. */
  _ltdCtlCard(full) {
    const kind = this._ltdInputKind(), n = this._ltdHour, nw = CTL_NEW[n];
    const want = kind === 'both' ? ['keys', 'touch'] : [kind];
    const head = { keys: 'KEYBOARD', touch: 'TOUCH' };
    const sections = want.map((k) => {
      const rows = full ? [...(k === 'keys' ? CTL_KEYS : CTL_TOUCH)] : [];
      if (nw && (n > 1 || !full)) rows.push({ ...nw[k], tag: full ? 'NEW' : null, strong: !full });
      return { head: kind === 'both' ? head[k] : null, rows };
    });
    const tap = kind !== 'keys';
    return {
      title: full ? 'How to play' : 'New at ' + M.HOURS[n].clock,
      sections, foot: full ? CTL_FOOT[kind] : null,
      go: this._ltdPaused ? (tap ? 'Tap to go back' : 'Space or click to go back') : tap ? (kind === 'both' ? 'Tap, click or Space to play' : 'Tap to play') : 'Space or click to play',
    };
  }

  /** Draw the controls card (start of an hour, or over the pause menu). */
  _ltdDrawCtl(ctx, c, age, full) {
    const o = this._ltdCtlCard(full);
    return K.drawControlsCard(ctx, c, this._ltdL, age, { ...o, css: this._ltdCss, t: this.clock, ajji: (g, x, y, r) => this._ltdPaintAjji(g, c, x, y, r) });
  }

  _ltdPick(i) {
    const g = (PREDICT[this._ltdHour] || PREDICT[1]).guess[i];
    if (!g) return;
    this._ltdSel = i;
    this._ltdGuesses[this._ltdHour] = g;
    this._ltdCard = 'goal'; this._ltdCardAge = 0;
    this._ltdSave();
    this.animateFor(2500);
  }

  /** Skip every card (harness): a guess, then play. */
  _ltdFoldAll(guess = 'three') {
    this._ltdSeen.lens = true;
    this._ltdGuesses[this._ltdHour] = guess;
    this._ltdCard = null;
    this._ltdPhase.set('play');
  }

  _ltdSetPaused(v) {
    if (!this._ltdPhase.is('play')) v = false;
    this._ltdPaused = !!v;
    this._ltdMenu.focus = null; this._ltdMenu.help = null;
    for (const b of Object.values(this._ltdBtn)) b.pressed = false;
    this._ltdPid.clear();
    this.animateFor(1200);
  }

  _ltdRestart() {
    this._ltdPaused = false;
    this._ltdResetHour();
    this._ltdPhase.set('play');
    this.animateFor(2000);
  }

  _ltdMenuPick(b) {
    if (b.kind === 'resume') this._ltdSetPaused(false);
    else if (b.kind === 'restart') this._ltdRestart();
    else if (b.kind === 'controls') { this._ltdMenu.help = { age: 0 }; this.animateFor(1500); }
    else if (b.kind === 'story') this._ltdStory(b.id);   // a replay over the menu; the menu stays when it ends
    else if (b.kind === 'level') {
      if (b.locked) { this._ltdToastSay(M.HOURS[b.n] && !M.HOURS[b.n].ready ? 'That hour is still being built.' : 'Finish the hour before it first.'); return; }
      this._ltdLoadLevel(b.n);
    }
  }

  _ltdToastSay(text) { this._ltdToast = { text, age: 0 }; this.animateFor(3500); }

  // -- Speech ----------------------------------------------------------------------------------

  /** who: 'ajji' (HUD portrait bubble) | 'kabir' (thought bubble over him). */
  _ltdSayNow(text, secs, who = 'ajji', face = 'offer') {
    this._ltdSay = { text, who, until: this._ltdT + secs, face, at: this._ltdT };
    if (who === 'ajji') { this._ltdAjji.setPose(face || 'offer'); this._ltdAjji.hop(); }
    this.animateFor(secs * 1000 + 400);
  }
  _ltdSayOnce(key, text, secs, who, face) {
    if (this._ltdOnce[key]) return;
    this._ltdOnce[key] = true;
    this._ltdSayNow(text, secs, who, face);
  }

  // -- Input -----------------------------------------------------------------------------------

  _ltdTouch() {
    this._ltdLastIn = this._ltdT;
    this._ltdLastInMs = performance.now();
    this.animateFor(1500);
  }

  _ltdOnKey(name, down) {
    this._ltdTouch();
    const C = this._ltdCrank;
    if (name === 'act' && !down && C && C.eHeld) {
      // on the bike: E held while the mouse circles cranks; a plain tap of E gets off
      C.eHeld = false; C.ang = null;
      if (C.eAng < 1.2) this._ltdAct();
      return;
    }
    if (!down) return;
    if (this._ltdOnBikeLive()) {
      if (name === 'left' || name === 'right') { this._ltdCrankAlt(name); return; }
      if (name === 'act') { if (!C.eHeld) { C.eHeld = true; C.eAng = 0; C.ang = null; } return; }
    }
    if (this._ltdCut) {
      const k = name === 'pause' ? 'skip' : name === 'act' || name === 'jump' || name === 'right' || name === 'next' ? 'next' : null;
      if (k) this._ltdCut.st.key(k);
      if (this._ltdCut && this._ltdCut.st.done) this._ltdStoryEnd();
      return;
    }
    if (this._ltdAuto && !this._ltdAuto.test) { this._ltdAuto = null; this._ltdVirt.held.clear(); }
    if (this._ltdPaused) {
      // the Controls card over the menu: any key goes back to the menu
      if (this._ltdMenu.help) { if (this._ltdMenu.help.age > 0.3) this._ltdMenu.help = null; this.animateFor(1200); return; }
      const items = this._ltdMenu.boxes || [];
      if ((name === 'left' || name === 'right' || name === 'up' || name === 'down') && items.length) {
        const d = name === 'left' || name === 'up' ? -1 : 1, f = this._ltdMenu.focus;
        this._ltdMenu.focus = f == null ? (d > 0 ? 0 : items.length - 1) : (f + d + items.length) % items.length;
        return;
      }
      if ((name === 'act' || name === 'jump') && this._ltdMenu.focus != null && items[this._ltdMenu.focus]) { this._ltdMenuPick(items[this._ltdMenu.focus]); return; }
      if (name === 'pause' || name === 'act' || name === 'jump') { this._ltdSetPaused(false); return; }
      if (name === 'restart') this._ltdRestart();
      return;
    }
    if (this._ltdCard) {
      if (this._ltdCard === 'predict') {
        const n = { one: 0, two: 1, three: 2 }[name];
        if (n != null) { this._ltdPick(n); return; }
        if (name === 'left' || name === 'right' || name === 'up' || name === 'down') {
          const d = name === 'left' || name === 'up' ? -1 : 1;
          this._ltdSel = this._ltdSel == null ? (d > 0 ? 0 : 2) : (this._ltdSel + d + 3) % 3;
        } else if (name === 'act' || name === 'jump') {
          if (this._ltdSel == null) this._ltdSel = 0; else this._ltdPick(this._ltdSel);
        }
        return;
      }
      if (name === 'act' || name === 'jump') this._ltdFoldCard();
      return;
    }
    if (this._ltdPhase.is('end')) {
      if (!this._ltdEnd || this._ltdEnd.age <= 1.2) return;
      if (name === 'act' || name === 'jump' || name === 'restart') this._ltdRestart();
      else if (name === 'next' || name === 'right') this._ltdNext();
      return;
    }
    if (!this._ltdPhase.is('play')) return;
    if (name === 'hint') { this._ltdHintAsk(); return; }
    if (this._ltdPanel.open) { this._ltdPanelKey(name); return; }
    if (name === 'pause') { this._ltdSetPaused(true); return; }
    if (name === 'restart') { this._ltdRestart(); return; }
    if (name === 'ff') { this._ltdFF = !this._ltdFF; return; }
    if (name === 'act') { this._ltdWalk = null; this._ltdAct(); return; }
    if (name === 'left' || name === 'right' || name === 'jump' || name === 'up' || name === 'down') this._ltdWalk = null;
  }

  _pointer(kind, e) {
    if (!this._canvas || !this.colors) return;
    this._ltdTouch();
    const r = this._canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const L = this._ltdL;
    const p = { x: ((e.clientX - r.left) / r.width) * L.W, y: ((e.clientY - r.top) / r.height) * L.H };
    const id = e.pointerId ?? 0;
    const touch = e.pointerType === 'touch' || e.pointerType === 'pen';
    if (kind === 'down') {
      try { this._canvas.setPointerCapture?.(id); } catch (_) { /* synthetic */ }
      try { this._canvas.focus?.({ preventScroll: true }); } catch (_) { /* old browsers */ }
      if (this._ltdAuto && !this._ltdAuto.test) { this._ltdAuto = null; this._ltdVirt.held.clear(); }
      if (touch && !this._ltdTouchSeen) { this._ltdTouchSeen = true; this._ltdLayout(); }
      if (this._ltdCut) { this._ltdCut.st.pointer(p.x, p.y); if (this._ltdCut.st.done) this._ltdStoryEnd(); return; }
      this._ltdDown(p, id);
    } else if (kind === 'move') {
      const b = this._ltdPid.get(id);
      const C = this._ltdCrank;
      if (C && this._ltdOnBikeLive() && (b === 'crank' || (C.eHeld && !touch))) this._ltdCrankAngle(p);
      if (b === 'left' || b === 'right') {
        const B = this._ltdBtn;
        const nb = B.left.hit(p) ? 'left' : B.right.hit(p) ? 'right' : b;
        if (nb !== b) { B[b].pressed = false; B[nb].pressed = true; this._ltdPid.set(id, nb); }
      }
    } else {
      const b = this._ltdPid.get(id);
      if (b === 'crank') { this._ltdPid.delete(id); this._ltdCrank.ang = null; }
      else if (b) { this._ltdBtn[b].pressed = false; this._ltdPid.delete(id); }
    }
  }

  // -- The crank (hour 5) ----------------------------------------------------------------------

  _ltdOnBikeLive() { return !!(this._ltdS && this._ltdS.onBike && this._ltdPhase.is('play') && !this._ltdCard && !this._ltdPaused && !this._ltdPanel.open && !this._ltdCut); }
  /** One push: counts when it alternates with the last side (key, pad or the autopilot). */
  _ltdCrankAlt(side) {
    const C = this._ltdCrank;
    if (C.last !== side) { C.a += 1; C.last = side; }
    this.animateFor(1500);
  }
  /** The mouse or a finger circling the crank wheel: every CRANK.turn of angle is one push. */
  _ltdCrankAngle(p) {
    const C = this._ltdCrank, W = this._ltdWheel;
    if (!W) return;
    const a = Math.atan2(p.y - W.y, p.x - W.x);
    if (C.ang != null && Math.hypot(p.x - W.x, p.y - W.y) > 6) {
      let d = a - C.ang;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      const q = Math.abs(d);
      C.a += q / CRANK.turn; C.eAng += q;
    }
    C.ang = a;
    this.animateFor(1500);
  }

  /** Pads show only in live play (no card, panel, pause or end), on phones or after a touch. */
  _ltdPadOn() {
    const L = this._ltdL;
    return !this._ltdCut && this._ltdPhase.is('play') && !this._ltdCard && !this._ltdPanel.open && !this._ltdPaused && this._ltdTouchUI();
  }

  _ltdDown(p, id) {
    const B = this._ltdBtn;
    if (this._ltdPaused) {
      if (this._ltdMenu.help) { if (this._ltdMenu.help.age > 0.3) this._ltdMenu.help = null; this.animateFor(1200); return; }
      const b = (this._ltdMenu.boxes || []).find((q) => inBox(p, q));
      if (b) this._ltdMenuPick(b);
      else if (!inBox(p, this._ltdMenu.panel)) this._ltdSetPaused(false);
      return;
    }
    if (this._ltdCard) {
      if (this._ltdCard === 'predict') {
        const i = (this._ltdPredBoxes || []).findIndex((b) => inBox(p, b));
        if (i >= 0) this._ltdPick(i);
        return;
      }
      this._ltdFoldCard();
      return;
    }
    if (this._ltdPhase.is('end')) {
      const eb = this._ltdEndBoxes;
      if (this._ltdEnd && this._ltdEnd.age > 1.2 && eb && eb.again && inBox(p, eb.again)) this._ltdRestart();
      else if (this._ltdEnd && this._ltdEnd.age > 1.2 && eb && eb.next && inBox(p, eb.next)) this._ltdNext();
      return;
    }
    if (!this._ltdPhase.is('play')) return;
    const hb = this._ltdHintBtn;
    if (hb && Math.hypot(p.x - hb.x, p.y - hb.y) <= hb.hit) { this._ltdHintAsk(); return; }
    if (B.pause.hit(p) && !this._ltdPanel.open) { B.pause.pressed = true; this._ltdPid.set(id, 'pause'); this._ltdSetPaused(true); return; }
    if (this._ltdFFBox && inBox(p, this._ltdFFBox) && !this._ltdPanel.open) { this._ltdFF = !this._ltdFF; return; }
    if (this._ltdPanel.open) { this._ltdPanelTap(p); return; }
    const bike = this._ltdOnBikeLive();
    if (this._ltdPadOn()) {
      for (const b of ['jump', 'act', 'down', 'left', 'right']) {
        if (B[b].visible && B[b].hit(p)) {
          B[b].pressed = true; this._ltdPid.set(id, b); this._ltdWalk = null;
          if (bike && (b === 'left' || b === 'right')) this._ltdCrankAlt(b);
          else if (b === 'act') this._ltdAct();
          return;
        }
      }
    }
    if (bike) {
      // on the bike: a finger (or the mouse) on the crank wheel turns it; other taps do nothing
      const W = this._ltdWheel;
      if (W && Math.hypot(p.x - W.x, p.y - W.y) <= W.hit) { this._ltdPid.set(id, 'crank'); this._ltdCrank.ang = null; this._ltdCrankAngle(p); }
      return;
    }
    // a tap or click in the world: walk there; on a target (bench, lantern, hook), act on arrival
    const v = this._ltdView;
    if (!v || p.y < this._ltdL.hudBot) return;
    if (M.HINT_CHECKS.race(this._ltdS)) { this._ltdAct(); return; }
    const wx = (p.x - v.X(0)) / v.S, wy = (v.Y(0) - p.y) / v.S;
    const k = this._ltdKab;
    // a target hits only near it; put-back only on the bench top itself, so a tap to walk away while carrying never drops the lantern
    const fl = (q) => (q.floor || 'ground') === k.floor && (q.floor === 'loft' ? wy > HOUSE.loftY - 0.4 : true);
    const tgt = this._ltdTargets().filter((q) => Math.abs(q.x - wx) < (q.tapR || Math.max(0.9, q.r * 0.8)) && (q.ty ? wy > q.ty[0] && wy < q.ty[1] : q.floor === 'loft' || (wy > -0.6 && wy < 3.2)) && fl(q))
      .sort((a, b) => Math.abs(a.x - wx) - Math.abs(b.x - wx))[0];
    if (tgt) {
      const near = this._ltdNear();
      if (near && near.id === tgt.id) { this._ltdAct(); return; }
      this._ltdWalk = { x: tgt.x, act: tgt.id };
    } else this._ltdWalk = { x: Math.max(0.4, Math.min(HOUSE.W - 0.4, wx)), act: null };
  }

  /** This frame's movement input: keys, pads, the walk-to target, or the autopilot's virtual keys. */
  _ltdInput() {
    const Kk = this._ltdKeys, B = this._ltdBtn, V = this._ltdVirt, k = this._ltdKab;
    const padOn = this._ltdPadOn();
    const held = (n) => Kk.held(n) || V.held.has(n) || (padOn && B[n] && B[n].pressed);
    let ax = (held('right') ? 1 : 0) - (held('left') ? 1 : 0);
    const nearLadder = Math.abs(k.x - HOUSE.ladder.x) < LADDER_R;
    let up = held('up') || (nearLadder && padOn && B.jump.pressed);
    let down = held('down');
    let edge = Kk.took('jump') || V.edges.delete('jump');
    const upEdge = Kk.took('up') || V.edges.delete('up');
    if (upEdge && !nearLadder && !k.ladder) edge = true;
    if (padOn && B.jump.pressed && !this._ltdPrevBtnJump && !nearLadder) edge = true;
    this._ltdPrevBtnJump = padOn && B.jump.pressed;
    Kk.took('down');
    const W = this._ltdWalk;
    if (W && !ax && !k.ladder) {
      const dx = W.x - k.x;
      const stopD = (k.vx * k.vx) / (2 * PHYS.dec) + 0.05;
      if (Math.abs(dx) > Math.max(0.12, stopD) && Math.sign(dx) * Math.sign(k.vx || dx) >= 0) ax = Math.sign(dx);
      else if (Math.abs(k.vx) < 0.05) { this._ltdWalk = null; if (W.act) { const n = this._ltdNear(); if (n && n.id === W.act) this._ltdAct(); } }
    }
    // hour 3: Kabir races to the bench by himself (the player can only stop him)
    const s = this._ltdS;
    if (s.onBike) return { ax: 0, up: false, down: false, edge: false };   // on the bike: Left/Right pedal
    if (M.HINT_CHECKS.race(s)) {
      let a = 0;
      if (s.race.phase === 'run') {
        const dx = M.slotX(M.HOURS[s.hour].race.slot) - k.x, stopD = (k.vx * k.vx) / (2 * PHYS.dec) + 0.05;
        if (Math.abs(dx) > Math.max(0.12, stopD)) a = Math.sign(dx);
      }
      return { ax: a, up: false, down: false, edge: false };
    }
    return { ax, up, down, edge };
  }

  // -- Acting in the world -----------------------------------------------------------------------

  /** What Act can do now, by place: { id, x, r, text }. */
  _ltdTargets() {
    const s = this._ltdS, out = [];
    if (s.groups) return [...M.targets(s, { floor: 'ground' }), ...M.targets(s, { floor: 'loft' })];
    if (s.lantern === 'bench') {
      out.push({ id: 'bench', x: HOUSE.bench.act, r: 1.6, text: 'Open the bench' });
      out.push({ id: 'lantern', x: HOUSE.lanternBench, r: 1.4, text: 'Pick up the lantern' });
    }
    if (s.lantern === 'carry') {
      out.push({ id: 'putback', x: (HOUSE.bench.act + HOUSE.lanternBench) / 2, r: 2.0, tapR: 1.9, ty: [0.55, 1.5], text: 'Put the lantern back' });
      out.push({ id: 'hook', x: HOUSE.hook.x, r: 1.0, text: 'Hang the lantern' });
    }
    if (s.lantern === 'hook') out.push({ id: 'unhook', x: HOUSE.hook.x, r: 1.0, text: 'Take the lantern' });
    return out;
  }

  _ltdNear() {
    const k = this._ltdKab;
    if (this._ltdS.groups) {
      if (k.ladder || !k.ground) return null;
      const q = M.nearTarget(this._ltdS, k.x, k.floor);
      return q ? { ...q, loft: q.floor === 'loft' } : null;
    }
    if (k.ladder || k.floor !== 'ground' || !k.ground) {
      if (k.floor === 'loft' && Math.abs(k.x - HOUSE.labBox) < 1.3) return { id: 'box', x: HOUSE.labBox, r: 1.3, text: 'Ajji\u2019s lab box', loft: true };
      return null;
    }
    let best = null;
    for (const q of this._ltdTargets()) { const d = Math.abs(q.x - k.x); if (d <= q.r && (!best || d < Math.abs(best.x - k.x))) best = q; }
    return best;
  }

  _ltdAct() {
    if (!this._ltdPhase.is('play') || this._ltdCard || this._ltdPaused || this._ltdPanel.open || this._ltdCut) return false;
    const t = this._ltdNear(), s = this._ltdS, k = this._ltdKab;
    if (s.groups) return this._ltdAct2(t);
    if (!t) return false;
    if (t.id === 'bench') this._ltdOpenPanel();
    else if (t.id === 'lantern') { s.lantern = 'carry'; this._ltdFeel.kick(1.5); }
    else if (t.id === 'putback') s.lantern = 'bench';
    else if (t.id === 'hook') {
      s.lantern = 'hook'; k.face = -1;
      this._ltdWParts.emit('sparkle', HOUSE.hook.x, HOUSE.hook.y - 0.2, 10, { cols: [this.colors.warning, this.colors.label], speed: 1.6, life: 0.6, size: 0.04 });
    } else if (t.id === 'unhook') s.lantern = 'carry';
    else if (t.id === 'box') this._ltdSayNow('My box is for later, after the storm warning.', 3.5, 'ajji', 'explain');
    this.animateFor(1500);
    return true;
  }

  /** Hours 2+: Act does the pure rule (M.act) and the scene adds the juice and the lines. */
  _ltdAct2(t) {
    const s = this._ltdS, k = this._ltdKab, c = this.colors;
    if (M.HINT_CHECKS.race(s)) {
      M.raceStop(s); k.vx = 0;
      this._ltdSayNow('Fine, fine. Two halves, two pots.', 2.6, 'kabir');
      this._ltdFeel.kick(1.2);
      return true;
    }
    if (!t) return false;
    const r = M.act(s, t.id);
    if (r === 'bench') { this._ltdOpenPanel(); return true; }
    if (!r) return false;
    const sp = (x, y, cols, n = 10) => { if (!this._ltdReduced) this._ltdWParts.emit('sparkle', x, y, n, { cols, speed: 1.6, life: 0.6, size: 0.04 }); };
    if (r === 'kits') { this._ltdFeel.kick(1.5); this._ltdSayOnce('kits', 'Heavy! Daniell jars: copper in its own pot, zinc in its own.', 3.4, 'kabir'); }
    else if (r === 'dropKits') { sp(HOUSE.bench.act, 1.3, [c.s1, c.label]); this._ltdSayOnce('kitsDrop', 'Each kit: a wall pot, blue copper sulfate. Build them at the bench.', 4, 'ajji', 'explain'); }
    else if (r === 'spool') { if (s.hour === 2) this._ltdSayOnce('fanTempt', 'Run the fan! It is so hot.', 3, 'kabir'); }
    else if (r === 'clipRadio') { sp(HOUSE.radio - 0.35, 0.6, [c.s1, c.warning]); this._ltdFeel.kick(1); }
    else if (r === 'clipFan') { sp(HOUSE.fan - 0.3, 0.6, [c.s1, c.warning]); this._ltdSayOnce('fanClip', 'Turn, fan, turn!', 2.4, 'kabir'); }
    else if (r === 'placeBucket') { this._ltdSayOnce('bucket', 'Good. Rain water makes the jar weak.', 3, 'ajji', 'happy'); }
    else if (r === 'bareWire') {
      sp(M.SPOT.bareWire, 1.6, [c.flame, c.warning], 14); this._ltdFeel.kick(1.6);
      this._ltdSayOnce('wireOff', 'Good. The long way round, through the radio: that is the job.', 3.6, 'ajji', 'happy');
    } else if (r === 'on' || r === 'off') {
      sp(HOUSE.radio, 0.9, [c.warning]);
      if (r === 'off' && s.hour === 4) this._ltdSayOnce('radioOff4', 'Off. The zinc is for Kabir\u2019s light now.', 3, 'ajji', 'happy');
    } else if (r === 'clipLamp') { sp(HOUSE.hook.x, HOUSE.hook.y - 0.3, [c.s1, c.warning]); this._ltdFeel.kick(1); this._ltdSayOnce('clipLamp', 'Good. Now the lantern drinks from the bench pack.', 3.2, 'ajji', 'happy'); }
    else if (r === 'takeJar') this._ltdSayOnce('takeJar', 'To the stove! Hot jars are stronger.', 2.6, 'kabir');
    else if (r === 'warmJar') { sp(HOUSE.stove, 1.2, [c.flame, c.warning], 12); this._ltdSayOnce('warmJar', 'Brighter, yes. Now watch when it ends.', 3.2, 'ajji', 'explain'); }
    else if (r === 'jarBack') sp(M.SPOT.packX0, 1.3, [c.label]);
    else if (r === 'bike') {
      k.x = HOUSE.dynamo; k.vx = 0; k.face = 1; this._ltdCrank.a = 0; this._ltdCrank.last = null;
      this._ltdFeel.kick(1);
      this._ltdSayOnce('bike', 'Pedal power! Push the charge back uphill.', 3, 'kabir');
      this._ltdReadNow(); this.animateFor(1500);
      return true;
    } else if (r === 'offBike') {
      this._ltdCrank.a = 0; this._ltdCrank.c = 0;
      if (s.charge && s.charge.stored > 0.05) this._ltdSayOnce('offBike', 'Back to the LED. Let it last till six.', 3, 'ajji', 'happy');
      this._ltdReadNow(); this.animateFor(1500);
      return true;
    }
    k.face = t.x >= k.x ? 1 : -1;
    this._ltdAfterBench();
    return true;
  }

  // -- The bench panel ---------------------------------------------------------------------------

  _ltdOpenPanel() {
    const P = this._ltdPanel;
    P.open = true; P.age = 0; P.sel = null; P.focus = null; P.opened++;
    this._ltdKab.vx = 0; this._ltdKab.face = 1;
    this._ltdWalk = null;
    this._ltdLay = this._ltdBenchLay();
    if (this._ltdHour === 1 && !P.temptCu) { P.temptCu = true; this._ltdTempt = { id: 'copper-s', text: 'Same metal is fine!', age: -0.6, life: 4.2 }; }
    if (this._ltdHour === 2 && !P.temptCu) { P.temptCu = true; this._ltdTempt = { id: 'lemon', text: 'Lemons lit my lantern. Lemons for the radio!', age: -0.6, life: 4.6 }; }
    this.animateFor(2500);
  }

  _ltdClosePanel() {
    this._ltdPanel.open = false;
    this._ltdPanel.sel = null;
    this._ltdTempt = null;
    this._ltdCoachStep('close');
    this.animateFor(1200);
  }

  // -- The bench coach (a TIP line in the panel: hour 1 = parts then links; hours 2+ = one line) --------

  /** The coach step showing now, or null (the hour's coach is done, now or in an earlier visit). */
  _ltdCoachNow() {
    const list = COACH[this._ltdHour];
    if (!list || (this._ltdSeen && this._ltdSeen['coach' + this._ltdHour])) return null;
    return list[this._ltdCoachI || 0] || null;
  }

  /** The lines the panel shows: the step's words for this input, plus the keyboard line. */
  _ltdCoachLines() {
    const q = this._ltdCoachNow();
    if (!q) return null;
    const keys = this._ltdKeysUI();
    return [keys ? q.keys : q.touch, keys ? COACH_KEYS : null];
  }

  /** Move the coach on: what = 'bench' (after a place, clear or link) | 'close'. */
  _ltdCoachStep(what) {
    const q = this._ltdCoachNow();
    if (!q) return;
    const s = this._ltdS, lock = s.lock || [];
    const done = q.until === 'jar' ? s.jars.some((j) => M.jarComplete(j))
      : q.until === 'link' ? s.links.some((l, i) => l !== 'none' && !lock.includes(i))
        : what === 'close';
    if (!done) return;
    this._ltdCoachI = (this._ltdCoachI || 0) + 1;
    if (!this._ltdCoachNow()) { this._ltdSeen['coach' + this._ltdHour] = true; this._ltdSave(); }
    // the coach row comes and goes with the line: re-lay the card (the boxes are read live)
    this._ltdLay = this._ltdBenchLay();
    this.animateFor(1200);
  }

  /** Centre of a panel box (the autopilot taps there). */
  _ltdBoxC(b) { return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; }

  _ltdPanelTap(p) {
    const lay = this._ltdLay, P = this._ltdPanel, s = this._ltdS;
    if (inBox(p, lay.done)) { this._ltdClosePanel(); return 'done'; }
    const st = lay.stock.find((b) => inBox(p, b));
    if (st) { P.sel = P.sel === st.id ? null : (s.stock[st.id] > 0 ? st.id : null); if (!s.stock[st.id]) this._ltdPopAt('None left', this._ltdBoxC(st)); return 'stock'; }
    const lk = lay.links.find((b) => !(s.lock && s.lock.includes(b.i)) && Math.hypot(p.x - b.cx, p.y - b.cy) <= (b.hit || b.r + 8));
    if (lk) { M.cycleLink(s, lk.i); this._ltdAfterBench(); return 'link'; }
    const sl = lay.slots.find((b) => inBox(p, b));
    if (sl) {
      if (P.sel) {
        const ok = M.place(s, P.sel, sl.i);
        if (!ok) this._ltdPopAt(s.jars[sl.i] && s.jars[sl.i].a && s.jars[sl.i].b && STOCKK(P.sel) === 'metal' ? 'Two plates already' : 'Jar has its liquid', this._ltdBoxC(sl));
        else this._ltdPlaced(P.sel, sl);
        if (!(s.stock[P.sel] > 0)) P.sel = null;
      } else if (s.jars[sl.i]) { M.clearSlot(s, sl.i); this._ltdAfterBench(); }
      return 'slot';
    }
    if (!inBox(p, lay.panel) && this._ltdL.mode !== 'port') { this._ltdClosePanel(); return 'out'; }
    return null;
  }

  /** Juice for a part going into a jar: lemon droplets, a clink, the Hill's volts. */
  _ltdPlaced(id, sl) {
    const c = this.colors, it = M.STOCK[id], j = this._ltdS.jars[sl.i];
    const cx = sl.x + sl.w / 2, cy = sl.y + sl.h * 0.62;
    if (it.kind === 'el') {
      const cols = it.el === 'lemon' ? [c.broth, lighten(c.broth, 0.3)] : [K.liquidCol(c, it.el), c.label];
      if (!this._ltdReduced) this._ltdSParts.emit('splash', cx, cy - 10, 14, { cols, speed: 150, size: 3.5 });
    } else if (!this._ltdReduced) this._ltdSParts.emit('sparkle', cx, cy - 20, 6, { cols: [K.metalCol(c, it.metal), c.label], speed: 90, size: 5 });
    if (M.jarComplete(j)) {
      const V = M.jarHill(j);
      this._ltdPops.add((V > 0.01 ? M.fmtV(V) : '0') + ' V', cx, sl.y + 20, { bg: V > 0.01 ? c.good : c.bad, size: 15, life: 1.3 });
      if (this._ltdHour === 1 && !this._ltdPanel.temptSugar) { this._ltdPanel.temptSugar = true; this._ltdTempt = { id: 'sugar', text: 'Sugar water is sweeter!', age: -0.8, life: 4.2 }; }
    }
    this._ltdAfterBench();
  }

  _ltdAfterBench() {
    this._ltdReadNow();
    if (this._ltdPanel.open) this._ltdCoachStep('bench');
    this.animateFor(1500);
  }

  _ltdPopAt(text, at) { this._ltdPops.add(text, at.x, at.y, { bg: this.colors.raised, ink: this.colors.label, size: 13, life: 1.2 }); this.animateFor(1300); }

  _ltdPanelKey(name) {
    const P = this._ltdPanel, lay = this._ltdLay;
    const zones = ['stock', 'slots', 'links', 'done'];
    const size = { stock: lay.stock.length, slots: lay.slots.length, links: lay.links.length, done: 1 };
    if (name === 'pause') { this._ltdClosePanel(); return; }
    if (!P.focus) {
      // the first key only shows the cursor (on the first part); Enter picks it at once
      P.focus = { zone: 'stock', i: 0 };
      if (name !== 'act' && name !== 'jump') { this.animateFor(1200); return; }
    }
    const f = P.focus;
    const lock = this._ltdS.lock || [];
    const skipLock = (d) => { for (let n = 0; f.zone === 'links' && lock.includes(lay.links[f.i] && lay.links[f.i].i) && n < size.links; n++) f.i = (f.i + d + size.links) % size.links; };
    if (name === 'tab' || name === 'tabBack' || name === 'up' || name === 'down') {
      const d = name === 'tab' || name === 'down' ? 1 : -1;
      let zi = (zones.indexOf(f.zone) + d + zones.length) % zones.length;
      if (!size[zones[zi]]) zi = (zi + d + zones.length) % zones.length;
      f.zone = zones[zi]; f.i = Math.min(f.i, size[f.zone] - 1);
      skipLock(1);
    } else if (name === 'left' || name === 'right') {
      const d = name === 'left' ? -1 : 1;
      f.i = (f.i + d + size[f.zone]) % size[f.zone];
      skipLock(d);
    } else if (name === 'act' || name === 'jump') {
      const b = f.zone === 'stock' ? lay.stock[f.i] : f.zone === 'slots' ? lay.slots[f.i] : f.zone === 'links' ? { x: lay.links[f.i].cx, y: lay.links[f.i].cy, w: 0, h: 0 } : lay.done;
      const what = this._ltdPanelTap(this._ltdBoxC(b));
      // after picking a part, the cursor jumps to the jars
      if (what === 'stock' && P.sel) { f.zone = 'slots'; f.i = Math.max(0, this._ltdS.jars.findIndex((j) => !M.jarComplete(j))); }
    }
    this.animateFor(1200);
  }

  // -- Hints (copied from Slow Fire's _srHint*, adapted) ---------------------------------------------

  _ltdHintTable() { return HINTS[this._ltdHour] || null; }
  _ltdHintOpen() { return !!this._ltdHintTable() && this._ltdPhase.is('play') && !this._ltdCard && !this._ltdPaused; }

  _ltdHintGive(id, asked) {
    const tbl = this._ltdHintTable(), H = this._ltdHint;
    if (!tbl || !tbl[id]) return false;
    const n = Math.min(tbl[id].length, (H.tier[id] || 0) + 1);
    H.tier[id] = n;
    const alt = !this._ltdKeysUI() && tbl.touch && tbl.touch[id] && tbl.touch[id][n - 1];
    const text = alt || tbl[id][n - 1];
    const secs = Math.max(4, Math.min(9, 2.2 + text.split(' ').length * 0.32));
    if (text.startsWith('K:')) this._ltdSayNow(text.slice(2), secs, 'kabir');
    else this._ltdSayNow(text, secs, 'ajji', ['happy', 'explain', 'offer'][n - 1]);
    H.last = this._ltdT; H.at[id] = this._ltdT; delete H.want[id];
    H.shown = { id, n, asked: !!asked, t: +this._ltdT.toFixed(2) };
    H.log.push(H.shown);
    return true;
  }

  /** The trouble that fits the moment best, else idle (the "what now"). */
  _ltdHintOrder() { return HINT_ORDERS[this._ltdHour] || HINT_ORDER; }

  _ltdHintPick() {
    const s = this._ltdS;
    for (const id of this._ltdHintOrder()) if (id !== 'idle' && M.HINT_CHECKS[id] && M.HINT_CHECKS[id](s)) return id;
    return 'idle';
  }

  _ltdHintAsk() {
    if (!this._ltdHintOpen()) return false;
    return this._ltdHintGive(this._ltdHintPick(), true);
  }

  /** Watch for trouble; at most one unasked hint per HINT_T.gap seconds; never over cards. */
  _ltdHintStep(dt) {
    const tbl = this._ltdHintTable(), H = this._ltdHint, s = this._ltdS, T = this._ltdT;
    if (!tbl) return;
    H.badge += dt;
    const k = this._ltdKab;
    const moving = Math.abs(k.vx) > 0.05 || !k.ground;
    const now = {}, ORD = this._ltdHintOrder();
    for (const id of ORD) {
      if (id === 'idle') now.idle = !this._ltdPanel.open && !moving && T - this._ltdLastIn >= HINT_T.idle && (s.groups ? !s.goal.reached : s.lantern !== 'hook');
      else now[id] = !!M.HINT_CHECKS[id](s);
    }
    for (const id of ORD) {
      if (!now[id]) { H.on[id] = null; if (H.want[id] != null) delete H.want[id]; continue; }
      if (H.on[id] == null) H.on[id] = T;
      const held = T - H.on[id];
      const tier = H.tier[id] || 0;
      if (tier === 0 && held >= (HINT_T[id] || 0)) H.want[id] = H.want[id] ?? T;
      // the same trouble again (it went away and came back), or still there 20 s after the last tier
      else if (tier > 0 && tier < tbl[id].length && (H.at[id] < H.on[id] || T - Math.max(H.at[id], H.on[id]) >= HINT_T.more)) H.want[id] = H.want[id] ?? T;
    }
    if (!this._ltdHintOpen()) return;
    const free = !this._ltdSay || T > this._ltdSay.until;
    if (!free || T - H.last < HINT_T.gap) return;
    const id = ORD.find((q) => H.want[q] != null);
    if (id) this._ltdHintGive(id, false);
  }

  // -- Update -------------------------------------------------------------------------------------

  update(d) {
    const dt = d;
    this._ltdPops.update(dt);
    this._ltdSParts.update(dt);
    this._ltdWParts.update(dt);
    this._ltdAjji.update(dt, this._ltdReduced);
    this._ltdFeel.update(dt);
    if (this._ltdToast) { this._ltdToast.age += dt; if (this._ltdToast.age > 3.2) this._ltdToast = null; }
    if (this._ltdCut) { this._ltdCut.st.update(dt); if (this._ltdCut.st.done) this._ltdStoryEnd(); return; }
    if (this._ltdCard) { this._ltdCardAge += dt; return; }
    if (this._ltdPaused) { if (this._ltdMenu.help) this._ltdMenu.help.age += dt; return; }
    if (this._ltdPhase.is('end')) { this._ltdEnd.age += dt; this._ltdKab.vx = 0; return; }
    if (!this._ltdPhase.is('play')) return;
    this._ltdT += dt;
    if (this._ltdAuto) this._ltdAutoStep(dt);
    const s = this._ltdS;
    const P = this._ltdPanel;
    if (P.open) {
      P.age += dt;
      if (this._ltdTempt) { this._ltdTempt.age += dt; if (this._ltdTempt.age > this._ltdTempt.life) this._ltdTempt = null; }
    } else {
      const wd = this._ltdFeel.scale(dt);
      const inp = this._ltdInput();
      this._ltdStepKabir(wd, inp);
      if (s.onBike) {
        // the crank: pushes decay; c follows the push rate; Kabir stays on the saddle
        const C = this._ltdCrank;
        C.a *= Math.exp(-dt / CRANK.tau);
        C.c = Math.min(1, C.a / CRANK.tau / CRANK.full);
        s.crank = C.c;
        C.wheel += dt * Math.PI * 2 * (0.15 + 2.2 * C.c);
        const k = this._ltdKab; k.x = HOUSE.dynamo; k.vx = 0; k.face = 1;
        if (C.c > 0.02) this.animateFor(800);
      } else if (this._ltdCrank) { this._ltdCrank.c = 0; s.crank = 0; }
      // the night clock: 40 s per game hour (x 6 on fast forward)
      const gdt = (dt / M.CLOCK.realPerHour) * (this._ltdFF ? M.CLOCK.ff : 1);
      const n = Math.max(1, Math.ceil(gdt / (1 / 600)));
      for (let i = 0; i < n && !s.done; i++) M.stepNight(s, gdt / n);
      if (s.groups) this._ltdRaceStep(dt);
      this._ltdGhostTick(dt);
    }
    this._ltdReadNow();
    if (s.groups) {
      this._ltdRopeStep(dt);
      if (this._ltdRw && this._ltdRw.fanMA > 0 && !this._ltdReduced) this._ltdFanAng += dt * 0.05 * Math.sin(this._ltdT * 9);   // it only hums
    }
    this._ltdLightStep(dt);
    this._ltdCamera(dt);
    this._ltdEvents();
    this._ltdHintStep(dt);
    if (s.done && !this._ltdEnd) this._ltdStartEnd();
  }

  /** Hour 3's race: wind-up (1.5 s), the run to the bench, the pour (0.8 s), then the wall is gone. */
  _ltdRaceStep(dt) {
    const s = this._ltdS, H = M.HOURS[s.hour], k = this._ltdKab;
    if (!H.race) return;
    if (!s.race && s.t >= H.race.t && k.floor === 'ground' && !k.ladder && k.ground && !this._ltdPanel.open) {
      M.raceStart(s); this._ltdRaceT = 0; this._ltdWalk = null;
      this._ltdSayNow('One jar is simpler! I will pour both halves together.', 3.2, 'kabir');
      this._ltdFeel.kick(1);
    }
    if (!M.HINT_CHECKS.race(s)) return;
    this._ltdRaceT += dt;
    if (s.race.phase === 'wind' && this._ltdRaceT >= 1.5) { s.race.phase = 'run'; this._ltdRaceT = 0; }
    else if (s.race.phase === 'run' && Math.abs(k.x - M.slotX(H.race.slot)) < 0.2 && Math.abs(k.vx) < 0.3) { s.race.phase = 'pour'; this._ltdRaceT = 0; k.face = 1; }
    else if (s.race.phase === 'run' && this._ltdRaceT > 12) { s.race.phase = 'pour'; this._ltdRaceT = 0; }
    else if (s.race.phase === 'pour' && this._ltdRaceT >= 0.8) {
      M.mixSlot(s); this._ltdAfterBench();
      const c = this.colors;
      if (!this._ltdReduced) this._ltdWParts.emit('splash', M.slotX(H.race.slot), 1.5, 14, { cols: [K.liquidCol(c, 'daniell'), c.label], speed: 1.8, life: 0.6, size: 0.05 });
      this._ltdSayNow('There. One jar, no silly wall!', 2.6, 'kabir');
    }
  }

  /** The wire spools' ropes (verlet, 48 points each, 3 passes): from the spool to Kabir's hand or a socket. */
  _ltdRopeEnds(i, q) {
    const k = this._ltdKab;
    const a = { x: M.SPOT.spool + i * 0.38, y: HOUSE.bench.top + 0.12 };
    if (q.at === 'carry') return [a, { x: k.x + k.face * 0.28, y: k.y + 0.62 }];
    if (q.at === 'radio') return [a, { x: HOUSE.radio - 0.35, y: 0.48 }];
    if (q.at === 'fan') return [a, { x: HOUSE.fan, y: 1.45 }];
    if (q.at === 'lamp') return [a, { x: HOUSE.hook.x + 0.3, y: HOUSE.hook.y - 0.45 }];
    return null;
  }

  _ltdRopeStep(dt) {
    const sp = this._ltdS.spools || [];
    const h = Math.min(dt, 1 / 30), N = 48, g = 18 * h * h;
    sp.forEach((q, i) => {
      const ends = this._ltdRopeEnds(i, q);
      if (!ends) { this._ltdRopes[i] = null; return; }
      const [a, b] = ends;
      let R = this._ltdRopes[i];
      if (!R) {
        R = { x: new Float32Array(N), y: new Float32Array(N), px: new Float32Array(N), py: new Float32Array(N) };
        for (let j = 0; j < N; j++) { const f = j / (N - 1); R.x[j] = R.px[j] = a.x + (b.x - a.x) * f; R.y[j] = R.py[j] = a.y + (b.y - a.y) * f; }
        this._ltdRopes[i] = R;
      }
      const len = Math.max(0.6, Math.hypot(b.x - a.x, b.y - a.y) * 1.07 + 0.25), seg = len / (N - 1);
      for (let j = 1; j < N - 1; j++) {
        const vx = (R.x[j] - R.px[j]) * 0.97, vy = (R.y[j] - R.py[j]) * 0.97;
        R.px[j] = R.x[j]; R.py[j] = R.y[j];
        R.x[j] += vx; R.y[j] += vy - g;
      }
      for (let it = 0; it < 3; it++) {
        R.x[0] = a.x; R.y[0] = a.y; R.x[N - 1] = b.x; R.y[N - 1] = b.y;
        for (let j = 0; j < N - 1; j++) {
          const dx = R.x[j + 1] - R.x[j], dy = R.y[j + 1] - R.y[j], d = Math.hypot(dx, dy) || 1e-6, f = ((d - seg) / d) * 0.5;
          if (j > 0) { R.x[j] += dx * f; R.y[j] += dy * f; }
          if (j + 1 < N - 1) { R.x[j + 1] -= dx * f; R.y[j + 1] -= dy * f; }
        }
        for (let j = 1; j < N - 1; j++) {
          if (R.y[j] < 0.02) R.y[j] = 0.02;
          // the bench top holds the wire up where it runs over the bench
          if (R.x[j] > HOUSE.bench.x0 && R.x[j] < HOUSE.bench.x1 + 0.2 && R.y[j] < HOUSE.bench.top + 0.04 && R.y[j] > HOUSE.bench.top - 0.3) R.y[j] = HOUSE.bench.top + 0.04;
        }
      }
    });
  }

  _ltdStepKabir(dt, inp) {
    if (dt <= 0) return;
    const k = this._ltdKab;
    const cy = this._ltdS.carry;
    const carry = this._ltdS.lantern === 'carry' || cy === 'kits' || cy === 'bucket';
    const vmax = M.RUN_V * (carry ? 0.8 : 1);
    const L = HOUSE.ladder;
    const nearLadder = Math.abs(k.x - L.x) < LADDER_R;
    k.skid = Math.max(0, k.skid - dt);
    k.sq *= Math.exp(-dt * 12);
    if (k.ladder) {
      const dy = (inp.up ? 1 : 0) - (inp.down ? 1 : 0);
      k.vx = 0; k.vy = 0;
      k.y += dy * PHYS.climb * dt; k.climbPh += Math.abs(dy) * dt;
      if (k.y >= HOUSE.loftY) { k.y = HOUSE.loftY; if (dy > 0) { k.ladder = false; k.ground = true; k.floor = 'loft'; k.x = L.x + 0.45; } }
      if (k.y <= 0) { k.y = 0; if (dy < 0) { k.ladder = false; k.ground = true; k.floor = 'ground'; } }
      if (inp.ax && k.ladder) { k.ladder = false; k.ground = k.y <= 0.01; k.face = inp.ax; k.vx = inp.ax * 1.5; }
      if (inp.edge && k.ladder) { k.ladder = false; k.ground = false; k.vy = 3; }
      return;
    }
    if (k.ground && Math.abs(k.x - L.x) < LADDER_R + 0.5 && ((inp.up && k.floor === 'ground') || (inp.down && k.floor === 'loft'))) {
      if (nearLadder || (k.floor === 'loft' && Math.abs(k.x - L.x) < LADDER_R + 0.5)) {
        k.ladder = true; k.x = L.x; k.vx = 0; k.ground = false; k.face = 1;
        if (k.floor === 'loft') k.y = HOUSE.loftY - 0.05;
        this._ltdWalk = null;
        return;
      }
    }
    if (inp.ax) {
      const rev = k.vx * inp.ax < 0;
      if (rev && Math.abs(k.vx) > PHYS.skidV && k.ground) {
        k.skid = 0.22;
        if (!this._ltdReduced) this._ltdWParts.emit('dust', k.x, 0.05 + k.y, 6, { cols: [alpha(this.colors.labelMuted, 0.8)], speed: 1.6, dir: Math.PI / 2 + (k.vx > 0 ? -0.6 : 0.6), spread: 1, life: 0.45, size: 0.05 });
      }
      k.vx = approach(k.vx, inp.ax * vmax, (k.ground ? PHYS.acc : PHYS.airAcc) * (rev ? 1.5 : 1) * dt);
      k.face = inp.ax > 0 ? 1 : -1;
    } else k.vx = approach(k.vx, 0, (k.ground ? PHYS.dec : 6) * dt);
    if (inp.edge && k.ground) { k.vy = PHYS.jumpV; k.ground = false; k.sq = -0.5; }
    const prevY = k.y;
    if (!k.ground) { k.vy -= PHYS.g * dt; k.y += k.vy * dt; }
    k.x += k.vx * dt;
    const inLoft = k.floor === 'loft' || prevY >= HOUSE.loftY - 0.01;
    if (inLoft) k.x = Math.max(HOUSE.loft.x0 + 0.35, Math.min(HOUSE.loft.x1 - 0.35, k.x));
    else k.x = Math.max(0.3, Math.min(HOUSE.W - 0.3, k.x));
    if (!k.ground) {
      const floorY = inLoft && k.x > HOUSE.loft.x0 && k.x < HOUSE.loft.x1 ? HOUSE.loftY : 0;
      if (k.y <= floorY && k.vy <= 0) {
        const hit = -k.vy;
        k.y = floorY; k.vy = 0; k.ground = true; k.floor = floorY > 0 ? 'loft' : 'ground';
        k.sq = Math.min(1, hit / 7);
        if (hit > 4 && !this._ltdReduced) this._ltdWParts.emit('dust', k.x, k.y + 0.04, 5, { cols: [alpha(this.colors.labelMuted, 0.7)], speed: 1.3, spread: 2.6, life: 0.4, size: 0.045 });
      }
    }
    if (k.ground) {
      k.runPh += Math.abs(k.vx) * dt;
      // footfall dust while running
      this._ltdDustT -= dt;
      if (Math.abs(k.vx) > vmax * 0.6 && this._ltdDustT <= 0 && !this._ltdReduced) {
        this._ltdDustT = 0.2;
        this._ltdWParts.emit('dust', k.x - k.face * 0.12, k.y + 0.03, 3, { cols: [alpha(this.colors.labelMuted, 0.6)], speed: 0.9, dir: Math.PI / 2 + (k.vx > 0 ? 0.9 : -0.9), spread: 0.8, life: 0.4, size: 0.04 });
      }
    }
  }

  /** LED brightness (flicker when faint), room bloom and fade, lightning. */
  _ltdLightStep(dt) {
    const s = this._ltdS, rd = this._ltdRd;
    const state = this._ltdPanel.open || s.lantern !== 'hook' ? rd.state : s.led.state || rd.state;
    let k = M.ROOM_LIGHT[state] || 0;
    if (state === 'faint' && !this._ltdReduced) {
      if (this._ltdR.next() < dt * 9) this._ltdFlick = 0.15 + this._ltdR.next() * 0.5;
      this._ltdFlick = approach(this._ltdFlick, 1, dt * 5);
      k *= this._ltdFlick;
    }
    this._ltdLedK = approach(this._ltdLedK, k, dt * 3.5);
    const roomTo = s.lantern === 'hook' ? this._ltdLedK : 0;
    this._ltdRoomK = approach(this._ltdRoomK, roomTo, dt * (roomTo > this._ltdRoomK ? 0.9 : 1.6));
    const B = this._ltdBolt;
    if (B.frames > 0) { B.frames--; if (B.frames === 0) B.k = 0.55; }
    else if (B.k > 0) B.k = Math.max(0, B.k - dt / 0.45);
    if (this._ltdT >= B.next) {
      B.next = this._ltdT + this._ltdR.range(9, 16);
      if (this._ltdReduced) B.k = 0.6; else { B.k = 1; B.frames = 2; this._ltdFeel.kick(1); }
    }
  }

  _ltdCamera(dt) {
    const L = this._ltdL, k = this._ltdKab, cam = this._ltdCam;
    if (!L) return;
    // establishing shot: the whole house while the cards show, then zoom to Kabir once play starts
    const wantZ = this._ltdPhase.is('intro') || (this._ltdCard && this._ltdZoomK < 1) ? 0 : 1;
    if (this._ltdReduced) this._ltdZoomK = wantZ ? 1 : this._ltdZoomK;
    else if (wantZ > this._ltdZoomK) this._ltdZoomK = Math.min(1, this._ltdZoomK + dt / ZOOM_S);
    const half = L.W / (2 * L.S);
    // look-ahead in the run direction (smoothed), so Kabir runs into open space
    const ahead = Math.max(-1.5, Math.min(1.5, k.vx * 0.42)) + k.face * 0.35;
    this._ltdLook += (ahead - this._ltdLook) * Math.min(1, dt * 2.5);
    const tx = this._ltdPanel.open ? (L.mode === 'short' ? HOUSE.bench.act + 1 + (L.W * 0.3) / L.S : HOUSE.bench.act + 0.9) : k.x + this._ltdLook;
    const lo = -0.6 + half, hi = HOUSE.W + 0.6 - half;
    const cx = lo > hi ? HOUSE.W / 2 : Math.max(lo, Math.min(hi, tx));
    const snap = dt > 0.5;
    cam.x += (cx - cam.x) * (snap ? 1 : Math.min(1, dt * 5));
    const room = (L.groundY - L.hudBot) / L.S;
    // vertical follow: a dead zone for jumps, then keep Kabir about 1.1 KH above the bottom (ladder, loft)
    let ty = Math.max(0, Math.min(HOUSE.roofY + 0.9 - room, k.y - 1.1));
    // the bench card covers the bottom: lift the view so the bench, lantern and shelf show above it
    if (this._ltdPanel.open && L.mode === 'land') ty = 0.8 - (L.groundY - (this._ltdLay.panel.y - 8)) / L.S;
    cam.y += (ty - cam.y) * (snap ? 1 : Math.min(1, dt * 4));
  }

  /** Reactions and juice from the rules' state: first LED light, the goal, the hour's end. */
  _ltdEvents() {
    const s = this._ltdS, rd = this._ltdRd, c = this.colors;
    // the first-time pointers end for good once their chain is done
    if (this._ltdHour === 1 && !this._ltdSeen.tips1 && s.lantern === 'hook' && (rd.state === 'glow' || rd.state === 'bright')) { this._ltdSeen.tips1 = true; this._ltdSave(); }
    if (this._ltdHour === 2 && !this._ltdSeen.tips2 && s.loftKits === 0) { this._ltdSeen.tips2 = true; this._ltdSave(); }
    const lit = rd.state === 'glow' || rd.state === 'bright';
    if (lit && !(this._ltdPrevState === 'glow' || this._ltdPrevState === 'bright')) {
      const at = this._ltdLanternAt();
      if (!this._ltdReduced) this._ltdWParts.emit('sparkle', at.x + 0.35, at.y + 0.26, 18, { cols: [c.warning, c.label, c.s4], speed: 2.4, life: 0.8, size: 0.05 });
      this._ltdFeel.kick(2.5);
      if (!this._ltdOnce.firstLit) this._ltdSayOnce('firstLit', 'It lights!', 2.5, 'kabir');
    }
    this._ltdPrevState = rd.state;
    if (s.groups) { this._ltdEvents2(); return; }
    if (s.goal.reached && !this._ltdOnce.goal) {
      this._ltdOnce.goal = true;
      const v = this._ltdView;
      if (v) this.celebrate(v.X(HOUSE.hook.x), v.Y(HOUSE.hook.y), 30);
      this._ltdPops.add('Room lit!', v ? v.X(HOUSE.hook.x) : 200, v ? v.Y(HOUSE.hook.y + 0.9) : 200, { bg: c.good, size: 18, life: 1.8 });
      this._ltdSayNow('Ah. Now he will sleep.', 3.2, 'ajji', 'happy');
      // phone: Ajji's bubble sits under the HUD, where the popup rises; she speaks once it has gone
      if (this._ltdL && this._ltdL.mode === 'port') { this._ltdSay.at += 1.7; this._ltdSay.until += 1.7; this.animateFor(5400); }
    }
  }

  /** Hours 2+: the broadcast, Ajji's switch, the trip, the mix, the goal. */
  _ltdEvents2() {
    const s = this._ltdS, c = this.colors, ev = s.ev || {}, v = this._ltdView, O = this._ltdOnce;
    const once = (k) => (O[k] ? false : (O[k] = true));
    if (s.hour === 4 || s.hour === 5) this._ltdEvents45(once);
    if (ev.bcOn != null && once('bcOn')) {
      if (ev.ajjiOn != null) this._ltdSayNow('Hush! The warning. I switch it on.', 3, 'ajji', 'explain');
      else if (!M.wireOf(s).radio) this._ltdSayNow('The broadcast is starting, and my radio has no wire!', 3.4, 'ajji', 'offer');
    }
    if (ev.bcOff != null && once('bcOff')) this._ltdSayNow(ev.ajjiOff != null ? 'That was all. Off now: save the zinc.' : 'The broadcast is over.', 3, 'ajji', 'explain');
    if (ev.trip != null && once('trip')) {
      this._ltdSayNow('Oops! My bare wire fell across the jars!', 3, 'kabir');
      this._ltdFeel.kick(2.2);
      if (!this._ltdReduced) this._ltdWParts.emit('sparkle', M.SPOT.bareWire, 1.6, 22, { cols: [c.flame, c.warning, c.label], speed: 2.6, life: 0.7, size: 0.05 });
    }
    if (s.short && !this._ltdReduced && this._ltdR.next() < 0.15) this._ltdWParts.emit('sparkle', M.SPOT.bareWire + (this._ltdR.next() - 0.5) * 2.4, 1.62, 2, { cols: [c.flame, c.warning], speed: 1.2, life: 0.4, size: 0.035 });
    const rs = this._ltdRw ? this._ltdRw.state : 'off';
    if (rs === 'plays' && this._ltdPrevRadio !== 'plays' && once('firstPlay')) this._ltdSayOnce('play', 'It talks!', 2.2, 'kabir');
    this._ltdPrevRadio = rs;
    if (s.goal.reached && once('goal')) {
      const x = v ? v.X(HOUSE.radio) : 200, y = v ? v.Y(1.2) : 200;
      if (v) this.celebrate(x, y, 30);
      if (s.hour >= 4) {
        const lx = v ? v.X(HOUSE.hook.x) : 200, ly = v ? v.Y(HOUSE.hook.y) : 200;
        if (v) this.celebrate(lx, ly, 30);
        this._ltdPops.add(s.hour === 4 ? 'Light till 4!' : 'Light till 6!', lx, ly - 30, { bg: c.good, size: 18, life: 1.8 });
        this._ltdSayNow(s.hour === 4 ? 'Now it will see four. Keep the rest of the zinc.' : 'Charged again. It will see the dawn.', 3.4, 'ajji', 'happy');
        return;
      }
      if (v) this.celebrate(x, y, 30);
      this._ltdPops.add(s.hour === 2 ? 'Warning heard!' : 'The radio gets the work!', x, y - 30, { bg: c.good, size: 18, life: 1.8 });
      this._ltdSayNow(s.hour === 2 ? 'Cyclone by morning. Now we know.' : 'Good. The charge goes the long way, to the job.', 3.4, 'ajji', 'happy');
    }
  }

  /** Hours 4-5: Kabir's catalyst and stove (2 AM), the lemon in the charge set, laddoos, regrowing zinc (4 AM). */
  _ltdEvents45(once) {
    const s = this._ltdS, c = this.colors, ev = s.ev || {}, R = this._ltdR;
    const wire = M.groupOf(s, 'wire').slots;
    if (s.hour === 4) {
      if (ev.catalyst != null && once('catalyst')) {
        this._ltdSayNow('Catalyst powder from your box! Now the jars will last longer.', 3.4, 'kabir');
        if (!this._ltdReduced) for (const i of wire) this._ltdWParts.emit('dust', M.slotX(i), HOUSE.bench.top + 0.75, 5, { cols: [c.label, c.labelMuted], speed: 0.6, life: 0.9, size: 0.025, dir: -Math.PI / 2 });
      }
      if (ev.catalyst != null && s.t - ev.catalyst > 0.1 && once('catalystAfter')) this._ltdSayNow('Same volts, same end time. A catalyst adds no zinc.', 3.4, 'ajji', 'explain');
      if (ev.warmOffer != null && once('warmOffer')) this._ltdSayNow('Warm it on the stove! Hot things go faster.', 3, 'kabir');
      return;
    }
    if (s.t - s.t0 > 0.01 && wire.some((i) => s.jars[i] && s.jars[i].el === 'lemon') && once('lemonIn')) this._ltdSayNow('I put the lemon jar in the charge set too. Charge the lemons too!', 3.6, 'kabir');
    const ch = s.charge;
    if (this._ltdLaddoos !== s.laddoos) {
      const v = this._ltdView;
      if (s.laddoos < this._ltdLaddoos && v) this._ltdPops.add('1 laddoo eaten', v.X(HOUSE.dynamo + 0.9), v.Y(1.1), { bg: c.warning, ink: c.bgDeep, size: 13, life: 1.2 });
      this._ltdLaddoos = s.laddoos;
    }
    if (!s.onBike || !ch) return;
    if (ch.stored > 0.05 && once('stored')) this._ltdSayNow('Above the Hill: see the zinc grow back.', 3.2, 'ajji', 'happy');
    if (ch.lemonNow > 0 && once('lemonBubbles')) this._ltdSayNow('The lemon jar only bubbles. Its hydrogen has gone.', 3.4, 'ajji', 'explain');
    if (!this._ltdReduced && ch.I > 0.05 && R.next() < 0.25) {
      const dan = wire.filter((i) => s.jars[i] && s.jars[i].el === 'daniell' && ch.flow && ch.flow[i] > 0);
      if (dan.length) { const i = dan[Math.floor(R.next() * dan.length)]; this._ltdWParts.emit('sparkle', M.slotX(i) - 0.09, HOUSE.bench.top + 0.15, 2, { cols: [K.metalCol(c, 'zinc'), c.label], speed: 0.5, life: 0.5, size: 0.025 }); }
    }
  }

  /** The ghost record (Finale header): ghostSample at GHOST_HZ in live play. */
  _ltdGhostTick(dt = 0) {
    const s = this._ltdS, k = this._ltdKab;
    this._ltdGhostT -= dt;
    if (this._ltdGhostT > 0 && this._ltdGhostRec.length) return;
    this._ltdGhostT += 1 / GHOST_HZ;
    if (this._ltdGhostT < 0) this._ltdGhostT = 1 / GHOST_HZ;
    const cy = s.carry, pose = s.onBike ? 'crank' : k.ladder ? 'climb' : !k.ground ? (k.vy > 0 ? 'jump' : 'fall') : s.lantern === 'carry' || cy === 'kits' || cy === 'bucket' || cy === 'jar' ? 'carry' : Math.abs(k.vx) > 0.4 ? 'run' : 'stand';
    const hot = !!s.short || s.jars.some((j) => j && j.temp > 45);
    this._ltdGhostRec.push(ghostSample({
      min: s.t * 60, kabir: { x: k.x, y: k.y, face: k.face, pose },
      lit: { room: this._ltdRoomK, kitchen: this._ltdPanel.open ? 0.5 : 0, verandah: (s.radio && s.radio.state === 'plays') || (s.onBike && s.crank > 0.3) ? 1 : 0, loft: k.floor === 'loft' ? 0.5 : 0 },
      heat: hot, lantern: this._ltdLedK, radio: !!(s.radio && s.radio.state && s.radio.state !== 'off' && s.radio.state !== 'unwired' && s.radio.state !== 'silent'),
    }));
  }

  _ltdStartEnd() {
    const s = this._ltdS, log = M.hourLog(s);
    const stars = M.scoreHour(log);
    const guess = this._ltdGuesses[this._ltdHour] || null;
    this._ltdEnd = { age: 0, log, stars, guess, right: guess === (PREDICT[this._ltdHour] || PREDICT[1]).right };
    this._ltdPhase.set('end');
    this._ltdPanel.open = false;
    this._ltdUnlocked[this._ltdHour + 1] = true;
    const prev = this._ltdBest[this._ltdHour];
    const n = this._ltdHour;
    if (!prev || stars >= prev.stars) {
      // the records WP-2's cutscenes read: 1 { v }, 2 { ma }, 3 { job, heat } (and the ledger for every hour)
      const b = { stars, v: +log.V.toFixed(3), V: +log.V.toFixed(3), job: +log.job.toFixed(2), heat: +log.heat.toFixed(2), zinc: +log.zinc.toFixed(2), left: +log.zincLeft.toFixed(3) };
      if (n >= 2) b.ma = +(log.ma || 0).toFixed(2);
      if (n === 5) { b.eff = +(log.eff || 0).toFixed(2); b.st = +(log.st || 0).toFixed(2); }
      this._ltdBest[n] = b;
      // keep the best run's ghost track per hour
      if (this._ltdGhostRec.length) this._ltdGhost = capGhost({ ...(this._ltdGhost || { v: 1 }), v: 1, [n]: { hz: GHOST_HZ, s: this._ltdGhostRec.slice() } });
    }
    this._ltdSeen['end' + this._ltdHour] = true;
    this._ltdSave();
    if (stars >= 2) { const v = this._ltdView; if (v) this.celebrate(v.X(this._ltdKab.x), v.Y(this._ltdKab.y + 1), 26); }
    this.animateFor(4000);
  }

  // -- Autopilot (drives real inputs: virtual keys and taps on the real panel boxes) --------------

  _ltdAutoStep(dt) {
    const A = this._ltdAuto, V = this._ltdVirt, k = this._ltdKab, s = this._ltdS, P = this._ltdPanel;
    if (!A) return;
    const o = A.ops[A.i];
    if (!o) { this._ltdAuto = null; V.held.clear(); return; }
    A.t += dt;
    const next = () => { A.i++; A.t = 0; A.n = 0; V.held.clear(); };
    if (A.t > 25 && o.op !== 'until' && o.op !== 'stop' && o.op !== 'crank') { A.fail = 'stuck at op ' + A.i + ' ' + o.op; this._ltdAutoFail = A.fail; this._ltdAuto = null; V.held.clear(); return; }
    const lay = this._ltdLay;
    if (o.op === 'goto') {
      if (P.open) { this._ltdPanelTap(this._ltdBoxC(lay.done)); return; }
      const dx = o.x - k.x;
      V.held.delete('left'); V.held.delete('right');
      const stopD = (k.vx * k.vx) / (2 * PHYS.dec);
      if (Math.abs(dx) > Math.max(0.1, stopD + 0.04)) V.held.add(dx > 0 ? 'right' : 'left');
      else if (Math.abs(k.vx) < 0.05) next();
    } else if (o.op === 'act') {
      if (A.t < 0.05) return;
      if (M.HINT_CHECKS.race(s)) return;   // Kabir is racing: he is not ours to drive
      this._ltdAct(); next();
    } else if (o.op === 'wait') {
      if (A.t >= o.s) next();
    } else if (o.op === 'climb') {
      if (P.open) { this._ltdPanelTap(this._ltdBoxC(lay.done)); return; }
      if (k.floor === o.to && !k.ladder && k.ground) { next(); return; }
      V.held.add(o.to === 'loft' ? 'up' : 'down');
    } else if (o.op === 'until') {
      if (P.open) { this._ltdPanelTap(this._ltdBoxC(lay.done)); return; }
      if (s.done || (o.ev ? s.seen[o.ev] : s.t >= o.t)) next();
    } else if (o.op === 'crank') {
      // alternate the virtual Left/Right at 4 c pushes a second (the real crank input path)
      const per = 1 / Math.max(0.2, CRANK.full * o.c * 1.35);
      A.n = A.n || 0;
      while (A.t >= (A.n + 1) * per && A.t < o.s) { A.n++; this._ltdCrankAlt(A.n % 2 ? 'left' : 'right'); }
      if (A.t >= o.s) next();
    } else if (o.op === 'stop') {
      if (M.HINT_CHECKS.race(s) && A.t > 0.3) { this._ltdAct(); next(); }
      else if (s.done || (s.race && !M.HINT_CHECKS.race(s))) next();
    } else if (o.op === 'close') {
      if (P.open) this._ltdPanelTap(this._ltdBoxC(lay.done));
      next();
    } else if (!P.open) {
      A.fail = 'panel closed at op ' + A.i; this._ltdAuto = null;
    } else if (A.t < 0.12) {
      // one tap every 0.12 s, like a quick player
    } else if (o.op === 'place') {
      if (P.sel !== o.item) { this._ltdPanelTap(this._ltdBoxC(lay.stock.find((b) => b.id === o.item))); A.t = 0; return; }
      this._ltdPanelTap(this._ltdBoxC(lay.slots[o.slot])); next();
    } else if (o.op === 'clear') {
      if (P.sel) { this._ltdPanelTap(this._ltdBoxC(lay.stock.find((b) => b.id === P.sel))); A.t = 0; return; }
      this._ltdPanelTap(this._ltdBoxC(lay.slots[o.slot])); next();
    } else if (o.op === 'link') {
      if (s.links[o.i] === o.to || (A.n || 0) > 3) { next(); return; }
      const b = lay.links[o.i]; this._ltdPanelTap({ x: b.cx, y: b.cy }); A.n = (A.n || 0) + 1; A.t = 0;
    } else next();
  }

  // -- Busy -----------------------------------------------------------------------------------------

  busy() {
    if (this._ltdCut) return true;
    if (this._ltdCard) return this._ltdCardAge < 2.5 || (this._ltdCard === 'predict' && performance.now() - this._ltdLastInMs < 1500);
    if (this._ltdPaused) return performance.now() - this._ltdLastInMs < 1500;
    const fx = this._ltdWParts.count > 0 || this._ltdSParts.count > 0 || this._ltdPops.count > 0 || this._ltdFeel.busy()
      || this._ltdAjji.busy() || this._burst.parts.length > 0 || !!this._ltdToast || !!this._ltdAuto;
    if (this._ltdPhase.is('end')) return fx || (this._ltdEnd && this._ltdEnd.age < 3.5);
    if (this._ltdPhase.is('play')) {
      if (!this._ltdPanel.open) return true;   // the night clock runs
      return fx || this._ltdPanel.age < 1 || !!this._ltdTempt || (this._ltdSay && this._ltdT < this._ltdSay.until) || performance.now() - this._ltdLastInMs < 1200;
    }
    return fx;
  }

  // -- Draw -----------------------------------------------------------------------------------------

  _draw(ctx) {
    const c = this.colors, L = this._ltdL;
    if (!c || !L) return;
    const t = this.clock;
    ctx.setTransform(this._ltdF.k, 0, 0, this._ltdF.k, 0, 0);
    ctx.clearRect(0, 0, L.W, L.H);
    // a cut started from the paused menu draws over the menu; any other cut (also the finale chain) owns the screen
    const cutOwns = this._ltdCut && (!this._ltdPaused || !this._ltdStoryFromMenu);
    if (!cutOwns) {   // a cutscene's page is opaque: skip the world under it (perf)
      ctx.save();
      this._ltdFeel.apply(ctx);
      this.draw(ctx, c, t);
      ctx.restore();
    }
    if (cutOwns) {
      // a cutscene owns the whole screen: no HUD, pads or cards under it
      this._ltdCut.st.draw(ctx, c, L.W, L.H, L.mode, { css: this._ltdCss, keys: !this._ltdTouchSeen && L.mode !== 'port', t });
      if (this._fade < 1) { ctx.fillStyle = alpha(c.bgDeep, 1 - this._fade); ctx.fillRect(0, 0, L.W, L.H); }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      return;
    }
    this._ltdDrawHud(ctx, c, t);
    this._ltdDrawPads(ctx, c, t);
    if (this._ltdPanel.open) this._ltdDrawPanel(ctx, c, t);
    this._ltdDrawSay(ctx, c, t);
    this._ltdSParts.draw(ctx);
    this._ltdPops.draw(ctx, c);
    this._burst.draw(ctx);
    const keys = this._ltdKeysUI();
    const storyKeys = !this._ltdTouchSeen && L.mode !== 'port';   // the story player's flag, as before
    if (this._ltdCard === 'lens') {
      K.drawHonesty(ctx, c, L, this._ltdCardAge, HONESTY, { go: keys ? 'Space or click to play' : 'Tap to play' });
    } else if (this._ltdCard === 'predict') {
      const paint = (g, x, y, r) => {
        const img = this._ltdImg('think') || this._ltdImg('offer');
        K.drawPortrait(g, c, x, y, r, (gg) => { if (img) this._ltdAjji.draw(gg, img, x, y + r * 1.15, r * 2.3, { bob: 1, slideDx: 0 }); }, { rim: c.s4, bg: mix(c.bgSurface, c.s4, 0.18) });
      };
      const PQ = PREDICT[this._ltdHour] || PREDICT[1];
      const r = K.drawPredict(ctx, c, L, this._ltdCardAge, this._ltdSel, paint, { keys, t, question: PQ.q, ways: PQ.ways || undefined });
      this._ltdPredBoxes = r.opts;
    } else if (this._ltdCard === 'controls') {
      this._ltdDrawCtl(ctx, c, this._ltdCardAge, this._ltdHour === 1);
    } else if (this._ltdCard === 'goal') {
      K.drawGoalCard(ctx, c, L, this._ltdCardAge, GOALS[this._ltdHour] || GOAL1, { t, title: GOAL_TITLE[this._ltdHour], go: keys ? 'Space or click to start' : 'Tap to start' });
    } else if (this._ltdPhase.is('end') && this._ltdEnd && !this._ltdPaused) {
      this._ltdDrawEnd(ctx, c, t);
    } else if (this._ltdPaused) {
      const names = {}; for (let n = 1; n <= 5; n++) names[n] = M.HOURS[n].clock; names[6] = 'Dawn';
      const unl = {}; for (let n = 1; n <= 6; n++) unl[n] = !!this._ltdUnlocked[n] && (n === 6 || M.HOURS[n].ready);
      const story = STORY_ORDER.filter((id) => this._ltdSeen[id]).map((id) => ({ id, label: STORY_CHIP[id] || id }));
      const m = K.drawMenu(ctx, c, L, { unlocked: unl, level: this._ltdHour, focus: this._ltdMenu.focus, keys, names, story });
      this._ltdMenu.boxes = m.boxes; this._ltdMenu.panel = m.panel;
      if (this._ltdMenu.help) this._ltdMenu.helpBox = this._ltdDrawCtl(ctx, c, this._ltdMenu.help.age, true);
      if (this._ltdCut) this._ltdCut.st.draw(ctx, c, L.W, L.H, L.mode, { css: this._ltdCss, keys: storyKeys, t });
    }
    if (this._ltdToast) { const a = this._ltdToast.age; K.drawToast(ctx, c, L, this._ltdToast.text, Math.min(a / 0.25, (3.2 - a) / 0.5), L.hudBot + 22); }
    if (this._fade < 1) { ctx.fillStyle = alpha(c.bgDeep, 1 - this._fade); ctx.fillRect(0, 0, L.W, L.H); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  _ltdMakeView() {
    const L = this._ltdL, cam = this._ltdCam;
    const z0 = this._ltdWideZ(), e = smooth(this._ltdZoomK);
    const S = L.S * (z0 + (1 - z0) * e);
    const wx = WIDE.x, cx = wx + (cam.x - wx) * e, cy = cam.y * e;
    const gy = L.groundY + (1 - e) * (L.mode === 'port' ? -L.S * 0.6 : -L.S * 0.15);
    const v = { S, W: L.W, H: L.H, zoom: e, cx, cy, X: (x) => L.W / 2 + (x - cx) * S, Y: (y) => gy - (y - cy) * S };
    this._ltdView = v;
    return v;
  }

  /** Scale factor (vs the hero view) that fits the whole house under the HUD. */
  _ltdWideZ() {
    const L = this._ltdL;
    return Math.min(1, L.W / (WIDE.w * L.S), (L.groundY - L.hudBot - 10) / ((HOUSE.roofY + 0.7) * L.S));
  }

  /** Where the lantern hangs now (world KH): its handle top. */
  _ltdLanternAt() {
    const s = this._ltdS, k = this._ltdKab;
    if (s.lantern === 'hook') return { x: HOUSE.hook.x, y: HOUSE.hook.y };
    if (s.lantern === 'carry') return { x: k.x + k.face * 0.45, y: k.y + 0.75 };
    return { x: HOUSE.lanternBench, y: 1.0 + 0.72 * 1.2 };
  }

  draw(ctx, c, t) {
    const L = this._ltdL, s = this._ltdS, k = this._ltdKab;
    const v = this._ltdMakeView();
    const P = K.nightPal(c);
    const kk = Math.min(this._ltdF.k, 1.5);
    // 1. backdrop: far + mid layers (parallax), cached
    const B = this._ltdBack.ensure(c, L.W, L.H, kk);
    if (B) {
      const camPx = v.cx * L.S;
      // the rooms' back walls are opaque: paint sky only where it can show (above the ceiling, beside the house)
      const xa = v.X(0), xb = v.X(16), yc = v.Y(HOUSE.floorH);
      // non-overlapping, whole-pixel rects, one clip each: a union clip is a soft mask (slow at CPU x4, hour 5)
      const top = Math.round(Math.max(0, Math.min(L.H, yc)));
      const rects = [[0, 0, L.W, top]];
      if (xa > 0) rects.push([0, top, Math.round(Math.min(L.W, xa)), L.H - top]);
      if (xb < L.W) { const x0 = Math.round(Math.max(0, xb)); rects.push([x0, top, L.W - x0, L.H - top]); }
      for (const [rx, ry, rw, rh] of rects) {
        if (rw <= 0 || rh <= 0) continue;
        ctx.save(); ctx.beginPath(); ctx.rect(rx, ry, rw, rh); ctx.clip();
        K.Backdrop.tile(ctx, B.far, B.T, B.H, L.W, camPx * 0.15);
        K.Backdrop.tile(ctx, B.mid, B.T, B.H, L.W, camPx * 0.45, 0, v.cy * L.S * 0.3);
        ctx.restore();
      }
    } else { ctx.fillStyle = P.sky1; ctx.fillRect(0, 0, L.W, L.H); }
    // 2. the ground band, then the cached house
    // the house cache already paints 2.6 KH of ground; the plain band only matters in the wide shot
    if (v.zoom < 1) { ctx.fillStyle = mix(P.floor, c.bgDeep, P.lt ? 0.2 : 0.35); ctx.fillRect(0, v.Y(0), L.W, L.H - v.Y(0)); }
    this._ltdHouse.ensure(c, L.S, Math.min(this._ltdF.k, 1.5), this._ltdHouseH || HOUSE);
    this._ltdHouse.draw(ctx, v);
    // 3. the props that move or change
    this._ltdDrawProps(ctx, c, v, t);
    if (s.groups) this._ltdDrawBench2(ctx, c, v, t);
    this._ltdDrawSigns(ctx, c, v);
    if (s.lantern !== 'carry') this._ltdDrawLantern(ctx, c, v, t);
    this._ltdDrawKabir(ctx, c, v, t);
    if (s.groups) this._ltdDrawRopes(ctx, c, v);
    // 4. darkness per room + the light pools
    this._ltdDrawDark(ctx, c, v);
    if (s.groups) this._ltdDrawHeat(ctx, c, v, t);
    // 5. near rain over the open front (verandah + outside)
    if (B) {
      const x0 = Math.max(0, v.X(16));
      if (x0 < L.W) {
        ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, L.W - x0, v.Y(-0.1)); ctx.clip();
        K.Backdrop.tile(ctx, B.near, B.T, B.H, L.W, v.cx * L.S * 0.8, this._ltdReduced ? 0 : (t * 520) % B.H);
        ctx.restore();
      }
    }
    this._ltdDrawPuddles(ctx, c, v, t);
    // a lit lantern in Kabir's hand: a warm circle of light that moves with him
    if (s.lantern === 'carry' && this._ltdLedK > 0.05) {
      const at = this._ltdLanternAt(), gx = v.X(at.x), gy = v.Y(at.y), R = v.S * 1.6;
      const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, R);
      g.addColorStop(0, alpha(c.warning, 0.32 * this._ltdLedK)); g.addColorStop(1, alpha(c.warning, 0));
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(gx - R, gy - R, R * 2, R * 2); ctx.restore();
    }
    // lightning: the whole frame flashes (a soft lift in reduced motion)
    if (this._ltdBolt.k > 0.02) { ctx.fillStyle = alpha(K.nightPal(c).lt ? c.bgSurface : mix(c.label, c.s1, 0.15), 0.32 * this._ltdBolt.k); ctx.fillRect(0, 0, L.W, L.H); }
    this._ltdWParts.draw(ctx, v);
    // 6. labels in the world: the act chip, the pack's failure label
    this._ltdDrawWorldLabels(ctx, c, v, t);
    if (this._ltdAvoidSig(this._ltdAvoid || []) !== this._ltdAvoidUsed) this.animateFor(120);   // the signs fade on the next frame
    void k;
  }

  /** Rain on the yard: puddle rings in front of the house (static puddles live in the house cache). */
  _ltdDrawPuddles(ctx, c, v, t) {
    if (this._ltdReduced) return;
    const P = K.nightPal(c);
    ctx.save();
    ctx.strokeStyle = alpha(P.lt ? c.label : c.bgSurface, 0.35); ctx.lineWidth = Math.max(1, v.S * 0.012);
    for (const [x, w] of K.PUDDLES) {
      if (v.X(x + w) < 0 || v.X(x - w) > v.W) continue;
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.9 + i * 0.37 + x * 0.13) % 1;
        const px = x + (((i * 7 + Math.floor(t * 0.9 + i * 0.37 + x * 0.13) * 3) % 5) / 5 - 0.4) * w;
        ctx.globalAlpha = 1 - ph;
        ctx.beginPath(); ctx.ellipse(v.X(px), v.Y(-0.5) + v.S * 0.02, v.S * (0.04 + ph * 0.14), v.S * (0.012 + ph * 0.035), 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.restore();
  }

  _ltdDrawProps(ctx, c, v, t) {
    const S = v.S;
    // Ajji in her chair on the verandah (owner cutout, as-is)
    const img = this._ltdImg('chair');
    if (img) {
      const h = S * 1.75, w = h * (img.naturalWidth / img.naturalHeight || 1);
      ctx.drawImage(img, v.X(HOUSE.chair) - w / 2, v.Y(0) - h, w, h);
    }
    const rs = this._ltdS.groups && this._ltdS.radio ? this._ltdS.radio.state : 'silent';
    K.drawRadio(ctx, c, v.X(HOUSE.radio), v.Y(0.7), S, { state: rs, t, socket: !!this._ltdS.groups, wired: this._ltdS.groups && M.wireOf(this._ltdS).radio });
    K.drawFan(ctx, c, v.X(HOUSE.fan), v.Y(2.45), S, 0.4 + this._ltdFanAng);
    this._ltdWheel = null;
    if (this._ltdS.hour === 5) {
      const s = this._ltdS, C = this._ltdCrank;
      // the charge cable from the bike to the bench pack, along the floor
      ctx.save(); ctx.strokeStyle = alpha(c.stroke, 0.85); ctx.lineWidth = Math.max(1.5, S * 0.02); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(v.X(HOUSE.dynamo + 0.55), v.Y(0.5)); ctx.quadraticCurveTo(v.X(HOUSE.dynamo + 0.4), v.Y(0.02), v.X(HOUSE.dynamo - 0.6), v.Y(0.03));
      ctx.lineTo(v.X(13.2), v.Y(0.03)); ctx.quadraticCurveTo(v.X(13.05), v.Y(0.5), v.X(M.slotX(8) + 0.2), v.Y(HOUSE.bench.top + 0.1)); ctx.stroke(); ctx.restore();
      const B = K.drawBike(ctx, c, v.X(HOUSE.dynamo), v.Y(0), S, { ang: C ? C.wheel : 0, glow: s.onBike ? s.crank : 0 });
      K.drawLaddoos(ctx, c, v.X(HOUSE.dynamo + 0.95), v.Y(0.42), S, s.laddoos);
      ctx.fillStyle = mix(c.wood, c.stroke, 0.25); rr(ctx, v.X(HOUSE.dynamo + 0.72), v.Y(0.4), S * 0.46, S * 0.4, 3); ctx.fill();
      this._ltdWheel = { x: B.cx, y: B.cy, r: B.r, hit: Math.max(56, S * 0.75) };
    }
  }

  /** Hours 2+: the wire pack on the bench, its links, the spools, the bucket, the drip, the bare wire. */
  _ltdDrawBench2(ctx, c, v, t) {
    const s = this._ltdS, S = v.S, H = M.HOURS[s.hour], top = HOUSE.bench.top;
    const ws = M.groupOf(s, 'wire').slots, rw = this._ltdRw;
    const cur = rw && rw.sol ? M.slotCurrents(rw.pack, rw.sol) : [];
    const jw = S * 0.44, jh = S * 0.5;
    const late = s.hour >= 4, ch = s.onBike ? s.charge : null;
    for (const i of ws) {
      const j = s.jars[i], x = v.X(M.slotX(i));
      if (x < -S || x > v.W + S) continue;
      if (late && M.slotX(i) < HOUSE.bench.x0) { ctx.fillStyle = mix(c.wood, c.stroke, 0.25); rr(ctx, x - jw * 0.62, v.Y(top), jw * 1.24, v.Y(0) - v.Y(top), 3); ctx.fill(); }   // Kabir's crate
      if (!j || j.away) continue;
      const flow = ch ? Math.min(1, ((ch.flow && ch.flow[i]) || 0) / 20) * (j.el === 'lemon' ? 1.6 : 1) : Math.min(1, Math.abs(cur[i] || 0) / 5);
      K.drawJar(ctx, c, x, v.Y(top), jw, jh, j, { t, flow, zinc: late && j.Q0 > 0 ? j.Q / j.Q0 : null });
      // hours 4-5: the jar's Hill card over it, flattening as it runs down (growing back on charge)
      if (late && v.zoom > 0.85) {
        const E = M.jarE(j), cw = S * 0.5, chh = S * 0.42;
        K.drawHill(ctx, c, x - cw / 2, v.Y(top) - jh - chh - S * 0.08, cw, chh, { a: j.a, b: j.b, ha: E, hb: 0, volts: E });
      }
    }
    // links between neighbours: a row link joins tops, a side link draws two rails
    ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.5, S * 0.025);
    for (let k = 0; k < ws.length - 1; k++) {
      const i = ws[k], L = s.links[i];
      if (L === 'none' || !s.jars[i] || !s.jars[i + 1]) continue;
      const xa = v.X(M.slotX(i)) + jw * 0.2, xb = v.X(M.slotX(i + 1)) - jw * 0.2, y = v.Y(top + 0.62);
      ctx.strokeStyle = L === 'row' ? c.s1 : c.s5;
      ctx.beginPath(); ctx.moveTo(xa, y); ctx.quadraticCurveTo((xa + xb) / 2, y - S * 0.12, xb, y);
      if (L === 'side') { ctx.moveTo(xa, y + S * 0.08); ctx.quadraticCurveTo((xa + xb) / 2, y - S * 0.04, xb, y + S * 0.08); }
      ctx.stroke();
    }
    ctx.restore();
    // spools (full on the bench; the end goes out on a rope)
    (s.spools || []).forEach((q, i) => K.drawSpool(ctx, c, v.X(M.SPOT.spool + i * 0.38), v.Y(top), S, q.at === 'bench'));
    // the bucket: on the shelf floor, in his hands (drawn with Kabir), or on the jar under the drip
    if (s.bucket === 'shelf') K.drawBucket(ctx, c, v.X(HOUSE.bucket), v.Y(0), S);
    const dx = H.drip ? M.slotX(H.drip.slot) : null;
    if (s.bucket === 'drip' && dx != null) K.drawBucket(ctx, c, v.X(dx), v.Y(top + 0.52), S * 0.7);
    // the roof drip: drops from the ceiling into the jar (or the bucket)
    if (H.drip && s.t >= H.drip.t) {
      const y0 = HOUSE.floorH - 0.05, y1 = s.bucket === 'drip' ? top + 0.8 : top + 0.42;
      ctx.fillStyle = alpha(c.s1, 0.85);
      const n = this._ltdReduced ? 1 : 3;
      for (let k = 0; k < n; k++) {
        const ph = this._ltdReduced ? 0.5 : (t * 1.4 + k / n) % 1;
        const y = y0 + (y1 - y0) * ph * ph;
        ctx.beginPath(); ctx.ellipse(v.X(dx), v.Y(y), S * 0.025, S * 0.045, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = alpha(c.s1, 0.5); ctx.beginPath(); ctx.ellipse(v.X(dx), v.Y(y0), S * 0.07, S * 0.03, 0, 0, Math.PI * 2); ctx.fill();
    }
    // the bare wire straight across the pack (hour 3, 12:40)
    if (s.short) {
      const xa = v.X(M.slotX(3) - 0.25), xb = v.X(M.slotX(8) + 0.25), y = v.Y(top + 0.58);
      const glow = 0.6 + 0.4 * (this._ltdReduced ? 1 : Math.sin(t * 13) * 0.5 + 0.5);
      ctx.save(); ctx.lineCap = 'round';
      ctx.strokeStyle = alpha(c.flame, 0.35 * glow); ctx.lineWidth = S * 0.09; ctx.beginPath(); ctx.moveTo(xa, y); ctx.lineTo(xb, y); ctx.stroke();
      ctx.strokeStyle = mix(c.flame, c.warning, 0.4); ctx.lineWidth = Math.max(2, S * 0.03); ctx.beginPath(); ctx.moveTo(xa, y); ctx.lineTo(xb, y); ctx.stroke();
      ctx.restore();
    }
  }

  _ltdDrawRopes(ctx, c, v) {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const R of this._ltdRopes) {
      if (!R) continue;
      ctx.beginPath(); ctx.moveTo(v.X(R.x[0]), v.Y(R.y[0]));
      for (let j = 1; j < R.x.length; j++) ctx.lineTo(v.X(R.x[j]), v.Y(R.y[j]));
      ctx.strokeStyle = alpha(c.bgDeep, 0.45); ctx.lineWidth = Math.max(2.5, v.S * 0.04); ctx.stroke();
      ctx.strokeStyle = c.s1; ctx.lineWidth = Math.max(1.5, v.S * 0.022); ctx.stroke();
    }
    ctx.restore();
  }

  /** Heat shimmer over hot jars and the bare wire (a few wavy strokes; a still haze in reduced motion). */
  _ltdDrawHeat(ctx, c, v, t) {
    const s = this._ltdS, S = v.S, top = HOUSE.bench.top;
    ctx.save(); ctx.lineCap = 'round';
    for (const i of M.groupOf(s, 'wire').slots) {
      const j = s.jars[i];
      if (!j) continue;
      const k = Math.max(0, Math.min(1, (j.temp - 33) / 30)) || (s.short ? 0.7 : 0);
      if (k < 0.05) continue;
      const x = v.X(M.slotX(i)), y = v.Y(top + 0.55);
      ctx.strokeStyle = alpha(c.flame, 0.5 * k); ctx.lineWidth = Math.max(1.2, S * 0.018);
      for (let q = 0; q < 3; q++) {
        const ph = this._ltdReduced ? 0.4 : (t * 0.8 + q / 3 + i * 0.13) % 1;
        const sx = x + (q - 1) * S * 0.1, sy = y - ph * S * 0.5;
        ctx.globalAlpha = 1 - ph * 0.8;
        ctx.beginPath(); ctx.moveTo(sx, sy);
        for (let u = 1; u <= 4; u++) ctx.lineTo(sx + Math.sin(u * 1.7 + t * 6 + q) * S * 0.03, sy - u * S * 0.06);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _ltdDrawSigns(ctx, c, v) {
    this._ltdAvoidUsed = this._ltdAvoidSig(this._ltdAvoid || []);
    if (v.zoom < 0.85 || (this._ltdPanel.open && this._ltdL.mode === 'land')) return;
    const S = v.S, hb = this._ltdL.hudBot;
    // a sign whose post is on screen is nudged fully on screen; one whose post is off screen is not drawn
    // a sign under a first-time pointer or an act chip (last frame's boxes) fades back, so no text sits on text
    const av = this._ltdAvoid || [];
    const hit = (a, b) => a.x < b.x + b.w + 4 && b.x < a.x + a.w + 4 && a.y < b.y + b.h + 4 && b.y < a.y + a.h + 4;
    const sign = (x, y, lines, q) => {
      if (x < 0 || x > v.W) return;
      const qq = { ...q, x0: 6, x1: v.W - 6 };
      if (av.length) { const bx = K.signBox(ctx, c, x, y, lines, qq); if (av.some((b) => hit(b, bx))) qq.alpha = (qq.alpha ?? 1) * 0.12; }
      K.drawSign(ctx, c, x, y, lines, qq);
    };
    const o = { S, yMin: hb + 4, minPx: 13.5 / this._ltdCss, alpha: Math.min(1, (v.zoom - 0.85) / 0.15) };
    if (this._ltdHour !== 1) {
      // only this hour's signs (earlier hours' signs are hidden); 4 at most
      for (const [x, y, lines, col, h] of (SIGNS[this._ltdHour] || []).slice(0, 4)) sign(v.X(x), v.Y(y), lines, { ...o, h: S * h, col: c[col] || c.accent });
      return;
    }
    sign(v.X(9.6), v.Y(1.95), ['Two metals make a Hill'], { ...o, h: 0, col: c.accent });
    sign(v.X(12.1), v.Y(2.3), ['LED needs 1.8 V'], { ...o, h: S * 0.12, col: c.bad });
    sign(v.X(15.0), v.Y(1.28), ['Lemons carry ions'], { ...o, h: 0, col: c.s4 });
    if (this._ltdS.lantern !== 'hook') sign(v.X(HOUSE.hook.x + 0.3), v.Y(2.55), ['Hang the light here'], { ...o, h: 0, col: c.warning });
  }

  _ltdDrawLantern(ctx, c, v, t, at) {
    const s = this._ltdS;
    const p = at || this._ltdLanternAt();
    const scale = s.lantern === 'carry' ? 0.72 : 1;
    const sway = s.lantern === 'carry' ? -this._ltdKab.vx * 0.035 + (this._ltdReduced ? 0 : Math.sin(t * 5) * 0.03 * Math.min(1, Math.abs(this._ltdKab.vx))) : 0;
    const x = at ? at.px : v.X(p.x), y = at ? at.py : v.Y(p.y);
    const big = s.lantern === 'carry' ? scale : 1.2;
    const sh = s.lantern !== 'carry' && v.zoom > 0.85;
    const lj = s.groups ? M.groupOf(s, 'lamp').slots.map((i) => s.jars[i]) : s.jars;
    const lo = { jars: lj.filter((j) => M.jarComplete(j)), links: s.links, k: this._ltdLedK, t, sway, hills: sh, beads: !this._ltdReduced, volts: sh && this._ltdRd.jars ? this._ltdRd.V : null, minPx: 13 / this._ltdCss };
    const sz = v.S * big;
    // standing still (bench, hook): blit the static parts from a cache, draw only beads + LED + chip live
    const cv = s.lantern !== 'carry' && v.zoom >= 1 ? this._ltdLanternCache(c, sz, lo) : null;
    if (cv) { ctx.drawImage(cv.cv, x - cv.ox, y - cv.oy, cv.w, cv.h); K.drawLantern(ctx, c, x, y, sz, { ...lo, part: 'dynamic' }); }
    else K.drawLantern(ctx, c, x, y, sz, lo);
  }

  /** Offscreen copy of the lantern's static parts, keyed by size, theme and the jars it holds. */
  _ltdLanternCache(c, sz, lo) {
    if (typeof document === 'undefined') return null;
    const kk = Math.min(this._ltdF.k || 1, 1.5);
    const key = [sz.toFixed(1), kk.toFixed(2), c.label, c.bgDeep, lo.hills ? 1 : 0, JSON.stringify(lo.jars.map((j) => [j.a, j.b, j.el, j.sa, j.sb, +M.jarHill(j).toFixed(2)]))].join('|');
    const C = this._ltdLanC;
    if (C && C.key === key) return C;
    const w = sz * 1.3, h = sz * 1.9, ox = sz * 0.65, oy = sz * 1.15;
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(w * kk); cv.height = Math.ceil(h * kk);
    const g = cv.getContext('2d');
    if (!g) return null;
    g.scale(kk, kk);
    K.drawLantern(g, c, ox, oy, sz, { ...lo, part: 'static', sway: 0 });
    this._ltdLanC = { key, cv, w, h, ox, oy };
    return this._ltdLanC;
  }

  _ltdDrawKabir(ctx, c, v, t) {
    const k = this._ltdKab, s = this._ltdS;
    const px = v.X(k.x), py = v.Y(k.y), h = v.S;
    const carry = s.lantern === 'carry';
    const hold = s.carry === 'kits' || s.carry === 'bucket';
    const sp = Math.min(1.2, Math.abs(k.vx) / M.RUN_V);
    const race = s.race && M.HINT_CHECKS.race(s) ? s.race.phase : null;
    const trip = s.ev && s.ev.trip != null && s.t - s.ev.trip < 0.02;
    let pose;
    const C = this._ltdCrank, jarHold = s.carry === 'jar';
    if (s.onBike && C) { const sp2 = C.c; pose = kabirPose('crank', C.wheel / (Math.PI * 2 * (0.4 + 1.6 * sp2)), { speed: sp2 }); }
    else if (jarHold && k.ground && !k.ladder) pose = kabirPose('carry', k.runPh / 1.6, { speed: sp });
    else if (race === 'wind') pose = kabirPose('point', t);
    else if (race === 'pour') pose = kabirPose('holdUp', t);
    else if (trip && k.ground && sp < 0.1) pose = kabirPose('skid', t);
    else if (hold && k.ground && !k.ladder) pose = kabirPose('carry', k.runPh / 1.6, { speed: sp });
    else if (this._ltdPhase.is('end')) pose = kabirPose(this._ltdEnd && this._ltdEnd.stars >= 2 ? 'cheer' : 'stand', t);
    else if (k.ladder) pose = kabirPose('climb', k.climbPh);
    else if (!k.ground) pose = kabirPose(k.vy > 0 ? 'jump' : 'fall', t);
    else if (k.skid > 0) pose = kabirPose('skid', t);
    else if (carry) pose = kabirPose('carry', k.runPh / 1.6, { speed: sp });
    else if (this._ltdPanel.open) pose = kabirPose('watch', t);
    else if (sp > 0.08) pose = blendPose(kabirPose('stand', t), kabirPose('run', k.runPh / 1.6, { speed: sp }), Math.min(1, sp * 2));
    else pose = kabirPose('stand', t);
    const lit = s.lantern === 'hook' && this._ltdRoomK > 0.3;
    const expr = this._ltdPhase.is('end') ? (this._ltdEnd.stars >= 2 ? 'cheer' : 'worried') : lit ? 'delighted' : carry ? 'determined' : 'neutral';
    const face = k.ladder ? 1 : k.face;
    if (s.onBike) {
      const ok2 = drawKabirBody(ctx, c, v.X(HOUSE.dynamo + BIKE_SEAT.dx), v.Y(BIKE_SEAT.y), h, pose, { face: -1, expr: C && C.c > 0.5 ? 'determined' : 'neutral', t });
      if (!ok2) { rr(ctx, px - h * 0.14, py - h, h * 0.28, h, h * 0.12); ctx.fillStyle = alpha(c.label, 0.3); ctx.fill(); }
      return;
    }
    if (k.ground) { ctx.fillStyle = alpha(c.bgDeep, 0.3); ctx.beginPath(); ctx.ellipse(px, py + 2, h * 0.26, h * 0.055, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.save();
    if (Math.abs(k.sq) > 0.02 && !this._ltdReduced) { ctx.translate(px, py); ctx.scale(1 + k.sq * 0.22, 1 - k.sq * 0.22); ctx.translate(-px, -py); }
    const ok = drawKabirBody(ctx, c, px, py, h, pose, { face, expr, t });
    if (!ok) { rr(ctx, px - h * 0.14, py - h, h * 0.28, h, h * 0.12); ctx.fillStyle = alpha(c.label, 0.3); ctx.fill(); }
    if (carry) {
      const hand = kabirHand(pose, h, { face });
      this._ltdDrawLantern(ctx, c, v, t, { px: px + hand.x + face * h * 0.16, py: py + hand.y - h * 0.5 });
    }
    if (jarHold && s.jars[s.carryJar]) {
      const hand = kabirHand(pose, h, { face });
      K.drawJar(ctx, c, px + hand.x + face * h * 0.14, py + hand.y + h * 0.22, h * 0.32, h * 0.36, s.jars[s.carryJar], { t });
    }
    if (hold) {
      const hand = kabirHand(pose, h, { face });
      if (s.carry === 'kits') K.drawKits(ctx, c, px + hand.x + face * h * 0.14, py + hand.y - h * 0.05, h);
      else K.drawBucket(ctx, c, px + hand.x + face * h * 0.14, py + hand.y + h * 0.3, h * 0.8);
    }
    ctx.restore();
  }

  _ltdDrawDark(ctx, c, v) {
    const s = this._ltdS, bolt = this._ltdBolt.k;
    const room = 0.55 * (1 - 0.85 * this._ltdRoomK);
    const fl = 1 - 0.75 * bolt;
    const rooms = [
      { x0: 0, x1: 6, y0: -0.2, y1: HOUSE.floorH, a: room * fl },
      { x0: 6, x1: 16, y0: -0.2, y1: HOUSE.floorH, a: 0.4 * fl },
      { poly: [[5.6, HOUSE.floorH], [11, HOUSE.roofY + 0.62], [16.4, HOUSE.floorH]], a: 0.5 * fl },
      { x0: 16, x1: 27, y0: -0.2, y1: HOUSE.floorH, a: 0.26 * fl },
    ];
    const at = this._ltdLanternAt();
    const carry = s.lantern === 'carry';
    const lights = [{ x: at.x + (carry ? 0 : 0.35), y: at.y + 0.3, r: carry ? 2.8 : 2.2, k: carry ? Math.min(1, this._ltdLedK * 1.4) : this._ltdLedK }];
    if (s.lantern === 'hook') lights.push({ x: 3, y: 1.6, r: 3.6, k: this._ltdRoomK, clip: { x0: 0, x1: 6, y0: -0.2, y1: HOUSE.floorH } });
    lights.push({ x: HOUSE.chair, y: 1.4, r: 1.6, k: 0.25 });   // Ajji's verandah diya
    K.drawDark(ctx, c, v, rooms, lights, { flash: 0 });   // the flash itself is drawn once, theme-aware, in draw()
  }

  _ltdAvoidSig(av) { return av.map((b) => [b.x, b.y, b.w, b.h].map((q) => Math.round(q / 6)).join(',')).join(';'); }

  _ltdDrawWorldLabels(ctx, c, v, t) {
    const av = this._ltdAvoid = [];   // text the signs must keep clear of (read by _ltdDrawSigns next frame)
    if (!this._ltdPhase.is('play') || this._ltdPanel.open) return;
    const s = this._ltdS, k = this._ltdKab;
    // the pack's failure label, at the lantern (hours 2+: the wire pack's at the bench, the room's at the lantern)
    const lab = s.jars.some((j) => j) ? M.packLabel(s) : null;
    const at = this._ltdLanternAt();
    if (s.groups) {
      if (lab && s.onBike) chip(ctx, c, lab, v.X(HOUSE.dynamo), v.Y(-0.26), { bg: c.bad, size: 13 });
      else if (lab) {   // kept on screen when the camera is away from the bench (the label still names the bench pack)
        const hw = lab.length * 3.6 + 16, lx = Math.max(hw + 8, Math.min(v.W - hw - 8, v.X(M.slotX(5.5))));
        chip(ctx, c, lab, lx, v.Y(HOUSE.bench.top) + v.S * 0.32, { bg: c.bad, size: 13 });
      }
      const rl = M.roomLabel(s);
      if (rl) chip(ctx, c, rl, v.X(at.x), v.Y(at.y) + v.S * 0.86, { bg: c.bad, size: 13 });
      if (s.radio && s.radio.state === 'crackle') chip(ctx, c, fmt1(s.radio.mA) + ' mA: crackle', v.X(HOUSE.radio), v.Y(1.25), { bg: c.warning, ink: c.bgDeep, size: 12 });
    } else if (lab && s.lantern !== 'carry') chip(ctx, c, lab, v.X(at.x), v.Y(at.y) + v.S * 0.86, { bg: c.bad, size: 13 });
    if (s.onBike) {
      const keys = this._ltdKeysUI();
      const W = this._ltdWheel;
      if (W && !keys) {
        // the touch crank: a dashed ring round the pedal wheel, with an arrow
        ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = alpha(c.warning, 0.9); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(W.x, W.y, W.hit * 0.62, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        const a = this._ltdReduced ? 0 : this._ltdCrank.wheel * 0.5;
        const ax = W.x + Math.cos(a) * W.hit * 0.62, ay = W.y + Math.sin(a) * W.hit * 0.62;
        ctx.beginPath(); ctx.arc(ax, ay, 6, 0, Math.PI * 2); ctx.fillStyle = c.warning; ctx.fill(); ctx.restore();
      }
      const txt = keys ? 'Left, Right, Left, Right: pedal! (or hold E + circle the mouse)' : 'Circle the wheel, or tap \u25C0 \u25B6 fast';
      chip(ctx, c, txt, v.X(HOUSE.dynamo), v.Y(2.2), { bg: c.warning, ink: c.bgDeep, size: 13 });
      K.drawActChip(ctx, c, 'Get off the bike', v.X(HOUSE.dynamo), v.Y(1.86) + 14, { bg: alpha(c.bgSurface, 0.92), ink: c.label, size: 12, reduced: true, ...(keys ? { key: 'E' } : { hand: true }) });
      return;
    }
    const keys = this._ltdKeysUI();
    const how = keys ? { key: 'E' } : { hand: true };
    const edge = { x0: 6, x1: v.W - 6 };
    // the act chip over the nearest target: the key cap (E) or the touch hand, then what it does
    const n = this._ltdNear();
    if (n) {
      const y = n.id === 'hook' || n.id === 'unhook' ? HOUSE.hook.y + 0.5 : n.loft ? k.y + 1.35 : n.id === 'unclipFan' ? 1.95 : 1.75;
      const ab = K.drawActChip(ctx, c, n.text, v.X(n.x), v.Y(y), { t, reduced: true, ...how, ...edge });
      if (ab) av.push(ab);
    }
    if (k.ladder || Math.abs(k.x - HOUSE.ladder.x) < LADDER_R) {
      const down = k.floor === 'loft' || (k.ladder && k.y > HOUSE.loftY * 0.5);
      const txt = keys ? (k.ladder ? 'Up / Down: climb' : down ? 'Climb down' : 'Climb to the loft') : down ? 'Hold Down: climb down' : 'Hold the up button: climb';
      if (!k.ladder || !keys) K.drawActChip(ctx, c, txt, v.X(HOUSE.ladder.x), v.Y(k.y + 1.45) + 14, { bg: c.raised, ink: c.label, size: 12, reduced: true, ...(keys ? { key: down ? 'down' : 'up' } : { hand: down ? 'down' : 'up' }), ...edge });
    }
    this._ltdDrawPointer(ctx, c, v, t, keys, n);
  }

  /** First-time pointers (hour 1: bench, then lantern, then hook; hour 2: ladder, then the lab box). */
  _ltdTip() {
    const s = this._ltdS, k = this._ltdKab, n = this._ltdHour, P = this._ltdPanel;
    if (!this._ltdPhase.is('play') || this._ltdCard || this._ltdPaused || P.open || this._ltdCut) return null;
    if (n === 1 && !this._ltdSeen.tips1) {
      const lit = this._ltdRd.state === 'glow' || this._ltdRd.state === 'bright';
      if (s.lantern === 'bench' && !P.opened) return { id: 'bench', x: HOUSE.bench.act, y: HOUSE.bench.top + 0.1, floor: 'ground' };
      if (s.lantern === 'bench' && lit) return { id: 'lantern', x: HOUSE.lanternBench, y: 2.85, floor: 'ground' };   // above the lantern's volts chip
      if (s.lantern === 'carry' && lit) return { id: 'hook', x: HOUSE.hook.x, y: HOUSE.hook.y + 0.55, floor: 'ground' };
      return null;
    }
    if (n === 2 && !this._ltdSeen.tips2 && s.loftKits > 0 && !s.carry) {
      if (k.floor !== 'loft' && !k.ladder) return { id: 'ladder', x: HOUSE.ladder.x, y: 2.0, floor: 'ground', climb: true };
      if (k.floor === 'loft' && !k.ladder) return { id: 'kits', x: HOUSE.labBox, y: HOUSE.loftY + 1.4, floor: 'loft' };
    }
    return null;
  }

  _ltdDrawPointer(ctx, c, v, t, keys, near) {
    const q = this._ltdTip();
    if (!q || (near && near.id === q.id)) return;   // in reach: the act chip says it
    if (q.climb && Math.abs(this._ltdKab.x - HOUSE.ladder.x) < LADDER_R) return;   // at the ladder: the climb chip says it
    const text = q.climb ? (keys ? 'Climb here: hold Up' : 'Climb here: hold the up button') : keys ? 'Walk here, press E' : 'Walk here, tap the hand';
    const how = q.climb ? (keys ? { key: 'up' } : { hand: 'up' }) : keys ? { key: 'E' } : { hand: true };
    const x = v.X(q.x), y = v.Y(q.y), L = this._ltdL;
    const o = { t, reduced: this._ltdReduced, x0: 6, x1: v.W - 6, yMin: L.hudBot + 4, ...how };
    // off screen: a sideways arrow at the edge, level with Kabir's head
    const yy = Math.max(L.hudBot + 40, Math.min(L.groundY - 60, v.Y(this._ltdKab.y + 1.3)));
    const av = this._ltdAvoid || [];
    let b;
    if (x < 24) b = K.drawPointer(ctx, c, 28, yy, text, { ...o, side: 'left' });
    else if (x > v.W - 24) b = K.drawPointer(ctx, c, v.W - 28, yy, text, { ...o, side: 'right' });
    else { const py = Math.max(L.hudBot + 70, y); b = K.drawPointer(ctx, c, x, py, text, o); av.push({ x: x - 18, y: py - 46, w: 36, h: 52 }); }
    if (b) av.push(b);
  }

  // -- HUD ------------------------------------------------------------------------------------------

  _ltdDrawHud(ctx, c, t) {
    const L = this._ltdL, s = this._ltdS, rd = this._ltdRd;
    const port = L.mode === 'port', short = L.mode === 'short';
    const W = L.W;
    if (port) { ctx.fillStyle = alpha(c.bgDeep, 0.42); ctx.fillRect(0, 0, W, L.hudBot - 4); }
    const tm = M.clockText(s.t), name = M.HOURS[this._ltdHour].name;
    const frac = ((s.t % 12) / 12);
    const clk = K.drawClock(ctx, c, 10, port ? 8 : short ? 5 : 8, tm, name, { size: short ? 15 : 18, compact: short, frac });
    const pb = this._ltdBtn.pause;
    pb.visible = this._ltdPhase.is('play') && !this._ltdPanel.open;
    if (pb.visible) K.drawPadButton(ctx, c, pb, 'pause');
    const ar = port ? 23 : short ? 17 : 24;
    const ax = pb.x - pb.r - 12 - ar, ay = pb.y;
    if (this._ltdPhase.is('play')) this._ltdDrawHintBtn(ctx, c, ax, ay, ar); else this._ltdHintBtn = null;
    // the hero gauge (volts at the LED) and the cause gauge (Hills in a row)
    const V = rd.V;
    const pack = rd.pack;
    const hills = pack.strings.length ? pack.strings[0].slots.map((i) => M.jarHill(s.jars[i])) : [];
    let hero, cause;
    if (port) { hero = { x: 10, y: 62, w: W - 20, h: 48 }; cause = { x: 10, y: 116, w: W - 20, h: 34 }; }
    else if (short) { const x = clk.x + clk.w + 10; const cw = Math.min(190, (ax - ar - 10 - x) * 0.38); hero = { x, y: 5, w: ax - ar - 18 - x - cw, h: 36 }; cause = { x: hero.x + hero.w + 8, y: 5, w: cw, h: 36 }; }
    else { const hw = Math.min(380, W * 0.32); hero = { x: W / 2 - hw / 2, y: 8, w: hw, h: 52 }; const cw = Math.min(210, ax - ar - 14 - (hero.x + hw) - 10); cause = { x: ax - ar - 14 - cw, y: 8, w: cw, h: 52 }; }
    if (s.groups) this._ltdDrawGauges2(ctx, c, hero, cause, t);
    else {
      K.drawVoltGauge(ctx, c, hero, { V, k: this._ltdLedK, t });
      if (cause.w > 60) K.drawHillStack(ctx, c, cause, hills);
    }
    this._ltdHero = hero;
    // the objective line under the hero gauge
    if (this._ltdPhase.is('play') && !(this._ltdPanel.open && L.mode === 'short')) {
      const gs = M.goalState(s);
      const objs = M.HOURS[this._ltdHour].objectives;
      let obj = objs[Math.min(objs.length - 1, gs.step)];
      if (obj.includes('{fc}')) obj = obj.replace('{fc}', clockShort((s.fc || M.forecast(s)).end));
      const oy = port ? 166 : short ? hero.y + hero.h + 14 : hero.y + hero.h + 18;
      chip(ctx, c, obj, port ? W / 2 : hero.x + hero.w / 2, oy, { bg: alpha(c.bgSurface, 0.9), ink: c.label, size: short ? 12 : 14 });
      // fast forward, once the room is lit (hours 2+: once the hour's goal is reached)
      this._ltdFFBox = null;
      if ((s.groups ? s.goal.reached : s.lantern === 'hook') && this._ltdRoomK > 0.2 && !this._ltdPanel.open) {
        const fy = port ? L.H - L.padH - 26 : short ? L.H - 26 : L.H - 28;
        const keys = this._ltdKeysUI();
        this._ltdFFBox = chip(ctx, c, (this._ltdFF ? 'Fast x6 on' : 'Fast forward x6') + (keys ? ' (F)' : ''), W / 2, fy, { bg: this._ltdFF ? c.warning : alpha(c.bgSurface, 0.9), ink: this._ltdFF ? c.bgDeep : c.label, size: 13 });
      }
    }
  }

  /** Hours 2+: hour 2 = radio current (hero) + the pack's volts (cause); hour 3 = to the job / to heat (hero) + radio current. */
  _ltdDrawGauges2(ctx, c, hero, cause, t) {
    const s = this._ltdS, rw = this._ltdRw || {};
    const rs = s.radio ? s.radio.state : 'off';
    const mA = rw.mA || 0;
    const radioG = (box, title) => K.drawVoltGauge(ctx, c, box, { V: mA, max: 12, line: M.RADIO_NEEDS, unit: 'mA', lineText: '6 mA', title, radio: rs, t });
    if (s.hour === 4) {
      const fc = s.fc || M.forecast(s);
      K.drawForecast(ctx, c, hero, { now: s.t, end: fc.end, t0: s.t0, t1: s.t1, fmt: clockShort, goal: '4:00' });
      if (cause.w > 60) K.drawChargeBars(ctx, c, cause, s.jars.map((j) => (j ? { f: j.Q0 > 0 ? j.Q / j.Q0 : 0, el: j.el, warm: j.warm } : null)));
      return;
    }
    if (s.hour === 5) {
      const ch = s.charge || {}, E = this._ltdHill5();
      const Vd = s.onBike ? ch.Vd || 0 : 0;
      K.drawVoltGauge(ctx, c, hero, { V: Vd, max: 6, line: E, unit: 'V', lineText: 'Hill ' + fmt1(E) + ' V', title: 'DYNAMO VOLTS', k: Vd > E ? 1 : 0, t });
      if (cause.w > 60) K.drawEffortGauge(ctx, c, cause, { eff: (ch.effort || 0) / M.LADDOO, st: (ch.stored || 0) / M.LADDOO, title: 'LADDOOS: IN vs STORED' });
      return;
    }
    if (s.hour === 2) {
      radioG(hero, 'TO THE RADIO');
      if (cause.w > 60) {
        const pk = rw.pack || { strings: [] };
        const hills = pk.strings.length ? pk.strings[0].slots.map((i) => M.jarHill(s.jars[i])) : [];
        K.drawHillStack(ctx, c, cause, hills, { line: 2.1, title: 'VOLTS: 2.1 IS ENOUGH' });
      }
    } else {
      const heat = (rw.Ishort || 0) + (rw.fanMA || 0) + M.groupOf(s, 'wire').slots.reduce((a, i) => a + (s.jars[i] && s.jars[i].el === 'daniell' && !s.jars[i].wall ? M.NOWALL_EAT : 0), 0);
      K.drawLedgerGauge(ctx, c, hero, { job: mA, heat });
      if (cause.w > 60) radioG(cause, 'RADIO');
    }
  }

  /** Hour 5: the Hill the dynamo must beat (the highest Daniell string's E in the charge set). */
  _ltdHill5() {
    const s = this._ltdS, pk = this._ltdRw && this._ltdRw.pack;
    let E = 0;
    for (const q of (pk ? pk.strings : [])) if (!q.open && q.slots.some((i) => s.jars[i].el === 'daniell')) E = Math.max(E, q.E);
    return E;
  }

  /** Ajji's portrait in the HUD, with a "?" badge: the ask button (copied from Slow Fire). */
  _ltdDrawHintBtn(ctx, c, x, y, r) {
    this._ltdPaintAjji(ctx, c, x, y, r);
    this._ltdHintBtn = { x, y, r, hit: Math.max(r + 6, 23 / this._ltdCss) };
  }

  /** Ajji's portrait with the "?" badge, as the HUD hint button draws it (also on the controls card). */
  _ltdPaintAjji(ctx, c, x, y, r) {
    const img = this._ltdImg('offer') || this._ltdImg(this._ltdAjji.pose || 'offer');
    K.drawPortrait(ctx, c, x, y, r, (g) => { if (img) this._ltdAjji.draw(g, img, x + r * 0.14, y + r * 1.22, r * 2.3, { bob: 0, slideDx: 0 }); }, { rim: c.s4, bg: mix(c.bgSurface, c.s4, 0.18) });
    const br = Math.max(9, r * 0.5);
    const H = this._ltdHint, ph = H ? H.badge % 4 : 9;
    const hop = this._ltdReduced || ph > 0.6 ? 0 : Math.sin((ph / 0.6) * Math.PI) * r * 0.22;
    const bx = x + r * 0.78, by = y + r * 0.62 - hop;
    ctx.save();
    ctx.beginPath(); ctx.arc(bx, by + 2, br, 0, Math.PI * 2); ctx.fillStyle = alpha(darken(c.accent, 0.45), 0.6); ctx.fill();
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fillStyle = c.accent; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = c.bgSurface; ctx.stroke();
    ctx.fillStyle = c.bgDeep; ctx.font = font(c, 900, Math.round(br * 1.45), true);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', bx, by + 1);
    ctx.restore();
  }

  _ltdDrawPads(ctx, c, t) {
    const B = this._ltdBtn, on = this._ltdPadOn(), L = this._ltdL, k = this._ltdKab;
    for (const id of ['left', 'right', 'jump', 'act']) B[id].visible = on;
    B.down.visible = on && (k.ladder || (k.floor === 'loft' && Math.abs(k.x - HOUSE.ladder.x) < LADDER_R + 0.5));
    if (!on) return;
    if (L.mode === 'port') {
      ctx.fillStyle = alpha(K.isLight(c) ? c.bgSurface : c.bgDeep, 0.38);
      ctx.fillRect(0, L.H - L.padH, L.W, L.padH);
      ctx.fillStyle = alpha(c.label, 0.12); ctx.fillRect(0, L.H - L.padH, L.W, 1.5);
    }
    const near = !!this._ltdNear();
    K.drawPadButton(ctx, c, B.left, 'left');
    K.drawPadButton(ctx, c, B.right, 'right');
    K.drawPadButton(ctx, c, B.jump, Math.abs(k.x - HOUSE.ladder.x) < LADDER_R ? 'up' : 'jump', { primary: true });
    K.drawPadButton(ctx, c, B.act, 'act', { ring: near, t, reduced: this._ltdReduced });
    if (B.down.visible) K.drawPadButton(ctx, c, B.down, 'down');
  }

  _ltdDrawPanel(ctx, c, t) {
    const L = this._ltdL, s = this._ltdS, P = this._ltdPanel, lay = this._ltdLay, rd = this._ltdRd;
    const hills = {}, labels = {}, flow = {};
    const cur = rd.sol && rd.pack ? M.slotCurrents(rd.pack, rd.sol) : [];
    const rw = this._ltdRw;
    if (s.groups && rw && rw.sol) { const c2 = M.slotCurrents(rw.pack, rw.sol); for (const i of rw.pack.slots) cur[i] = c2[i]; }
    s.jars.forEach((j, i) => {
      if (j && j.a && j.b) { const vlt = M.jarHill(j); hills[i] = { a: j.a, b: j.b, hb: M.METALS[j.b].h * 0.2, ha: Math.max(M.METALS[j.b].h * 0.2, M.METALS[j.b].h * 0.2 + vlt), volts: vlt }; if (j.a === j.b) { hills[i].ha = M.METALS[j.a].h; hills[i].hb = M.METALS[j.a].h; } }
      const lb = M.jarLabel(j); if (lb) labels[i] = lb;
      flow[i] = Math.min(1, Math.abs(cur[i] || 0) / 5);
    });
    const plab = M.packLabel(s);
    const lit = rd.state === 'glow' || rd.state === 'bright';
    const readout = s.groups ? {
      line1: 'Wire pack on the radio: ' + M.fmtV(rw.canV) + ' V, ' + fmt1(rw.canMA) + ' mA',
      line2: (plab ? plab : rw.canMA >= M.RADIO_NEEDS ? 'Enough (6 mA)' : 'The radio needs 6 mA') + '. Lantern: ' + STATE_WORD[rd.state],
      k: this._ltdLedK, lit: rw.canMA >= M.RADIO_NEEDS, bad: !!plab || !lit,
    } : {
      line1: 'LED: ' + M.fmtV(rd.V) + ' V, ' + (Math.round(rd.mA * 10) / 10).toFixed(1) + ' mA',
      line2: (plab ? plab + '. ' : '') + STATE_WORD[rd.state],
      k: this._ltdLedK, lit, bad: !!plab && !lit,
    };
    const keys = this._ltdKeysUI();
    const groups = s.groups ? [{ slots: M.groupOf(s, 'lamp').slots, label: 'LANTERN (Kabir\u2019s room)', col: 's4' }, { slots: M.groupOf(s, 'wire').slots, label: 'WIRE PACK (spool to the radio)', col: 's1' }] : null;
    const packSlots = s.groups && rw ? [...rd.pack.slots, ...rw.pack.slots] : rd.pack.slots;
    K.drawBenchPanel(ctx, c, L, lay, s, M.STOCK, { sel: P.sel, focus: P.focus, t, age: P.age, readout, labels, hills, keys, tempt: this._ltdTempt && this._ltdTempt.age > 0 ? this._ltdTempt : null, flow, pack: packSlots, groups, lock: s.lock, coach: this._ltdCoachLines(), reduced: this._ltdReduced });
    // Kabir's temptation: a thought bubble at the part he wants
    const T = this._ltdTempt;
    if (T && T.age > 0) {
      const b = lay.stock.find((q) => q.id === T.id);
      if (b) {
        const a = Math.min(1, T.age / 0.25, (T.life - T.age) / 0.4);
        ctx.save(); ctx.globalAlpha *= Math.max(0, a);
        const side = this._ltdSideCol();
        if (side) K.drawBubble(ctx, c, side.x, side.y, 'Kabir: ' + T.text, { below: true, side: 'centre', think: true, size: 13, maxW: side.w, x0: 8, x1: side.x1 });
        else K.drawBenchThought(ctx, c, lay, 'Kabir: ' + T.text);   // in the title row: covers no part, jar, link or TIP
        ctx.restore();
      }
    }
  }

  /** Short layout with the bench open: the free column left of the bench card, for bubbles (clear of Done). */
  _ltdSideCol() {
    const L = this._ltdL, P = this._ltdLay && this._ltdLay.panel;
    if (L.mode !== 'short' || !this._ltdPanel.open || !P || P.x < 150) return null;
    return { x: P.x / 2, y: P.y + 8, w: P.x - 24, x1: P.x - 8 };
  }

  _ltdDrawSay(ctx, c, t) {
    const S = this._ltdSay, L = this._ltdL;
    if (!S || this._ltdT > S.until || this._ltdT < S.at || this._ltdCard || this._ltdPaused || this._ltdPhase.is('end')) return;
    const a = Math.min(1, (this._ltdT - S.at) / 0.2, (S.until - this._ltdT) / 0.3);
    const size = L.mode === 'short' ? 14 : 16;
    const side = this._ltdSideCol();
    if (side) {
      const y = side.y + (this._ltdTempt && this._ltdTempt.age > 0 ? 96 : 0);
      K.drawBubble(ctx, c, side.x, y, (S.who === 'ajji' ? 'Ajji: ' : '') + S.text, { below: true, side: 'centre', think: S.who !== 'ajji', size: 13, maxW: side.w, alpha: a, glass: 0.94, x0: 8, x1: side.x1 });
      return;
    }
    if (S.who === 'ajji') {
      const hb = this._ltdHintBtn;
      const ax = hb ? hb.x : L.W - 60;
      const y = L.mode === 'port' ? L.hudBot + 6 : hb ? hb.y + hb.r + 12 : L.hudBot;
      const yy = L.mode === 'land' ? Math.max(y, this._ltdHero ? this._ltdHero.y + this._ltdHero.h + 34 : y) : y;
      K.drawBubble(ctx, c, ax, yy, S.text, { below: true, side: 'right', size, maxW: Math.min(340, L.W - 24), alpha: a, glass: 0.94, x0: 8, x1: L.W - 8 });
    } else {
      const v = this._ltdView, k = this._ltdKab;
      if (!v) return;
      const x = this._ltdPanel.open ? L.W / 2 : v.X(k.x), y = this._ltdPanel.open ? this._ltdLay.panel.y - 6 : v.Y(k.y + 1.15);
      K.drawBubble(ctx, c, x, y, S.text, { above: true, side: 'centre', think: true, size, maxW: 240, alpha: a, x0: 8, x1: L.W - 8 });
    }
  }

  _ltdDrawEnd(ctx, c, t) {
    const E = this._ltdEnd, L = this._ltdL;
    const g = E.guess, n = this._ltdHour, PQ = PREDICT[n] || PREDICT[1];
    const nx = M.HOURS[n + 1];
    const keys = this._ltdKeysUI();
    const title = n === 1 ? (E.stars ? '8 PM: the room is lit' : '8 PM: the room stayed dark')
      : n === 2 ? (E.stars ? '10 PM: the warning was heard' : '10 PM: the radio stayed silent')
        : n === 3 ? (E.stars ? 'Midnight: the radio got the work' : 'Midnight: the heat got the work')
          : n === 4 ? (E.stars ? '2 AM: the light saw four' : '2 AM: the light ran out')
            : (E.stars ? '4 AM: charged again' : '4 AM: the jars stayed flat');
    const pics = n === 1 ? [{ k: 'big', lit: false, text: 'One big jar: dark' }, { k: 'three', lit: true, text: 'Three in a row: lit' }]
      : n === 2 ? [{ k: 'lemons3', lit: false, text: 'Lemons: crackle' }, { k: 'dan3', lit: true, text: 'Daniell: it plays' }]
        : n === 3 ? [{ k: 'bare', lit: false, text: 'Bare wire: heat' }, { k: 'longway', lit: true, text: 'Through the radio' }]
          : n === 4 ? [{ k: 'warm', lit: false, text: 'Warm: dark early' }, { k: 'clock4', lit: true, text: 'Cool: lit till 4' }]
            : [{ k: 'back-0', lit: false, text: 'Below the Hill: 0' }, { k: 'back-6', lit: true, text: 'Above it: about 6' }];
    const eff = E.log.eff || 0, st = E.log.st || 0;
    const rows = n === 5 ? [['Effort (laddoos)', eff, 'warning'], ['Stored', st, 'good'], ['Lost as heat', Math.max(0, eff - st), 'flame']] : null;
    const r = {
      stars: E.stars, title,
      compare: M.compareLine(n),
      guessLine: g ? 'You guessed: ' + (PQ.text[g] || g) + (E.right ? '. Right!' : '.') : null, right: E.right,
      again: M.tryAgain(E.log),
      ledger: { job: E.log.job, heat: E.log.heat, zinc: E.log.zinc },
      rows, unit: rows ? '' : undefined,
      pics,
      // Next plays this hour's out-comic, then the next hour's in-comic and the hour; at the last built hour, only the comic
      next: (n === 5 ? 'Dawn' : nx && nx.ready ? nx.clock : 'Story') + (keys ? ' (N)' : ''),
    };
    this._ltdEndBoxes = K.drawEndCard(ctx, c, L, E.age, r, { t, againText: keys ? 'Again (Space)' : 'Again' });
    void t;
  }

  // -- Test hooks (design section 9) ----------------------------------------------------------------

  _ltdInstallHooks() {
    const scene = this;
    const tick = (n) => {
      for (let i = 0; i < n; i++) {
        const d = 1 / 60;
        scene._clock += d; scene._age += d; scene._fade = 1;
        scene._burst.update(d);
        scene.update(d);
      }
    };
    const redraw = () => { if (scene._ctx) scene._draw(scene._ctx); };
    const runAuto = (ops, maxMs = 120000) => {
      scene._ltdAutoFail = null;
      scene._ltdAuto = { ops, i: 0, t: 0, test: true };
      let n = 0;
      while (scene._ltdAuto && n < maxMs / (1000 / 60)) { tick(1); n++; }
      const fail = scene._ltdAuto ? 'timeout' : null;
      const f2 = scene._ltdAutoFail || null;
      scene._ltdAuto = null; scene._ltdVirt.held.clear();
      redraw();
      return { ...api.state(), fail: fail || f2 };
    };
    const routeGuess = () => ROUTE_GUESS[scene._ltdHour] || ROUTE_GUESS[1];
    const skipCut = () => { let g = 0; while (scene._ltdCut && g++ < 8) { scene._ltdCut.st.skip(); scene._ltdStoryEnd(); } };
    const api = {
      state() {
        const s = scene._ltdS, k = scene._ltdKab, rd = scene._ltdRd;
        return {
          hour: scene._ltdHour, lvl: scene._ltdLvN, phase: scene._ltdPhase.name, card: scene._ltdCard, paused: scene._ltdPaused,
          t: +s.t.toFixed(4), clock: M.clockText(s.t), done: s.done, lantern: s.lantern,
          x: +k.x.toFixed(2), y: +k.y.toFixed(2), floor: k.floor, ladder: k.ladder, ground: k.ground,
          V: +rd.V.toFixed(4), mA: +rd.mA.toFixed(4), state: rd.state, jarsInPack: rd.jars, strings: rd.strings,
          led: { V: +s.led.V.toFixed(4), mA: +s.led.mA.toFixed(4), state: s.led.state },
          goal: { ...s.goal }, ledger: { ...s.ledger }, seen: { ...s.seen },
          panel: scene._ltdPanel.open, stars: scene._ltdEnd ? scene._ltdEnd.stars : null, guess: scene._ltdGuesses[scene._ltdHour] || null,
          layout: scene._ltdL?.mode, W: scene._ltdL?.W, H: scene._ltdL?.H, roomK: +scene._ltdRoomK.toFixed(3), ledK: +scene._ltdLedK.toFixed(3),
          tempt: scene._ltdTempt ? scene._ltdTempt.id : null, temptCu: scene._ltdPanel.temptCu, temptSugar: scene._ltdPanel.temptSugar,
          label: M.packLabel(s), near: scene._ltdNear() ? scene._ltdNear().id : null, auto: !!scene._ltdAuto,
          story: scene._ltdCut ? scene._ltdCut.id : null,
          radio: s.radio ? { ...s.radio } : null, bc: s.bc ? { ...s.bc } : null, carry: s.carry || null, spools: s.spools ? s.spools.map((q) => q.at) : null,
          onBike: !!s.onBike, crank: +(s.crank || 0).toFixed(3), laddoos: s.laddoos, fc: s.fc ? +s.fc.end.toFixed(4) : null, fcText: s.fc ? M.clockText(s.fc.end) : null, carryJar: s.carryJar ?? null, step: s.groups ? M.goalState(s).step : null,
          charge: s.charge ? { eff: +(s.charge.effort / M.LADDOO).toFixed(3), st: +(s.charge.stored / M.LADDOO).toFixed(3), Vd: +s.charge.Vd.toFixed(3), E: +s.charge.E.toFixed(3) } : null,
          wheel: scene._ltdWheel ? { x: scene._ltdWheel.x, y: scene._ltdWheel.y, r: scene._ltdWheel.hit } : null,
          race: s.race ? s.race.phase : null, short: !!s.short, bucket: s.bucket || null, wire: scene._ltdRw ? { V: +scene._ltdRw.V.toFixed(4), mA: +scene._ltdRw.mA.toFixed(4), canMA: +scene._ltdRw.canMA.toFixed(4), Ishort: +scene._ltdRw.Ishort.toFixed(3), state: scene._ltdRw.state } : null,
        };
      },
      step(ms) { tick(Math.round(ms / (1000 / 60))); redraw(); return api.state(); },
      hold(key, ms) { scene._ltdVirt.held.add(key); if (key === 'jump' || key === 'up') scene._ltdVirt.edges.add(key); tick(Math.round(ms / (1000 / 60))); scene._ltdVirt.held.delete(key); redraw(); return api.state(); },
      fold(guess) { skipCut(); scene._ltdFoldAll(guess || routeGuess().main); redraw(); return api.state(); },
      pick(id) { const i = typeof id === 'number' ? id : (PREDICT[scene._ltdHour] || PREDICT[1]).guess.indexOf(id); scene._ltdPick(i); redraw(); return api.state(); },
      route(name = 'main') {
        const ops = (M.ROUTES[scene._ltdHour] || {})[name];
        if (!ops) return { fail: 'no route ' + name };
        skipCut();
        if (scene._ltdPhase.is('intro') || scene._ltdCard) scene._ltdFoldAll(routeGuess()[name] || routeGuess().main);
        return runAuto(ops);
      },
      demo(name = 'main') {
        const ops = (M.ROUTES[scene._ltdHour] || {})[name];
        if (!ops) return false;
        skipCut();
        if (scene._ltdPhase.is('intro') || scene._ltdCard) scene._ltdFoldAll(routeGuess()[name] || routeGuess().main);
        scene._ltdAuto = { ops, i: 0, t: 0, test: false };
        scene.animateFor(3000);
        return true;
      },
      toEnd(ms = 2000) { let n = 0; while (!scene._ltdPhase.is('end') && n < 60 * 400) { tick(1); n++; } tick(Math.round(ms / (1000 / 60))); redraw(); return api.state(); },
      loadLevel(n, o = {}) { const ok = scene._ltdLoadLevel(n, o); if (!o.cut) skipCut(); tick(1); redraw(); return { ok, ...api.storyState() }; },
      story(id) { const r = scene._ltdStory(id); tick(1); redraw(); return { played: r, ...api.storyState() }; },
      storyKey(k) { if (!scene._ltdCut) return false; scene._ltdCut.st.key(k); if (scene._ltdCut.st.done) scene._ltdStoryEnd(); redraw(); return api.storyState(); },
      skipStory() { skipCut(); redraw(); return api.storyState(); },
      next() { scene._ltdNext(); tick(1); redraw(); return api.storyState(); },
      finale() { scene._ltdPlayFinale(); tick(1); redraw(); return api.storyState(); },
      cut() { return scene._ltdCut ? scene._ltdCut.st.state : null; },
      ghost() { return scene._ltdGhostRec.length; },
      ropes() { return scene._ltdRopes.filter(Boolean).map((R) => ({ n: R.x.length, minY: Math.min(...R.y), x0: R.x[0], x1: R.x[R.x.length - 1] })); },
      storyAt() { return api.storyState(); },
      storyState() { return { ...scene._ltdStoryState, cut: scene._ltdCut ? scene._ltdCut.st.state : null, lvl: scene._ltdLvN, phase: scene._ltdPhase.name, card: scene._ltdCard, unlocked: { ...scene._ltdUnlocked }, seen: { ...scene._ltdSeen } }; },
      getState() { return scene.getState(); },
      setState(st) { scene.setState(st); redraw(); return scene.getState(); },
      hints() {
        const H = scene._ltdHint, S = scene._ltdSay, b = scene._ltdHintBtn;
        return {
          tier: { ...H.tier }, log: H.log.map((q) => ({ ...q })), want: Object.keys(H.want), on: Object.keys(H.on).filter((id) => H.on[id] != null),
          t: +scene._ltdT.toFixed(2), say: S && scene._ltdT <= S.until ? { who: S.who, text: S.text } : null,
          btn: b ? { x: b.x, y: b.y, r: b.r, hit: b.hit, css: scene._ltdCss } : null, hero: scene._ltdHero ? { ...scene._ltdHero } : null,
        };
      },
      bench() {
        const s = scene._ltdS, rd = scene._ltdRd, lay = scene._ltdLay;
        const box = (b) => ({ x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.w), h: Math.round(b.h) });
        return {
          open: scene._ltdPanel.open, sel: scene._ltdPanel.sel, focus: scene._ltdPanel.focus ? { ...scene._ltdPanel.focus } : null,
          jars: s.jars.map((j) => (j ? { a: j.a, b: j.b, el: j.el, sa: j.sa, sb: j.sb, V: +M.jarHill(j).toFixed(4), Q: +j.Q.toFixed(4), label: M.jarLabel(j) } : null)),
          links: [...s.links], stock: { ...s.stock }, readout: { V: +rd.V.toFixed(4), mA: +rd.mA.toFixed(4), state: rd.state, jars: rd.jars, strings: rd.strings, label: M.packLabel(s) },
          boxes: { panel: box(lay.panel), done: box(lay.done), stock: lay.stock.map((b) => ({ id: b.id, ...box(b) })), slots: lay.slots.map(box), links: lay.links.map((b) => ({ x: Math.round(b.cx), y: Math.round(b.cy), r: Math.round(b.r) })) },
          css: scene._ltdCss,
        };
      },
      menuBoxes() { return (scene._ltdMenu.boxes || []).map((b) => ({ kind: b.kind, n: b.n, id: b.id, locked: b.locked, x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.w), h: Math.round(b.h) })); },
      padBoxes() { const out = {}; for (const [id, b] of Object.entries(scene._ltdBtn)) out[id] = { x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.r), visible: !!b.visible }; return { pads: out, css: scene._ltdCss, ff: scene._ltdFFBox ? { ...scene._ltdFFBox } : null, end: scene._ltdEndBoxes && scene._ltdEndBoxes.again ? { ...scene._ltdEndBoxes.again } : null, next: scene._ltdEndBoxes && scene._ltdEndBoxes.next ? { ...scene._ltdEndBoxes.next } : null, pred: (scene._ltdPredBoxes || []).map((b) => ({ ...b })) }; },
      clock() { const s = scene._ltdS; return { t: s.t, text: M.clockText(s.t), t0: s.t0, t1: s.t1, ff: scene._ltdFF, realPerHour: M.CLOCK.realPerHour }; },
      view() { const v = scene._ltdView; if (!v) return null; return { S: v.S, x0: v.X(0), y0: v.Y(0), cam: { ...scene._ltdCam } }; },
      layout(m) { scene._ltdForce = m || null; scene._ltdRefit(); redraw(); return scene._ltdL.mode; },
      // touch(false) = the keyboard words even on a touch screen; touch(true) = as after a first touch
      touch(v = true) { scene._ltdTouchSeen = !!v; scene._ltdCoarseForce = v ? null : false; scene._ltdLayout(); redraw(); return scene._ltdTouchSeen; },
      /** Force the (pointer: coarse) answer: true = a phone or tablet, false = a mouse, null = the real one. */
      coarse(v = true) { scene._ltdCoarseForce = v == null ? null : !!v; scene._ltdLayout(); redraw(); return scene._ltdInputKind(); },
      /** The controls / coach / pointer state: what a learner is being told right now. */
      teach() {
        const P = scene._ltdPanel, q = scene._ltdTip(), co = scene._ltdCoachNow();
        return { input: scene._ltdInputKind(), keys: scene._ltdKeysUI(), touchUI: scene._ltdTouchUI(), card: scene._ltdCard, help: !!scene._ltdMenu.help,
          tip: q ? q.id : null, coach: co ? co.until : null, coachLines: scene._ltdCoachLines(), panel: P.open, padOn: scene._ltdPadOn(),
          seen: Object.keys(scene._ltdSeen).filter((k) => /^(ctl|coach|tips)/.test(k)) };
      },
      /** Forget the first-time teaching (cards, coach, pointers) so they show again. */
      unteach() { for (const k of Object.keys(scene._ltdSeen)) if (/^(ctl|coach|tips)/.test(k)) delete scene._ltdSeen[k]; scene._ltdCoachI = 0; scene._ltdLay = scene._ltdBenchLay(); return api.teach(); },
      /** Open the pause menu's Controls card (true) or close it. */
      help(v = true) { if (v) { if (!scene._ltdPaused) scene._ltdSetPaused(true); scene._ltdMenu.help = { age: 0 }; } else scene._ltdMenu.help = null; tick(60); redraw(); return api.teach(); },
      pause(v) { scene._ltdSetPaused(!!v); redraw(); return scene._ltdPaused; },
      setReduced(b) { setReduced(b); scene._ltdReduced = reducedMotion(); scene._ltdFeel.reduced = scene._ltdReduced; return scene._ltdReduced; },
      ff(v = true) { scene._ltdFF = !!v; return scene._ltdFF; },
      openBench() { scene._ltdOpenPanel(); redraw(); return api.bench(); },
      redraw() { redraw(); },
      bolt() { scene._ltdBolt.next = scene._ltdT; return true; },
    };
    this.ltdTest = api;
  }
}

function fmt1(x) { const v = Math.max(0, x || 0); return v >= 10 ? String(Math.round(v)) : (Math.round(v * 10) / 10).toFixed(1); }

function STOCKK(id) { return M.STOCK[id] ? M.STOCK[id].kind : null; }
