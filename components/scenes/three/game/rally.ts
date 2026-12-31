import { Vector3 } from "three";
import { COURT } from "@/lib/court/geometry";
import {
  REACH, TOTAL, backToBase, finish, getGame, getInput, report, takeJump, type Lane, type Outcome,
} from "../../game/game-store";
import { Athlete } from "./athlete";
import { Ball } from "./ball";
import { POSES } from "./poses";

/*
 * One ball, in seconds from its start:
 *   PASS   the receiver plays it up
 *   SET    the setter touches it. Her body shows the direction from CUE before that
 *   hit    the attack, later on the wings than in the middle
 *   cross  the ball reaches the block and the hands decide
 */
const PASS = 0.5;
const SET = 1.6;
const CUE = 0.55;
const FLIGHT = { wing: 1.5, middle: 1.02 };
const REST = { short: 1.25, dug: 1.75 };

/** Number 5's jump: how high, how long in the air, and the bend before it. */
const JUMP = { height: 0.52, time: 0.74, load: 0.11, late: 0.05 };
/** Where the block stands. Hands reach over the net from here. */
const BLOCK_X = -0.5;
const HANDS_X = 0.1;
const WING_MATE = 3.45;

const ATTACK_X = 0.68;
const ATTACK_Y = 2.72;

export interface Impact { at: Vector3; strength: number; age: number }

const span = (n: number, from: number, to: number) => Math.min(1, Math.max(0, (n - from) / (to - from)));
const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const spread = (by: number) => (Math.random() * 2 - 1) * by;

/** Where the visitor watches from. */
const VISITOR = new Vector3(-6.7, 1.85, 0);

const tmp = new Vector3();
const to = new Vector3();

/** Three of each, never the same one three times, and a clear forward set to begin with. */
function drawLanes(): Lane[] {
  for (;;) {
    const lanes: Lane[] = [-1, -1, -1, 0, 0, 0, 1, 1, (Math.floor(Math.random() * 3) - 1) as Lane];
    for (let i = lanes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
    }
    lanes.unshift(1);
    if (lanes.every((lane, i) => i < 2 || lane !== lanes[i - 1] || lane !== lanes[i - 2])) return lanes;
  }
}

export class Rally {
  readonly ball = new Ball();
  /** The previous ball, still rolling. */
  readonly spare = new Ball();
  readonly five = new Athlete(BLOCK_X, 0, 0, POSES.ready);
  readonly mates = [new Athlete(-0.75, -3, 0, POSES.ready), new Athlete(-0.75, 3, 0, POSES.ready)] as const;
  readonly diggers = [new Athlete(-4.1, -3, 0, POSES.low), new Athlete(-4.1, 3, 0, POSES.low)] as const;
  readonly setter = new Athlete(1.9, -0.6, -Math.PI / 2, POSES.ready);
  readonly hitters = [
    new Athlete(3.9, -3.9, Math.PI, POSES.stand), new Athlete(3.3, 0.7, Math.PI, POSES.stand), new Athlete(3.9, 3.9, Math.PI, POSES.stand),
  ] as const;
  readonly passer = new Athlete(6.3, 1, Math.PI, POSES.low);
  readonly everyone = [this.five, ...this.mates, ...this.diggers, this.setter, ...this.hitters, this.passer];

  readonly impact: Impact = { at: new Vector3(), strength: 0, age: 9 };
  /** Where the net was last touched, and how hard. */
  readonly ripple = { z: 0, force: 0 };
  /** Below 1 the rally runs slower than life. */
  pace = 1;
  /** 0 to 1 as the attack comes closer; the camera leans in with it. */
  tension = 0;
  calm = false;
  outcome: Outcome | null = null;
  lane: Lane = 1;

