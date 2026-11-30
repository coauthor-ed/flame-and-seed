/**
 * SlowFireStoryData - the eight Slow Fire cutscenes as data (story spec section 2).
 * Played by SlowFireStory.js as short animated films in the lesson-opener style
 * (SlowFireFilms.js: one film per cut); fin-in is the ghost replay (SlowFireFinale.js).
 *
 * A cutscene: { id, title, clock, bg, level, side, lines } (+ replay: true for fin-in).
 *   panels is the same array as lines (SlowFireRun.js reads cut.panels.length).
 * A line: { id, kind: 'cap' | 'say' | 'think', who, text, hold? }. Shown as a subtitle under the
 *   film (speaker name in its own colour), never as a bubble. hold = extra seconds on that line.
 *   Lines take {n} {a} {b} {s} fills; FILLS holds the spec numbers when there is no run yet.
 *   Pace: max(2.5 s, 0.35 s per word) + hold.
 * Ids are stable (sf-l1-in-3): a later narration pass keys audio on them.
 */

export const FILLS = { n: { 'l1-out': 2, 'l2-out': 30, 'l3-out': 2 }, a: 30, b: 6, s: 3 };

const say = (id, who, text, o = {}) => ({ id, kind: 'say', who, text, ...o });
const think = (id, who, text, o = {}) => ({ id, kind: 'think', who, text, ...o });
const cap = (id, text, o = {}) => ({ id, kind: 'cap', who: null, text, ...o });
const cut = (o) => ({ ...o, panels: o.lines });

