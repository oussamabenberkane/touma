/** The score and the visitor's input. The rally itself is in three/game and loads later. */
export type Outcome = "block" | "touch" | "out" | "early" | "late" | "spot" | "net";
/** Where the setter sends the ball, seen from behind the block: left, middle, right. */
export type Lane = -1 | 0 | 1;

export interface Game {
  /** "loading": the visitor asked for the game and its code is on the way. */
  phase: "idle" | "loading" | "playing" | "done";
  /** Balls already decided, how many were blocked, and how many a teammate kept in play. */
  played: number;
  blocks: number;
  touches: number;
  last: Outcome | null;
  /** Where that ball went. */
  lane: Lane;
}

export const TOTAL = 10;
/** How far along the net she may move, and where the arrow keys take her. */
export const REACH = 2.75;
const STOPS = [-REACH, 0, REACH];

const fresh: Game = { phase: "idle", played: 0, blocks: 0, touches: 0, last: null, lane: 0 };
let game: Game = fresh;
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
export const idleGame = fresh;

/** Read every frame, so it never goes through React. */
const input = { run: 0, z: 0, jump: 0, held: false };
export const getInput = (): Readonly<typeof input> => input;
export const takeJump = () => {
  input.jump = 0;
};

/** The players finish their movement after the last ball. */
let restless = 0;
export const isGameMoving = () => game.phase === "loading" || game.phase === "playing" || performance.now() < restless;

export function startGame() {
  Object.assign(input, { run: input.run + 1, z: 0, jump: 0, held: false });
  update({ ...fresh, phase: "loading" });
}
/** Called by the scene once it can be seen. */
export const beginPlay = () => update({ phase: "playing" });
export const stopGame = () => update(fresh);

let broken = false;
export const isGameBroken = () => broken;
/** The download failed: back to the picture, with a word about it. */
export function breakGame() {
  broken = true;
  update(fresh);
}

/** `held`: a mouse keeps pointing there. Keys and fingers let go, and she returns to the middle. */
export const moveTo = (z: number, held = false) => {
  input.z = Math.max(-REACH, Math.min(REACH, z));
  input.held = held;
};
export const backToBase = () => {
  if (!input.held) input.z = 0;
};
export const step = (by: -1 | 1) => {
  const next = by > 0 ? STOPS.find((stop) => stop > input.z + 0.2) : STOPS.findLast((stop) => stop < input.z - 0.2);
  if (next !== undefined) moveTo(next);
};
/** `patience`: seconds the jump may wait for her to get there. */
export const jump = (patience = 0.3) => {
  if (game.phase === "playing") input.jump = patience;
};

export function report(outcome: Outcome, lane: Lane) {
  update({
    played: game.played + 1,
    blocks: game.blocks + (outcome === "block" ? 1 : 0),
    touches: game.touches + (outcome === "touch" ? 1 : 0),
    last: outcome,
    lane,
  });
}
export function finish() {
  restless = performance.now() + 2500;
  update({ phase: "done" });
}
