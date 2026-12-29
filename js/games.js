// The library, in menu order: neighbours always ask for a different kind of move.
import { CLASSIC as C } from "./games-classic.js";
import { MOVE as M } from "./games-move.js";
import { SKILL as K } from "./games-skill.js";
import { SPORT as P } from "./games-sport.js";
import { STREET as Q } from "./games-street.js";
import { WITS as W } from "./games-wits.js";
export const GAMES = [
  P.box, Q.juice, W.lion, W.cups, P.race, C.keeper, Q.fire, W.photo, M.run, Q.police,
  P.hula, Q.tuktuk, W.fish, C.poses, P.wall, W.scale, Q.stick, M.laser, Q.feteer, K.koshary,
  P.hoops, K.bread, P.lift, C.tabla, K.clap, W.dig, P.flap, Q.sling, C.bubbles, M.rope,
  K.simon, M.fly, C.balloon, C.space, K.tray, C.stars, M.tug, C.freeze,
];
