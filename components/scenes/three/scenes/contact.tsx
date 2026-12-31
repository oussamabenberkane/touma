import { useRef } from "react";
import type { Vector3 } from "three";
import { PASS, contactShot } from "../../shots";
import { CourtLines, Dots, Light, Net, SceneBall, aim, arc, useCamera, useScene } from "../kit";

/** The still picture stops the flight here, past the net. */
const REST = 19 / 24;
const pass = (out: Vector3, t: number) => arc(out, PASS.from, PASS.to, PASS.lift, t * REST);

/** The ball crosses the net: over to the scout. It plays once, when the ball arrives. */
export function ContactScene() {
  const camera = useCamera();
  const flown = useRef(0);
  useScene((slot, dt) => {
    aim(camera, contactShot(0.12 * (1 - flown.current)));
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
