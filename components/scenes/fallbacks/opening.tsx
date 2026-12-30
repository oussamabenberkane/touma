import {
  COURT, TEAM, courtLines, createCamera, flight, floorCircle, netMesh, toPath, type Vec3,
} from "@/lib/court/geometry";
import { Ball } from "./ball";
import styles from "./fallbacks.module.css";

const { halfLength: l, halfWidth: w, netTop, netDepth, postOffset } = COURT;

const project = createCamera({
  eye: [-12.5, 13.5, 12],
  target: [-0.6, 0, 0],
  focal: 1050,
  center: [500, 430],
});

const pass: Vec3 = [TEAM[6][0], 0.8, TEAM[6][2]];
const set: Vec3 = [TEAM[2][0], 2.3, TEAM[2][2]];
const hit: Vec3 = [-0.7, 3, 0.4];
const flightPath = [...flight(pass, set, 2.4), ...flight(set, hit, 0.7).slice(1)];
const end = project(hit);

/** The same flight, relative to where the ball stops. */
const travel = flightPath
  .map((point, i) => {
    const { x, y } = project(point);
    return `${i === 0 ? "M" : "L"}${(x - end.x).toFixed(1)} ${(y - end.y).toFixed(1)}`;
  })
  .join("");

/** The court from above: a pass, a set, and the ball ready for number 5. */
export function OpeningFallback() {
  return (
    <svg viewBox="0 0 1000 860" className={styles.svg} preserveAspectRatio="xMidYMid meet">
      <path d={toPath(project, [[-l, 0, -w], [l, 0, -w], [l, 0, w], [-l, 0, w]], true)} fill="var(--lilac)" />
      <path
        d={toPath(project, [[-3, 0, -w], [3, 0, -w], [3, 0, w], [-3, 0, w]], true)}
        fill="var(--lilac-deep)"
      />
      <path d={courtLines(project, 0.1)} fill="var(--violet)" />
      {([1, 2, 4, 5, 6] as const).map((position) => (
        <path
          key={position}
          d={toPath(project, floorCircle(TEAM[position], 0.38), true)}
          fill="var(--floor)"
          stroke="var(--violet)"
          strokeWidth="3"
        />
      ))}
      <path d={toPath(project, floorCircle(TEAM[3], 0.55), true)} fill="var(--violet)" />
      <path
        d={toPath(
          project,
          [[0, netTop, -w], [0, netTop, w], [0, netTop - netDepth, w], [0, netTop - netDepth, -w]],
          true,
        )}
        fill="var(--floor)"
        opacity="0.55"
      />
      <path d={netMesh(project)} stroke="var(--violet)" strokeWidth="0.9" opacity="0.5" fill="none" />
      <path
        d={toPath(project, [[0, netTop, -w - postOffset], [0, netTop, w + postOffset]])}
        stroke="var(--violet)"
        strokeWidth="6"
        strokeLinecap="round"
      />
      {[-1, 1].map((side) => (
        <path
          key={side}
          d={toPath(project, [
            [0, 0, side * (w + postOffset)],
            [0, netTop + 0.1, side * (w + postOffset)],
          ])}
          stroke="var(--violet)"
          strokeWidth="8"
          strokeLinecap="round"
        />
      ))}
      <path
        d={toPath(project, flightPath)}
        fill="none"
        stroke="var(--ink)"
        strokeWidth="2.5"
        strokeDasharray="2 10"
        strokeLinecap="round"
      />
      <g transform={`translate(${end.x.toFixed(1)} ${end.y.toFixed(1)})`}>
        <g className={styles.travel} style={{ offsetPath: `path("${travel}")` }}>
          <Ball r={27} />
        </g>
      </g>
    </svg>
  );
}