  private t = 0;
  private run = 0;
  private round = 0;
  private lanes: Lane[] = [];
  private hit = SET + FLIGHT.wing;
  private cross = 9;
  private hitZ = 3.1;
  private crossZ = 2.7;
  private readonly landing = new Vector3();
  private readonly dig = new Vector3();
  private digger = 0;
  private digTime = 0;
  private load = -1;
  private loadTime = JUMP.load;
  private jumped = false;
  private drifting = false;
  private tangled = false;
  private rest = 0;
  private waiting = 0;
  private hitch = 0;
  private slowed = 0;

  constructor() {
    this.spare.visible = false;
    for (let i = 0; i < 40; i++) this.idle(1 / 30);
  }

  /** While the setter has not played the ball, the picture stays on her. */
  get reading() {
    return this.playing && this.t < SET + 0.15;
  }
  /** Still the game the visitor started, whatever happened to the picture meanwhile. */
  get current() {
    return getGame().phase !== "idle" && this.run > 0 && this.run === getInput().run;
  }
  get playing() {
    return getGame().phase === "playing";
  }
  /** Where she is asked to go, for the mark on the floor. */
  get goal() {
    return getInput().z;
  }

  update(real: number) {
    if (this.playing && getInput().run !== this.run) {
      this.run = getInput().run;
      this.round = this.rest = 0;
      this.lanes = drawLanes();
      this.spare.visible = false;
      this.begin();
    }
    this.impact.age += real;
    if (!this.playing) {
      this.pace = 1;
      this.tension *= Math.exp(-4 * real);
      if (getGame().phase === "done") this.epilogue(real);
      else this.idle(real);
      return;
    }
    this.pace = this.speed(real);
    const dt = real * this.pace;
    const before = this.t;
    this.t += dt;
    this.flight(before);
    this.advance(this.ball, dt);
    if (this.spare.visible) this.advance(this.spare, dt);
    this.players(dt);
    this.tension = this.outcome ? this.tension * Math.exp(-3 * dt) : ease(span(this.t, SET - 0.3, this.hit));
    if (this.outcome && this.t > this.cross + (this.outcome === "touch" ? REST.dug : REST.short)) this.next();
  }

  /** A breath slower as the attack comes, and a held beat on a clean block. */
  private speed(real: number) {
    if (this.hitch > 0) {
      this.hitch -= real;
      return 0.12;
    }
    if (this.slowed > 0) {
      this.slowed -= real;
      return mix(1, 0.4, ease(span(this.slowed, 0, 0.45)));
    }
    return this.outcome ? 1 : mix(1, 0.78, ease(span(this.t, this.hit - 0.75, this.hit - 0.45)));
  }

  private advance(ball: Ball, dt: number) {
    const hit = ball.update(dt);
    if (hit > 0.05) Object.assign(this.ripple, { z: ball.at.z, force: hit });
  }

  private begin() {
    this.t = 0;
    this.outcome = null;
    this.jumped = this.drifting = this.tangled = false;
    this.load = -1;
    this.lane = this.lanes[this.round] ?? 0;
    const middle = this.lane === 0;
    this.hit = SET + (middle ? FLIGHT.middle : FLIGHT.wing);
    this.cross = Infinity;
    // Wing attacks go across the court, through the seam number 5 has to close.
    this.hitZ = middle ? 0.15 + spread(0.2) : this.lane * (3.12 + spread(0.16));
    const crossing = middle ? this.hitZ + spread(0.08) : this.hitZ - this.lane * (0.42 + spread(0.08));
    const perMetre = (crossing - this.hitZ) / (ATTACK_X - HANDS_X);
    this.landing.set(-6.1 + spread(0.7), 0.13, clamp(this.hitZ + perMetre * 6.7, -3.6, 3.6));
    this.crossZ = mix(this.hitZ, this.landing.z, (ATTACK_X - HANDS_X) / (ATTACK_X - this.landing.x));
    const { ball } = this;
    ball.visible = true;
    ball.bounces = 0;
    ball.at.set(1.6, 4.1, 0.4);
    ball.send(to.set(this.passer.x - 0.47, 0.92, 1.02), PASS, 5);
  }

