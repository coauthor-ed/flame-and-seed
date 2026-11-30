/** FsMatch: the kit's ArcadeMatchScene in Ajji's house (AjjiHouseArcade.js). Not a scene on its own. */
import { ArcadeMatchScene } from 'simulations/base/kit/ArcadeMatchScene.js';
import { ajjiHouse } from './AjjiHouseArcade.js';

export class FsMatch extends ajjiHouse(ArcadeMatchScene) {}
