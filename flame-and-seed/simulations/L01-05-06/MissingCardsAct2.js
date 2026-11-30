/**
 * MissingCardsAct2 - Act 2 ("The Flame: Each atom has its own colour") for
 * "The Missing Cards" (L01-05-06).
 *
 * Implements the frozen Act controller contract (MissingCardsGame.design.md
 * section 9.5):
 *   export function createAct2(deps) -> {
 *     actId, meta, reset, update, draw,
 *     pointerDown, pointerMove, pointerUp, onKey,
 *     stepAutopilot, getSnapshot, setSnapshot,
 *     finishFast, enterDive, exitDive, getRoom, getDive, getTrayBoxes
 *   }
 *
 * Includes:
 *   - Flame Room by the gas stove, lights low (11.5 x 5.4 KH, 3 cached parallax
 *     layers dark & light, wall table frame clear of signs & bubbles, four
 *     samples with colour-stripe scraps: Na yellow 589 nm, K violet line 405 nm,
 *     Ca brick red 616 nm, Cu blue-green 515 nm; dirty-loop puzzle, vinegar +
 *     blue-flame clean, blue-glass yellow filter for K, bare copper wire held
 *     directly in blue flame)
 *   - Shell Dive platformer inside one atom (10.0 x 8.5 KH, ~5 KH camera height,
 *     3 cached parallax layers dark & light, staggered horizontal shell treads
 *     with zero overhead clipping on Copper's 0.37 KH step, discrete heat-pad
 *     boost physics via rules.boostVy, glowing photon drop onto Colour Strip +
 *     Colour Lock Gate, explicit Half-ledge temptation marker)
 *
 * ASCII-only, zero hex literals (StoryKit tokens only), deterministic PRNG,
 * zero sister-game imports.
 */
import { alpha, mix, darken, lighten, font, rr, ellipse, sparkle } from '../shared/StoryKit.js';
import { loadImages, Particles, Popups } from '../shared/FlagshipKit.js';
import { drawKabirBody, kabirPose } from '../shared/CastKit.js';
import { kabirHand } from '../shared/KabirRig.js';
import { minFont, fitLabel } from './MissingCardsKit.js';
import { spectrumCol, uOf, inStrip, drawPhoton } from '../L01-03-04/ShellLadderKit.js';

const TAU = Math.PI * 2;
const ROOM_W = 11.5;
const ROOM_H = 5.4;
const FLOOR_Y = 4.65;
const DIVE_W = 10.0;
const DIVE_H = 8.5;

const AJJI_ROOM_CUTOUTS = {
  watch: new URL('../../story/cast/cutouts/ajji-stand-watch.webp', import.meta.url).href,
  lens: new URL('../../story/cast/cutouts/ajji-hold-up-lens.webp', import.meta.url).href,
};

const ITEMS_DEF = {
  loop_dirty: { label: 'Wire loop (salty)', short: 'Salty loop' },
  loop_vinegar: { label: 'Wire loop (rinsed)', short: 'Rinsed loop' },
  loop_clean: { label: 'Wire loop (clean)', short: 'Clean loop' },
  loop_dirty_na: { label: 'Dirty loop + salt', short: 'Dirty + Na' },
  loop_dirty_k: { label: 'Dirty loop + low-Na salt', short: 'Dirty + K' },
  loop_dirty_ca: { label: 'Dirty loop + chalk', short: 'Dirty + Ca' },
  loop_na: { label: 'Clean loop + salt (Na)', short: 'Loop + Na' },
  loop_k: { label: 'Clean loop + low-Na salt (K)', short: 'Loop + K' },
  loop_ca: { label: 'Clean loop + chalk (Ca)', short: 'Loop + Ca' },
  copper_wire: { label: 'Bare copper wire', short: 'Copper wire' },
  blue_glass: { label: 'Blue glass filter', short: 'Blue glass' },
};

const DIRTY_LOOP_ITEMS = ['loop_dirty', 'loop_dirty_na', 'loop_dirty_k', 'loop_dirty_ca'];
const ALL_LOOP_ITEMS = [...DIRTY_LOOP_ITEMS, 'loop_vinegar', 'loop_clean', 'loop_na', 'loop_k', 'loop_ca'];

const SAMPLE_BY_HOTSPOT = {
  sample_na: { key: 'sodium', code: 'na', sym: 'Na', flag: 'naStamped', label: 'table salt (Na)' },
  sample_k: { key: 'potassium', code: 'k', sym: 'K', flag: 'kStamped', label: 'low-sodium salt (K)' },
  sample_ca: { key: 'calcium', code: 'ca', sym: 'Ca', flag: 'caStamped', label: 'school chalk (Ca)' },
  sample_cu: { key: 'copper', code: 'cu', sym: 'Cu', flag: 'cuStamped', label: 'bare copper wire (Cu)' },
};

const ELEMENT_TO_FLAG = {
  sodium: 'naStamped',
  potassium: 'kStamped',
  calcium: 'caStamped',
  copper: 'cuStamped',
};

const ELEMENT_TO_LOOP = {
  sodium: 'loop_na',
  potassium: 'loop_k',
  calcium: 'loop_ca',
};

const DIALOGUES = {
  sample_k: [
    { speaker: 'Ajji', text: 'That is my blood-pressure salt. Mostly potassium, with a little sodium still inside.' },
  ],
  blue_glass: [
    { speaker: 'Kabir', text: 'My blue glass bangle! Everything yellow looks dark through it.' },
  ],
  scraps_flame: [
    { speaker: 'Kabir', text: 'Four colour stripes chewed by the mouse: yellow, lilac, brick red, blue-green.' },
  ],
};

// Staggered concise room signs (<= 4, Act 2 only, >= 12 px clear of wall table frame x 0.76..2.86, y 1.06..2.24)
const SIGNS_ROOM = [
  { x: 2.45, y: 3.34, text: 'Clean: vinegar, then flame', maxW: 118 },
  { x: 6.72, y: 1.56, text: 'Blue flame heats; atom colours', maxW: 138 },
];

// Shell Dive constants
const DIVE_WALL_L = 0.6;
const DIVE_WALL_R = 9.4;
const RUN_SPEED = 4.2;
const NORMAL_JUMP_VY = -7.6;
const MAX_FALL_VY = 11.0;
const COYOTE_S = 0.10;
const JUMP_BUF_S = 0.12;
const STRONG_HOLD_S = 0.28;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function inRect(x, y, r, pad = 0) {
  return x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
}

function drawItemIcon(ctx, c, kit, id, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  const r = s * 0.46;
  if (id === 'blue_glass') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, TAU);
    ctx.fillStyle = alpha(c.s1, 0.45);
    ctx.fill();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, TAU);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
  } else if (id === 'copper_wire') {
    ctx.strokeStyle = c.s8;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-r * 0.2, 0, r * 0.46, 0.3, TAU - 0.3);
    ctx.moveTo(r * 0.24, 0);
    ctx.lineTo(r * 0.95, -r * 0.36);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.95, -r * 0.36, 2.5, 0, TAU);
    ctx.fillStyle = c.warning;
    ctx.fill();
  } else if (id && id.startsWith('loop_')) {
    // Handle + nichrome wire loop
    ctx.strokeStyle = c.wood;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, r * 0.65);
    ctx.lineTo(-r * 0.1, r * 0.1);
    ctx.stroke();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.1, r * 0.1);
    ctx.lineTo(r * 0.45, -r * 0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.64, -r * 0.44, r * 0.28, 0, TAU);
    ctx.strokeStyle = id === 'loop_clean' ? c.good : id === 'loop_vinegar' ? c.accent : c.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Sample / dirt bead on tip
    let beadCol = null;
    if (id.startsWith('loop_dirty')) beadCol = kit.flameCol(c, 'dirty');
    else if (id === 'loop_vinegar') beadCol = c.glass;
    else if (id === 'loop_na') beadCol = kit.flameCol(c, 'sodium');
    else if (id === 'loop_k') beadCol = kit.flameCol(c, 'potassium');
    else if (id === 'loop_ca') beadCol = kit.flameCol(c, 'calcium');
    if (beadCol) {
      ctx.beginPath();
      ctx.arc(r * 0.64, -r * 0.44, r * 0.2, 0, TAU);
      ctx.fillStyle = beadCol;
      ctx.fill();
    }
  }
  ctx.restore();
}

