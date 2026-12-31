import { Bone, Matrix4, Quaternion, Skeleton, Vector3 } from "three";
import { MOTION, POSE_SIZE, type PoseData } from "./poses";

/**
 * One moving player. Hands and feet are given targets and the joints follow, so
 * feet stay planted, hands meet the ball, and every pose passes through a spring
 * instead of being blended by a timer.
 *
 * Metres, y up. A player with yaw 0 faces +x; her right hand is then on +z.
 */
export const B = {
  pelvis: 0, spine: 1, chest: 2, head: 3,
  upperL: 4, foreL: 5, handL: 6, curlL: 7, upperR: 8, foreR: 9, handR: 10, curlR: 11,
  thighL: 12, shinL: 13, footL: 14, toeL: 15, thighR: 16, shinR: 17, footR: 18, toeR: 19,
  tailA: 20, tailB: 21,
} as const;

export const SHOULDER = { y: 1.475, z: 0.17 };
export const UPPER = 0.285;
export const FORE = 0.25;
export const KNUCKLE = 0.092;
const HIP = { y: 0.94, z: 0.095 };
const THIGH = 0.44;
const SHIN = 0.425;
const ANKLE = 0.075;
const TOE = 0.12;
const TAIL = { x: -0.108, y: 1.775 };
const TAIL_A = 0.13;
const TAIL_B = 0.17;

/** Where each bone starts in the modelled body: arms out to the sides. */
const REST: readonly (readonly [number, number, number])[] = [
  [0, 0.97, 0], [0, 1.1, 0], [0, 1.27, 0], [0.005, 1.57, 0],
  ...[-1, 1].flatMap((s) => [
    [0, SHOULDER.y, s * SHOULDER.z], [0, SHOULDER.y, s * (SHOULDER.z + UPPER)],
    [0, SHOULDER.y, s * (SHOULDER.z + UPPER + FORE)], [0, SHOULDER.y, s * (SHOULDER.z + UPPER + FORE + KNUCKLE)],
  ] as const),
  ...[-1, 1].flatMap((s) => [
    [0, HIP.y, s * HIP.z], [0, HIP.y - THIGH, s * HIP.z], [0, ANKLE, s * HIP.z], [TOE, 0.02, s * HIP.z],
  ] as const),
  [TAIL.x, TAIL.y, 0], [TAIL.x, TAIL.y - TAIL_A, 0],
];

const v = () => new Vector3();
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const ONE = new Vector3(1, 1, 1);
const [side, across, basisA, basisB] = [v(), v(), new Matrix4(), new Matrix4()];
const q1 = new Quaternion();

/** A frame whose first axis is `along` and whose second leans towards `hint`. */
function frame(out: Matrix4, along: Vector3, hint: Vector3) {
  side.copy(hint).addScaledVector(along, -hint.dot(along));
  if (side.lengthSq() < 1e-6) side.set(along.y, -along.x, 0.01);
  side.normalize();
  return out.makeBasis(along, side, across.crossVectors(along, side));
}
const restFrame = (along: Vector3, hint: Vector3) => frame(new Matrix4(), along, hint).clone().transpose();
const REST_LEG = restFrame(new Vector3(0, -1, 0), X);
const REST_ARM = [-1, 1].map((s) => restFrame(new Vector3(0, 0, s), new Vector3(-1, 0, 0)));
const REST_HAND = [-1, 1].map((s) => restFrame(new Vector3(0, 0, s), new Vector3(0, -1, 0)));

const orient = (out: Quaternion, along: Vector3, hint: Vector3, rest: Matrix4) =>
  out.setFromRotationMatrix(basisB.multiplyMatrices(frame(basisA, along, hint), rest));

const reach = v();
const bend = v();
/** Two bones from `a` towards `target`, the middle joint pushed towards `pole`. */
function limb(a: Vector3, target: Vector3, l1: number, l2: number, pole: Vector3, mid: Vector3, end: Vector3) {
  reach.subVectors(target, a);
  const wanted = reach.length() || 1e-4;
  reach.divideScalar(wanted);
  const d = Math.min(l1 + l2 - 0.004, Math.max(Math.abs(l1 - l2) + 0.05, wanted));
  const along = (l1 * l1 + d * d - l2 * l2) / (2 * d);
  const out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  bend.copy(pole).addScaledVector(reach, -pole.dot(reach));
  if (bend.lengthSq() < 1e-6) bend.set(reach.y, -reach.x, 0);
  bend.normalize();
  mid.copy(a).addScaledVector(reach, along).addScaledVector(bend, out);
  end.copy(a).addScaledVector(reach, d);
}

