import { Quaternion, Vector3 } from "three";
import { COURT } from "@/lib/court/geometry";

/** A real ball is 10.5 cm in radius. This one is a little larger, to be read easily on a phone. */
export const RADIUS = 0.13;
export const GRAVITY = 9.81;
const DRAG = 0.024;
const MAGNUS = 0.006;
const STEP = 1 / 120;

const speed = new Vector3();
const force = new Vector3();
const turn = new Quaternion();
const spinAxis = new Vector3();

export class Ball {
  readonly at = new Vector3();
  readonly velocity = new Vector3();
  /** Radians per second around each axis. */
  readonly spin = new Vector3();
  readonly turned = new Quaternion();
  /** Air drag, curve, net and walls. Off while a player controls the flight. */
  loose = false;
  visible = true;
  bounces = 0;

  /** Sends the ball so that gravity alone brings it to `to` after `time`. */
  send(to: Vector3, time: number, spin = 2) {
    this.velocity.subVectors(to, this.at).divideScalar(time);
    this.velocity.y += (GRAVITY * time) / 2;
    this.spin.set(this.velocity.z, 0, -this.velocity.x).normalize().multiplyScalar(spin);
    this.loose = false;
  }

  copy(other: Ball) {
    this.at.copy(other.at);
    this.velocity.copy(other.velocity);
    this.spin.copy(other.spin);
    this.turned.copy(other.turned);
    this.loose = true;
    this.visible = other.visible;
    this.bounces = other.bounces;
  }

  /** Returns how hard it hit the net, 0 if it did not. */
  update(dt: number): number {
    let netHit = 0;
    for (let left = dt; left > 1e-5; left -= STEP) netHit = Math.max(netHit, this.step(Math.min(STEP, left)));
    const rate = this.spin.length();
    if (rate > 0.01) this.turned.premultiply(turn.setFromAxisAngle(spinAxis.copy(this.spin).divideScalar(rate), rate * dt)).normalize();
    return netHit;
  }

  private step(dt: number) {
    const { at, velocity, spin } = this;
    force.set(0, -GRAVITY, 0);
    if (this.loose) {
      force.addScaledVector(velocity, -DRAG * velocity.length()).addScaledVector(speed.crossVectors(spin, velocity), MAGNUS);
    }
    const wasX = at.x;
    at.addScaledVector(velocity, dt).addScaledVector(force, 0.5 * dt * dt);
    velocity.addScaledVector(force, dt);
    if (at.y < RADIUS && velocity.y < 0) this.floor(dt);
    return this.loose ? this.net(wasX) + this.walls() : 0;
  }

  private floor(dt: number) {
    const { at, velocity, spin } = this;
    at.y = RADIUS;
    this.loose = true;
    if (velocity.y < -0.7) {
      this.bounces += 1;
      velocity.y *= -0.72;
      velocity.x *= 0.82;
      velocity.z *= 0.82;
    } else {
      velocity.y = 0;
      const slow = Math.exp(-0.35 * dt);
      velocity.x *= slow;
      velocity.z *= slow;
    }
    // From here on it rolls instead of sliding.
    spin.set(velocity.z / RADIUS, spin.y * 0.8, -velocity.x / RADIUS);
  }

  private net(wasX: number) {
    const { at, velocity } = this;
    const inReach = Math.abs(at.z) < COURT.halfWidth + 0.6 && at.y > COURT.netTop - COURT.netDepth - RADIUS;
    if (!inReach || at.y > COURT.netTop + RADIUS || Math.abs(at.x) > RADIUS) return 0;
    const from = wasX >= 0 ? 1 : -1;
    if (at.y > COURT.netTop) {
      const up = at.y - COURT.netTop;
      const length = Math.hypot(at.x, up) || 1;
      const into = (velocity.x * at.x + velocity.y * up) / length;
      if (into >= 0) return 0;
      velocity.x -= (1.45 * into * at.x) / length;
      velocity.y -= (1.45 * into * up) / length;
      return Math.min(1, -into / 6);
    }
    if (velocity.x * from >= 0) return 0;
    const hit = Math.min(1, Math.abs(velocity.x) / 7);
    at.x = from * RADIUS;
    velocity.x *= -0.18;
    velocity.z *= 0.6;
    return hit;
  }

  private walls() {
    const { at, velocity } = this;
    if (Math.abs(at.z) > 9.2 && at.z * velocity.z > 0) velocity.z *= -0.45;
    if (at.x > 14.4 && velocity.x > 0) velocity.x *= -0.45;
    return 0;
  }
}
