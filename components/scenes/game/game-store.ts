/** Read, move, block: ten balls, three spots. Rules only; the scene draws them. */
export type Outcome = "block" | "early" | "late" | "spot";
export type Lane = -1 | 0 | 1;

export interface Game {
  phase: "idle" | "playing" | "done";
  /** Balls already decided, and how many were blocked. */
  played: number;
  score: number;
  last: Outcome | null;
}

export const TOTAL = 10;
export const JUMP = 0.75;
export const LANE_WIDTH = 2.5;
const TOSS = 1.3;
const REST = 1.4;
const setTime = (round: number) => 1.35 - round * 0.04;

/** Changes every frame, so it is read directly and never through React. */
const live = { t: 0, target: 0 as Lane, lane: 0 as Lane, z: 0, jump: -1, jumped: false, outcome: null as Outcome | null };

let game: Game = { phase: "idle", played: 0, score: 0, last: null };
const listeners = new Set<() => void>();
const update = (next: Partial<Game>) => {
  game = { ...game, ...next };
  listeners.forEach((listener) => listener());
};

export const subscribeGame = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const getGame = () => game;
export const getLive = (): Readonly<typeof live> => live;
export const timing = () => {
  const hit = TOSS + setTime(Math.min(game.played, TOTAL - 1) - (live.outcome ? 1 : 0));
  return { toss: TOSS, hit, end: hit + REST };
};

const nextBall = () => {
  Object.assign(live, {
    t: 0, target: (Math.floor(Math.random() * 3) - 1) as Lane, jumped: false, outcome: null,
  });
};

export function startGame() {
  Object.assign(live, { lane: 0, z: 0, jump: -1 });
  nextBall();
  update({ phase: "playing", played: 0, score: 0, last: null });
}
export const stopGame = () => update({ phase: "idle", last: null });

export const moveTo = (lane: Lane) => {
  live.lane = lane;
};
export const step = (by: -1 | 1) => moveTo(Math.max(-1, Math.min(1, live.lane + by)) as Lane);
export const jump = () => {
  if (game.phase !== "playing" || live.jump >= 0) return;
  live.jump = 0;
  live.jumped = true;
};

function judge(): Outcome {
  if (Math.abs(live.z - live.target * LANE_WIDTH) > 0.9) return "spot";
  if (live.jump >= 0.1 && live.jump <= 0.62) return "block";
  return live.jump > 0.62 || (live.jump < 0 && live.jumped) ? "early" : "late";
}

/** Runs once per drawn frame, so the game waits when it is off screen. */
export function tick(dt: number) {
  if (game.phase !== "playing") return;
  const { hit, end } = timing();
  live.t += dt;
  live.z += (live.lane * LANE_WIDTH - live.z) * (1 - Math.exp(-11 * dt));
  if (live.jump >= 0) live.jump = live.jump + dt > JUMP ? -1 : live.jump + dt;
  if (!live.outcome && live.t >= hit) {
    const outcome = judge();
    live.outcome = outcome;
    update({ played: game.played + 1, score: game.score + (outcome === "block" ? 1 : 0), last: outcome });
  } else if (live.outcome && live.t >= end) {
    if (game.played >= TOTAL) update({ phase: "done" });
    else nextBall();
  }
}
