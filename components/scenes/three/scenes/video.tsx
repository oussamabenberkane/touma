import { useState } from "react";
import type { Vector3 } from "three";
import { COURT, TEAM, type Vec3 } from "@/lib/court/geometry";
import type { Shot } from "../../shots";
import { POSES, newFigure, setPose, type Figure } from "../figures";
import {
  CourtLines, Dots, Light, Net, SceneBall, ShadowFloor, Slab, Team, aim, arc, kit, mix, smooth, useCamera, useScene, useSlot,
} from "../kit";

/** From behind the end line, where match video is usually filmed. */
const SHOT: Shot = { eye: [-17, 5, 0], target: [0, 1.4, 0], focal: 1500, center: [800, 500], view: [1600, 900] };
const FROM: Vec3 = [-8.6, 1.5, -2.9];
const TO: Vec3 = [3.2, 3.3, 1.9];
const serve = (out: Vector3, t: number) => arc(out, FROM, TO, 2.1, t);

function brace(team: Figure[], rivals: Figure[], t: number) {
  team.forEach((figure, i) => setPose(figure, POSES.stand, POSES.ready, 0.5 + 0.5 * smooth(t * 2 - i * 0.12)));
  rivals.forEach((figure, i) => setPose(figure, POSES.ready, i === 4 ? POSES.dig : POSES.ready, smooth(t * 1.6 - 0.6)));
}

/** A rally seen as a match camera sees it. Scrolling sends the serve over the net. */
export function VideoScene() {
  const camera = useCamera();
  const { lite } = useSlot();
  const k = kit();
  const [five] = useState(() => newFigure(TEAM[3], k.color.violet, k.color.lilacDeep));
  const [team] = useState(() => [
    five, ...([1, 2, 4, 5, 6] as const).map((p) => newFigure(TEAM[p], k.color.floor, k.color.lilacDeep)),
  ]);
  const [rivals] = useState(() =>
    ([1, 2, 3, 4, 5, 6] as const).map((p) =>
      newFigure([-TEAM[p][0], 0, -TEAM[p][2]], k.color.lilacDeep, k.color.floor, POSES.ready, Math.PI)));
  const [everyone] = useState(() => (lite ? team : [...team, ...rivals]));
  useScene((slot) => {
    const t = slot.scroll;
    brace(team, rivals, t);
    aim(camera, { ...SHOT, eye: [mix(-17.6, -16, t), mix(5.6, 4.6, t), mix(-0.8, 0.8, t)] });
  });
  return (
    <>
      <color attach="background" args={[k.color.lilac]} />
      <Light from={[-6, 13, 5]} />
      <Slab x={0} z={0} w={2 * COURT.halfLength} d={2 * COURT.halfWidth} y={-0.002} material="floor" />
      <CourtLines />
      <ShadowFloor opacity={0.2} />
      <Net />
      <Team figures={everyone} five={five} />
      <Dots path={serve} count={46} size={0.04} reveal={(slot) => smooth(slot.scroll)} />
      <SceneBall radius={0.26} follow={(at, slot) => serve(at, smooth(slot.scroll))} />
    </>
  );
}