  private next() {
    this.round += 1;
    if (this.round >= TOTAL) {
      finish();
      return;
    }
    this.spare.copy(this.ball);
    backToBase();
    this.begin();
  }

  /* ---------- The ball ---------- */

  private at(moment: number, before: number) {
    return before < moment && this.t >= moment;
  }
  private setPoint(out: Vector3) {
    const forward = this.lane === 1 ? 0.27 : this.lane === 0 ? 0.13 : -0.14;
    return out.set(1.02, this.lane === 0 ? 2.58 : 2.3, -1.05 + forward);
  }

  private flight(before: number) {
    const { ball } = this;
    if (this.at(PASS, before)) {
      ball.at.set(this.passer.x - 0.47, 0.92, 1.02);
      ball.send(this.setPoint(to), SET - PASS, 2);
    }
    if (this.at(SET, before)) {
      this.setPoint(ball.at);
      ball.send(to.set(ATTACK_X, ATTACK_Y, this.hitZ), this.hit - SET, 1.4);
    }
    if (this.at(this.hit, before)) {
      ball.at.set(ATTACK_X, ATTACK_Y, this.hitZ);
      const time = tmp.subVectors(this.landing, ball.at).length() / 16.5;
      ball.send(this.landing, time, 34);
      this.cross = this.hit + (time * (ATTACK_X - HANDS_X)) / (ATTACK_X - this.landing.x);
    }
    if (this.at(this.cross, before)) this.decide();
    if (this.outcome === "touch" && this.at(this.digTime, before)) {
      ball.at.copy(this.dig);
      ball.send(to.set(-1.6, 2.6, this.dig.z * 0.25), 1.25, 2);
    }
  }

  /** Everything follows from where her hands are when the ball arrives. */
  private judge(): Outcome {
    const { five, lane } = this;
    const off = this.crossZ - five.z;
    const height = five.air;
    if (this.drifting) return "net";
    if (Math.abs(off) > 0.68) return "spot";
    if (height < 0.1) return this.jumped && this.load < 0 && !five.grounded ? (five.flight > 0.5 ? "early" : "late") : this.jumped && this.load < 0 ? "early" : "late";
    if (Math.abs(off) <= 0.31 && height >= 0.25) return "block";
    // Off the outside hand the ball leaves the court; off the inside one it stays playable.
    return lane !== 0 && off * lane > 0.31 ? "out" : "touch";
  }

  private decide() {
    const { ball, five } = this;
    const outcome = this.judge();
    this.outcome = outcome;
    const off = clamp(this.crossZ - five.z, -0.5, 0.5);
    ball.at.x = HANDS_X + 0.1;
    const { velocity } = ball;
    if (outcome === "block") {
      const inward = this.lane === 0 ? spread(1.6) : -this.lane * (0.6 + Math.random());
      velocity.set(6.4 + Math.random() * 1.4, -4.4 - Math.random(), off * 5 + inward);
      ball.spin.set(4, spread(6), 14);
      this.strike(1);
      this.hitch = this.calm ? 0 : 0.09;
      this.slowed = this.calm ? 0 : 0.45;
    } else if (outcome === "touch") {
      this.digger = this.crossZ + spread(0.2) < 0 ? 0 : 1;
      this.dig.set(-2.15, 0.86, clamp(this.crossZ * 0.72, -2, 2) + (this.digger ? 0.35 : -0.35));
      this.digTime = this.cross + 1.02;
      ball.at.x = HANDS_X - 0.05;
      ball.send(this.dig, 1.02, 9);
      this.strike(0.35);
    } else if (outcome === "out") {
      velocity.set(-2.6, 3.4, this.lane * 7.2);
      ball.spin.set(18 * this.lane, 6, 0);
      ball.loose = true;
      this.strike(0.45);
    }
    ball.loose ||= outcome === "block";
    report(outcome, this.lane);
  }

