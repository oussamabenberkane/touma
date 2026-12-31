import { Color, Matrix4, Quaternion, Vector3, type InstancedMesh } from "three";

/**
 * Players as jointed porcelain figures, about 1.8 m tall. They stand for
 * positions on court, not for anyone's real height or looks. Number 5 wears a `Dress`:
 * Touma's colours, on the same simple figure.
 *
 * A pose is 12 numbers, angles in radians from "hanging down", forward positive:
 * lift, lean, left arm (pitch, spread, elbow), right arm, left leg (hip, knee), right leg.
 */
export type Pose = readonly number[];
export const POSES = {
  stand: [0, 0.04, 0.1, 0.14, 0.25, 0.1, 0.14, 0.25, 0.05, 0.1, -0.03, 0.05],
  ready: [0, 0.34, 0.75, 0.2, 1.0, 0.75, 0.2, 1.0, 0.6, 1.0, 0.5, 0.95],
  dig: [0, 0.5, 1.15, -0.2, 0.05, 1.15, -0.2, 0.05, 0.85, 1.35, 0.55, 1.1],
  set: [0, 0, 2.55, 0.28, 0.5, 2.55, 0.28, 0.5, 0.3, 0.45, 0.05, 0.25],
  run: [0, 0.3, -0.7, 0.15, 0.8, 0.8, 0.15, 1.1, 0.8, 0.9, -0.35, 0.6],
  cock: [0, -0.16, 2.55, 0.12, 0.15, 2.95, 0.55, 1.25, -0.3, 1.0, -0.1, 1.25],
  hit: [0, 0.3, 1.0, 0.2, 0.7, 2.7, 0.08, 0.05, 0.3, 0.35, 0.12, 0.4],
  block: [0, 0.06, 2.92, 0.1, 0.02, 2.92, 0.1, 0.02, 0.05, 0.2, -0.05, 0.15],
} satisfies Record<string, Pose>;

export interface Figure {
  x: number; y: number; z: number;
  /** 0 faces +x, the opponent's court. */
  yaw: number;
  pose: number[];
  body: Color;
  limb: Color;
  /** Side to side sway of the ponytail. */
  sway: number;
}

/** What one part of a figure is made of. A `Dress` replaces `body` and `limb` part by part. */
type Part = "skin" | "hair" | "jersey" | "shorts" | "pads" | "shoes";
export type Dress = Record<Part, Color>;
const BONE_PARTS: Part[] = [
  "jersey", "jersey", "shorts", "skin", "skin", "skin", "skin", "skin", "skin",
  "skin", "skin", "shoes", "skin", "skin", "shoes", "hair",
];
const JOINT_PARTS: Part[] = [
  "shorts", "jersey", "skin", "hair", "jersey", "skin", "skin", "jersey", "skin", "skin",
  "shorts", "pads", "pads", "shoes", "shorts", "pads", "pads", "shoes", "hair", "hair", "skin",
];

export const newFigure = (at: readonly number[], body: Color, limb: Color, pose: Pose = POSES.ready, yaw = 0): Figure => ({
  x: at[0], y: 0, z: at[2], yaw, pose: [...pose], body, limb, sway: 0,
});

export function setPose(figure: Figure, a: Pose, b: Pose, t: number) {
  for (let i = 0; i < 12; i++) figure.pose[i] = a[i] + (b[i] - a[i]) * t;
}

export function place(figure: Figure, x: number, y: number, z: number) {
  figure.x = x;
  figure.y = y;
  figure.z = z;
}

export const BONES = 16;
export const JOINTS = 21;

const J = Array.from({ length: 24 }, () => new Vector3());
const UP = new Vector3(0, 1, 0);
const dir = new Vector3();
const mid = new Vector3();
const scale = new Vector3();
const turn = new Quaternion();
const spin = new Quaternion();
const matrix = new Matrix4();
const origin = new Vector3();

const THIGH = 0.44;
const SHIN = 0.45;
const UPPER = 0.29;
const FORE = 0.29;

const enum N {
  pelvis, chest, neck, head, shoulderL, elbowL, handL, shoulderR, elbowR, handR,
  hipL, kneeL, ankleL, toeL, hipR, kneeR, ankleR, toeR, tail, tip, crown,
}