const ease = (t: number) => t * t * (3 - 2 * t);
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

interface Foot { x: number; z: number; fromX: number; fromZ: number; toX: number; toZ: number; yaw: number; fromYaw: number; t: number; time: number }
interface Hold { at: Vector3; weight: number }

const [pelvis, chest, head, shoulder, elbow, wrist, target, pole, hip, knee, ankle, along, hint, tmp] = Array.from({ length: 14 }, v);
const [pelvisQ, chestQ, spineQ, headQ, boneQ, yawQ] = Array.from({ length: 6 }, () => new Quaternion());

export class Athlete {
  x: number;
  z: number;
  vx = 0;
  vz = 0;
  yaw: number;
  /** Which way she wants to face. */
  face: number;
  /** Height of the jump right now. */
  air = 0;
  /** What she watches. */
  readonly look = v();
  /** World targets for the wrists, left then right. Weight 0 leaves them to the pose. */
  readonly hold: [Hold, Hold] = [{ at: v(), weight: 0 }, { at: v(), weight: 0 }];
  readonly skeleton: Skeleton;
  readonly wrists = [v(), v()] as const;
  private readonly bones: Bone[];
  private readonly pose = new Float32Array(POSE_SIZE);
  private readonly speed = new Float32Array(POSE_SIZE);
  private readonly feet: [Foot, Foot];
  private readonly hair = [v(), v(), v(), v()] as const;
  private headYaw = 0;
  private headPitch = 0;
  private leap: { t: number; time: number; height: number } | null = null;
  private life = Math.random() * 9;
  private stride = 0;

  constructor(x: number, z: number, yaw: number, pose: PoseData) {
    this.x = x;
    this.z = z;
    this.yaw = this.face = yaw;
    this.pose.set(pose);
    const foot = (s: number): Foot => {
      const fx = x + Math.sin(yaw) * s * 0.16;
      const fz = z + Math.cos(yaw) * s * 0.16;
      return { x: fx, z: fz, fromX: fx, fromZ: fz, toX: fx, toZ: fz, yaw, fromYaw: yaw, t: 1, time: 0.2 };
    };
    this.feet = [foot(-1), foot(1)];
    this.bones = REST.map(() => {
      const bone = new Bone();
      bone.matrixAutoUpdate = bone.matrixWorldAutoUpdate = false;
      return bone;
    });
    this.skeleton = new Skeleton(this.bones, REST.map(([a, b, c]) => new Matrix4().makeTranslation(-a, -b, -c)));
    this.hair.forEach((point) => point.set(x, 1.5, z));
  }

  get grounded() {
    return this.leap === null;
  }
  /** 0 at take-off, 1 at landing, -1 on the floor. */
  get flight() {
    return this.leap ? this.leap.t / this.leap.time : -1;
  }
  jump(height: number, time: number) {
    this.leap = { t: 0, time, height };
  }

  /** Runs to a point and brakes in time. */
  goTo(x: number, z: number, dt: number, max = 4, accel = 18) {
    if (this.leap) return;
    const dx = x - this.x;
    const dz = z - this.z;
    const distance = Math.hypot(dx, dz);
    const want = Math.min(max, Math.sqrt(2 * accel * 0.7 * distance), distance / Math.max(dt, 0.001));
    const wx = distance > 0.004 ? (dx / distance) * want : 0;
    const wz = distance > 0.004 ? (dz / distance) * want : 0;
    const change = Math.hypot(wx - this.vx, wz - this.vz);
    const part = change > 0 ? Math.min(1, (accel * dt) / change) : 1;
    this.vx += (wx - this.vx) * part;
    this.vz += (wz - this.vz) * part;
  }

  /** Puts the body exactly somewhere; speed follows from it. */
  carry(x: number, z: number, dt: number) {
    this.vx = (x - this.x) / dt;
    this.vz = (z - this.z) / dt;
  }

  /** Moves the pose towards `goal`. Higher `snap` is quicker. */
  aim(goal: PoseData, snap: number, dt: number) {
    const e = Math.exp(-snap * dt);
    for (let i = 0; i < POSE_SIZE; i++) {
      const from = this.pose[i] - goal[i];
      const drift = this.speed[i] + from * snap;
      this.pose[i] = goal[i] + (from + drift * dt) * e;
      this.speed[i] = (this.speed[i] - drift * snap * dt) * e;
    }
  }