  private strike(strength: number) {
    this.impact.at.copy(this.ball.at);
    this.impact.strength = strength;
    this.impact.age = 0;
  }

  /* ---------- The players ---------- */

  private players(dt: number) {
    this.moveFive(dt);
    this.mates.forEach((mate, i) => this.moveMate(mate, i ? 1 : -1, dt));
    this.diggers.forEach((digger, i) => this.moveDigger(digger, i, dt));
    this.moveSetter(dt);
    this.hitters.forEach((hitter, i) => this.moveHitter(hitter, (i - 1) as Lane, dt));
    this.movePasser(dt);
    for (const one of this.everyone) {
      one.look.copy(this.ball.at);
      one.update(dt);
    }
  }

  /** Hands go up on her own side, then over the tape, and shade towards the ball. */
  private press(one: Athlete, z: number, dt: number) {
    const tip = 2.02 + one.air;
    const over = ease(span(tip, COURT.netTop - 0.12, COURT.netTop + 0.12));
    const gap = 0.095;
    const shade = clamp(z - one.z, -0.16, 0.16) * over;
    one.hold.forEach((hold, i) => {
      hold.at.set(one.x + mix(0.24, HANDS_X - one.x, over), 1.98 + one.air * 1.02, one.z + shade + (i ? gap : -gap));
      hold.weight += ((one.air > 0.05 ? 1 : 0) - hold.weight) * (1 - Math.exp(-20 * dt));
    });
  }

  private moveFive(dt: number) {
    const { five, t } = this;
    const input = getInput();
    let goal = clamp(input.z, -REACH, REACH);
    // Close enough to the right place, her footwork does the rest.
    if (t > SET && !this.outcome && Math.abs(goal - this.crossZ) < 1.15) goal = mix(goal, this.crossZ, 0.55);

    if (input.jump > 0) {
      this.waiting = input.jump;
      takeJump();
    }
    if (five.grounded && this.load < 0) {
      if (this.outcome === "block") five.goTo(BLOCK_X - 0.25, five.z, dt, 1.5);
      else five.goTo(BLOCK_X, goal, dt, 5.8, 32);
      if (this.waiting > 0) {
        const there = Math.abs(goal - five.z) < 0.4;
        this.waiting -= dt;
        if ((there || this.waiting <= 0) && !this.outcome) {
          this.waiting = 0;
          this.load = 0;
          this.loadTime = t > this.hit - 0.28 ? JUMP.late : JUMP.load;
          this.drifting = Math.abs(goal - five.z) > 0.8 && Math.abs(five.vz) > 2.2 && t > SET - CUE;
        }
      }
    }
    if (this.load >= 0) {
      this.load += dt;
      const brake = Math.exp(-(this.drifting ? 2 : 16) * dt);
      five.vz *= brake;
      five.vx *= brake;
      if (this.load >= this.loadTime) {
        this.load = -1;
        this.jumped = true;
        five.jump(JUMP.height, JUMP.time);
        if (this.drifting) five.vx = 0.55;
      }
    }
    if (this.drifting && !this.tangled && five.air > 0.3) {
      this.tangled = true;
      Object.assign(this.ripple, { z: five.z, force: 0.9 });
    }

    const speed = five.vz;
    five.face = five.grounded && Math.abs(speed) > 1.4 ? -clamp(speed / 4.5, -1, 1) * 0.95 : 0;
    this.press(five, this.ball.at.z, dt);
    const won = this.outcome === "block";
    if (five.air > 0.03) five.aim(won && five.flight > 0.72 ? POSES.cheer : POSES.block, 20, dt);
    else if (this.load >= 0) five.aim(POSES.load, 26, dt);
    else if (won && t > this.cross + 0.4) {
      five.face = this.crossZ > 0 ? -0.9 : 0.9;
      five.aim(POSES.cheer, 13, dt);
    } else if (this.outcome && this.outcome !== "touch" && t > this.cross + 0.45) five.aim(POSES.drop, 7, dt);
    else if (Math.abs(speed) > 1.2) five.aim(POSES.shuffle, 14, dt);
    else five.aim(t > this.hit - 0.75 && !this.outcome ? POSES.load : POSES.ready, 9, dt);
  }

