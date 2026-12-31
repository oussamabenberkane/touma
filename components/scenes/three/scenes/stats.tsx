import { useRef } from "react";
import type { Mesh } from "three";
import { COURT } from "@/lib/court/geometry";
import type { Shot } from "../../shots";
import { Light, Net, SceneBall, ShadowFloor, Slab, aim, kit, smooth, span, useCamera, useScene } from "../kit";

/** Face on, close to the still, and wide enough for the scale beside the post. */
const SHOT: Shot = { eye: [-14, 2.3, -4.95], target: [0, 1.75, -4.95], focal: 2400, center: [300, 400], view: [600, 800] };
const SCALE_Z = -6.45;

/** The net face on, with a scale in metres. The ball climbs to just above the tape. */
export function StatsScene() {
  const camera = useCamera();
  const k = kit();
  const level = useRef<Mesh>(null);
  useScene((slot) => {
    aim(camera, SHOT, slot.yaw * 0.9 + 0.1 * (1 - smooth(slot.scroll)), slot.pitch);
    const reach = Math.max(0.001, smooth(span(slot.scroll, 0.25, 0.8)) * (-5.3 - SCALE_Z));
    level.current?.scale.set(0.03, 0.03, reach);
    level.current?.position.set(0, COURT.netTop, SCALE_Z + reach / 2);
  });
  return (
    <>
      <color attach="background" args={[k.color.lilac]} />
      <Light from={[-8, 9, -1]} size={7} />
      <Slab x={3} z={0} w={26} d={40} y={-0.012} material="lilacDeep" />
      <Slab x={0} z={-10} w={0.1} d={40} y={0.004} material="violet" />
      <Slab x={0} z={-COURT.halfWidth} w={18} d={0.1} y={0.004} material="violet" />
      <ShadowFloor opacity={0.22} />
      <Net />
      {Array.from({ length: 36 }, (_, i) => {
        const width = i % 10 === 0 ? 0.34 : i % 5 === 0 ? 0.22 : 0.13;
        return (
          <mesh
            key={i} geometry={k.box} material={k.violet} dispose={null}
            position={[0, i / 10, SCALE_Z + width / 2]} scale={[0.02, i % 10 === 0 ? 0.022 : 0.012, width]}
          />
        );
      })}
      <mesh ref={level} geometry={k.box} material={k.violet} dispose={null} />
      <SceneBall
        radius={0.28}
        follow={(at, slot) => {
          const t = slot.scroll;
          const bounce = Math.abs(Math.sin(t * Math.PI * 1.5));
          at.set(-0.35, 0.28 + (t < 0.667 ? bounce * 1.6 : bounce * 2.6), -4.2 + 0.4 * t);
        }}
      />
    </>
  );
}
