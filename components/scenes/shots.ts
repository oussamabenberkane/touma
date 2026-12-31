import { COURT, createCamera, flight, type CameraOptions, type Vec3 } from "@/lib/court/geometry";

/** A camera described the way the still pictures describe theirs. */
export interface Shot extends CameraOptions {
  view: readonly [width: number, height: number];
}

/** The game, from behind the blocker. */
export const GAME_SHOT: Shot = {
  eye: [-6.7, 2.7, 0], target: [1, 1.7, 0], focal: 905, center: [400, 318], view: [800, 600],
};

const { halfLength: L, halfWidth: W, netTop, postOffset } = COURT;
const COURT_POINTS: Vec3[] = [-1, 1].flatMap((side): Vec3[] => [
  [-L, 0, side * W], [L, 0, side * W],
  [0, 0, side * (W + postOffset)], [0, netTop + 0.1, side * (W + postOffset)],
]);

/** Zooms and centres a shot so that every point is in the picture, `margin` away from its edges. */
function fit(shot: Omit<Shot, "focal" | "center">, points: Vec3[], margin: number): Shot {
  const project = createCamera({ ...shot, focal: 1, center: [0, 0] });
  const [w, h] = shot.view;
  let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const point of points) {
    const { x, y } = project(point);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  const focal = Math.min((w - 2 * margin) / (right - left), (h - 2 * margin) / (bottom - top));
  return { ...shot, focal, center: [w / 2 - (focal * (left + right)) / 2, h / 2 - (focal * (top + bottom)) / 2] };
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** The eye after turning around the target. Same limits as a drag, so the court is never seen from below. */
function orbit(target: Vec3, [x, y, z]: Vec3, yaw: number, pitch = 0): Vec3 {
  const distance = Math.hypot(x, y, z);
  const heading = Math.atan2(z, x) - yaw;
  const height = Math.min(1.5, Math.max(0.3, Math.atan2(y, Math.hypot(x, z)) + pitch));
  return [
    target[0] + Math.cos(heading) * Math.cos(height) * distance,
    target[1] + Math.sin(height) * distance,
    target[2] + Math.sin(heading) * Math.cos(height) * distance,
  ];
}

/* ---------- How I play ---------- */

/** The whole court, the players at its edges and the highest balls. */
const PLAY_POINTS: Vec3[] = [...COURT_POINTS, [-1.5, 3.7, 3.1], [-1.6, 4, -3], [0, 5.3, -2], [8.5, 2.9, -4.4]];

/** From above, leaning in as the visitor scrolls. However it is turned, the court stays in the picture. */
export function playShot(scroll: number, yaw = 0, pitch = 0): Shot {
  const t = 0.25 + 0.75 * scroll;
  const target = mix3([0, 0, 0], [-1.5, 0.3, 0], t);
  const eye = orbit(target, mix3([0, 22, 0.6], [-3.1, 13.2, 13.5], t), yaw, pitch);
  return fit({ eye, target, view: [960, 660] }, PLAY_POINTS, 22);
}

/* ---------- Video ---------- */

export const SERVE = { from: [-8.6, 1.5, -2.9] as Vec3, to: [3.2, 3.3, 1.9] as Vec3, lift: 2.1 };
/** The court, the server's feet in front of it, and the ball at its highest. */
const VIDEO_POINTS: Vec3[] = [
  ...COURT_POINTS, [-L - 0.3, 0, 0], ...flight(SERVE.from, SERVE.to, SERVE.lift, 8).map(([x, y, z]): Vec3 => [x, y + 0.3, z]),
];

/** From behind the end line, where match video is usually filmed. It moves in as the visitor scrolls. */
export const videoShot = (scroll: number): Shot =>
  fit({
    eye: [mix(-22, -20.5, scroll), mix(6.6, 5.6, scroll), mix(-0.8, 0.8, scroll)], target: [0, 1.4, 0], view: [1600, 900],
  }, VIDEO_POINTS, 40);

/* ---------- Gallery ---------- */

export const tapeShot = (scroll: number): Shot => ({
  eye: [-6, 2.35, mix(-1.6, 0.7, scroll)], target: [0, 1.66, 0], focal: 1200, center: [400, 300], view: [800, 600],
});
export const CORNER_SHOT: Shot = {
  eye: [2.6, 5.6, 6.6], target: [0, 0, 0.1], focal: 900, center: [400, 300], view: [800, 600],
};

/* ---------- Contact ---------- */

export const PASS = { from: [-7.5, 1, 1] as Vec3, to: [5.2, 1.2, -0.6] as Vec3, lift: 3.4 };
const CONTACT_POINTS: Vec3[] = [...COURT_POINTS, [-8.1, 1, 1], [-1.2, 5.2, 0.2], [3.2, 4.2, -0.3]];

/** The whole court from the side, turning a little while the ball crosses. */
export const contactShot = (yaw = 0): Shot => {
  const target: Vec3 = [1, 0.8, 0];
  return fit({ eye: orbit(target, [-10, 8.2, 15], yaw), target, view: [800, 600] }, CONTACT_POINTS, 14);
};
