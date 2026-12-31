/**
 * Poses as plain numbers. Hands are wrist positions measured from the shoulder:
 * forward, up, outward. The left arm mirrors the right one.
 */
export const MOTION = {
  crouch: 0, lean: 1, side: 2, twist: 3, hips: 4, width: 5, stagger: 6,
  left: 7, right: 20, airL: 33, airR: 36,
} as const;
export const POSE_SIZE = 39;
export type PoseData = Float32Array;

type V3 = readonly [number, number, number];
interface Arm { hand: V3; elbow?: V3; fingers: V3; palm: V3; curl?: number }
interface PoseSpec {
  crouch?: number; lean?: number; side?: number;
  /** Shoulders turned to the left of the hips. */
  twist?: number;
  /** Hips pushed forward. */
  hips?: number;
  width?: number; stagger?: number;
  arms?: Arm; left?: Arm; right?: Arm;
  /** Ankle from the hip while in the air. */
  legs?: V3; legL?: V3; legR?: V3;
}

const DOWN: Arm = { hand: [0.06, -0.5, 0.05], elbow: [-1, 0, 0.3], fingers: [0.2, -1, 0], palm: [0, 0, -1], curl: 0.35 };
const HANG: V3 = [-0.07, -0.8, 0.02];

function pose(spec: PoseSpec): PoseData {
  const both = spec.arms ?? DOWN;
  const arm = ({ hand, elbow = [-0.3, -1, 0.5], fingers, palm, curl = 0.2 }: Arm) => [...hand, ...elbow, ...fingers, ...palm, curl];
  return new Float32Array([
    spec.crouch ?? 0.04, spec.lean ?? 0.04, spec.side ?? 0, spec.twist ?? 0, spec.hips ?? 0, spec.width ?? 0.16, spec.stagger ?? 0,
    ...arm(spec.left ?? both), ...arm(spec.right ?? both),
    ...(spec.legL ?? spec.legs ?? HANG), ...(spec.legR ?? spec.legs ?? HANG),
  ]);
}

const PLATFORM: Arm = { hand: [0.42, -0.3, -0.15], elbow: [0, -1, 0.3], fingers: [0.75, -0.65, -0.05], palm: [0.1, 0.45, -1], curl: 0.5 };