  private step(foot: Foot, s: number, other: Foot, dt: number) {
    const pace = Math.hypot(this.vx, this.vz);
    const width = this.pose[MOTION.width];
    const stagger = this.pose[MOTION.stagger] * s;
    const lead = 0.085;
    const homeX = this.x + this.vx * lead + Math.cos(this.yaw) * stagger + Math.sin(this.yaw) * s * width;
    const homeZ = this.z + this.vz * lead - Math.sin(this.yaw) * stagger + Math.cos(this.yaw) * s * width;
    if (this.air > 0.16) {
      Object.assign(foot, { x: homeX, z: homeZ, toX: homeX, toZ: homeZ, yaw: this.yaw, t: 1 });
      return;
    }
    if (foot.t >= 1) {
      const off = Math.hypot(homeX - foot.x, homeZ - foot.z);
      const turned = Math.abs(foot.yaw - this.yaw) > 0.55;
      const free = other.t >= 1 || (pace > 1.8 && other.t > 0.5);
      const otherOff = Math.hypot(other.x - this.x, other.z - this.z);
      const mine = Math.hypot(foot.x - this.x, foot.z - this.z) >= otherOff - 0.06 || pace < 0.4;
      if (free && mine && (off > (pace > 0.4 ? 0.13 : 0.09) || turned)) {
        Object.assign(foot, { fromX: foot.x, fromZ: foot.z, fromYaw: foot.yaw, t: 0, time: clamp(0.27 - pace * 0.024, 0.14, 0.27) });
      }
    }
    if (foot.t < 1) {
      foot.t = Math.min(1, foot.t + dt / foot.time);
      foot.toX = homeX;
      foot.toZ = homeZ;
      const k = ease(foot.t);
      foot.x = foot.fromX + (foot.toX - foot.fromX) * k;
      foot.z = foot.fromZ + (foot.toZ - foot.fromZ) * k;
      foot.yaw = foot.fromYaw + (this.yaw - foot.fromYaw) * k;
    }
  }

  private put(bone: number, at: Vector3, turn: Quaternion) {
    this.bones[bone].matrixWorld.compose(at, turn, ONE);
  }

  /** Moves the body on by `dt` and works out every joint. */
  update(dt: number) {
    const p = this.pose;
    this.life += dt;
    if (this.leap) {
      this.leap.t += dt;
      const s = this.leap.t / this.leap.time;
      if (s >= 1) {
        this.leap = null;
        this.air = 0;
        this.vx *= 0.3;
        this.vz *= 0.3;
        this.speed[MOTION.crouch] += 1.9;
      } else {
        this.air = 4 * this.leap.height * s * (1 - s);
      }
    }
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    this.yaw += (this.face - this.yaw) * (1 - Math.exp(-11 * dt));
    this.step(this.feet[0], -1, this.feet[1], dt);
    this.step(this.feet[1], 1, this.feet[0], dt);

    const pace = Math.hypot(this.vx, this.vz);
    const forward = this.vx * Math.cos(this.yaw) - this.vz * Math.sin(this.yaw);
    const sideways = this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw);
    const grounded = this.leap ? 0 : 1;
    this.stride += (clamp(pace / 4, 0, 1) * grounded - this.stride) * (1 - Math.exp(-10 * dt));
    const swing = (this.feet[1].t < 1 ? Math.sin(this.feet[1].t * Math.PI) : 0) - (this.feet[0].t < 1 ? Math.sin(this.feet[0].t * Math.PI) : 0);

    yawQ.setFromAxisAngle(Y, this.yaw);
    const breath = Math.sin(this.life * 2.1) * 0.008;
    const bounce = Math.sin(this.life * 5.2) * 0.008 * grounded;
    const lean = p[MOTION.lean] + forward * 0.035 * grounded + breath;
    const tilt = p[MOTION.side] + sideways * 0.03 * grounded;
    const twist = p[MOTION.twist] + swing * 0.16 * this.stride;
    pelvisQ.copy(yawQ)
      .multiply(q1.setFromAxisAngle(Y, twist * 0.25 - swing * 0.1 * this.stride))
      .multiply(q1.setFromAxisAngle(Z, -lean * 0.45))
      .multiply(q1.setFromAxisAngle(X, tilt * 0.4));
    chestQ.copy(yawQ)
      .multiply(q1.setFromAxisAngle(Y, twist))
      .multiply(q1.setFromAxisAngle(Z, -lean))
      .multiply(q1.setFromAxisAngle(X, tilt));
    spineQ.slerpQuaternions(pelvisQ, chestQ, 0.5);

