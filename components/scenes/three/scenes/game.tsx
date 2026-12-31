import { useRef, useState } from "react";
import type { Group, Vector3 } from "three";
import { COURT, type Vec3 } from "@/lib/court/geometry";
import { JUMP, LANE_WIDTH, getGame, getLive, tick, timing } from "../../game/game-store";
import { GAME_SHOT } from "../../shots";
import { POSES, newFigure, place, setPose, type Figure } from "../figures";
import {
  CourtLines, Light, Net, SceneBall, ShadowFloor, Slab, Team, aim, arc, clamp, kit, smooth, span, useCamera, useScene,
} from "../kit";

const SETTER: Vec3 = [1.6, 0, 1.2];
const HANDS: Vec3 = [1.5, 2.3, 1.2];
const FROM: Vec3 = [6.5, 1, 0.2];
const hitPoint = (lane: number): Vec3 => [0.55, 2.95, lane * LANE_WIDTH];

function follow(at: Vector3) {
  const { t, target, outcome } = getLive();
  const { toss, hit, end } = timing();
  const from = hitPoint(target);
  if (getGame().phase !== "playing") at.set(1.4, 3.3, 0);
  else if (t < toss) arc(at, FROM, HANDS, 1.8, t / toss);
  else if (t < hit) arc(at, HANDS, from, target === 0 ? 0.7 : 1.1, span(t, toss, hit));
  else if (outcome === "block") arc(at, from, [3.4, 0.24, target * 2.1 + 0.4], 0.15, span(t, hit, hit + (end - hit) * 0.45));
  else arc(at, from, [-6.2, 0.24, target * 1.4], 0, span(t, hit, hit + (end - hit) * 0.4));
}

function direct(five: Figure, setter: Figure, wings: Figure[]) {
  const { t, target, z, jump, lane } = getLive();
  const { toss, hit } = timing();
  const playing = getGame().phase === "playing";
  const air = jump < 0 ? 0 : Math.sin((Math.PI * jump) / JUMP);
  const running = clamp(Math.abs(lane * LANE_WIDTH - z) / 1.2);
  if (jump >= 0) setPose(five, POSES.ready, POSES.block, smooth(air * 1.8));
  else setPose(five, POSES.ready, POSES.set, 0.35 - running * 0.2);
  place(five, -0.62, air * 0.62, z);
  five.sway = clamp((z - lane * LANE_WIDTH) * 0.2, -0.16, 0.16);
  const giving = playing ? smooth(span(t, toss - 0.6, toss)) - smooth(span(t, toss + 0.1, toss + 0.7)) : 0.3;
  setPose(setter, POSES.ready, POSES.set, giving);
  wings.forEach((figure, i) => {
    const mine = playing && i - 1 === target;
    const up = mine ? Math.sin(Math.PI * span(t, hit - 0.4, hit + 0.35)) : 0;
    const near = playing ? smooth(span(t, toss - 0.2, hit - 0.3)) : 0.3;
    place(figure, 3.1 - near * 2, Math.max(0, up) * 0.65, (i - 1) * LANE_WIDTH);
    if (up > 0 && t < hit) setPose(figure, POSES.run, POSES.cock, smooth(up * 1.3));
    else if (up > 0) setPose(figure, POSES.cock, POSES.hit, smooth(span(t, hit, hit + 0.12)));
    else setPose(figure, POSES.ready, POSES.run, near * 0.4);
  });
}

/** Read the setter, move, jump. The rules live in game-store. */
export function GameScene() {
  const camera = useCamera();
  const spots = useRef<Group>(null);
  const k = kit();
  const [five] = useState(() => newFigure([-0.62, 0, 0], k.color.violet, k.color.lilacDeep));
  const [setter] = useState(() => newFigure(SETTER, k.color.floor, k.color.floor, POSES.ready, Math.PI / 2 + 0.6));
  const [wings] = useState(() =>
    [-1, 0, 1].map((lane) => newFigure([3, 0, lane * LANE_WIDTH], k.color.floor, k.color.floor, POSES.ready, Math.PI)));
  const [everyone] = useState(() => [five, setter, ...wings]);
  useScene((slot, dt) => {
    tick(dt);
    direct(five, setter, wings);
    const { z, lane } = getLive();
    aim(camera, { ...GAME_SHOT, eye: [GAME_SHOT.eye[0], GAME_SHOT.eye[1], z * 0.22] });
    spots.current?.children.forEach((spot, i) => spot.scale.set(0.5, 0.02, 0.5).multiplyScalar(i - 1 === lane ? 1.15 : 0.9));
  });
  return (
    <>
      <color attach="background" args={[k.color.floor]} />
      <Light from={[-6, 12, 4]} size={8} />
      <Slab x={0} z={0} w={2 * COURT.halfLength} d={2 * COURT.halfWidth} y={-0.002} material="lilacDeep" />
      <CourtLines width={0.08} />
      <group ref={spots}>
        {[-1, 0, 1].map((lane) => (
          <mesh key={lane} geometry={k.tube} material={k.floor} position={[-0.72, 0.01, lane * LANE_WIDTH]} dispose={null} />
        ))}
      </group>
      <ShadowFloor opacity={0.26} y={0.03} />
      <Net />
      <Team figures={everyone} five={five} />
      <SceneBall radius={0.25} follow={follow} />
    </>
  );
}
