import { useEffect, useRef, useState } from "react";
import type { Group } from "three";
import { getGame } from "../../game/game-store";
import { GAME_SHOT, type Shot } from "../../shots";
import { Ball, RADIUS } from "../game/ball";
import { World } from "../game/world";
import { BallModel, aim, ballSpin, kit, mix, useCamera, useScene, useSlot } from "../kit";

const calmly = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Follows number 5 along the net, leans in for the attack, and takes a small knock from a block.
 * Before and after the game it comes closer, because she faces the visitor then.
 */
function film(view: { z: number; lean: number; back: number; near: number }, { rally }: World, slot: { rect: { width: number; height: number } }, dt: number): Shot {
  const { calm, impact, five } = rally;
  const playing = getGame().phase !== "idle";
  const goal = playing ? five.z * (rally.reading ? 0.3 : 1) : 0;
  view.z += (goal - view.z) * (1 - Math.exp(-(calm ? 2.2 : 4.5) * dt));
  view.lean += ((calm ? 0 : rally.tension) - view.lean) * (1 - Math.exp(-5 * dt));
  // A dug ball is played behind the block, so the picture opens up a little.
  view.back += ((rally.outcome === "touch" ? 1 : 0) - view.back) * (1 - Math.exp(-(calm ? 1.5 : 3.5) * dt));
  const { phase } = getGame();
  const close = phase === "done" ? (calm ? 0.5 : 1) : phase === "playing" || calm ? 0 : 0.6;
  view.near += (close - view.near) * (1 - Math.exp(-(phase === "done" ? 1.8 : 5) * dt));
  const { near } = view;
  const knock = calm || impact.strength < 1 ? 0 : Math.exp(-7 * impact.age) * Math.sin(impact.age * 34) * 0.07;
  const { eye, target, focal } = GAME_SHOT;
  const width = 800;
  const height = (width * slot.rect.height) / slot.rect.width;
  return {
    eye: [
      eye[0] + view.lean * 0.55 - view.back * 0.7 + near * 1.3,
      eye[1] - view.lean * 0.18 + view.back * 0.35 + knock * 0.6 - near * 0.85,
      view.z * mix(calm ? 0.3 : 0.5, 0.9, near),
    ],
    target: [target[0], target[1] + five.air * (calm ? 0 : 0.12) - view.back * 0.75 + knock - near * 0.3, view.z * mix(0.72, 1, near)],
    focal: focal * mix(1, 1.06, view.lean),
    center: [width / 2, height * 0.53],
    view: [width, height],
  };
}

function show(group: Group | null, ball: Ball, own: boolean) {
  if (!group) return;
  group.visible = ball.visible;
  group.position.copy(ball.at);
  group.quaternion.copy(own ? ball.turned : ballSpin);
}

/** Read the setter, move, jump. The rules are in game/rally.ts. */
export function GameScene() {
  const camera = useCamera();
  const slot = useSlot();
  const k = kit();
  const [world] = useState(() => new World(k, slot.lite));
  const [view] = useState(() => ({ z: 0, lean: 0, back: 0, near: 0.6 }));
  const ball = useRef<Group>(null);
  const spare = useRef<Group>(null);
  useEffect(() => () => world.dispose(), [world]);
  useScene((now, dt) => {
    world.update(dt, camera, calmly());
    aim(camera, film(view, world, now, dt));
    show(ball.current, world.rally.ball, getGame().phase !== "idle");
    show(spare.current, world.rally.spare, true);
  });
  return (
    <>
      <color attach="background" args={[k.color.lilac]} />
      <primitive attach="fog" object={world.fog} />
      <primitive object={world.root} />
      <group ref={ball} scale={RADIUS}><BallModel /></group>
      <group ref={spare} scale={RADIUS} visible={false}><BallModel /></group>
    </>
  );
}