    /* Hips: as low as the pose asks, lower still if a planted foot would leave the floor. */
    const crouch = Math.max(0, p[MOTION.crouch]);
    pelvis.set(this.x, 0.965 - crouch + this.air + bounce, this.z);
    tmp.set(-Math.sin(lean) * 0.2 - crouch * 0.22 * grounded + p[MOTION.hips], 0, 0).applyQuaternion(yawQ);
    pelvis.add(tmp);
    const flying = ease(clamp(this.air / 0.13, 0, 1));
    if (flying < 0.5) {
      let sink = 0;
      for (let i = 0; i < 2; i++) {
        const foot = this.feet[i];
        hip.set(0, HIP.y - 0.97, (i ? 1 : -1) * HIP.z).applyQuaternion(pelvisQ).add(pelvis);
        const flat = Math.min(0.78, Math.hypot(hip.x - foot.x, hip.z - foot.z));
        const tall = Math.sqrt(0.855 ** 2 - flat ** 2);
        sink = Math.max(sink, hip.y - this.air - 0.17 - tall);
      }
      // A foot left far behind drags instead of pulling the whole body down.
      pelvis.y -= Math.min(sink, 0.09) * (1 - flying * 2);
    }
    this.put(B.pelvis, pelvis, pelvisQ);
    tmp.set(0, 0.13, 0).applyQuaternion(pelvisQ).add(pelvis);
    this.put(B.spine, tmp, spineQ);
    chest.set(0, 0.17, 0).applyQuaternion(spineQ).add(tmp);
    this.put(B.chest, chest, chestQ);

    /* Head: eyes on the ball, within what a neck allows. */
    head.set(0.005, 0.3, 0).applyQuaternion(chestQ).add(chest);
    tmp.subVectors(this.look, head);
    const facing = Math.atan2(-tmp.z, tmp.x) - this.yaw;
    const turn = clamp(Math.atan2(Math.sin(facing), Math.cos(facing)), -1.15, 1.15);
    const nod = clamp(Math.atan2(tmp.y - 0.13, Math.hypot(tmp.x, tmp.z)), -0.75, 0.85);
    const follow = 1 - Math.exp(-13 * dt);
    this.headYaw += (turn - this.headYaw) * follow;
    this.headPitch += (nod - this.headPitch) * follow;
    headQ.copy(yawQ)
      .multiply(q1.setFromAxisAngle(Y, this.headYaw))
      .multiply(q1.setFromAxisAngle(Z, this.headPitch * 0.8 - lean * 0.15));
    this.put(B.head, head, headQ);

