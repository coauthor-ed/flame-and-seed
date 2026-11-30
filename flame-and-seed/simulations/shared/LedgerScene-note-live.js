/**
 * LedgerScene (preset: note-live) - the same notebook page as LedgerScene-note,
 * but the pen starts in the **Live seed** column.
 *
 * Why this preset exists: the note scene has no BEAT_STEP_MAP and no step
 * sentinel, so every block that mounts it starts at beat 0 and the base scene's
 * `onBeatChange(0)` put the pen in the Flame column. That is right for the
 * slides that say "in the Flame column" and for the ones that write across all
 * three, and wrong for the 26 that say "Ajji writes under **Live seed**" while
 * the screen shows her pen in the Flame cell. A scene cannot know which slide
 * mounted it and the block JSON has no config passthrough, so the column is
 * chosen the way this course already chooses everything else: a preset file.
 *
 * DomSimulation: a ruled page, CSS-drawn ink, via shared/LedgerKit.js
 * (LedgerSceneNote extends DomSimulation).
 */
import { LedgerSceneNote } from './LedgerScene-note.js';

/** One step per beat, all steps alike - the same shape the parent uses, and for
 *  the same reason: onBeatChange pins the column, so the list a beat walks is
 *  identical whatever the slide's beat count is. */
const steps = (n) => Array.from({ length: n }, () => [{ idx: 0, dwellMs: null }]);

export class LedgerSceneNoteLive extends LedgerSceneNote {
  /**
   * A DECLARATION, not something the runtime reads. DomSimulation extends
   * SimulationBase (not SimScene) and its step chain is BEAT_STEP_MAP only -
   * `BEAT_MAPS` is consumed solely by SimScene.js and GeoScene.js, the canvas
   * bases. So on this engine nothing here executes; it states, for a reader and
   * for check-scene's beat check, that this preset's step list is one step per
   * beat with every step the same, for every beat count a slide may mount it at.
   * The 26 attaching slides use 3, 4 and 5 beats; 1-8 is declared so a future
   * slide with another count needs no edit here.
   */
  static BEAT_MAPS = {
    1: steps(1), 2: steps(2), 3: steps(3), 4: steps(4),
    5: steps(5), 6: steps(6), 7: steps(7), 8: steps(8),
  };

  static ARIA_LABEL =
    'Ajji\'s notebook, open at the page with its three columns: Flame, Live seed, Boiled seed. Her pen is in ' +
    'the Live seed column, writing a line. What she writes is on the slide.';

  onBeatChange(beatIndex) {
    // Pinned, not beat-driven: these slides name one column, and the only beat
    // this scene ever sees is 0. Pinned to 1, the Flame cell is left unwritten.
    super.onBeatChange(1);
  }
}
