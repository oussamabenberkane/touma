import { useRef, useState } from "react";
import { COURT, TEAM, type Vec3 } from "@/lib/court/geometry";
import type { Shot } from "../../shots";
import type { Slot } from "../../store";
import { POSES, newFigure, place, setPose, type Figure } from "../figures";
import {
  CourtLines, Dots, Light, Net, SceneBall, ShadowFloor, Slab, Team, aim, arc, between, clamp, kit, mix, smooth, span,
  useCamera, useScene, useSlot,
} from "../kit";

/** Same frame as the still picture: the whole court from above. */
const WIDE: Shot = { eye: [-12.5, 13.5, 12], target: [-0.6, 0, 0], focal: 1050, center: [500, 430], view: [1000, 860] };
/** Behind number 5's shoulder, as she rises to the ball. */
const CLOSE: Shot = { eye: [-7.6, 4.1, 4.6], target: [-0.7, 2.1, 0.2], focal: 1420, center: [520, 400], view: [1000, 860] };

const SERVE: Vec3 = [7, 3.2, -1.4];
const PASS: Vec3 = [TEAM[6][0] + 0.55, 0.95, TEAM[6][2]];
const SET: Vec3 = [TEAM[2][0], 2.25, TEAM[2][2]];
const HIT: Vec3 = [-0.6, 2.98, 0.22];
const T = { pass: 1.1, set: 2.35, hit: 3.7 };

const passPath = (out: Parameters<typeof arc>[0], t: number) => arc(out, PASS, SET, 2.4, t);
const setPath = (out: Parameters<typeof arc>[0], t: number) => arc(out, SET, HIT, 0.9, t);

/** The set slows down on its way to her, and the moment hangs in the air. */
const reach = (t: number) => {
  const u = span(t, T.set, T.hit);
  return 1 - (1 - u) ** 1.9;
};

function direct(figures: Figure[], five: Figure, t: number, leave: number, still: number) {
  const [server, setter, wing, back, libero] = figures;
  setPose(libero, POSES.ready, POSES.dig, smooth(span(t, 0.5, 1.0)) - 0.8 * smooth(span(t, 1.4, 2)));
  setPose(setter, POSES.ready, POSES.set, smooth(span(t, 1.5, 2.2)) - 0.75 * smooth(span(t, 2.7, 3.5)));
  setPose(wing, POSES.ready, POSES.run, 0.8 * smooth(span(t, 2.2, 2.9)) - 0.6 * smooth(span(t, 3, 3.6)));
  place(wing, mix(TEAM[4][0] - 1.6, TEAM[4][0], smooth(span(t, 1.9, 3.3))), 0, TEAM[4][2]);
  [server, back].forEach((figure, i) => setPose(figure, POSES.ready, POSES.stand, 0.25 + 0.2 * Math.sin(still * 1.1 + i * 2)));

  const run = smooth(span(t, 1.75, 2.75));
  const rise = 1 - (1 - span(t, 2.7, 3.7)) ** 2.2;
  const swing = smooth(leave / 0.12);
  const land = smooth(span(leave, 0.14, 0.5));
  const x = mix(-3.9, -1.15, run) + 0.22 * rise;
  if (t < 2.6) setPose(five, POSES.ready, POSES.run, Math.sin(run * Math.PI) * 0.95);
  else if (swing <= 0) setPose(five, POSES.ready, POSES.cock, smooth(span(t, 2.6, 3.35)));
  else if (land <= 0) setPose(five, POSES.cock, POSES.hit, swing);
  else setPose(five, POSES.hit, POSES.ready, land);
  place(five, x, 1.02 * rise * (1 - land) + (rise > 0.98 ? Math.sin(still * 1.3) * 0.02 * (1 - land) : 0), 0.05 + 0.1 * run);
  five.yaw = 0.42 * rise * (1 - land);
  five.sway = 0.05 * Math.sin(still * 1.6) + 0.12 * (1 - land) * rise;
}

/** A pass, a set, and number 5 above the net. Scrolling on plays her attack. */
export function OpeningScene() {
  const camera = useCamera();
  const slot = useSlot();
  const k = kit();
  const began = useRef({ at: slot.time, taps: slot.taps });
  const [five] = useState(() => newFigure([-3.9, 0, 0.05], k.color.violet, k.color.lilacDeep));
  const [team] = useState(() => [
    ...([1, 2, 4, 5, 6] as const).map((p) =>
      newFigure(TEAM[p], k.color.floor, k.color.lilacDeep, POSES.ready, p === 2 ? 0.35 : 0)),
    five,
  ]);
  const clock = (s: Slot) => s.time - began.current.at;

  useScene((s) => {
    if (s.taps !== began.current.taps) began.current = { at: s.time, taps: s.taps };
    const t = clock(s);
    direct(team, five, t, s.leave, s.time);
    const push = smooth(span(t, 0.9, 3.9));
    aim(camera, between(WIDE, CLOSE, push), s.yaw + 0.05 * Math.sin(s.time * 0.22) * push, s.pitch);
  });

  return (
    <>
      <Light from={[-7, 13, 6]} />
      <Slab x={0} z={0} w={2 * COURT.halfLength} d={2 * COURT.halfWidth} y={-0.004} material="lilac" />
      <Slab x={0} z={0} w={6} d={2 * COURT.halfWidth} y={0} material="lilacDeep" />
      <CourtLines />
      <ShadowFloor />
      <Net />
      <Team figures={team} five={five} />
      <Dots path={passPath} count={34} size={0.024} reveal={(s) => span(clock(s), T.pass, T.set) * (1 - smooth(span(clock(s), T.set + 0.2, T.set + 1)))} />
      <Dots path={setPath} count={24} size={0.022} reveal={(s) => reach(clock(s)) * 0.88} />
      <SceneBall
        radius={0.24}
        follow={(at, s) => {
          const t = clock(s);
          if (t < T.pass) arc(at, SERVE, PASS, 1.2, clamp(t / T.pass));
          else if (t < T.set) arc(at, PASS, SET, 2.4, span(t, T.pass, T.set));
          else arc(at, SET, HIT, 0.9, reach(t));
          if (t > T.hit) at.y += 0.02 * Math.sin((t - T.hit) * 1.3);
        }}
      />
    </>
  );
}
