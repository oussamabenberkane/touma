import { useMemo, useRef, useState } from "react";
import type { Group, Vector3 } from "three";
import { COURT, TEAM, type Vec3 } from "@/lib/court/geometry";
import type { Shot } from "../../shots";
import { POSES, newFigure, place, setPose, type Figure } from "../figures";
import {
  CourtLines, Dots, Light, Net, SceneBall, ShadowFloor, Slab, Team, aim, arc, between, clamp, kit, mix, smooth, span,
  useCamera, useScene, useSlot,
} from "../kit";

/** From straight above, like the still, then leaning in to see the players. */
const ABOVE: Shot = { eye: [0, 22, 0.6], target: [0, 0, 0], focal: 1408, center: [640, 330], view: [960, 660] };
const LEAN: Shot = { eye: [-4.6, 13.5, 13.5], target: [-1.5, 0.3, 0], focal: 1330, center: [500, 330], view: [960, 660] };

const DIG: Vec3 = [TEAM[6][0] + 0.55, 0.95, TEAM[6][2]];
const HAND: Vec3 = [TEAM[2][0], 2.25, TEAM[2][2]];
const HIT: Vec3 = [-0.5, 2.95, 0.4];
const SPOT: Vec3 = [3.6, 0.24, -2.9];
const OUT: Vec3 = [8.4, 2.6, -4.2];
/** Seconds: the ball reaches the setter, time slows, one option is chosen, she attacks, the ball lands. */
const T = { set: 1.4, choose: 4.4, hit: 5.5, land: 5.95, out: 6.8, end: 9.4 };
const OPTIONS: { to: Vec3; lift: number }[] = [
  { to: [TEAM[4][0] + 0.6, 2.7, TEAM[4][2]], lift: 1.7 },
  { to: [-3.2, 2.8, -0.9], lift: 1.2 },
  { to: [-3.3, 2.7, 3], lift: 0.9 },
  { to: HIT, lift: 0.45 },
];

/** Follows the set. While time is slow it only covers a sliver of the way. */
const setProgress = (t: number) => 0.09 * smooth(span(t, T.set, T.choose)) + 0.91 * span(t, T.choose, T.hit);

function follow(at: Vector3, t: number) {
  if (t < T.set) arc(at, DIG, HAND, 2.1, t / T.set);
  else if (t < T.hit) arc(at, HAND, HIT, 0.45, setProgress(t));
  else if (t < T.land) arc(at, HIT, SPOT, 0, span(t, T.hit, T.land));
  else if (t < T.out) arc(at, SPOT, OUT, 0.8, span(t, T.land, T.out));
  else arc(at, OUT, DIG, 2.6, span(t, T.out, T.end));
}

function direct(team: Figure[], five: Figure, rivals: Figure[], t: number) {
  const [server, setter, wing, back, libero] = team;
  const digging = smooth(span(t, T.end - 0.5, T.end)) + (t < 1 ? 1 - smooth(t / 0.8) : 0);
  setPose(libero, POSES.ready, POSES.dig, clamp(digging));
  setPose(setter, POSES.ready, POSES.set, smooth(span(t, 0.7, T.set)) - smooth(span(t, T.choose + 0.3, T.choose + 1)));
  const ready = smooth(span(t, 1, 2)) - smooth(span(t, 5, 6));
  [server, wing, back].forEach((figure) => setPose(figure, POSES.stand, POSES.ready, 0.4 + 0.6 * ready));
  const run = smooth(span(t, 0.6, T.choose + 0.3)) - smooth(span(t, 6.6, 8.2));
  const up = Math.sin(Math.PI * span(t, T.choose + 0.35, T.hit + 0.45));
  if (t < T.choose + 0.2) setPose(five, POSES.ready, POSES.run, 0.5 * smooth(span(t, 0.6, 1.4)));
  else if (t < T.hit - 0.1) setPose(five, POSES.run, POSES.cock, smooth(span(t, T.choose + 0.2, T.hit - 0.2)));
  else if (t < T.hit + 0.15) setPose(five, POSES.cock, POSES.hit, smooth(span(t, T.hit - 0.1, T.hit + 0.05)));
  else setPose(five, POSES.hit, POSES.ready, smooth(span(t, T.hit + 0.15, T.hit + 0.6)));
  place(five, mix(-3.1, -0.95, run), 0.75 * Math.max(0, up), 0.25);
  // The other side has already committed to the wing. The middle is open.
  const lured = smooth(span(t, 1.7, 3.6)) - smooth(span(t, 6.8, 8.4));
  rivals.forEach((figure, i) => {
    const jump = Math.max(0, Math.sin(Math.PI * span(t, T.choose + 0.3 + i * 0.05, T.hit + 0.4)));
    place(figure, 0.85, i < 2 ? jump * 0.5 : 0, mix([-2.6, 0.2, 2.8][i], [-3.5, -2.75, 1.9][i], lured));
    setPose(figure, POSES.ready, POSES.block, i < 2 ? Math.max(jump, 0.25 * lured) : 0.15);
  });
}

