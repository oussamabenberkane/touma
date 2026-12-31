import { COURT, TEAM, courtLines, createCamera, floorCircle, netMesh, toPath, type Vec3 } from "@/lib/court/geometry";
import { playShot } from "../shots";
import { Ball } from "./ball";
import styles from "./fallbacks.module.css";

const { halfLength: l, halfWidth: w, netTop, postOffset } = COURT;
/** The frame the live scene starts from. */
const project = createCamera(playShot(0));
const at = (point: Vec3) => project(point);
const setter = at(TEAM[2]);

const arc = (to: { x: number; y: number }, bend: number) =>
  `M${setter.x.toFixed(1)} ${setter.y.toFixed(1)}Q${((setter.x + to.x) / 2 + bend).toFixed(1)} ${((setter.y + to.y) / 2).toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}`;

/** Every option the setter has, and the one that solves the point. */
export function PlayFallback() {
  const target = at([3.6, 0.27, -2.9]);
  const middle = at(TEAM[3]);
  return (
    <svg viewBox="0 0 960 660" className={styles.svg} preserveAspectRatio="xMidYMid slice">
      <rect width="960" height="660" fill="var(--lilac)" />
      <path d={toPath(project, [[-l, 0, -w], [l, 0, -w], [l, 0, w], [-l, 0, w]], true)} fill="var(--floor)" />
      <path d={courtLines(project, 0.1)} fill="var(--violet)" />
      <path d={netMesh(project, 44, 6)} stroke="var(--violet)" strokeWidth="0.9" opacity="0.45" fill="none" />
      <path
        d={toPath(project, [[0, 0, -w - postOffset], [0, netTop, -w - postOffset], [0, netTop, w + postOffset], [0, 0, w + postOffset]])}
        fill="none" stroke="var(--violet)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"
      />
      <g fill="none" stroke="var(--violet)" strokeWidth="2.5" strokeDasharray="2 9" strokeLinecap="round" opacity="0.7">
        <path d={arc(at(TEAM[4]), -70)} />
        <path d={arc(at(TEAM[6]), -20)} />
        <path d={arc(at(TEAM[1]), -10)} />
        <path d={arc(at(TEAM[5]), -30)} />
      </g>
      <path
        d={`${arc(middle, -40)}L${target.x.toFixed(1)} ${target.y.toFixed(1)}`}
        fill="none" stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"
      />
      {([1, 2, 4, 5, 6] as const).map((position) => (
        <path
          key={position} d={toPath(project, floorCircle(TEAM[position], 0.36), true)}
          fill="var(--floor)" stroke="var(--violet)" strokeWidth="3.5"
        />
      ))}
      <path d={toPath(project, floorCircle(TEAM[3], 0.5), true)} fill="var(--violet)" />
      <Ball cx={target.x} cy={target.y} r={0.42 * target.scale} yaw={0.4} pitch={0.7} />
    </svg>
  );
}
