import type { CameraOptions } from "@/lib/court/geometry";

/** A camera described the way the still pictures describe theirs. */
export interface Shot extends CameraOptions {
  view: readonly [width: number, height: number];
}

/** The game, from behind the blocker. */
export const GAME_SHOT: Shot = {
  eye: [-6.7, 2.7, 0], target: [1, 1.7, 0], focal: 905, center: [400, 318], view: [800, 600],
};
