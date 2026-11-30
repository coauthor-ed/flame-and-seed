/** FsOrder: the kit's ArcadeOrderScene in Ajji's house (AjjiHouseArcade.js). Not a scene on its own. */
import { ArcadeOrderScene } from 'simulations/base/kit/ArcadeOrderScene.js';
import { ajjiHouse } from './AjjiHouseArcade.js';

export class FsOrder extends ajjiHouse(ArcadeOrderScene) {}
