import { FsMatch } from '../shared/FsMatch.js';
import { RECIPE_ELEMENTS } from '../shared/Book01Deck.js';

export class RecipeElementsBubblesScene extends FsMatch {
  static BOOK = 1;
  static ARIA_LABEL = 'What a compound is a recipe of: a compound drifts past, tap the elements it is made of, or what is left over when the recipe is wrong.';
  static CONFIG = { ...RECIPE_ELEMENTS, title: 'The fixed recipe', skin: 'bubbles', rounds: 10 };
}