export function createAct2(deps = {}) {
  const {
    rules,
    kit,
    adventure,
    onCause,
    onStamp,
    onObjective,
    onComplete,
    onSound,
    onPopup,
    getStamped,
  } = deps;

  const { AdventureRoom, drawHotspotHints, drawInventoryTray, hitTray } = adventure;
  const actMeta = rules.ACT_META[2];
  const SP = rules.SHELL_PHYSICS;

  const ajjiImg = loadImages(AJJI_ROOM_CUTOUTS, () => {});
  const rnd = rules.seeded(202);
  const parts = new Particles(() => rnd.next());
  const pops = new Popups();

  let mode = 'room'; // 'room' | 'dive'
  let room = null;
  let dive = null;
  let testsUsed = 0;
  let mistakes = [];
  let completed = false;
  let completeTimer = 0;
  let kabirAnim = { pose: 'stand', expr: 'neutral', timer: 0, walkPhase: 0 };
  let flameFx = { colKey: null, nm: null, word: '', t: 0, dur: 1.0, cleanBurnT: 0, dirtyFlash: false };
  let lastFlameRead = null;
  let counters = {
    wrongTubeDrops: 0,
    dirtyLoopFails: 0,
    kWithoutCobaltFails: 0,
    halfJumpFails: 0,
    wrongShellDrops: 0,
    silentNeutronBounces: 0,
    dialMisses: 0,
  };
  let timers = { rawPencilsSec: 0, needSodaSec: 0, needSplintSec: 0, needBoxSec: 0 };
  let idleSec = 0;
  let trayBoxes = [];
  let hoverId = null;
  let lastObjective = '';
  let autoState = { route: null, stepIdx: 0, subT: 0, holdT: 0 };

  function recordMistake(id) {
    if (id && !mistakes.includes(id)) mistakes.push(id);
  }

  function stampedCount() {
    if (!room) return 0;
    const f = room.flags;
    return (f.naStamped ? 1 : 0) + (f.kStamped ? 1 : 0) + (f.caStamped ? 1 : 0) + (f.cuStamped ? 1 : 0);
  }

  function nextUnstampedElement() {
    const f = room ? room.flags : {};
    for (const elKey of rules.FLAME_SAMPLES) {
      if (!f[ELEMENT_TO_FLAG[elKey]]) return elKey;
    }
    return 'sodium';
  }

  function objectiveText() {
    const f = room ? room.flags : {};
    const done = stampedCount();
    if (done >= 4) return 'All four flame cards stamped!';
    if (mode === 'dive' && dive) {
      const spec = dive.spec;
      return 'Dive ' + spec.sym + ': ride a heat pad, drop for ' + spec.colourWord + '.';
    }
    if (counters.kWithoutCobaltFails >= 1 && !f.cobaltOn && !f.kStamped) {
      return 'Yellow hides lilac! Use blue glass by the stove.';
    }
    if (!f.loopTaken && done === 0) {
      return 'Try the wire loop in the flame -- watch the colour.';
    }
    const saltsDone = f.naStamped && f.kStamped && f.caStamped;
    // Only after the learner has seen a dirty loop fail (it would give the find away).
    if (!saltsDone && !f.loopClean && counters.dirtyLoopFails >= 1 && (room.hasItem('loop_dirty') || room.hasItem('loop_vinegar') ||
        room.hasItem('loop_dirty_na') || room.hasItem('loop_dirty_k') || room.hasItem('loop_dirty_ca'))) {
      return 'Clean loop: dip in vinegar, then hold in flame.';
    }
    return 'Test each sample and dive its atom (' + done + '/4).';
  }

  function checkObjective() {
    const next = objectiveText();
    if (next !== lastObjective) {
      lastObjective = next;
      onObjective?.(next);
    }
    return next;
  }

  function removeAllLoops() {
    for (const id of ALL_LOOP_ITEMS) {
      while (room.hasItem(id)) room.removeItem(id);
    }
  }

  function setLoopItem(itemId, select = true) {
    removeAllLoops();
    if (itemId) {
      room.addItem(itemId);
      if (select) room.selectedItem = itemId;
    }
  }

  function checkActComplete() {
    if (completed) return;
    if (stampedCount() >= 4) {
      completed = true;
      completeTimer = 0.85;
    }
  }

  // -- Shell Dive Creation & Completion ---------------------------------------

  function makeDive(elKey) {
    const key = rules.LADDER_ELEMENTS[elKey] ? elKey : 'sodium';
    const spec = rules.shellSpec(key);
    return {
      elKey: key,
      spec,
      kabirX: 1.2,
      kabirY: SP.GROUND_Y,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: true,
      currentRung: 0, // 0 = ground, 1 = Shell 2, 2 = Shell 3
      lastRung: 0,
      coyoteT: COYOTE_S,
      jumpBufT: 0,
      dropThroughT: 0,
      boostKind: 0, // 0 none, 1 gentle, 2 strong
      boostHoldT: 0,
      boostUpgraded: false,
      walkTarget: null, // { x, action: 'pad1'|'pad2'|'half'|'drop'|null }
      photon: null, // { x0, y0, x1, y1, t, dur, drop, colKey }
      lastDrop: null,
      lockOpen: false,
      halfAnimT: 0,
      halfCooldown: 0,
      establishT: 0,
      doneTimer: 0,
      finished: false,
      sparkT: 0,
      walkPhase: 0,
    };
  }

  function enterDive(elKey = null) {
    const targetEl = elKey || nextUnstampedElement();
    mode = 'dive';
    dive = makeDive(targetEl);
    hoverId = null;
    onSound?.('spark');
    checkObjective();
  }

  function completeDiveElement(elKey) {
    const spec = rules.shellSpec(elKey);
    const flagKey = ELEMENT_TO_FLAG[elKey];
    const already = !!room.flags[flagKey];
    room.flags[flagKey] = true;
    mode = 'room';
    dive = null;

    if (elKey === 'copper') {
      room.removeItem('copper_wire');
    } else {
      // After each salt dive, wire loop becomes dirty again -> must clean before next salt
      room.flags.loopClean = false;
      const allSalts = room.flags.naStamped && room.flags.kStamped && room.flags.caStamped;
      if (!allSalts) {
        setLoopItem('loop_dirty', false);
      } else {
        removeAllLoops();
      }
    }

    lastFlameRead = {
      nm: spec.targetNm,
      colourWord: spec.colourWord,
      targetNm: spec.targetNm,
      label: spec.sym + ': ' + spec.targetNm + ' nm ' + spec.colourWord + ' (TESTED)',
    };
    kabirAnim.pose = 'cheer';
    kabirAnim.expr = 'delighted';
    kabirAnim.timer = 1.0;

    if (!already) {
      const mInfo = rules.MISSING_BY_SYM[spec.sym];
      onSound?.('stamp');
      onStamp?.({
        sym: spec.sym,
        stampKind: mInfo ? mInfo.stampKind : 'flame-' + spec.key,
        testNote: spec.sym + ' ' + spec.colourWord + ' (' + spec.targetNm + ' nm)',
      });
    }
    checkObjective();
    checkActComplete();
  }

  // -- Room Event Handler -----------------------------------------------------

  function handleRoomEvent(ev, result) {
    if (!ev) return;
    const f = room.flags;

    if (ev === 'dirty_stove_test') {
      const elKey = result?.elKey || 'sodium';
      const check = rules.evalFlameTest({ element: elKey, loopClean: false, cobaltOn: !!f.cobaltOn });
      testsUsed += 1;
      counters.dirtyLoopFails += 1;
      recordMistake(check.failReason || 'dirty_loop');
      f.loopClean = false;
      setLoopItem('loop_dirty', false);
      flameFx = { colKey: 'dirty', nm: check.shownNm, word: check.shownWord, t: 1.3, dur: 1.3, cleanBurnT: 0, dirtyFlash: true };
      lastFlameRead = {
        nm: check.shownNm,
        colourWord: check.shownWord,
        targetNm: null,
        label: check.shownNm + ' nm yellow (finger salt!)',
      };
      onSound?.('spark');
      onCause?.({
        id: 'dirty_loop',
        title: 'Dirty loop flashed yellow',
        text: 'Dirty loop: salt from Kabir\'s fingers gave yellow. Clean in vinegar and flame first.',
        rewindFn: () => {
          flameFx.t = 0;
          setLoopItem('loop_dirty', true);
        },
        penalize: true,
      });
    } else if (ev === 'rinse_vinegar') {
      f.loopClean = false;
      setLoopItem('loop_vinegar', true);
      onSound?.('bubble');
      onPopup?.('Vinegar loosens salt; burn it clean in the flame.');
    } else if (ev === 'burn_clean') {
      f.loopClean = true;
      setLoopItem('loop_clean', true);
      flameFx = { colKey: 'dirty', nm: 589, word: 'clearing', t: 0.85, dur: 0.85, cleanBurnT: 0.85, dirtyFlash: false };
      lastFlameRead = { nm: null, colourWord: '', targetNm: null, label: 'Clean blue flame -- ready!' };
      onSound?.('spark');
      onPopup?.('Clean flame! Ready for a true test.');
    } else if (ev === 'clip_glass') {
      f.cobaltOn = true;
      f.glassMounted = true;
      room.removeItem('blue_glass');
      onSound?.('stamp');
      onPopup?.('Blue glass clipped: blocks sodium yellow!');
    } else if (ev === 'toggle_glass') {
      f.cobaltOn = !f.cobaltOn;
      onPopup?.(f.cobaltOn ? 'Blue glass ON: yellow blocked.' : 'Blue glass swung aside.');
    } else if (ev === 'test_k_no_glass') {
      const check = rules.evalFlameTest({ element: 'potassium', loopClean: true, cobaltOn: false });
      testsUsed += 1;
      counters.kWithoutCobaltFails += 1;
      recordMistake(check.failReason || 'yellow_hides_k');
      flameFx = { colKey: 'sodium', nm: check.shownNm, word: check.shownWord, t: 1.3, dur: 1.3, cleanBurnT: 0, dirtyFlash: true };
      lastFlameRead = {
        nm: check.shownNm,
        colourWord: check.shownWord,
        targetNm: check.trueNm,
        label: '589 nm yellow hides potassium\'s violet line (405 nm)!',
      };
      // Keep loop_k in inventory so player can clip blue glass and retry cleanly
      setLoopItem('loop_k', false);
      onSound?.('spark');
      onCause?.({
        id: 'yellow_hides_k',
        title: 'Yellow hid potassium\'s lilac',
        text: 'Sodium\'s bright yellow hid potassium\'s lilac. Hold up the blue glass to block yellow.',
        rewindFn: () => {
          flameFx.t = 0;
        },
        penalize: true,
      });
    } else if (ev.startsWith('flame_dive_')) {
      const elKey = ev.slice('flame_dive_'.length);
      const spec = rules.shellSpec(elKey);
      const already = !!f[ELEMENT_TO_FLAG[elKey]];
      const check = rules.evalFlameTest({ element: elKey, loopClean: true, cobaltOn: !!f.cobaltOn });
      if (check.valid) {
        if (!already) testsUsed += 1;
        flameFx = { colKey: elKey, nm: check.shownNm, word: check.shownWord, t: 1.1, dur: 1.1, cleanBurnT: 0, dirtyFlash: false };
        lastFlameRead = {
          nm: check.shownNm,
          colourWord: check.shownWord,
          targetNm: spec.targetNm,
          label: spec.sym + ': ' + check.shownNm + ' nm ' + check.shownWord,
        };
        enterDive(elKey);
      }
    } else if (ev === 'pickup_loop' || ev === 'pickup_glass' || ev === 'pickup_copper') {
      if (result?.scienceLine) onPopup?.(result.scienceLine);
      if (ev === 'pickup_loop') room.selectedItem = 'loop_dirty';
      else if (ev === 'pickup_glass') room.selectedItem = 'blue_glass';
      else if (ev === 'pickup_copper') room.selectedItem = 'copper_wire';
    }
  }

  // -- Build Flame Room (AdventureRoom) ---------------------------------------

  function buildRoom(preset) {
    const hotspots = [
      {
        id: 'table_frame',
        x: 0.76, y: 1.06, w: 2.1, h: 1.18, walkX: 1.8,
        label: '4 flame cards to prove: Na, K, Ca, Cu',
      },
      {
        id: 'vinegar_cup',
        x: 2.0, y: 3.38, w: 0.9, h: 0.72, walkX: 2.45,
        label: 'Dissolves leftover salt off the wire loop',
      },
      {
        id: 'wire_loop',
        x: 3.15, y: 3.46, w: 0.82, h: 0.62, walkX: 3.55,
        visibleWhen: (f) => !f.loopTaken,
        pickup: {
          flag: 'loopTaken',
          item: 'loop_dirty',
          scienceLine: 'Wire loop picked up -- salty from Kabir\'s fingers.',
          triggerEvent: 'pickup_loop',
        },
        label: 'Holds salt/chalk in flame (clean before each test)',
      },
      {
        id: 'blue_glass',
        x: 4.15, y: 2.42, w: 0.82, h: 0.72, walkX: 4.55,
        visibleWhen: (f) => !f.glassTaken,
        pickup: {
          flag: 'glassTaken',
          item: 'blue_glass',
          scienceLine: 'Blue glass bangle: blocks bright yellow light.',
          dialogueId: 'blue_glass',
          triggerEvent: 'pickup_glass',
        },
        label: 'Blue glass filter: blocks sodium yellow',
      },
      {
        id: 'blue_glass_toggle',
        x: 4.92, y: 2.62, w: 0.62, h: 0.56, walkX: 5.3, z: 3,
        visibleWhen: (f) => !!f.glassMounted,
        label: 'Toggle blue glass filter (blocks yellow)',
      },
      {
        id: 'gas_stove',
        x: 5.25, y: 3.05, w: 1.6, h: 1.0, walkX: 6.0, z: 2,
        label: 'Heat lifts electrons up to higher shells',
      },
      {
        id: 'sample_na',
        x: 7.05, y: 3.38, w: 0.72, h: 0.68, walkX: 7.4,
        label: 'Table salt (sodium)',
      },
      {
        id: 'sample_k',
        x: 7.85, y: 3.38, w: 0.72, h: 0.68, walkX: 8.2,
        label: 'Low-sodium salt (potassium + traces of sodium)',
      },
      {
        id: 'sample_ca',
        x: 8.65, y: 3.38, w: 0.72, h: 0.68, walkX: 9.0,
        label: 'School chalk (calcium)',
      },
      {
        id: 'sample_cu',
        x: 9.45, y: 3.38, w: 0.78, h: 0.68, walkX: 9.8,
        visibleWhen: (f) => !f.copperTaken,
        pickup: {
          flag: 'copperTaken',
          item: 'copper_wire',
          scienceLine: 'Bare copper wire: hold tip straight in the flame.',
          triggerEvent: 'pickup_copper',
        },
        label: 'Bare copper wire: hold tip directly in flame',
      },
      {
        id: 'scraps_flame',
        x: 10.1, y: 2.2, w: 1.0, h: 1.0, walkX: 10.15,
        label: 'Scrap clues: yellow, lilac, brick red, blue-green',
      },
    ];

    const useRules = [
      // Dirty loop (bare or loaded) on vinegar -> loop_vinegar
      {
        item: '__list__',
        items: [...DIRTY_LOOP_ITEMS, 'loop_na', 'loop_k', 'loop_ca'],
        target: 'vinegar_cup',
        clearSelected: false,
        triggerEvent: 'rinse_vinegar',
        scienceLine: 'Vinegar loosens salt; burn it clean in the flame.',
      },
      {
        item: 'loop_vinegar',
        target: 'vinegar_cup',
        clearSelected: false,
        scienceLine: 'Already rinsed in vinegar! Hold it in the blue flame to burn clean.',
      },
      {
        item: 'loop_clean',
        target: 'vinegar_cup',
        clearSelected: false,
        scienceLine: 'Wire loop is already clean -- dip it into a sample jar!',
      },
      // Dirty loop on salt/chalk samples -> still contaminated!
      {
        item: 'loop_dirty',
        targets: ['sample_na', 'sample_k', 'sample_ca'],
        run: ({ target }) => {
          const info = SAMPLE_BY_HOTSPOT[target];
          const nextItem = 'loop_dirty_' + info.code;
          return {
            removeItems: ['loop_dirty'],
            addItems: [nextItem],
            clearSelected: false,
            scienceLine: 'Loaded onto an uncleaned loop -- finger salt is still on it.',
          };
        },
      },
      // Dirty loop or dirty loaded loop on gas stove -> flashes yellow -> Cause card
      {
        item: '__list__',
        items: DIRTY_LOOP_ITEMS,
        target: 'gas_stove',
        run: ({ item }) => {
          const elKey = item === 'loop_dirty_k' ? 'potassium' : item === 'loop_dirty_ca' ? 'calcium' : 'sodium';
          return {
            triggerEvent: 'dirty_stove_test',
            elKey,
            scienceLine: 'Finger salt flashes yellow on a dirty loop.',
          };
        },
      },
      // Rinsed loop on gas stove -> brief yellow burn-off -> loop_clean
      {
        item: 'loop_vinegar',
        target: 'gas_stove',
        clearSelected: false,
        triggerEvent: 'burn_clean',
        scienceLine: 'Clean flame! Ready for a true test.',
      },
      // Clean loop on gas stove -> still clean
      {
        item: 'loop_clean',
        target: 'gas_stove',
        clearSelected: false,
        scienceLine: 'Clean blue flame -- no yellow salt! Dip a sample now.',
      },
      // Clean loop on salt/chalk samples -> load sample onto clean loop
      {
        item: 'loop_clean',
        targets: ['sample_na', 'sample_k', 'sample_ca'],
        run: ({ target, room: r }) => {
          const info = SAMPLE_BY_HOTSPOT[target];
          const nextItem = 'loop_' + info.code;
          r.removeItem('loop_clean');
          r.addItem(nextItem);
          r.selectedItem = nextItem;
          return {
            clearSelected: false,
            scienceLine: 'Loaded ' + info.label + ' onto clean wire loop.',
          };
        },
      },
      // Rinsed loop on samples -> remind to burn in flame first
      {
        item: 'loop_vinegar',
        targets: ['sample_na', 'sample_k', 'sample_ca'],
        clearSelected: false,
        scienceLine: 'Hold the vinegar-rinsed loop in the blue flame first until it burns clear.',
      },
      // Never load bare copper wire onto wire loop!
      {
        item: '__list__',
        items: ALL_LOOP_ITEMS,
        target: 'sample_cu',
        clearSelected: false,
        scienceLine: 'Do not use the wire loop for copper -- pick up the bare copper wire directly!',
      },
      // Already-loaded loop on another sample -> remind to clean first
      {
        item: '__list__',
        items: ['loop_na', 'loop_k', 'loop_ca', 'loop_dirty_na', 'loop_dirty_k', 'loop_dirty_ca'],
        targets: ['sample_na', 'sample_k', 'sample_ca'],
        clearSelected: false,
        scienceLine: 'Loop already holds a sample. Test it in the flame, or rinse in vinegar first.',
      },
      // Blue glass on gas stove -> clip filter (cobaltOn = true)
      {
        item: 'blue_glass',
        target: 'gas_stove',
        triggerEvent: 'clip_glass',
        scienceLine: 'Blue glass blocks yellow; lilac now shows.',
      },
      // Toggle mounted blue glass
      {
        item: 'none',
        target: 'blue_glass_toggle',
        triggerEvent: 'toggle_glass',
        scienceLine: 'Toggled blue glass filter.',
      },
      // Clean potassium on gas stove WITHOUT blue glass -> yellow hides lilac!
      {
        item: 'loop_k',
        target: 'gas_stove',
        when: (f) => !f.cobaltOn,
        clearSelected: false,
        triggerEvent: 'test_k_no_glass',
        scienceLine: 'Sodium yellow hides potassium\'s lilac.',
      },
      // Clean potassium on gas stove WITH blue glass -> lilac -> Shell Dive!
      {
        item: 'loop_k',
        target: 'gas_stove',
        when: (f) => !!f.cobaltOn,
        triggerEvent: 'flame_dive_potassium',
        scienceLine: 'Lilac potassium flame! Dive in to see the drop.',
      },
      // Clean sodium on gas stove -> yellow -> Shell Dive!
      {
        item: 'loop_na',
        target: 'gas_stove',
        triggerEvent: 'flame_dive_sodium',
        scienceLine: 'Yellow sodium flame! Dive in to see the drop.',
      },
      // Clean calcium on gas stove -> brick red -> Shell Dive!
      {
        item: 'loop_ca',
        target: 'gas_stove',
        triggerEvent: 'flame_dive_calcium',
        scienceLine: 'Brick-red calcium flame! Dive in to see the drop.',
      },
      // Bare copper wire directly in gas stove -> blue-green -> Shell Dive!
      {
        item: 'copper_wire',
        target: 'gas_stove',
        clearSelected: false,
        triggerEvent: 'flame_dive_copper',
        scienceLine: 'Blue-green copper flame! Dive into the copper atom.',
      },
      // Clicking bare stove / vinegar / samples with empty hands -> helpful prompts
      {
        item: 'none',
        target: 'gas_stove',
        run: ({ flags }) => ({
          scienceLine: flags.loopTaken
            ? 'Select your wire loop (or bare copper wire) in the pocket, then tap the stove.'
            : 'Pick up the wire loop on the counter first to test samples in the flame.',
        }),
      },
      {
        item: 'none',
        target: 'vinegar_cup',
        scienceLine: 'Select your wire loop in the pocket and dip it into the vinegar to loosen salt.',
      },
      {
        item: 'none',
        targets: ['sample_na', 'sample_ca'],
        run: ({ flags }) => ({
          scienceLine: flags.loopClean
            ? 'Select your clean wire loop in the pocket, then tap this sample to dip it.'
            : 'Pick up and clean the wire loop first (vinegar, then blue flame).',
        }),
      },
    ];

    return new AdventureRoom({
      width: ROOM_W,
      height: ROOM_H,
      walkBounds: { xMin: 0.9, xMax: 10.6, floorY: FLOOR_Y },
      hotspots,
      items: ITEMS_DEF,
      useRules,
      dialogues: DIALOGUES,
      walkSpeed: 3.4,
      arriveDist: 1.15,
      presetState: {
        kabirX: preset.kabirX ?? 1.8,
        kabirY: FLOOR_Y,
        facing: 1,
        inventory: [...(preset.inventory || [])],
        flags: { ...(preset.flags || {}), glassMounted: !!preset.flags?.cobaltOn },
      },
    });
  }

  function reset(preset) {
    const p = preset || rules.PRESETS[2];
    mode = 'room';
    room = buildRoom(p);
    dive = null;
    testsUsed = p.testsUsed || 0;
    mistakes = [...(p.mistakes || [])];
    completed = false;
    completeTimer = 0;
    kabirAnim = { pose: 'stand', expr: 'neutral', timer: 0, walkPhase: 0 };
    flameFx = { colKey: null, nm: null, word: '', t: 0, dur: 1.0, cleanBurnT: 0, dirtyFlash: false };
    lastFlameRead = null;
    counters = {
      wrongTubeDrops: 0,
      dirtyLoopFails: 0,
      kWithoutCobaltFails: 0,
      halfJumpFails: 0,
      wrongShellDrops: 0,
      silentNeutronBounces: 0,
      dialMisses: 0,
    };
    timers = { rawPencilsSec: 0, needSodaSec: 0, needSplintSec: 0, needBoxSec: 0 };
    idleSec = 0;
    trayBoxes = [];
    hoverId = null;
    lastObjective = '';
    autoState = { route: null, stepIdx: 0, subT: 0, holdT: 0 };
    parts.clear();
    checkObjective();
  }

  // -- Shell Dive Physics & Rules ---------------------------------------------

  function triggerHalfLedge(d) {
    if (!d || d.halfCooldown > 0) return;
    d.halfCooldown = 2.4;
    d.walkTarget = null;
    const res = rules.evalShellDrop(d.elKey, 0.5, 0);
    d.lastDrop = { ...res, label: '0 eV -- no photon (half-ledge)' };
    d.halfAnimT = 0.65;
    d.kabirX = clamp(SP.HALF_LEDGE.x, DIVE_WALL_L + 0.5, DIVE_WALL_R - 0.5);
    d.kabirY = SP.HALF_LEDGE.y;
    d.vx = 0;
    d.vy = 1.6;
    d.onGround = false;
    d.currentRung = 0;
    d.lastRung = 0;
    counters.halfJumpFails += 1;
    recordMistake('half_ledge');
    onCause?.({
      id: 'half_ledge',
      title: 'No ledge between shells',
      text: 'No ledge between shells. Light comes in whole packets, one colour per drop.',
      rewindFn: () => {
        if (dive) {
          dive.kabirX = 2.1;
          dive.kabirY = SP.GROUND_Y;
          dive.vx = 0;
          dive.vy = 0;
          dive.onGround = true;
          dive.currentRung = 0;
          dive.lastRung = 0;
          dive.walkTarget = null;
        }
      },
      penalize: true,
    });
  }

  function launchHeatBoost(d, targetRung) {
    const spec = d.spec;
    d.onGround = false;
    d.currentRung = 0;
    d.coyoteT = 0;
    d.jumpBufT = 0;
    d.boostKind = targetRung;
    d.boostHoldT = 0;
    d.boostUpgraded = false;
    if (targetRung === 1) {
      d.vy = spec.vY1;
      const tFlight = Math.abs(spec.vY1) / SP.G + Math.sqrt((2 * SP.BOOST_MARGIN) / SP.G);
      const aimX = clamp(d.kabirX + SP.VX_SHELL2 * tFlight, SP.TREAD_S2.x0 + 0.45, SP.TREAD_S2.x1 - 0.45);
      d.vx = (aimX - d.kabirX) / Math.max(0.35, tFlight);
      d.facing = 1;
    } else {
      d.vy = spec.vY2;
      const tFlight = Math.abs(spec.vY2) / SP.G + Math.sqrt((2 * SP.BOOST_MARGIN) / SP.G);
      const aimX = clamp(d.kabirX + SP.VX_SHELL3 * tFlight, SP.TREAD_S3.x0 + 0.55, SP.TREAD_S3.x1 - 0.55);
      d.vx = (aimX - d.kabirX) / Math.max(0.4, tFlight);
      d.facing = 1;
    }
    d.sparkT = 0.35;
    onSound?.('spark');
  }

  function emitDropPhoton(d, fromRung, reducedMotion) {
    const drop = rules.evalShellDrop(d.elKey, fromRung, 0);
    d.lastDrop = drop;
    const gateX = (SP.LOCK_GATE.x0 + SP.LOCK_GATE.x1) * 0.5;
    const gateY = (SP.LOCK_GATE.y0 + SP.LOCK_GATE.y1) * 0.5;
    d.photon = {
      x0: d.kabirX,
      y0: d.kabirY - 0.5,
      x1: gateX,
      y1: gateY,
      t: 0,
      dur: reducedMotion ? 0.28 : 0.65,
      drop,
    };
    d.sparkT = 0.4;
    onSound?.('spark');
  }

  function updateDive(dt, input, ctxInfo) {
    const d = dive;
    if (!d) return false;
    const red = !!ctxInfo?.reducedMotion;
    const estDur = red ? 0.4 : 1.2;
    if (d.establishT < estDur) d.establishT = Math.min(estDur, d.establishT + dt);
    if (d.halfCooldown > 0) d.halfCooldown = Math.max(0, d.halfCooldown - dt);
    if (d.halfAnimT > 0) d.halfAnimT = Math.max(0, d.halfAnimT - dt);
    if (d.sparkT > 0) d.sparkT = Math.max(0, d.sparkT - dt);
    if (d.dropThroughT > 0) d.dropThroughT = Math.max(0, d.dropThroughT - dt);
    if (d.noPadMsgT > 0) d.noPadMsgT -= dt;

    // Update flying photon packet toward Colour Lock Gate
    if (d.photon) {
      d.photon.t += dt;
      if (d.photon.t >= d.photon.dur) {
        const drop = d.photon.drop;
        d.photon = null;
        if (drop.matchesTarget) {
          d.lockOpen = true;
          d.finished = true;
          d.doneTimer = red ? 0.35 : 0.75;
          onSound?.('stamp');
          onPopup?.(d.spec.sym + ': ' + drop.nm + ' nm (' + drop.colourWord + ') - Lock open!');
        } else if (drop.failReason === 'off_strip') {
          counters.wrongShellDrops += 1;
          recordMistake('wrong_colour');
          // 740-780 nm is still visible deep red (our strip stops at 740); only past that is it infrared.
          const offWord = drop.nm < 380 ? 'Invisible ultraviolet' : drop.nm <= 780 ? 'Deep red' : 'Invisible infrared';
          onPopup?.(offWord + ' (' + drop.nm + ' nm) -- past the end of the colour strip, not the scrap\'s colour. Try the other shell.');
        } else if (drop.failReason === 'wrong_colour') {
          counters.wrongShellDrops += 1;
          recordMistake('wrong_colour');
          onPopup?.('Wrong colour (' + drop.nm + ' nm). Match the scrap\'s stripe!');
        }
      }
    }

    if (d.finished) {
      d.doneTimer -= dt;
      if (d.doneTimer <= 0) {
        completeDiveElement(d.elKey);
      }
      return true;
    }

    // Read movement + tap-waypoint inputs
    let moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let wantJumpPress = !!input.jumpPressed;
    let wantDown = !!input.down;
    let wantAct = !!input.actPressed;

    if (moveDir !== 0 || wantJumpPress || wantDown || wantAct) {
      d.walkTarget = null;
    } else if (d.walkTarget) {
      if (d.walkTarget.action === 'drop' && d.currentRung > 0) {
        wantDown = true;
        d.walkTarget = null;
      } else {
        const dx = d.walkTarget.x - d.kabirX;
        if (Math.abs(dx) <= 0.24) {
          const act = d.walkTarget.action;
          d.walkTarget = null;
          if (act === 'pad1' && d.onGround) {
            launchHeatBoost(d, 1);
          } else if (act === 'pad2' && d.onGround) {
            launchHeatBoost(d, 2);
          } else if (act === 'half') {
            triggerHalfLedge(d);
            return true;
          }
        } else {
          moveDir = dx > 0 ? 1 : -1;
        }
      }
    }

    // Explicit Half-ledge temptation via E / Hand button near marker
    const distHalf = Math.hypot(d.kabirX - SP.HALF_LEDGE.x, (d.kabirY - 0.5) - SP.HALF_LEDGE.y);
    if (wantAct && distHalf <= 1.6) {
      triggerHalfLedge(d);
      return true;
    }

    // Horizontal motion (preserve boost horizontal velocity unless player actively steers)
    if (moveDir !== 0) {
      d.vx = moveDir * RUN_SPEED;
      d.facing = moveDir;
      d.boostKind = 0;
      if (d.onGround) d.walkPhase += dt * 9;
    } else if (d.onGround) {
      d.vx *= Math.pow(0.7, dt * 60);
      if (Math.abs(d.vx) < 0.08) d.vx = 0;
    }

    // Coyote time & jump buffer
    if (d.onGround) d.coyoteT = COYOTE_S;
    else d.coyoteT = Math.max(0, d.coyoteT - dt);

    if (wantJumpPress) d.jumpBufT = JUMP_BUF_S;
    else d.jumpBufT = Math.max(0, d.jumpBufT - dt);

    // Drop through thin shell ledge (Down, S+Space, or walk off)
    if (d.onGround && d.currentRung > 0 && wantDown) {
      d.onGround = false;
      d.currentRung = 0;
      d.dropThroughT = 0.22;
      d.vy = 1.6;
      d.jumpBufT = 0;
    }

    // Jump / Heat-pad discrete boost launch
    if (d.jumpBufT > 0 && d.coyoteT > 0) {
      d.jumpBufT = 0;
      d.coyoteT = 0;
      const onGroundShell = d.currentRung === 0 && Math.abs(d.kabirY - SP.GROUND_Y) < 0.12;
      if (onGroundShell && d.kabirX >= SP.PAD_GENTLE.x0 - 0.18 && d.kabirX <= SP.PAD_GENTLE.x1 + 0.18) {
        launchHeatBoost(d, 1);
      } else if (onGroundShell && d.kabirX >= SP.PAD_STRONG.x0 - 0.18 && d.kabirX <= SP.PAD_STRONG.x1 + 0.18) {
        launchHeatBoost(d, 2);
      } else {
        d.onGround = false;
        d.currentRung = 0;
        d.vy = NORMAL_JUMP_VY;
        d.boostKind = 0;
        // A plain hop never reaches a shell: say so once in a while (P-139).
        if (onGroundShell && (d.noPadMsgT || 0) <= 0) {
          d.noPadMsgT = 4;
          onPopup?.('No heat pad here: stand on a glowing pad, then jump to climb a shell.');
        }
      }
    }

    // Second obvious input: holding Jump > 0.28 s on Gentle Heat pad upgrades to Strong Heat (Shell 3)
    if (d.boostKind === 1 && !d.boostUpgraded && !d.onGround && d.vy < 0 && input.jump) {
      d.boostHoldT += dt;
      if (d.boostHoldT >= STRONG_HOLD_S) {
        d.boostUpgraded = true;
        d.boostKind = 2;
        const dyRem = Math.max(0.2, d.kabirY - d.spec.y2);
        d.vy = -Math.sqrt(2 * SP.G * (dyRem + SP.BOOST_MARGIN));
        const tRem = Math.abs(d.vy) / SP.G + Math.sqrt((2 * SP.BOOST_MARGIN) / SP.G);
        const aimX = clamp(SP.TREAD_S3.x0 + 1.4, SP.TREAD_S3.x0 + 0.5, SP.TREAD_S3.x1 - 0.5);
        d.vx = (aimX - d.kabirX) / Math.max(0.35, tRem);
        d.sparkT = 0.3;
      }
    }

    // Integrate gravity & motion
    const prevY = d.kabirY;
    d.vy = Math.min(MAX_FALL_VY, d.vy + SP.G * dt);
    d.kabirX = clamp(d.kabirX + d.vx * dt, DIVE_WALL_L + 0.35, DIVE_WALL_R - 0.35);
    d.kabirY += d.vy * dt;

    // Platform collisions (one-way staggered shell treads + ground shell)
    const treads = [
      { rung: 1, x0: SP.TREAD_S2.x0, x1: SP.TREAD_S2.x1, y: d.spec.y1 },
      { rung: 2, x0: SP.TREAD_S3.x0, x1: SP.TREAD_S3.x1, y: d.spec.y2 },
    ];

    let landed = false;
    if (d.vy >= 0 && d.dropThroughT <= 0) {
      for (const tr of treads) {
        if (
          d.kabirX >= tr.x0 - 0.16 &&
          d.kabirX <= tr.x1 + 0.16 &&
          prevY <= tr.y + 0.12 &&
          d.kabirY >= tr.y
        ) {
          d.kabirY = tr.y;
          d.vy = 0;
          d.onGround = true;
          d.currentRung = tr.rung;
          d.lastRung = tr.rung;
          d.boostKind = 0;
          if (moveDir === 0) d.vx *= 0.25;
          landed = true;
          break;
        }
      }
    }

    // Ground shell collision (0 eV) -> dropping from Shell 2 or 3 emits a photon!
    if (!landed && d.kabirY >= SP.GROUND_Y) {
      d.kabirY = SP.GROUND_Y;
      d.vy = 0;
      const droppedFrom = d.lastRung;
      d.onGround = true;
      d.currentRung = 0;
      d.lastRung = 0;
      d.boostKind = 0;
      landed = true;
      if (droppedFrom > 0) {
        emitDropPhoton(d, droppedFrom, red);
      }
    }

    // Walked off a shell tread edge
    if (!landed) {
      d.onGround = false;
      d.currentRung = 0;
    }

    return true;
  }

  // -- Frame Update -----------------------------------------------------------

  function update(dt, input = {}, ctxInfo = {}) {
    const anyInput = !!(
      input.left || input.right || input.up || input.down ||
      input.jump || input.jumpPressed || input.actPressed || input.pointerDown
    );
    if (anyInput) idleSec = 0;
    else idleSec += dt;

    parts.update(dt);
    pops.update(dt);
    if (flameFx.t > 0) flameFx.t = Math.max(0, flameFx.t - dt);
    if (flameFx.cleanBurnT > 0) flameFx.cleanBurnT = Math.max(0, flameFx.cleanBurnT - dt);
    if (kabirAnim.timer > 0) kabirAnim.timer = Math.max(0, kabirAnim.timer - dt);

    let busy = parts.count > 0 || pops.count > 0 || flameFx.t > 0 || flameFx.cleanBurnT > 0 || kabirAnim.timer > 0;

    if (mode === 'dive') {
      busy = updateDive(dt, input, ctxInfo) || busy;
    } else {
      if (completed) {
        completeTimer -= dt;
        busy = true;
        if (completeTimer <= 0) {
          completed = false;
          onComplete?.({
            actId: 2,
            testsUsed,
            mistakes: [...mistakes],
            summary: { samples: [...rules.FLAME_SAMPLES] },
          });
        }
      } else {
        const keyDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        if (input.actPressed) {
          if (room.activeDialogue) {
            room.advanceDialogue();
          } else {
            const res = room.interactNear();
            if (res.result?.triggerEvent) handleRoomEvent(res.result.triggerEvent, res.result);
            else if (res.result?.scienceLine) onPopup?.(res.result.scienceLine);
          }
          busy = true;
        }
        const stepRes = room.step(dt, keyDir);
        if (stepRes.moved) {
          kabirAnim.walkPhase += dt * 7;
          busy = true;
        }
        if (stepRes.arrivedAction?.result) {
          const r = stepRes.arrivedAction.result;
          if (r.triggerEvent) handleRoomEvent(r.triggerEvent, r);
          else if (r.scienceLine) onPopup?.(r.scienceLine);
          busy = true;
        }
        if (room.pendingAction || Math.abs(room.targetX - room.kabirX) > 0.05) busy = true;
      }
    }

    const obj = checkObjective();

    // Cause Gauge data (Colour Strip)
    let causeGaugeData;
    if (mode === 'dive' && dive) {
      const sp = dive.spec;
      if (dive.lastDrop) {
        const ld = dive.lastDrop;
        causeGaugeData = {
          nm: ld.nm,
          colourWord: ld.colourWord || '',
          targetNm: sp.targetNm,
          dE: ld.dE,
          label: ld.label || (ld.nm ? (ld.nm + ' nm ' + (ld.colourWord || '') + ' (' + ld.dE.toFixed(2) + ' eV)') : '0 eV -- no photon'),
        };
      } else {
        causeGaugeData = {
          nm: null,
          colourWord: sp.colourWord,
          targetNm: sp.targetNm,
          label: 'Lock: ' + sp.sym + ' ' + sp.colourWord + ' (' + sp.targetNm + ' nm)',
        };
      }
    } else if (lastFlameRead) {
      causeGaugeData = { ...lastFlameRead };
    } else {
      const sel = room.selectedItem;
      const selEl = sel === 'loop_na' ? 'sodium' : sel === 'loop_k' ? 'potassium' : sel === 'loop_ca' ? 'calcium' : sel === 'copper_wire' ? 'copper' : null;
      if (selEl) {
        const sp = rules.shellSpec(selEl);
        causeGaugeData = {
          nm: null,
          targetNm: sp.targetNm,
          colourWord: sp.colourWord,
          label: 'Sample: ' + sp.sym + ' -> ' + sp.colourWord + ' (' + sp.targetNm + ' nm)',
        };
      } else {
        causeGaugeData = { nm: null, targetNm: null, label: 'COLOUR STRIP (380-740 nm)' };
      }
    }

    // Off-screen target indicators in Shell Dive
    const offscreenTargets = [];
    if (mode === 'dive' && dive && !dive.finished) {
      const sp = dive.spec;
      if (dive.currentRung === sp.targetRungIdx) {
        offscreenTargets.push({ x: (SP.LOCK_GATE.x0 + SP.LOCK_GATE.x1) * 0.5, y: SP.GROUND_Y - 0.6, label: 'Drop!' });
      } else if (dive.onGround && dive.currentRung === 0) {
        const pad = sp.targetRungIdx === 1 ? SP.PAD_GENTLE : SP.PAD_STRONG;
        offscreenTargets.push({ x: (pad.x0 + pad.x1) * 0.5, y: pad.y - 0.4, label: 'Heat' });
        const tr = sp.targetRungIdx === 1 ? SP.TREAD_S2 : SP.TREAD_S3;
        const ty = sp.targetRungIdx === 1 ? sp.y1 : sp.y2;
        offscreenTargets.push({ x: (tr.x0 + tr.x1) * 0.5, y: ty, label: 'Shell ' + (sp.targetRungIdx + 1) });
      }
      offscreenTargets.push({ x: (SP.LOCK_GATE.x0 + SP.LOCK_GATE.x1) * 0.5, y: SP.LOCK_GATE.y0 + 0.6, label: sp.sym + ' Lock' });
    }

    const poseName = mode === 'dive' && dive
      ? (!dive.onGround ? (dive.vy < 0 ? 'jump' : 'fall') : (Math.abs(dive.vx) > 0.2 ? 'run' : 'stand'))
      : (kabirAnim.timer > 0 ? kabirAnim.pose : (Math.abs(room.targetX - room.kabirX) > 0.05 ? (room.selectedItem ? 'carry' : 'run') : (room.selectedItem ? 'carry' : 'stand')));

    const kabirPoseInfo = mode === 'dive' && dive
      ? { x: dive.kabirX, y: dive.kabirY, pose: poseName, expr: 'determined', facing: dive.facing, prop: null }
      : { x: room.kabirX, y: room.kabirY, pose: poseName, expr: kabirAnim.timer > 0 ? kabirAnim.expr : 'neutral', facing: room.facing, prop: room.selectedItem };

    const cameraTarget = mode === 'dive' && dive
      ? {
          worldW: DIVE_W,
          worldH: DIVE_H,
          focusX: dive.kabirX,
          focusY: dive.kabirY - 0.65,
          facing: dive.facing,
          mode: 'dive',
          establishT: dive.establishT,
        }
      : {
          worldW: ROOM_W,
          worldH: ROOM_H,
          focusX: room.kabirX,
          focusY: ROOM_H * 0.52,
          facing: room.facing,
          mode: 'room',
          establishT: 99,
        };

    const hintState = {
      act: 2,
      mode,
      modalOpen: !!room.activeDialogue,
      idleSec,
      flags: { ...room.flags },
      counters: { ...counters },
      timers: { ...timers },
    };

    return {
      busy,
      mode,
      causeGaugeData,
      objectiveText: obj,
      kabirPoseInfo,
      cameraTarget,
      offscreenTargets,
      hintState,
    };
  }

  // -- 3-Layer Offscreen Parallax Caches (Dark & Light) -----------------------

  function getRoomParallax(c, W, H) {
    const bp = kit.backdropPalette(c);
    const themeKey = bp.lt ? 'light' : 'dark';
    return kit.makeParallaxCache('mc-a2-room', W, H, themeKey, ({ far, mid, near, tileW }) => {
      // Far: low-lit monsoon dusk sky + coconut palms + rain streaks
      const g = far.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, bp.lt ? mix(bp.sky0, bp.wallDark, 0.25) : darken(bp.sky0, 0.22));
      g.addColorStop(1, bp.lt ? mix(bp.sky1, bp.wallDark, 0.2) : darken(bp.sky1, 0.18));
      far.fillStyle = g;
      far.fillRect(0, 0, tileW, H);
      far.fillStyle = alpha(bp.far, 0.65);
      for (let i = 0; i < 5; i++) {
        const px = 90 + i * (tileW / 5);
        far.fillRect(px - 5, H * 0.36, 10, H * 0.42);
        for (let a = -2; a <= 2; a++) {
          far.beginPath();
          far.ellipse(px + a * 24, H * 0.36 + Math.abs(a) * 6, 28, 7, a * 0.26, 0, TAU);
          far.fill();
        }
      }
      far.strokeStyle = alpha(c.glass, bp.lt ? 0.22 : 0.14);
      far.lineWidth = 1.2;
      for (let i = 0; i < 42; i++) {
        const rx = (i * 59) % tileW;
        const ry = (i * 41) % H;
        far.beginPath();
        far.moveTo(rx, ry);
        far.lineTo(rx - 7, ry + 24);
        far.stroke();
      }

      // Mid: tiled backsplash + veranda roof eave + hanging spice tins & brass ladles
      mid.fillStyle = alpha(bp.mid, 0.55);
      mid.fillRect(0, 0, tileW, H * 0.14);
      mid.strokeStyle = alpha(bp.wallDark, 0.42);
      mid.lineWidth = 1;
      for (let x = 0; x < tileW; x += 48) {
        mid.beginPath();
        mid.moveTo(x, H * 0.18);
        mid.lineTo(x, H * 0.72);
        mid.stroke();
      }
      for (let i = 0; i < 6; i++) {
        const lx = 72 + i * (tileW / 6);
        mid.strokeStyle = alpha(bp.mid, 0.55);
        mid.lineWidth = 2.5;
        mid.beginPath();
        mid.moveTo(lx, H * 0.14);
        mid.lineTo(lx, H * 0.28);
        mid.stroke();
        mid.beginPath();
        mid.arc(lx, H * 0.30, 7, 0, TAU);
        mid.fillStyle = alpha(bp.mid, 0.48);
        mid.fill();
      }

      // Near: muted window mullion shadow & soft stove warmth haze
      near.fillStyle = alpha(bp.near, 0.08);
      for (let i = 0; i < 4; i++) {
        near.fillRect(120 + i * (tileW / 4), 0, 10, H);
      }
      const warm = near.createRadialGradient(tileW * 0.5, H * 0.72, 12, tileW * 0.5, H * 0.72, H * 0.34);
      warm.addColorStop(0, alpha(c.accent, bp.lt ? 0.08 : 0.12));
      warm.addColorStop(1, alpha(c.accent, 0));
      near.fillStyle = warm;
      near.fillRect(0, 0, tileW, H);
    });
  }

  function getDiveParallax(c, W, H) {
    const bp = kit.backdropPalette(c);
    const themeKey = bp.lt ? 'light' : 'dark';
    return kit.makeParallaxCache('mc-a2-dive', W, H, themeKey, ({ far, mid, near, tileW }) => {
      // Far: deep quantum night-blue / muted slate-violet + faint concentric orbital arcs
      const g = far.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, bp.space0);
      g.addColorStop(1, bp.space1);
      far.fillStyle = g;
      far.fillRect(0, 0, tileW, H);
      far.strokeStyle = alpha(c.s5, bp.lt ? 0.16 : 0.18);
      far.lineWidth = 2;
      for (let i = 1; i <= 5; i++) {
        far.beginPath();
        far.arc(tileW * 0.25, H * 0.96, i * H * 0.19, -Math.PI, 0);
        far.stroke();
      }

      // Mid: distant spectral ruler ticks + soft blue stove glow at bottom
      mid.strokeStyle = alpha(c.stroke, bp.lt ? 0.24 : 0.16);
      mid.lineWidth = 1.5;
      for (let i = 0; i < 18; i++) {
        const tx = 28 + i * (tileW / 18);
        mid.beginPath();
        mid.moveTo(tx, H * 0.08);
        mid.lineTo(tx, H * (i % 3 === 0 ? 0.18 : 0.13));
        mid.stroke();
      }
      const bgGlow = mid.createLinearGradient(0, H * 0.78, 0, H);
      bgGlow.addColorStop(0, alpha(c.accent, 0));
      bgGlow.addColorStop(1, alpha(c.accent, bp.lt ? 0.16 : 0.22));
      mid.fillStyle = bgGlow;
      mid.fillRect(0, H * 0.78, tileW, H * 0.22);

      // Near: tiny low-opacity drifting photon sparkles
      near.fillStyle = alpha(c.labelMuted, bp.lt ? 0.22 : 0.18);
      for (let i = 0; i < 28; i++) {
        const px = (i * 71 + 19) % tileW;
        const py = (i * 47 + 23) % H;
        near.beginPath();
        near.arc(px, py, 1.5 + (i % 2), 0, TAU);
        near.fill();
      }
    });
  }

  // -- Draw Flame Room --------------------------------------------------------

  function drawRoom(ctx, c, layout, cam, t) {
    const bp = kit.backdropPalette(c);
    const cache = getRoomParallax(c, layout.W, layout.H);
    kit.drawParallax(ctx, cache, cam.camX, { W: layout.W, pxPerUnit: cam.S });

    const X = cam.X;
    const Y = cam.Y;
    const S = cam.S;
    const f = room.flags;
    const lt = bp.lt;

    ctx.save();
    // Low-lit kitchen interior wall
    ctx.fillStyle = alpha(lt ? bp.wall : darken(bp.wall, 0.24), 0.80);
    ctx.fillRect(X(0), Y(0), ROOM_W * S, FLOOR_Y * S);

    // Subtle tile backsplash strip behind stove & samples
    ctx.strokeStyle = alpha(bp.wallDark, 0.45);
    ctx.lineWidth = 1;
    for (let gx = 3.0; gx <= 11.0; gx += 0.8) {
      ctx.beginPath();
      ctx.moveTo(X(gx), Y(2.2));
      ctx.lineTo(X(gx), Y(3.86));
      ctx.stroke();
    }

    // Kitchen floor
    ctx.fillStyle = lt ? bp.floor : darken(bp.floor, 0.18);
    ctx.fillRect(X(0), Y(FLOOR_Y), ROOM_W * S, (ROOM_H - FLOOR_Y + 2) * S);
    ctx.strokeStyle = darken(bp.floor, 0.3);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(X(0), Y(FLOOR_Y));
    ctx.lineTo(X(ROOM_W), Y(FLOOR_Y));
    ctx.stroke();

    // Kitchen counter (x 1.8..10.9, y 3.92..4.65)
    rr(ctx, X(1.8), Y(3.92), 9.1 * S, 0.73 * S, 6);
    ctx.fillStyle = mix(c.bgSurface, c.wood, 0.42);
    ctx.fill();
    ctx.strokeStyle = darken(c.wood, 0.25);
    ctx.lineWidth = 2;
    ctx.stroke();
    rr(ctx, X(1.74), Y(3.86), 9.22 * S, 0.14 * S, 4);
    ctx.fillStyle = c.wood;
    ctx.fill();

    // Wall periodic table frame (x 0.76, y 1.06, w 2.1, h 1.18) - clear of all signs & bubbles!
    const stamped = getStamped ? getStamped() : new Set();
    kit.drawTableFrame(
      ctx,
      c,
      { x: X(0.76), y: Y(1.06), w: 2.1 * S, h: 1.18 * S },
      stamped,
      2,
      t
    );

    // Vinegar cup (2.0, 3.38, 0.9, 0.72)
    kit.drawGlassVessel(ctx, c, X(2.45), Y(3.86), 0.64 * S, 0.42 * S, { fill: c.glass, level: 0.65 });
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fitLabel(ctx, c, 800, 9.5, ['VINEGAR', 'VIN.'], 0.62 * S), X(2.45), Y(3.72));

    // Nichrome wire loop on counter (3.15, 3.46, 0.82, 0.62)
    if (!f.loopTaken) {
      ctx.strokeStyle = c.wood;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(X(3.22), Y(3.82));
      ctx.lineTo(X(3.62), Y(3.72));
      ctx.stroke();
      ctx.strokeStyle = c.stroke;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(X(3.62), Y(3.72));
      ctx.lineTo(X(3.84), Y(3.62));
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(X(3.88), Y(3.60), 0.08 * S, 0, TAU);
      ctx.stroke();
      // Tiny salt dust hint on uncleaned loop
      ctx.beginPath();
      ctx.arc(X(3.88), Y(3.60), 0.045 * S, 0, TAU);
      ctx.fillStyle = kit.flameCol(c, 'dirty');
      ctx.fill();
    }

    // Blue glass bangle hanging on wall nail (4.15, 2.42, 0.82, 0.72)
    ctx.beginPath();
    ctx.arc(X(4.55), Y(2.56), 3.5, 0, TAU);
    ctx.fillStyle = c.stroke;
    ctx.fill();
    if (!f.glassTaken) {
      ctx.beginPath();
      ctx.arc(X(4.55), Y(2.82), 0.24 * S, 0, TAU);
      ctx.fillStyle = alpha(c.s1, 0.36);
      ctx.fill();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(X(4.55), Y(2.82), 0.14 * S, 0, TAU);
      ctx.strokeStyle = alpha(c.glass, 0.6);
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Gas stove base + bright blue flame ring (5.25, 3.05, 1.6, 1.0)
    rr(ctx, X(5.32), Y(3.62), 1.46 * S, 0.26 * S, 6);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.45);
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ellipse(ctx, X(6.05), Y(3.62), 0.46 * S, 0.1 * S);
    ctx.fillStyle = darken(c.stroke, 0.3);
    ctx.fill();

    // Key light glow from blue stove ring
    const flGlow = ctx.createRadialGradient(X(6.05), Y(3.38), 6, X(6.05), Y(3.38), 1.5 * S);
    const activeFlameCol = flameFx.t > 0 && flameFx.colKey ? kit.flameCol(c, flameFx.colKey) : c.accent;
    flGlow.addColorStop(0, alpha(activeFlameCol, lt ? 0.26 : 0.38));
    flGlow.addColorStop(1, alpha(activeFlameCol, 0));
    ctx.fillStyle = flGlow;
    ctx.beginPath();
    ctx.arc(X(6.05), Y(3.38), 1.5 * S, 0, TAU);
    ctx.fill();

    // Blue gas flame tongues
    const flick = 1 + 0.08 * Math.sin(t * 19) + 0.04 * Math.sin(t * 31);
    for (let i = -3; i <= 3; i++) {
      const fx = X(6.05 + i * 0.11);
      const fy = Y(3.58);
      const fh = (0.34 - Math.abs(i) * 0.025) * S * flick;
      ctx.beginPath();
      ctx.moveTo(fx - 5, fy);
      ctx.quadraticCurveTo(fx, fy - fh * 1.2, fx + 5, fy);
      ctx.closePath();
      ctx.fillStyle = alpha(c.s1, 0.78);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(fx - 2.5, fy);
      ctx.quadraticCurveTo(fx, fy - fh * 0.75, fx + 2.5, fy);
      ctx.closePath();
      ctx.fillStyle = c.accent;
      ctx.fill();
    }

    // Active test flame plume (sample colour, dirty yellow flash, or 0.8s vinegar burn-off)
    if (flameFx.t > 0 && flameFx.colKey) {
      const frac = clamp(flameFx.t / Math.max(0.1, flameFx.dur), 0, 1);
      const plumeCol = kit.flameCol(c, flameFx.colKey);
      const ph = (0.62 + 0.25 * frac) * S * flick;
      ctx.beginPath();
      ctx.moveTo(X(5.78), Y(3.52));
      ctx.quadraticCurveTo(X(6.05), Y(3.52) - ph * 1.25, X(6.32), Y(3.52));
      ctx.closePath();
      ctx.fillStyle = alpha(plumeCol, 0.38 + 0.52 * frac);
      ctx.fill();
      sparkle(ctx, X(6.05), Y(3.52) - ph * 0.65, 14 * frac, lighten(plumeCol, 0.3));
    }

    // Mounted cobalt-blue glass viewer on stove (when clipped)
    if (f.glassMounted) {
      const gx = f.cobaltOn ? X(5.58) : X(4.96);
      const gy = f.cobaltOn ? Y(2.96) : Y(2.68);
      const gw = f.cobaltOn ? 0.94 * S : 0.48 * S;
      const gh = f.cobaltOn ? 0.56 * S : 0.42 * S;
      rr(ctx, gx, gy, gw, gh, 10);
      ctx.fillStyle = alpha(c.s1, f.cobaltOn ? 0.36 : 0.2);
      ctx.fill();
      ctx.strokeStyle = f.cobaltOn ? c.accent : c.stroke;
      ctx.lineWidth = f.cobaltOn ? 2.6 : 1.6;
      ctx.stroke();
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fitLabel(ctx, c, 800, 9.5, f.cobaltOn ? ['BLUE GLASS ON', 'BLUE ON', 'ON'] : ['GLASS'], gw - 4), gx + gw / 2, gy + gh / 2);
    }

    // Four samples along right counter: Na, K, Ca, Cu
    const jars = [
      { x: 7.41, sym: 'Na', sub: 'Salt', el: 'sodium', done: f.naStamped },
      { x: 8.21, sym: 'K', sub: 'Lo-Na', el: 'potassium', done: f.kStamped },
      { x: 9.01, sym: 'Ca', sub: 'Chalk', el: 'calcium', done: f.caStamped },
    ];
    for (const j of jars) {
      const jx = X(j.x);
      const jy = Y(3.86);
      const col = kit.flameCol(c, j.el);
      rr(ctx, jx - 0.26 * S, jy - 0.48 * S, 0.52 * S, 0.48 * S, 6);
      ctx.fillStyle = c.raised;
      ctx.fill();
      ctx.strokeStyle = j.done ? c.good : c.stroke;
      ctx.lineWidth = j.done ? 2.4 : 1.6;
      ctx.stroke();
      // Lid
      rr(ctx, jx - 0.2 * S, jy - 0.56 * S, 0.4 * S, 0.1 * S, 3);
      ctx.fillStyle = j.done ? c.good : col;
      ctx.fill();
      // Label
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, minFont(10.5), true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // One line when two do not fit in the jar at the text floor.
      const twoLines = 0.18 * S >= minFont(8.5) + 1;
      ctx.fillText(j.sym, jx, twoLines ? jy - 0.3 * S : jy - 0.24 * S);
      if (twoLines) {
        ctx.fillStyle = c.labelMuted;
        ctx.fillText(fitLabel(ctx, c, 700, 8.5, [j.done ? 'OK' : j.sub], 0.5 * S), jx, jy - 0.12 * S);
      }
    }

    // Bare copper wire coil on counter (9.45, 3.38, 0.78, 0.68)
    if (!f.copperTaken) {
      const cx = X(9.84), cy = Y(3.72);
      ctx.strokeStyle = c.s8;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(cx - 0.12 * S + i * 0.11 * S, cy, 0.11 * S, 0, TAU);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx + 0.14 * S, cy - 0.04 * S);
      ctx.lineTo(cx + 0.34 * S, cy - 0.18 * S);
      ctx.stroke();
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.fillText(fitLabel(ctx, c, 800, 9.5, ['Cu wire', 'Cu'], 0.78 * S), cx, Y(3.52));
    } else if (f.cuStamped) {
      ctx.fillStyle = c.good;
      ctx.font = font(c, 800, minFont(10), true);
      ctx.textAlign = 'center';
      ctx.fillText('Cu OK', X(9.84), Y(3.72));
    }

    // Four chewed colour-stripe scraps pinned on tile (10.1, 2.2, 1.0, 1.0)
    const scrapList = [
      { el: 'sodium', sym: 'Na', done: f.naStamped },
      { el: 'potassium', sym: 'K', done: f.kStamped },
      { el: 'calcium', sym: 'Ca', done: f.caStamped },
      { el: 'copper', sym: 'Cu', done: f.cuStamped },
    ];
    rr(ctx, X(10.12), Y(2.22), 0.96 * S, 0.98 * S, 8);
    ctx.fillStyle = alpha(c.bgSurface, 0.86);
    ctx.fill();
    ctx.strokeStyle = c.wood;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    scrapList.forEach((sc, idx) => {
      const sy = Y(2.36 + idx * 0.22);
      const sx = X(10.22);
      const sw = 0.76 * S;
      const sh = 0.16 * S;
      rr(ctx, sx, sy, sw, sh, 3);
      ctx.fillStyle = kit.flameCol(c, sc.el);
      ctx.fill();
      if (sc.done) {
        ctx.strokeStyle = c.good;
        ctx.lineWidth = 2;
        ctx.stroke();
        kit.drawGlyph(ctx, c, 'tick', sx + sw - 7, sy + sh / 2, 4.5, c.bgDeep);
      }
      ctx.fillStyle = c.bgDeep;
      ctx.font = font(c, 900, minFont(9), true);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(sc.done ? sc.sym : '?', sx + 5, sy + sh / 2 + 0.5);
    });

    // 4 Room Signs (Act 2 only, staggered clear of wall table frame)
    const signRects = [];
    for (const s of SIGNS_ROOM) {
      const sr = kit.drawSignPost(ctx, c, X(s.x), Y(s.y), s.text, {
        avoid: signRects,
        size: layout.shape === 'short' ? 10 : 11,
        maxW: layout.shape === 'short' ? Math.min(116, s.maxW) : s.maxW,
      });
      if (sr) signRects.push(sr);
    }

    // Ajji standing watch beside the stove
    const aImg = ajjiImg(stampedCount() >= 2 ? 'lens' : 'watch');
    if (aImg) {
      const ah = 1.32 * S;
      const aw = ah * (aImg.naturalWidth / Math.max(1, aImg.naturalHeight));
      ctx.drawImage(aImg, X(6.62) - aw * 0.5, Y(FLOOR_Y) - ah + 4, aw, ah);
    }

    // Kabir full-body puppet
    const moving = Math.abs(room.targetX - room.kabirX) > 0.05;
    const poseName = kabirAnim.timer > 0
      ? kabirAnim.pose
      : moving
        ? (room.selectedItem ? 'carry' : 'run')
        : (room.selectedItem ? 'carry' : 'stand');
    const pose = kabirPose(poseName, moving ? kabirAnim.walkPhase : t);
    const kx = X(room.kabirX);
    const ky = Y(room.kabirY);
    drawKabirBody(ctx, c, kx, ky, 1.0 * S, pose, {
      face: room.facing,
      expr: kabirAnim.timer > 0 ? kabirAnim.expr : 'neutral',
      t,
      blink: true,
    });
    kit.setBubbleAvoid([{ x: kx - 0.45 * S, y: ky - 1.15 * S, w: 0.9 * S, h: 1.2 * S }]);

    // Small prop icon in Kabir's hand when holding a selected item
    if (room.selectedItem) {
      const hand = kabirHand(pose, 1.0 * S, { face: room.facing });
      drawItemIcon(ctx, c, kit, room.selectedItem, kx + hand.x, ky + hand.y, 24);
    }

    // Hotspot rings & 1-line science label (table_frame label placed clear of frame)
    const vis = room.visibleHotspots();
    const near = room.nearestHotspot(1.2);
    const selDef = room.selectedItem ? ITEMS_DEF[room.selectedItem] : null;
    const activeId = hoverId || near?.id || null;
    const customTableLabel = activeId === 'table_frame' ? vis.find((h) => h.id === 'table_frame') : null;
    const hintHotspots = customTableLabel
      ? vis.map((h) => (h.id === 'table_frame' ? { ...h, label: '' } : h))
      : vis;
    drawHotspotHints(ctx, c, hintHotspots, (wx, wy) => ({ x: X(wx), y: Y(wy) }), hoverId, room.selectedItem, {
      t,
      nearId: hoverId ? null : near?.id,
      selectedLabel: selDef?.short || selDef?.label,
      W: layout.W,
      yMin: layout.hudRect.h + 6,
      size: kit.minFont(13),
      H: layout.H,
      avoid: signRects,
    });

    if (customTableLabel && customTableLabel.label) {
      const txt = customTableLabel.label;
      const sz = layout.shape === 'short' ? 11 : 12.5;
      ctx.save();
      ctx.font = font(c, 800, minFont(sz), true);
      const lines = kit.wrapText(ctx, txt, 248);
      const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
      const lh = sz + 4;
      const lbw = tw + 20;
      const lbh = lines.length * lh + 10;
      const frameX = X(customTableLabel.x);
      const frameW = customTableLabel.w * S;
      const lbx = clamp(frameX + frameW / 2 - lbw / 2, 10, layout.W - lbw - 10);
      const lby = Y(customTableLabel.y + customTableLabel.h) + 12;
      rr(ctx, lbx, lby + 3, lbw, lbh, 10);
      ctx.fillStyle = alpha(darken(c.bgSurface, 0.4), 0.7);
      ctx.fill();
      rr(ctx, lbx, lby, lbw, lbh, 10);
      ctx.fillStyle = alpha(c.bgSurface, 0.88);
      ctx.fill();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      lines.forEach((line, i) => ctx.fillText(line, lbx + lbw / 2, lby + 5 + lh / 2 + i * lh));
      ctx.restore();
    }

    // Active room dialogue bubble (translucent glass, clear of gauges)
    const dlg = room.currentDialogue();
    if (dlg) {
      const dw = Math.min(layout.W - 28, layout.shape === 'port' ? 360 : 520);
      const dh = 76;
      const dx = (layout.W - dw) / 2;
      const tRect = layout.trayRectRoom || layout.trayRect;
      const dy = tRect.y - dh - 12;
      kit.drawGlassBubble(ctx, c, { x: dx, y: dy, w: dw, h: dh }, dlg.text, {
        speaker: dlg.speaker + ' (tap or Space)',
        speakerCol: dlg.speaker === 'Ajji' ? c.good : c.s8,
        alpha: 0.86,
        rim: c.accent,
        size: 13.5,
      });
    }

    // Room Inventory Tray (frosted glass)
    const tRect = layout.trayRectRoom || layout.trayRect;
    trayBoxes = drawInventoryTray(ctx, c, tRect, room.inventory, room.selectedItem, {
      defs: ITEMS_DEF,
      showKeys: layout.shape === 'land',
      drawIcon: (ct, col, id, ix, iy, is) => drawItemIcon(ct, col, kit, id, ix, iy, is),
      emptyText: 'Pocket: tap wire loop, blue glass, or bare copper wire',
      textPx: minFont(13),
      keyPx: minFont(10),
    });

    parts.draw(ctx);
    pops.draw(ctx, c);
    ctx.restore();
  }

  // -- Draw Shell Dive (Staggered Horizontal Shell Treads) --------------------

  function drawDive(ctx, c, layout, cam, t) {
    const d = dive;
    if (!d) return;
    const cache = getDiveParallax(c, layout.W, layout.H);
    kit.drawParallax(ctx, cache, cam.camX, { W: layout.W, pxPerUnit: cam.S });

    const X = cam.X;
    const Y = cam.Y;
    const S = cam.S;
    const sp = d.spec;
    const targetCol = kit.flameCol(c, d.elKey);
    const diveAvoid = [];

    ctx.save();

    // Vertical energy scale (eV) along left edge
    ctx.strokeStyle = alpha(c.stroke, 0.55);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(X(0.72), Y(1.2));
    ctx.lineTo(X(0.72), Y(SP.GROUND_Y));
    ctx.stroke();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, minFont(11), true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sp.sym + ' eV', X(0.72), Y(1.0));

    // Ground shell (n = 1, 0 eV)
    rr(ctx, X(0.8), Y(SP.GROUND_Y), 8.4 * S, 0.42 * S, 10);
    ctx.fillStyle = alpha(c.bgSurface, 0.86);
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, minFont(11), true);
    ctx.textAlign = 'left';
    ctx.fillText('Ground shell (0 eV)', X(0.95), Y(SP.GROUND_Y + 0.42) + 14);

    // Two discrete Heat Pads on ground shell
    const pads = [
      { rect: SP.PAD_GENTLE, label: 'Heat -> Shell 2', col: c.accent },
      { rect: SP.PAD_STRONG, label: 'Strong -> Shell 3', col: c.flame },
    ];
    for (const p of pads) {
      const px = X(p.rect.x0);
      const py = Y(p.rect.y);
      const pw = (p.rect.x1 - p.rect.x0) * S;
      const ph = 0.16 * S;
      const pulse = 0.65 + 0.35 * Math.sin(t * 5);
      rr(ctx, px, py, pw, ph, 6);
      ctx.fillStyle = alpha(p.col, 0.35 + 0.3 * pulse);
      ctx.fill();
      ctx.strokeStyle = p.col;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Rising heat chevron
      kit.drawGlyph(ctx, c, 'up', px + pw / 2, py - 10, 6, p.col);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.fillText(fitLabel(ctx, c, 800, 10.5, [p.label, p.label.split(' -> ')[1]], pw + 0.3 * S), px + pw / 2, py + ph + 13);
    }

    // Staggered horizontal shell treads (Shell 2 left-centre, Shell 3 right-centre -> ZERO clipping!)
    const shells = [
      { idx: 1, label: 'Shell 2', eV: sp.rungs[1], x0: SP.TREAD_S2.x0, x1: SP.TREAD_S2.x1, y: sp.y1, h: SP.TREAD_S2.h },
      { idx: 2, label: 'Shell 3', eV: sp.rungs[2], x0: SP.TREAD_S3.x0, x1: SP.TREAD_S3.x1, y: sp.y2, h: SP.TREAD_S3.h },
    ];
    for (const sh of shells) {
      const isTarget = sh.idx === sp.targetRungIdx;
      const dropPreview = rules.evalShellDrop(d.elKey, sh.idx, 0);
      const shCol = isTarget
        ? targetCol
        : dropPreview.inStrip
          ? spectrumCol(c, uOf(dropPreview.nm))
          : c.stroke;
      const sx = X(sh.x0);
      const sy = Y(sh.y);
      const sw = (sh.x1 - sh.x0) * S;
      const shH = sh.h * S;

      // Soft energy reference dashed line back to eV axis
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = alpha(shCol, 0.35);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(X(0.72), sy);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Shell tread glow + platform body
      rr(ctx, sx, sy, sw, shH, 8);
      ctx.fillStyle = alpha(shCol, d.currentRung === sh.idx ? 0.55 : 0.28);
      ctx.fill();
      ctx.strokeStyle = shCol;
      ctx.lineWidth = d.currentRung === sh.idx ? 3 : 2.2;
      ctx.stroke();

      // Label above/on tread (kept concise so Copper's 0.37 KH step never collides)
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fitLabel(ctx, c, 800, 11, [sh.label + ' (' + sh.eV.toFixed(2) + ' eV)', sh.label, sh.label.replace(/^Shell /, 'S')], sw - 6), sx + sw / 2, sy + shH / 2 + 0.5);
      diveAvoid.push({ x: sx + sw / 2 - 70, y: sy - 34, w: 140, h: shH + 40 });

      if (d.currentRung === sh.idx) {
        kit.drawSignPost(ctx, c, sx + sw / 2, sy - 10, 'Step off or Down to drop!', {
          size: 10.5,
          col: shCol,
        });
      }
    }

    // Explicit Half-Ledge Temptation Marker (x 4.6, y 5.8)
    const hx = X(SP.HALF_LEDGE.x);
    const hy = Y(SP.HALF_LEDGE.y);
    const hw = 1.25 * S;
    const hh = 0.42 * S;
    ctx.save();
    rr(ctx, hx - hw / 2, hy - hh / 2, hw, hh, 8);
    ctx.fillStyle = alpha(c.bgSurface, 0.65);
    ctx.fill();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = c.warning;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fitLabel(ctx, c, 800, 11, ['Half-ledge?', 'Half?'], hw - 6), hx, hy);
    ctx.restore();

    // Colour Lock Gate (right side of ground shell: x 8.0..9.2, y 5.6..7.2)
    const gx = X(SP.LOCK_GATE.x0);
    const gy = Y(SP.LOCK_GATE.y0);
    const gw = (SP.LOCK_GATE.x1 - SP.LOCK_GATE.x0) * S;
    const gh = (SP.LOCK_GATE.y1 - SP.LOCK_GATE.y0) * S;
    rr(ctx, gx, gy, gw, gh, 12);
    ctx.fillStyle = alpha(d.lockOpen ? c.good : targetCol, d.lockOpen ? 0.42 : 0.22);
    ctx.fill();
    ctx.strokeStyle = d.lockOpen ? c.good : targetCol;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Lock crystal jewel
    ctx.beginPath();
    ctx.arc(gx + gw / 2, gy + gh * 0.42, 0.22 * S, 0, TAU);
    ctx.fillStyle = d.lockOpen ? c.good : targetCol;
    ctx.fill();
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (d.lockOpen) {
      kit.drawGlyph(ctx, c, 'tick', gx + gw / 2, gy + gh * 0.42, 0.14 * S, c.bgDeep);
    }

    // Clamp lock label cleanly inside viewport
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lockLabelX = clamp(gx + gw / 2, 48, layout.W - 48);
    const lockTxt = d.lockOpen ? [sp.sym + ' OPEN!', 'OPEN'] : ['Lock: ' + sp.colourWord, sp.colourWord];
    ctx.fillText(fitLabel(ctx, c, 800, 10.5, lockTxt, gw - 6), lockLabelX, gy + gh * 0.78);
    ctx.fillStyle = c.labelMuted;
    if (gh * 0.13 >= minFont(10) - 3) {
      ctx.fillText(fitLabel(ctx, c, 700, 10, [sp.targetNm + ' nm'], gw - 6), lockLabelX, gy + gh * 0.91);
    }

    // Flying photon packet (wavy packet from ShellLadderKit.drawPhoton)
    if (d.photon) {
      const ph = d.photon;
      const pFrac = clamp(ph.t / Math.max(0.05, ph.dur), 0, 1);
      const pCol = ph.drop.matchesTarget
        ? targetCol
        : ph.drop.inStrip
          ? spectrumCol(c, uOf(ph.drop.nm))
          : c.glass;
      drawPhoton(ctx, c, X(ph.x0), Y(ph.y0), X(ph.x1), Y(ph.y1), pCol, pFrac, t);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, minFont(11), true);
      ctx.textAlign = 'center';
      const lx = X(ph.x0 + (ph.x1 - ph.x0) * pFrac);
      const ly = Y(ph.y0 + (ph.y1 - ph.y0) * pFrac) - 16;
      ctx.fillText(ph.drop.nm + ' nm', lx, ly);
    }

    // Kabir puppet
    const kx = X(d.kabirX);
    const ky = Y(d.kabirY);
    const pName = !d.onGround ? (d.vy < 0 ? 'jump' : 'fall') : (Math.abs(d.vx) > 0.2 ? 'run' : 'stand');
    const pose = kabirPose(pName, d.onGround && Math.abs(d.vx) > 0.2 ? d.walkPhase : t);
    drawKabirBody(ctx, c, kx, ky, 1.0 * S, pose, {
      face: d.facing,
      expr: d.lockOpen ? 'delighted' : d.halfAnimT > 0 ? 'worried' : 'determined',
      t,
      blink: true,
    });
    // The Ajji hint bubble keeps clear of Kabir and the shell labels.
    diveAvoid.push({ x: kx - 0.45 * S, y: ky - 1.15 * S, w: 0.9 * S, h: 1.2 * S });
    kit.setBubbleAvoid(diveAvoid);

    if (d.sparkT > 0) {
      sparkle(ctx, kx, ky - 0.5 * S, 18 * (d.sparkT / 0.4), targetCol);
    }

    parts.draw(ctx);
    pops.draw(ctx, c);
    ctx.restore();
  }

  function draw(ctx, c, layout, cam, t) {
    trayBoxes = [];
    if (mode === 'dive') drawDive(ctx, c, layout, cam, t);
    else drawRoom(ctx, c, layout, cam, t);
  }

  // -- Pointer & Key Handlers -------------------------------------------------

  function pointerDown(wx, wy, sx, sy) {
    idleSec = 0;
    if (mode === 'dive' && dive) {
      // Tap explicit Half-ledge marker
      const halfRect = { x: SP.HALF_LEDGE.x - 0.72, y: SP.HALF_LEDGE.y - 0.35, w: 1.44, h: 0.70 };
      if (inRect(wx, wy, halfRect, 0.2)) {
        if (Math.hypot(dive.kabirX - SP.HALF_LEDGE.x, (dive.kabirY - 0.5) - SP.HALF_LEDGE.y) <= 1.8) {
          triggerHalfLedge(dive);
        } else {
          dive.walkTarget = { x: SP.HALF_LEDGE.x, action: 'half' };
        }
        return true;
      }

      // While on an upper shell, tapping below drops back to ground
      if (dive.currentRung > 0 && wy > dive.kabirY + 0.4) {
        dive.walkTarget = { x: dive.kabirX, action: 'drop' };
        return true;
      }

      // Tap Gentle Heat pad or Shell 2 -> walk to Gentle Heat pad & launch
      const pad1Rect = { x: SP.PAD_GENTLE.x0, y: SP.PAD_GENTLE.y - 0.6, w: SP.PAD_GENTLE.x1 - SP.PAD_GENTLE.x0, h: 0.9 };
      const sh2Rect = { x: SP.TREAD_S2.x0, y: dive.spec.y1 - 0.5, w: SP.TREAD_S2.x1 - SP.TREAD_S2.x0, h: 0.9 };
      if (inRect(wx, wy, pad1Rect, 0.2) || inRect(wx, wy, sh2Rect, 0.2)) {
        dive.walkTarget = { x: (SP.PAD_GENTLE.x0 + SP.PAD_GENTLE.x1) * 0.5, action: 'pad1' };
        return true;
      }

      // Tap Strong Heat pad or Shell 3 -> walk to Strong Heat pad & launch
      const pad2Rect = { x: SP.PAD_STRONG.x0, y: SP.PAD_STRONG.y - 0.6, w: SP.PAD_STRONG.x1 - SP.PAD_STRONG.x0, h: 0.9 };
      const sh3Rect = { x: SP.TREAD_S3.x0, y: dive.spec.y2 - 0.5, w: SP.TREAD_S3.x1 - SP.TREAD_S3.x0, h: 0.9 };
      if (inRect(wx, wy, pad2Rect, 0.2) || inRect(wx, wy, sh3Rect, 0.2)) {
        dive.walkTarget = { x: (SP.PAD_STRONG.x0 + SP.PAD_STRONG.x1) * 0.5, action: 'pad2' };
        return true;
      }

      // Otherwise walk toward tapped x
      dive.walkTarget = { x: clamp(wx, DIVE_WALL_L + 0.4, DIVE_WALL_R - 0.4), action: null };
      return true;
    }

    // Room mode: advance dialogue first
    if (room.activeDialogue) {
      room.advanceDialogue();
      return true;
    }

    // Inventory tray hit-test
    const hitItem = hitTray(trayBoxes, sx, sy);
    if (hitItem) {
      const res = room.selectItem(hitItem);
      if (res.combined && res.scienceLine) onPopup?.(res.scienceLine);
      return true;
    }

    // World tap (walk or walk+interact with hotspot)
    const tap = room.tapWorld(wx, wy);
    return tap.kind !== 'none';
  }

  function pointerMove(wx, wy) {
    if (mode !== 'room') {
      hoverId = null;
      return false;
    }
    const hs = room.hitHotspot(wx, wy);
    const nextId = hs ? hs.id : null;
    if (nextId !== hoverId) {
      hoverId = nextId;
      return true;
    }
    return false;
  }

  function pointerUp() {
    return false;
  }

  function onKey(code) {
    idleSec = 0;
    if (mode === 'room') {
      if (room.activeDialogue && (code === ' ' || code === 'Space' || code === 'Enter' || code === 'e' || code === 'E')) {
        room.advanceDialogue();
        return true;
      }
      if (code >= '1' && code <= '6') {
        const idx = Number(code) - 1;
        const itemId = room.inventory[idx];
        if (itemId) {
          room.selectItem(itemId);
          return true;
        }
      }
    }
    return false;
  }

  // -- Autopilot (drives real inputs, zero state teleporting) -----------------

  function stepAutopilot(routeName, dt) {
    const empty = { left: false, right: false, up: false, down: false, jump: false, jumpPressed: false, actPressed: false, pointerDown: false };
    const steps = rules.AUTOPILOT_SPECS[2]?.[routeName];
    if (!steps) return empty;
    if (autoState.route !== routeName) {
      autoState = { route: routeName, stepIdx: 0, subT: 0, holdT: 0 };
    }

    // Advance room dialogue cleanly
    if (mode === 'room' && room.activeDialogue) {
      autoState.subT += dt;
      if (autoState.subT > 0.12) {
        autoState.subT = 0;
        room.advanceDialogue();
      }
      return empty;
    }

    // Shell Dive real platformer steering
    if (mode === 'dive' && dive) {
      if (dive.finished || dive.photon) return empty;
      const sp = dive.spec;
      if (dive.onGround && dive.currentRung === sp.targetRungIdx) {
        return { ...empty, down: true };
      }
      if (dive.onGround && dive.currentRung > 0) {
        return { ...empty, down: true };
      }
      if (dive.onGround && dive.currentRung === 0) {
        const pad = sp.targetRungIdx === 1 ? SP.PAD_GENTLE : SP.PAD_STRONG;
        const tx = (pad.x0 + pad.x1) * 0.5;
        const dx = tx - dive.kabirX;
        if (Math.abs(dx) <= 0.2) {
          return { ...empty, jump: true, jumpPressed: true };
        }
        return { ...empty, left: dx < 0, right: dx > 0 };
      }
      return empty;
    }

    // Room steps from AUTOPILOT_SPECS[2][routeName]
    const f = room.flags;
    while (autoState.stepIdx < steps.length) {
      const st = steps[autoState.stepIdx];
      const done =
        (st === 'pickup_loop' && f.loopTaken) ||
        (st === 'dirty_test_sodium' && counters.dirtyLoopFails >= 1) ||
        (st === 'clean_loop' && f.loopClean && room.hasItem('loop_clean')) ||
        (st === 'pickup_glass' && f.glassTaken) ||
        (st === 'clip_glass' && f.cobaltOn) ||
        (st === 'test_potassium_no_glass' && counters.kWithoutCobaltFails >= 1) ||
        (st === 'test_sodium' && f.naStamped) ||
        (st === 'test_potassium' && f.kStamped) ||
        (st === 'test_calcium' && f.caStamped) ||
        (st === 'pickup_copper' && f.copperTaken) ||
        (st === 'test_copper' && f.cuStamped);
      if (done) {
        autoState.stepIdx += 1;
        continue;
      }
      break;
    }

    const st = steps[autoState.stepIdx];
    if (!st) return empty;

    const walkAndTap = (hotspotId, itemToSelect = null) => {
      const hs = room.getHotspot(hotspotId);
      if (!hs || !room.isHotspotVisible(hs)) return empty;
      if (itemToSelect && room.selectedItem !== itemToSelect) {
        room.selectItem(itemToSelect);
      }
      const tx = hs.walkX ?? (hs.x + hs.w / 2);
      const dx = tx - room.kabirX;
      if (Math.abs(dx) > 0.75) {
        return { ...empty, left: dx < 0, right: dx > 0 };
      }
      const res = room.useSelectedOn(hotspotId, itemToSelect);
      if (res.triggerEvent) handleRoomEvent(res.triggerEvent, res);
      return empty;
    };

    if (st === 'pickup_loop') return walkAndTap('wire_loop');
    if (st === 'dirty_test_sodium') {
      if (room.hasItem('loop_dirty_na')) return walkAndTap('gas_stove', 'loop_dirty_na');
      if (room.hasItem('loop_dirty')) return walkAndTap('sample_na', 'loop_dirty');
      return empty;
    }
    if (st === 'clean_loop') {
      if (room.hasItem('loop_vinegar')) return walkAndTap('gas_stove', 'loop_vinegar');
      const dirtyId = DIRTY_LOOP_ITEMS.find((id) => room.hasItem(id));
      if (dirtyId) return walkAndTap('vinegar_cup', dirtyId);
      return empty;
    }
    if (st === 'pickup_glass') return walkAndTap('blue_glass');
    if (st === 'clip_glass') return walkAndTap('gas_stove', 'blue_glass');
    if (st === 'test_potassium_no_glass') {
      if (room.hasItem('loop_k')) return walkAndTap('gas_stove', 'loop_k');
      if (room.hasItem('loop_clean')) return walkAndTap('sample_k', 'loop_clean');
      return empty;
    }
    if (st === 'test_sodium') {
      if (room.hasItem('loop_na')) return walkAndTap('gas_stove', 'loop_na');
      if (room.hasItem('loop_clean')) return walkAndTap('sample_na', 'loop_clean');
      return empty;
    }
    if (st === 'test_potassium') {
      if (room.hasItem('loop_k')) return walkAndTap('gas_stove', 'loop_k');
      if (room.hasItem('loop_clean')) return walkAndTap('sample_k', 'loop_clean');
      return empty;
    }
    if (st === 'test_calcium') {
      if (room.hasItem('loop_ca')) return walkAndTap('gas_stove', 'loop_ca');
      if (room.hasItem('loop_clean')) return walkAndTap('sample_ca', 'loop_clean');
      return empty;
    }
    if (st === 'pickup_copper') return walkAndTap('sample_cu');
    if (st === 'test_copper') return walkAndTap('gas_stove', 'copper_wire');
    return empty;
  }

  function finishFast() {
    mode = 'room';
    dive = null;
    room.flags.loopTaken = true;
    room.flags.glassTaken = true;
    room.flags.copperTaken = true;
    room.flags.loopClean = true;
    room.flags.cobaltOn = true;
    room.flags.glassMounted = true;
    room.flags.naStamped = true;
    room.flags.kStamped = true;
    room.flags.caStamped = true;
    room.flags.cuStamped = true;
    room.inventory = [];
    room.selectedItem = null;
    if (testsUsed < 4) testsUsed = 4;
    completed = false;
    for (const elKey of rules.FLAME_SAMPLES) {
      const sp = rules.shellSpec(elKey);
      const mInfo = rules.MISSING_BY_SYM[sp.sym];
      onStamp?.({
        sym: sp.sym,
        stampKind: mInfo ? mInfo.stampKind : 'flame-' + elKey,
        testNote: sp.sym + ' ' + sp.colourWord + ' (' + sp.targetNm + ' nm)',
      });
    }
    checkObjective();
    return {
      actId: 2,
      testsUsed,
      mistakes: [...mistakes],
      summary: { samples: [...rules.FLAME_SAMPLES] },
    };
  }

  function getSnapshot() {
    return {
      actId: 2,
      mode,
      testsUsed,
      mistakes: [...mistakes],
      completed,
      room: room ? room.getSnapshot() : null,
      dive: dive
        ? {
            elKey: dive.elKey,
            sym: dive.spec.sym,
            targetNm: dive.spec.targetNm,
            kabirX: +dive.kabirX.toFixed(2),
            kabirY: +dive.kabirY.toFixed(2),
            currentRung: dive.currentRung,
            lockOpen: dive.lockOpen,
            lastDrop: dive.lastDrop ? { nm: dive.lastDrop.nm, colourWord: dive.lastDrop.colourWord, matchesTarget: dive.lastDrop.matchesTarget } : null,
          }
        : null,
      counters: { ...counters },
      timers: { ...timers },
    };
  }

  function setSnapshot(s = {}) {
    if (!s) return;
    if (typeof s.testsUsed === 'number') testsUsed = s.testsUsed;
    if (Array.isArray(s.mistakes)) mistakes = [...s.mistakes];
    if (s.room && room) room.setSnapshot(s.room);
    if (s.mode === 'dive') {
      const elKey = s.dive?.elKey || nextUnstampedElement();
      if (!dive || dive.elKey !== elKey) enterDive(elKey);
      if (s.dive && dive) {
        if (typeof s.dive.kabirX === 'number') dive.kabirX = s.dive.kabirX;
        if (typeof s.dive.kabirY === 'number') dive.kabirY = s.dive.kabirY;
        if (typeof s.dive.currentRung === 'number') dive.currentRung = s.dive.currentRung;
      }
    } else if (s.mode === 'room') {
      mode = 'room';
      dive = null;
    }
    if (s.counters) counters = { ...counters, ...s.counters };
    checkObjective();
  }

  reset(rules.PRESETS[2]);

  return {
    actId: 2,
    meta: {
      title: actMeta.title,
      subtitle: actMeta.subtitle,
      chain: 'Heat lifts an electron up a shell -> it drops back down to a lower ledge -> drop height decides the photon colour -> each element\'s ledges are unique',
      predict: actMeta.predict,
      goalPanels: actMeta.goalPanels,
      signs: SIGNS_ROOM,
      compareFn: (summary) => rules.compareLineFor(2, summary),
    },
    reset,
    update,
    draw,
    pointerDown,
    pointerMove,
    pointerUp,
    onKey,
    stepAutopilot,
    getSnapshot,
    setSnapshot,
    finishFast,
    enterDive,
    exitDive: () => { mode = 'room'; dive = null; checkObjective(); },
    getRoom: () => room,
    getDive: () => dive,
    getTrayBoxes: () => trayBoxes,
  };
}