export const STORY = {
  'l1-in': cut({ id: 'l1-in', title: 'The diya and the seed', clock: 'Night', bg: 'A', level: 1, side: 'in', lines: [
    cap('sf-l1-in-1', 'Night. Kabir plants a moong seed in Ajji\u2019s pot.', { hold: 0.4 }),
    say('sf-l1-in-2', 'ajji', 'Watch the flame. Where does the oil\u2019s energy go?', { hold: 0.4 }),
    think('sf-l1-in-3', 'kabir', 'Into heat. All of it, in one go.', { hold: 0.6 }),
    say('sf-l1-in-4', 'kabir', 'The seed burns sugar too. Why does it not burn up?'),
    say('sf-l1-in-5', 'ajji', 'Go and see. Bring it through the night.', { hold: 1.2 }),
  ] }),
  'l1-out': cut({ id: 'l1-out', title: 'The first root', clock: 'Before dawn', bg: 'B', level: 1, side: 'out', lines: [
    cap('sf-l1-out-1', 'Before dawn, a tiny root breaks out of the seed.', { hold: 0.5 }),
    say('sf-l1-out-2', 'kabir', 'Only {n} ATP? The diya was faster!', { hold: 0.4 }),
    say('sf-l1-out-3', 'ajji', 'Faster at what? And where did the rest go?'),
    say('sf-l1-out-4', 'kabir', 'Still in here. Most of it.', { hold: 1 }),
  ] }),
  'l2-in': cut({ id: 'l2-in', title: 'The soil breathes', clock: 'Morning', bg: 'C', level: 2, side: 'in', lines: [
    cap('sf-l2-in-1', 'Morning. Ajji brings limewater and a straw.', { hold: 0.3 }),
    say('sf-l2-in-2', 'ajji', 'My breath turns it milky. That gas is CO2.', { hold: 0.6 }),
    say('sf-l2-in-3', 'ajji', 'This jar of sprouts did the same. What does that tell you?', { hold: 0.4 }),
    say('sf-l2-in-4', 'kabir', 'The seed breathes out too. Back in!', { hold: 0.6 }),
  ] }),
  'l2-out': cut({ id: 'l2-out', title: 'Through the soil', clock: 'Noon', bg: 'D', level: 2, side: 'out', lines: [
    cap('sf-l2-out-1', 'Noon. The shoot breaks through the soil.', { hold: 0.4 }),
    say('sf-l2-out-2', 'kabir', '{n} ATP from one sugar! The Ledger says about 30.', { hold: 0.4 }),
    say('sf-l2-out-3', 'ajji', 'Smell that? Rain is coming.', { hold: 0.8 }),
  ] }),
  'l3-in': cut({ id: 'l3-in', title: 'The flood', clock: 'Afternoon', bg: 'E', level: 3, side: 'in', lines: [
    cap('sf-l3-in-1', 'Afternoon. The monsoon comes down hard.', { hold: 0.4 }),
    cap('sf-l3-in-2', 'Water fills the gaps where the air was.', { hold: 0.8 }),
    say('sf-l3-in-3', 'ajji', 'Hardly any air reaches the roots now. What will the cell do?'),
    say('sf-l3-in-4', 'kabir', 'The root still needs ATP. I am going in.', { hold: 0.6 }),
  ] }),
  'l3-out': cut({ id: 'l3-out', title: 'The water drains', clock: 'Evening', bg: 'F', level: 3, side: 'out', lines: [
    cap('sf-l3-out-1', 'Evening. The water drains away.', { hold: 0.4 }),
    say('sf-l3-out-2', 'kabir', 'Only {n} ATP. But the energy is still in this bottle.', { hold: 0.4 }),
    say('sf-l3-out-3', 'ajji', 'Rice seeds can sprout under water this way, for a while.', { hold: 0.4 }),
    think('sf-l3-out-4', 'kabir', 'Same sugar, two ways. I want to see them side by side.', { hold: 0.4 }),
  ] }),
  'fin-in': cut({ id: 'fin-in', title: 'Side by side', clock: 'Night', bg: null, level: 4, side: 'in', replay: true, lines: [
    cap('sf-fin-in-1', 'One sugar. With air, and without.', { hold: 0.3 }),
    // the split ghost replay (SlowFireFinale.js) fills the screen; Space/tap jumps to the freeze
    { id: 'sf-fin-in-2', kind: 'cap', who: null, text: '', hold: 17.5 },
    say('sf-fin-in-3', 'kabir', 'Same sugar. Same drop. Look at the two roots.', { hold: 1.5 }),
  ] }),
  'fin-out': cut({ id: 'fin-out', title: 'The Ledger', clock: 'Night', bg: 'G', level: 4, side: 'out', lines: [
    cap('sf-fin-out-1', 'The diya burnt out last night. The seedling is still growing.', { hold: 0.4 }),
    say('sf-fin-out-2', 'kabir', 'With air: {a}. Without air: {b} for {s} sugars.', { hold: 0.6 }),
    say('sf-fin-out-3', 'ajji', 'Bring those numbers to the duel.', { hold: 1 }),
  ] }),
};

/** Menu order and short chip labels. */
export const STORY_ORDER = ['l1-in', 'l1-out', 'l2-in', 'l2-out', 'l3-in', 'l3-out', 'fin-in', 'fin-out'];
export const STORY_CHIP = {
  'l1-in': 'L1 in', 'l1-out': 'L1 out', 'l2-in': 'L2 in', 'l2-out': 'L2 out',
  'l3-in': 'L3 in', 'l3-out': 'L3 out', 'fin-in': 'Finale in', 'fin-out': 'Finale out',
};

/** Fill {n} {a} {b} {s} from the run, else the spec numbers. */
export function fillLine(text, sceneId, fills = {}) {
  if (!text) return text;
  return text.replace(/\{(n|a|b|s)\}/g, (m, k) => {
    const v = fills[k];
    if (v != null) return String(v);
    const d = FILLS[k];
    return String(typeof d === 'object' ? d[sceneId] ?? '?' : d);
  });
}

/** A fill as a number (else the spec number). */
export function fillNum(key, sceneId, fills = {}) {
  const v = parseFloat(fillLine('{' + key + '}', sceneId, fills));
  return isFinite(v) ? v : 0;
}

/** Seconds a line stays up (spec section 7 pace). */
export function lineDur(line, sceneId, fills = {}) {
  const words = line.text ? fillLine(line.text, sceneId, fills).trim().split(/\s+/).filter(Boolean).length : 0;
  return Math.max(2.5, 0.35 * words) + (line.hold || 0);
}
