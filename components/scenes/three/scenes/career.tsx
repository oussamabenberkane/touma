import { useRef } from "react";
import type { Group, Vector3 } from "three";
import type { Shot } from "../../shots";
import { Dots, Light, SceneBall, ShadowFloor, Slab, aim, kit, mix, smooth, span, useCamera, useScene } from "../kit";

/** 100 pixels per metre, floor at 372, like the still. */
const SHOT: Shot = { eye: [6, 3.6, 16], target: [6, 1.62, 0], focal: 1612, center: [600, 210], view: [1200, 420] };
const R = 0.42;
const LANDINGS = [0.4, 2.2, 4.8, 8.2];
const HEIGHTS = [0.75, 1.45, 2.15];
const STEPS = 3.62;

/** One bounce after another, each higher than the last. `t` runs over the whole path. */
const bounce = (out: Vector3, t: number) => {
  const at = Math.min(STEPS, t * STEPS);
  const i = Math.min(3, Math.floor(at));
  const f = at - i;
  if (i === 3) {
    const g = f / 0.62;
    return out.set(mix(LANDINGS[3], 10.7, g), R + 2.45 * (1 - (1 - g) ** 2), 0);
  }
  return out.set(mix(LANDINGS[i], LANDINGS[i + 1], f), R + 4 * HEIGHTS[i] * f * (1 - f), 0);
};

export function CareerScene() {
  const camera = useCamera();
  const marks = useRef<Group>(null);
  const k = kit();
  useScene((slot) => {
    aim(camera, SHOT);
    marks.current?.children.forEach((mark, i) => {
      const size = 0.001 + 0.3 * smooth(span(slot.scroll * STEPS, i - 0.02, i + 0.25));
      mark.scale.set(size, 0.02, size);
    });
  });
  return (
    <>
      <Light from={[2, 12, 6]} size={8} />
      <Slab x={6} z={0} w={30} d={0.09} material="violet" y={0.01} />
      <ShadowFloor opacity={0.24} />
      <group ref={marks}>
        {LANDINGS.map((x) => <mesh key={x} geometry={k.tube} material={k.violet} position={[x, 0.02, 0]} dispose={null} />)}
      </group>
      <Dots path={bounce} count={110} size={0.024} tone="violet" reveal={(slot) => slot.scroll} />
      <SceneBall radius={R} follow={(at, slot) => bounce(at, slot.scroll)} />
    </>
  );
}