  private moveMate(mate: Athlete, wing: 1 | -1, dt: number) {
    const { t, lane, hit } = this;
    const mine = lane === wing;
    const known = t > SET + 0.12;
    mate.face = 0;
    if (known && !mine && !this.outcome && lane !== 0) mate.goTo(-2.3, wing * 2.6, dt, 3.4);
    else if (this.outcome === "block" && t > this.cross + 0.45) {
      mate.goTo(this.five.x - 0.35, this.five.z + wing * 0.85, dt, 3.6);
      mate.face = wing * 1.1;
    } else {
      // Room for number 5 when she waits on that side.
      const base = Math.max(3, this.five.z * wing + 0.72);
      mate.goTo(mine && known ? BLOCK_X : -0.75, wing * (mine && known ? WING_MATE : base), dt, 3);
    }
    const up = hit - JUMP.time * 0.47;
    if (mine && !this.outcome && mate.grounded && t > up && t < up + 0.1) mate.jump(0.44, JUMP.time);
    this.press(mate, mate.z, dt);
    if (mate.air > 0.03) mate.aim(POSES.block, 20, dt);
    else if (this.outcome === "block" && t > this.cross + 0.3) mate.aim(mate.hold[0].at.distanceTo(this.five.wrists[0]) < 1.6 ? POSES.embrace : POSES.cheer, 11, dt);
    else if (mine && known && !this.outcome) mate.aim(t > up - 0.3 ? POSES.load : POSES.shuffle, 14, dt);
    else mate.aim(known && !mine && !this.outcome ? POSES.low : POSES.ready, 8, dt);
  }

  private moveDigger(digger: Athlete, i: number, dt: number) {
    const { t, outcome } = this;
    const wing = i ? 1 : -1;
    digger.face = 0;
    digger.hold.forEach((hold) => (hold.weight *= Math.exp(-14 * dt)));
    if (outcome === "touch" && i === this.digger) {
      const [x, z] = [this.dig.x - 0.5, this.dig.z];
      digger.goTo(t < this.digTime + 0.2 ? x : -3, z, dt, 5.4, 26);
      const left = this.digTime - t;
      if (left > 0.4) digger.aim(POSES.run, 12, dt);
      else digger.aim(left > -0.02 ? POSES.dig : left > -0.3 ? POSES.digLift : POSES.ready, 16, dt);
      return;
    }
    if (outcome === "block") {
      if (t > this.cross + 0.35) digger.goTo(-2.6, wing * 2.4 + this.five.z * 0.3, dt, 3);
      digger.aim(POSES.cheer, 9, dt);
      return;
    }
    const chase = outcome !== null && outcome !== "touch" && outcome !== "out" && t < this.cross + 0.6 && this.landing.z * wing > -0.4;
    digger.goTo(chase ? -5.1 : -4.1, chase ? this.landing.z : wing * 3, dt, chase ? 5 : 2.6);
    digger.aim(chase ? POSES.dig : outcome && t > this.cross + 0.6 ? POSES.drop : POSES.low, 8, dt);
  }