/** Forward x, up y, right z: positions of every joint for one pose. */
function solve({ pose: p, sway }: Figure) {
  const legs = [[N.hipL, -1, p[8], p[9]], [N.hipR, 1, p[10], p[11]]] as const;
  const drop = Math.max(...legs.map(([, , hip, knee]) => THIGH * Math.cos(hip) + SHIN * Math.cos(hip - knee)));
  J[N.pelvis].set(0, drop + 0.07 + p[0], 0);
  const lx = Math.sin(p[1]);
  const ly = Math.cos(p[1]);
  J[N.chest].copy(J[N.pelvis]).add(dir.set(lx * 0.42, ly * 0.42, 0));
  J[N.neck].copy(J[N.chest]).add(dir.set(lx * 0.14, ly * 0.14, 0));
  J[N.head].copy(J[N.neck]).add(dir.set(lx * 0.08 + 0.02, 0.17, 0));
  J[N.crown].copy(J[N.head]).add(dir.set(-0.03, 0.035, 0));
  J[N.tail].copy(J[N.head]).add(dir.set(-0.13, 0.06, 0));
  J[N.tip].copy(J[N.tail]).add(dir.set(-0.15, -0.12 + p[0] * 0.08, 0.07 + sway));
  for (const [shoulder, side, pitch, spread, bend] of [
    [N.shoulderL, -1, p[2], p[3], p[4]], [N.shoulderR, 1, p[5], p[6], p[7]],
  ] as const) {
    J[shoulder].copy(J[N.chest]).add(dir.set(0, 0.03, side * 0.175));
    const c = Math.cos(spread);
    const s = Math.sin(spread) * side;
    J[shoulder + 1].copy(J[shoulder]).add(dir.set(Math.sin(pitch) * c, -Math.cos(pitch) * c, s).multiplyScalar(UPPER));
    J[shoulder + 2].copy(J[shoulder + 1])
      .add(dir.set(Math.sin(pitch + bend) * c, -Math.cos(pitch + bend) * c, s * 0.3).multiplyScalar(FORE));
  }
  for (const [hip, side, h, knee] of legs) {
    J[hip].copy(J[N.pelvis]).add(dir.set(0, -0.03, side * 0.1));
    J[hip + 1].copy(J[hip]).add(dir.set(Math.sin(h) * THIGH, -Math.cos(h) * THIGH, side * 0.05));
    J[hip + 2].copy(J[hip + 1]).add(dir.set(Math.sin(h - knee) * SHIN, -Math.cos(h - knee) * SHIN, side * 0.02));
    const point = Math.min(1, p[0] * 1.6);
    J[hip + 3].copy(J[hip + 2]).add(dir.set(0.14 - point * 0.06, -0.01 - point * 0.1, side * 0.02));
  }
}

/** from, to, radius, uses body colour */
const BONE: [number, number, number, boolean][] = [
  [N.pelvis, N.chest, 0.104, true], [N.shoulderL, N.shoulderR, 0.075, true], [N.hipL, N.hipR, 0.084, true],
  [N.chest, N.neck, 0.05, false], [N.neck, N.head, 0.042, false],
  [N.shoulderL, N.elbowL, 0.046, false], [N.elbowL, N.handL, 0.037, false],
  [N.shoulderR, N.elbowR, 0.046, false], [N.elbowR, N.handR, 0.037, false],
  [N.hipL, N.kneeL, 0.068, false], [N.kneeL, N.ankleL, 0.047, false], [N.ankleL, N.toeL, 0.042, true],
  [N.hipR, N.kneeR, 0.068, false], [N.kneeR, N.ankleR, 0.047, false], [N.ankleR, N.toeR, 0.042, true],
  [N.tail, N.tip, 0.034, true],
];
const JOINT: [number, number, boolean][] = [
  [N.pelvis, 0.108, true], [N.chest, 0.142, true], [N.head, 0.112, false], [N.crown, 0.116, true],
  [N.shoulderL, 0.075, true], [N.elbowL, 0.044, false], [N.handL, 0.05, false],
  [N.shoulderR, 0.075, true], [N.elbowR, 0.044, false], [N.handR, 0.05, false],
  [N.hipL, 0.084, true], [N.kneeL, 0.062, true], [N.ankleL, 0.045, true], [N.toeL, 0.043, true],
  [N.hipR, 0.084, true], [N.kneeR, 0.062, true], [N.ankleR, 0.045, true], [N.toeR, 0.043, true],
  [N.tail, 0.045, true], [N.tip, 0.03, true], [N.neck, 0.052, false],
];

/** Writes every figure into two instanced meshes: one of tubes, one of spheres. */
export function drawFigures(figures: Figure[], bones: InstancedMesh, joints: InstancedMesh, colors: boolean, five?: Figure, own?: Dress) {
  figures.forEach((figure, f) => {
    const dress = figure === five ? own : undefined;
    solve(figure);
    spin.setFromAxisAngle(UP, figure.yaw);
    origin.set(figure.x, figure.y, figure.z);
    for (let i = 0; i <= N.crown; i++) J[i].applyQuaternion(spin).add(origin);
    BONE.forEach(([a, b, r, body], i) => {
      dir.subVectors(J[b], J[a]);
      const length = dir.length();
      turn.setFromUnitVectors(UP, dir.divideScalar(length || 1));
      mid.addVectors(J[a], J[b]).multiplyScalar(0.5);
      bones.setMatrixAt(f * BONES + i, matrix.compose(mid, turn, scale.set(r, length, r)));
      if (colors) bones.setColorAt(f * BONES + i, dress?.[BONE_PARTS[i]] ?? (body ? figure.body : figure.limb));
    });
    turn.identity();
    JOINT.forEach(([joint, r, body], i) => {
      joints.setMatrixAt(f * JOINTS + i, matrix.compose(J[joint], turn, scale.set(r, joint === N.head ? r * 1.16 : r, r)));
      if (colors) joints.setColorAt(f * JOINTS + i, dress?.[JOINT_PARTS[i]] ?? (body ? figure.body : figure.limb));
    });
  });
  for (const mesh of [bones, joints]) {
    mesh.instanceMatrix.needsUpdate = true;
    if (colors && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
}

/** Middle of the shoulder blades, where the number goes. Call after posing. */
export function backOf(figure: Figure, position: Vector3, rotation: Quaternion) {
  solve(figure);
  const lean = figure.pose[1];
  position.copy(J[N.chest]).add(dir.set(-Math.cos(lean) * 0.15 - Math.sin(lean) * 0.09, Math.sin(lean) * 0.15 - 0.09, 0));
  spin.setFromAxisAngle(UP, figure.yaw);
  position.applyQuaternion(spin).add(origin.set(figure.x, figure.y, figure.z));
  rotation.setFromAxisAngle(UP, figure.yaw - Math.PI / 2)
    .multiply(turn.setFromAxisAngle(dir.set(1, 0, 0), -lean));
}
