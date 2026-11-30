/** FsRoute: the kit's ArcadeRouteScene in Ajji's house (AjjiHouseArcade.js). Not a scene on its own. */
import { ArcadeRouteScene } from 'simulations/base/kit/ArcadeRouteScene.js';
import { ajjiHouse } from './AjjiHouseArcade.js';

export class FsRoute extends ajjiHouse(ArcadeRouteScene) {}
