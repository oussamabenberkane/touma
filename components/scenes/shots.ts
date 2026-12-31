import type { CameraOptions } from "@/lib/court/geometry";

/** A camera described the way the still pictures describe theirs. */
export interface Shot extends CameraOptions {
  view: readonly [width: number, height: number];
}

/** The game, from behind the blocker. */
export const GAME_SHOT: Shot = {
  eye: [-7.6, 3.7, 0], target: [0, 1.7, 0], focal: 800, center: [400, 320], view: [800, 600],
};
