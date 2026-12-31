import { useRef } from "react";
import type { Vector3 } from "three";
import type { Vec3 } from "@/lib/court/geometry";
import type { Shot } from "../../shots";
import { CourtLines, Dots, Light, Net, SceneBall, aim, arc, useCamera, useScene } from "../kit";

const SHOT: Shot = { eye: [-9, 9, 15], target: [1, 0.8, 0], focal: 860, center: [400, 330], view: [800, 600] };
const FROM: Vec3 = [-7.5, 1, 1];
const TO: Vec3 = [5.2, 1.2, -0.6];
/** The still picture stops the flight here, past the net. */
const REST = 19 / 24;
const pass = (out: Vector3, t: number) => arc(out, FROM, TO, 3.4, t * REST);

/** The ball crosses the net: over to the scout. It plays once, when the ball arrives. */
export function ContactScene() {
  const camera = useCamera();
  const flown = useRef(0);
  useScene((slot, dt) => {
    aim(camera, SHOT, 0.12 * (1 - flown.current));
    if (slot.arrive < 0.9) flown.current = 0;
    else if (slot.arrive >= 1 && flown.current < 1) {
      flown.current = Math.min(1, flown.current + dt / 2.4);
      keepDrawing(slot);
    }
  });
  const progress = () => 1 - (1 - flown.current) ** 2;
  return (
    <>
      <Light from={[-5, 12, 6]} />
      <CourtLines material="floor" />
      <Net tone="floor" opacity={0.5} />
      <Dots path={pass} count={52} size={0.05} tone="floor" reveal={progress} />
      <SceneBall radius={0.6} follow={(at) => pass(at, progress())} />
    </>
  );
}
const keepDrawing = (slot: { wake: number }) => {
  slot.wake = performance.now() + 200;
};