  private moveSetter(dt: number) {
    const { setter, t, lane } = this;
    const cue = t > SET - CUE;
    setter.face = -Math.PI / 2 - 0.08;
    if (t < SET + 0.35) setter.goTo(1.02, -1.05, dt, 2.6);
    else setter.goTo(2, -0.7 + lane * 0.6, dt, 1.8);
    if (lane === 0 && t > SET - 0.31 && t < SET && setter.grounded) setter.jump(0.32, 0.6);
    const near = ease(span(t, SET - 0.3, SET - 0.06)) * (1 - ease(span(t, SET + 0.02, SET + 0.12)));
    this.setPoint(tmp);
    setter.hold.forEach((hold, i) => {
      // Facing +z, her right hand is on the net side.
      hold.at.set(tmp.x + (i ? -0.11 : 0.11), tmp.y - 0.17, tmp.z - (lane === -1 ? -0.02 : 0.07));
      hold.weight = near;
    });
    if (t < SET - 0.75) setter.aim(POSES.ready, 8, dt);
    else if (!cue) setter.aim(POSES.setWait, 11, dt);
    else if (t < SET - 0.05) setter.aim(lane === -1 ? POSES.setBackWait : lane === 1 ? POSES.setFrontWait : setter.grounded ? POSES.setWait : POSES.setQuick, 13, dt);
    else if (t < SET + 0.55) setter.aim(lane === -1 ? POSES.setBack : lane === 0 ? POSES.setQuick : POSES.setFront, 19, dt);
    else setter.aim(t < this.hit ? POSES.ready : POSES.low, 7, dt);
  }

  private moveHitter(hitter: Athlete, wing: Lane, dt: number) {
    const { t, hit, lane, outcome } = this;
    const mine = wing === lane;
    const [homeX, homeZ] = wing === 0 ? [3.3, 0.7] : [3.9, wing * 3.9];
    const takeoff = hit - 0.35;
    const start = takeoff - 0.95;
    hitter.face = Math.PI;
    hitter.hold[0].weight = 0;
    const arm = hitter.hold[1];
    arm.weight = 0;
    if (!mine) {
      // Everyone comes in, so only the setter gives the answer.
      const fake = t > SET - 0.25 && t < hit + 0.3;
      hitter.goTo(fake ? homeX - 1.35 : homeX, fake ? homeZ * 0.93 : homeZ, dt, fake ? 3.2 : 2.6, 11);
      const pace = Math.hypot(hitter.vx, hitter.vz);
      hitter.aim(pace > 1.2 ? POSES.run : t > hit && t < hit + 1.2 ? POSES.low : POSES.stand, 8, dt);
      return;
    }
    if (t < start) {
      hitter.goTo(homeX, homeZ, dt, 3);
      hitter.aim(t > start - 0.4 ? POSES.ready : POSES.stand, 7, dt);
    } else if (t < takeoff) {
      const s = span(t, start, takeoff);
      const k = s ** 1.65;
      hitter.carry(mix(homeX, 1.2, k), mix(homeZ, this.hitZ + 0.16, k), dt);
      hitter.aim(s > 0.62 ? POSES.plant : POSES.run, s > 0.62 ? 20 : 11, dt);
    } else if (hitter.grounded && t < takeoff + 0.12) {
      hitter.vx = -0.62;
      hitter.vz = 0;
      hitter.jump(0.56, 0.7);
    } else if (!hitter.grounded) {
      if (t < hit - 0.2) hitter.aim(POSES.rise, 20, dt);
      else if (t < hit - 0.05) hitter.aim(POSES.cock, 26, dt);
      else hitter.aim(t < hit + 0.05 ? POSES.hit : POSES.follow, 32, dt);
      arm.at.set(ATTACK_X + 0.1, ATTACK_Y - 0.1, this.hitZ);
      arm.weight = ease(span(t, hit - 0.07, hit)) * (1 - ease(span(t, hit + 0.02, hit + 0.08)));
    } else {
      hitter.goTo(1.9, hitter.z, dt, 2);
      const lost = outcome === "block" && t > this.cross + 0.5;
      hitter.aim(t < hit + 0.55 ? POSES.load : lost ? POSES.drop : outcome === "touch" || outcome === "block" ? POSES.ready : POSES.cheer, 9, dt);
    }
  }