export const POSES = {
  stand: pose({}),
  /** At rest and upright, for meeting the visitor. */
  calm: pose({
    crouch: 0.004, lean: 0, width: 0.115, stagger: 0.02,
    arms: { hand: [0.03, -0.515, 0.055], elbow: [-1, 0, 0.45], fingers: [0.12, -1, -0.04], palm: [-0.15, 0, -1], curl: 0.3 },
  }),
  /** Both arms up, hands open. */
  joy: pose({
    crouch: 0.02, lean: -0.08, width: 0.15,
    arms: { hand: [0.1, 0.42, 0.2], elbow: [0.1, -0.5, 1], fingers: [0.05, 1, 0.25], palm: [1, 0, -0.2], curl: 0.12 },
  }),
  /** Blocker's base: hands already high, weight on the toes. */
  ready: pose({
    crouch: 0.11, lean: 0.14, width: 0.2,
    arms: { hand: [0.25, 0.04, 0.06], elbow: [-0.1, -1, 0.55], fingers: [0.2, 1, 0], palm: [1, -0.1, -0.1], curl: 0.2 },
  }),
  /** Same, travelling along the net. */
  shuffle: pose({
    crouch: 0.13, lean: 0.12, width: 0.17,
    arms: { hand: [0.26, -0.08, 0.05], elbow: [-0.5, -1, 0.4], fingers: [0.5, 1, 0], palm: [0.8, -0.2, -0.5], curl: 0.35 },
  }),
  load: pose({
    crouch: 0.3, lean: 0.3, width: 0.21,
    arms: { hand: [0.25, -0.06, 0.09], elbow: [-0.4, -1, 0.5], fingers: [0.4, 1, 0], palm: [1, 0, -0.1], curl: 0.15 },
  }),
  block: pose({
    crouch: 0, lean: 0.03, width: 0.17,
    arms: { hand: [0.2, 0.5, -0.02], elbow: [0.5, 0, 1], fingers: [0.3, 1, 0.1], palm: [1, -0.35, 0], curl: 0.02 },
    legs: [-0.1, -0.82, 0.01],
  }),
  low: pose({
    crouch: 0.3, lean: 0.55, width: 0.29,
    arms: { hand: [0.36, -0.3, 0.02], elbow: [-0.2, -1, 0.6], fingers: [1, -0.25, 0], palm: [0, 0.6, -0.8], curl: 0.25 },
  }),
  dig: pose({ crouch: 0.33, lean: 0.42, width: 0.3, stagger: 0.08, arms: PLATFORM }),
  digLift: pose({ crouch: 0.16, lean: 0.26, width: 0.28, stagger: 0.08, arms: { ...PLATFORM, hand: [0.47, -0.16, -0.15], fingers: [0.95, -0.3, -0.05] } }),
  run: pose({
    crouch: 0.09, lean: 0.24, width: 0.1,
    arms: { hand: [0.14, -0.26, 0.04], elbow: [-1, -0.2, 0.2], fingers: [0.9, 0.2, -0.1], palm: [0, -0.1, -1], curl: 0.9 },
  }),
  /** Setter under the ball, not yet showing anything. */
  setWait: pose({
    crouch: 0.15, lean: 0.03, width: 0.17, stagger: 0.09,
    arms: { hand: [0.2, 0.22, -0.03], elbow: [0.45, -0.4, 1], fingers: [-0.15, 1, -0.3], palm: [0.65, 0.35, -0.5], curl: 0.3 },
  }),
  /** Forward: the weight already travels that way before the ball leaves. */
  setFrontWait: pose({
    crouch: 0.17, lean: 0.24, hips: 0.03, width: 0.17, stagger: 0.14,
    arms: { hand: [0.27, 0.19, -0.03], elbow: [0.45, -0.4, 1], fingers: [0, 1, -0.3], palm: [0.75, 0.25, -0.5], curl: 0.3 },
  }),
  setFront: pose({
    crouch: 0.02, lean: 0.3, hips: 0.06, width: 0.17, stagger: 0.12,
    arms: { hand: [0.33, 0.41, -0.02], elbow: [0.3, -0.3, 1], fingers: [0.75, 0.8, 0], palm: [0.8, -0.5, 0], curl: 0.05 },
  }),
  /** Backward: the back arches and the hips go forward before the ball leaves. */
  setBackWait: pose({
    crouch: 0.13, lean: -0.46, hips: 0.19, width: 0.17, stagger: 0.12,
    arms: { hand: [0.09, 0.29, -0.03], elbow: [0.5, -0.3, 1], fingers: [-0.5, 1, -0.3], palm: [0.4, 0.9, -0.4], curl: 0.3 },
  }),
  setBack: pose({
    crouch: 0.02, lean: -0.62, hips: 0.21, width: 0.17, stagger: 0.09,
    arms: { hand: [-0.02, 0.51, -0.02], elbow: [0.5, 0, 1], fingers: [-0.7, 0.8, 0], palm: [0.4, 1, 0], curl: 0.05 },
  }),
  /** Quick ball to the middle: straight up, off a small jump. */
  setQuick: pose({
    crouch: 0, lean: 0, width: 0.15,
    arms: { hand: [0.14, 0.49, -0.03], elbow: [0.4, -0.2, 1], fingers: [0.3, 1, -0.1], palm: [0.8, 0.3, -0.2], curl: 0.05 },
    legs: [-0.12, -0.78, 0.01],
  }),
  /** Last step of the approach: both arms far back, hips low. */
  plant: pose({
    crouch: 0.29, lean: 0.46, width: 0.18, stagger: 0.1,
    arms: { hand: [-0.36, -0.3, 0.1], elbow: [-0.6, 0.6, 0.5], fingers: [-0.8, -0.6, 0], palm: [0, 0.2, -1], curl: 0.3 },
  }),
  rise: pose({
    crouch: 0, lean: -0.08, twist: -0.2,
    left: { hand: [0.33, 0.4, 0.02], elbow: [0, -0.6, 1], fingers: [0.5, 1, 0], palm: [0.6, -0.6, -0.4], curl: 0.2 },
    right: { hand: [0.2, 0.36, 0.12], elbow: [-0.3, 0.2, 1], fingers: [0, 1, 0], palm: [1, 0, 0], curl: 0.2 },
    legs: [-0.2, -0.76, 0.02],
  }),
  /** Drawn like a bow: elbow high and back, other hand on the ball. */
  cock: pose({
    crouch: 0, lean: -0.26, twist: -0.62,
    left: { hand: [0.34, 0.37, -0.02], elbow: [0, -0.7, 1], fingers: [0.5, 1, 0], palm: [0.6, -0.6, -0.4], curl: 0.25 },
    right: { hand: [-0.13, 0.27, 0.13], elbow: [-0.7, 0.35, 1], fingers: [-0.6, 0.8, 0], palm: [0.7, 0.6, 0], curl: 0.15 },
    legL: [-0.36, -0.6, 0.03], legR: [-0.42, -0.52, 0.03],
  }),
  hit: pose({
    crouch: 0, lean: 0.2, twist: 0.3,
    left: { hand: [0.12, -0.22, 0], elbow: [-0.7, -0.5, 0.6], fingers: [0.6, 0.2, -0.6], palm: [0, -0.3, -1], curl: 0.6 },
    right: { hand: [0.2, 0.49, -0.02], elbow: [0, 0.3, 1], fingers: [0.55, 1, 0], palm: [1, -0.6, 0], curl: 0.08 },
    legL: [-0.05, -0.8, 0.02], legR: [-0.12, -0.76, 0.02],
  }),
  follow: pose({
    crouch: 0.05, lean: 0.38, twist: 0.42,
    left: { hand: [-0.02, -0.34, 0.06], elbow: [-1, -0.2, 0.5], fingers: [0.5, -0.6, 0], palm: [0, 0, -1], curl: 0.5 },
    right: { hand: [0.33, -0.3, -0.14], elbow: [0, -0.4, 1], fingers: [0.5, -1, -0.2], palm: [-0.3, -0.3, -1], curl: 0.2 },
    legs: [0.02, -0.8, 0.03],
  }),
  /** After a block: both fists up. */
  cheer: pose({
    crouch: 0.05, lean: -0.1, width: 0.17,
    arms: { hand: [0.12, 0.38, 0.14], elbow: [0.1, -0.5, 1], fingers: [0, 1, 0.05], palm: [1, 0, -0.3], curl: 1.7 },
    legs: [-0.28, -0.66, 0.04],
  }),
  /** Arms opened towards a teammate. */
  embrace: pose({
    crouch: 0.06, lean: 0.1, width: 0.15,
    arms: { hand: [0.34, 0.16, 0.16], elbow: [0, -0.8, 1], fingers: [0.8, 0.6, 0.1], palm: [0.5, 0, -1], curl: 0.15 },
  }),
  /** The point is gone. */
  drop: pose({ crouch: 0.07, lean: 0.24, width: 0.18, arms: { hand: [0.12, -0.46, 0.07], elbow: [-1, 0, 0.5], fingers: [0.4, -1, 0], palm: [0, 0, -1], curl: 0.5 } }),
} satisfies Record<string, PoseData>;
export type PoseName = keyof typeof POSES;