function Option({ index }: { index: number }) {
  const { to, lift } = OPTIONS[index];
  const path = useMemo(() => (out: Vector3, t: number) => arc(out, HAND, to, lift, t), [to, lift]);
  const chosen = index === OPTIONS.length - 1;
  const from = T.set + 0.15 + index * 0.55;
  return (
    <Dots
      path={path} count={chosen ? 13 : 26} size={chosen ? 0.065 : 0.05} tone={chosen ? "ink" : "violet"}
      reveal={(slot) => {
        const t = slot.time % T.end;
        const shown = smooth(span(t, from, from + 0.6));
        return chosen ? shown * (t < T.land ? 1 : 0) : shown * (1 - smooth(span(t, T.choose - 0.35, T.choose + 0.1)));
      }}
    />
  );
}

/** One second, seen slowly: every option appears, she is the one that solves it. */
export function PlayScene() {
  const camera = useCamera();
  const { lite } = useSlot();
  const k = kit();
  const ring = useRef<Group>(null);
  const [five] = useState(() => newFigure([-3.1, 0, 0.25], k.color.violet, k.color.lilacDeep));
  const [team] = useState(() => [
    ...([1, 2, 4, 5, 6] as const).map((p) =>
      newFigure(TEAM[p], k.color.floor, k.color.lilacDeep, POSES.ready, p === 2 ? 0.5 : 0)),
    five,
  ]);
  const [rivals] = useState(() =>
    [-2.6, 0.2, 2.8].map((z) => newFigure([0.85, 0, z], k.color.lilacDeep, k.color.floor, POSES.ready, Math.PI)));
  const [everyone] = useState(() => (lite ? team : [...team, ...rivals]));

  useScene((slot) => {
    const t = slot.time % T.end;
    direct(team, five, rivals, t);
    const slow = smooth(span(t, T.set - 0.2, T.set + 0.7)) - smooth(span(t, T.choose, T.hit));
    aim(camera, between(ABOVE, LEAN, 0.25 + 0.75 * smooth(slot.scroll)), slot.yaw + 0.05 * slow, slot.pitch);
    // One turn of the ring is the second she has to decide.
    const beads = ring.current?.children ?? [];
    const lit = span(t, T.set, T.choose - 0.2) * beads.length;
    beads.forEach((bead, i) => {
      bead.visible = i < lit && t < T.choose + 0.15;
    });
  });

  return (
    <>
      <color attach="background" args={[k.color.lilac]} />
      <Light from={[-5, 14, 4]} />
      <Slab x={0} z={0} w={2 * COURT.halfLength} d={2 * COURT.halfWidth} y={-0.002} material="floor" />
      <CourtLines />
      <ShadowFloor opacity={0.22} />
      <Net antennas={false} />
      <group ref={ring} position={[TEAM[2][0], 0.03, TEAM[2][2]]}>
        {Array.from({ length: 24 }, (_, i) => {
          const angle = (i / 24) * Math.PI * 2 - Math.PI / 2;
          return (
            <mesh
              key={i} geometry={k.box} material={k.violet} dispose={null}
              position={[Math.cos(angle) * 0.95, 0, Math.sin(angle) * 0.95]} rotation-y={-angle} scale={[0.26, 0.02, 0.07]}
            />
          );
        })}
      </group>
      {OPTIONS.map((_, i) => <Option key={i} index={i} />)}
      <Team figures={everyone} five={five} />
      <SceneBall radius={0.27} follow={(at, slot) => follow(at, slot.time % T.end)} />
    </>
  );
}