  private movePasser(dt: number) {
    const { passer, t } = this;
    passer.face = Math.PI;
    passer.goTo(t < PASS + 0.4 ? 6.3 : 4.6, t < PASS + 0.4 ? 1 : 0.8 + this.lane * 0.8, dt, 2.6);
    if (t < PASS - 0.02) passer.aim(POSES.dig, 15, dt);
    else if (t < PASS + 0.32) passer.aim(POSES.digLift, 15, dt);
    else passer.aim(t < this.hit - 0.2 ? POSES.run : POSES.low, 6, dt);
  }

  /* ---------- Before and after ---------- */

  /** Ball above the setter, everyone in place, nothing decided yet. */
  private idle(dt: number) {
    this.outcome = null;
    this.spare.visible = false;
    this.ball.at.set(1.15, 3.35, -0.75);
    this.ball.velocity.set(0, 0, 0);
    this.impact.age = 9;
    this.lane = 1;
    this.five.goTo(-1.7, 0, dt);
    this.mates.forEach((mate, i) => mate.goTo(-0.75, i ? 3 : -3, dt));
    this.diggers.forEach((digger, i) => digger.goTo(-4.1, i ? 3 : -3, dt));
    this.setter.goTo(1.02, -1.05, dt);
    this.hitters.forEach((hitter, i) => hitter.goTo(i === 1 ? 2.7 : 3.4, i === 1 ? 0.6 : (i - 1) * 3.8, dt));
    this.passer.goTo(5.6, 1, dt);
    for (const one of this.everyone) {
      one.hold.forEach((hold) => (hold.weight = 0));
      one.aim(this.diggers.includes(one) ? POSES.low : one === this.setter ? POSES.setWait : one === this.five ? POSES.calm : POSES.ready, 9, dt);
      if (one === this.five) one.look.copy(VISITOR);
      else one.look.copy(this.ball.at);
      one.update(dt);
    }
    // She greets the visitor, then turns to the net as the first ball is played.
    this.five.face = Math.PI;
    this.mates[0].face = this.mates[1].face = 0;
    this.setter.face = -Math.PI / 2 - 0.08;
  }

  /** After the last ball her team comes together and turns to the visitor, whatever the score. */
  private epilogue(dt: number) {
    this.advance(this.ball, dt);
    if (this.spare.visible) this.advance(this.spare, dt);
    const { five } = this;
    const z = clamp(five.z, -1.4, 1.4);
    five.goTo(-2.7, z, dt, 2.6);
    five.face = Math.PI;
    [...this.mates, ...this.diggers].forEach((mate, i) => {
      const wing = i % 2 ? 1 : -1;
      const back = i > 1;
      mate.goTo(back ? -2 : -1.6, z + wing * (back ? 0.78 : 1.55), dt, 4.4);
      mate.face = Math.PI - wing * 0.3;
      mate.aim(this.rest < 2.8 ? POSES.joy : POSES.calm, this.rest < 2.8 ? 7 + i : 5, dt);
    });
    this.rest += dt;
    five.aim(this.rest < 2.8 ? POSES.joy : POSES.calm, this.rest < 2.8 ? 10 : 5, dt);
    for (const one of [this.setter, ...this.hitters, this.passer]) {
      one.goTo(Math.max(one.x, 2), one.z, dt, 1.5);
      one.aim(POSES.stand, 5, dt);
    }
    for (const one of this.everyone) {
      one.hold.forEach((hold) => (hold.weight *= Math.exp(-12 * dt)));
      if (one.x < 0) one.look.copy(VISITOR).setZ(z);
      else one.look.set(five.x, 1.7, five.z);
      one.update(dt);
    }
  }
}

let kept: Rally | null = null;
/** The scene is taken down when it is scrolled far away. The rally waits here and goes on. */
export const openRally = () => (kept?.current ? kept : (kept = new Rally()));
