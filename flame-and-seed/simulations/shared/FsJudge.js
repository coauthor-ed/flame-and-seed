/** FsJudge: the kit's ArcadeJudgeScene in Ajji's house (AjjiHouseArcade.js). Not a scene on its own. */
import { ArcadeJudgeScene } from 'simulations/base/kit/ArcadeJudgeScene.js';
import { ajjiHouse } from './AjjiHouseArcade.js';

export class FsJudge extends ajjiHouse(ArcadeJudgeScene) {}