    for (let i = 0; i < 2; i++) this.arm(i, swing);
    for (let i = 0; i < 2; i++) this.leg(i, flying);
    this.tail(dt);
    this.skeleton.update();
  }

  private arm(i: number, swing: number) {
    const p = this.pose;
    const s = i ? 1 : -1;
    const o = i ? MOTION.right : MOTION.left;
    const lifted = clamp((p[o + 1] + 0.05) / 0.5, 0, 1);
    shoulder.set(0, SHOULDER.y - 1.27 + lifted * 0.055, s * (SHOULDER.z - lifted * 0.025)).applyQuaternion(chestQ).add(chest);
    const pump = -swing * s * 0.2 * this.stride;
    target.set(p[o] + pump, p[o + 1] + Math.abs(pump) * 0.3, p[o + 2] * s).applyQuaternion(chestQ).add(shoulder);
    target.lerp(this.hold[i].at, clamp(this.hold[i].weight, 0, 1));
    pole.set(p[o + 3], p[o + 4], p[o + 5] * s).applyQuaternion(chestQ);
    limb(shoulder, target, UPPER, FORE, pole, elbow, wrist);
    const from = B.upperL + i * 4;
    const rest = REST_ARM[i];
    this.put(from, shoulder, orient(boneQ, along.subVectors(elbow, shoulder).normalize(), pole, rest));
    this.put(from + 1, elbow, orient(boneQ, along.subVectors(wrist, elbow).normalize(), pole, rest));
    along.set(p[o + 6], p[o + 7], p[o + 8] * s).applyQuaternion(chestQ).normalize();
    hint.set(p[o + 9], p[o + 10], p[o + 11] * s).applyQuaternion(chestQ);
    orient(boneQ, along, hint, REST_HAND[i]);
    this.put(from + 2, wrist, boneQ);
    this.wrists[i].copy(wrist);
    tmp.copy(wrist).addScaledVector(along, KNUCKLE);
    // Fingers close towards the palm.
    const curl = p[o + 12];
    side.copy(hint).addScaledVector(along, -hint.dot(along)).normalize();
    pole.copy(side);
    hint.copy(along).multiplyScalar(-Math.sin(curl)).addScaledVector(pole, Math.cos(curl));
    along.multiplyScalar(Math.cos(curl)).addScaledVector(pole, Math.sin(curl));
    this.put(from + 3, tmp, orient(boneQ, along, hint, REST_HAND[i]));
  }

  private leg(i: number, flying: number) {
    const p = this.pose;
    const s = i ? 1 : -1;
    const foot = this.feet[i];
    const o = i ? MOTION.airR : MOTION.airL;
    hip.set(0, HIP.y - 0.97, s * HIP.z).applyQuaternion(pelvisQ).add(pelvis);
    const lift = foot.t < 1 ? Math.sin(Math.PI * foot.t) : 0;
    const behind = (pelvis.x - foot.x) * Math.cos(foot.yaw) - (pelvis.z - foot.z) * Math.sin(foot.yaw);
    let tip = clamp((behind - 0.1) * 1.7 + Math.max(0, p[MOTION.crouch] - 0.16) * 1.2, 0, 0.9) * (1 - lift * 0.4) + lift * 0.25;
    ankle.set(foot.x, ANKLE + lift * (0.07 + this.stride * 0.1) + Math.sin(tip) * 0.1, foot.z);
    if (flying > 0) {
      tmp.set(p[o], p[o + 1], p[o + 2] * s).applyQuaternion(yawQ).add(hip);
      tmp.y = Math.max(tmp.y, ANKLE + 0.06);
      ankle.lerp(tmp, flying);
      tip += (0.75 - tip) * flying;
    }
    pole.set(1, 0, s * 0.16).applyQuaternion(yawQ);
    limb(hip, ankle, THIGH, SHIN, pole, knee, wrist);
    const from = B.thighL + i * 4;
    this.put(from, hip, orient(boneQ, along.subVectors(knee, hip).normalize(), pole, REST_LEG));
    this.put(from + 1, knee, orient(boneQ, along.subVectors(wrist, knee).normalize(), pole, REST_LEG));
    const turned = foot.yaw + (this.yaw - foot.yaw) * flying - s * 0.14;
    boneQ.setFromAxisAngle(Y, turned).multiply(q1.setFromAxisAngle(Z, -tip));
    this.put(from + 2, wrist, boneQ);
    tmp.set(TOE, 0.02 - ANKLE, 0).applyQuaternion(boneQ).add(wrist);
    boneQ.setFromAxisAngle(Y, turned).multiply(q1.setFromAxisAngle(Z, -tip * flying * 0.8));
    this.put(from + 3, tmp, boneQ);
  }

  /** A ponytail that swings: two weights on a string. */
  private tail(dt: number) {
    const [a, b, wasA, wasB] = this.hair;
    tmp.set(TAIL.x, TAIL.y - 1.57, 0).applyQuaternion(headQ).add(head);
    const fall = 6 * dt * dt;
    const keep = Math.exp(-3.2 * dt);
    for (const [now, was] of [[a, wasA], [b, wasB]] as const) {
      hint.subVectors(now, was).multiplyScalar(keep).clampLength(0, 0.12);
      was.copy(now);
      now.add(hint);
      now.y -= fall;
    }
    along.set(-1, 0, 0).applyQuaternion(headQ);
    if (a.distanceToSquared(tmp) > 1) {
      a.copy(tmp).setY(tmp.y - TAIL_A);
      b.copy(a).setY(a.y - TAIL_B);
      wasA.copy(a);
      wasB.copy(b);
    }
    for (const [point, anchor, length, clear] of [[a, tmp, TAIL_A, 0.03], [b, a, TAIL_B, -0.01]] as const) {
      hint.subVectors(point, tmp);
      const depth = hint.dot(along);
      if (depth < clear) point.addScaledVector(along, clear - depth);
      point.sub(anchor).setLength(length).add(anchor);
    }
    pole.set(1, 0, 0).applyQuaternion(headQ);
    this.put(B.tailA, tmp, orient(boneQ, hint.subVectors(a, tmp).normalize(), pole, REST_LEG));
    this.put(B.tailB, a, orient(boneQ, hint.subVectors(b, a).normalize(), pole, REST_LEG));
  }
}
