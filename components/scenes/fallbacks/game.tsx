import { COURT, courtLines, createCamera, floorCircle, netMesh, toPath } from "@/lib/court/geometry";
import { GAME_SHOT } from "../shots";
import { Ball } from "./ball";
import styles from "./fallbacks.module.css";

const { halfLength: l, halfWidth: w, netTop } = COURT;
const project = createCamera(GAME_SHOT);
const ball = project([1.4, 3.3, 0]);

/** Behind the blocker: three spots at the net, and a ball to read. */
export function GameFallback() {
  return (
    <svg viewBox="0 0 800 600" className={styles.svg} preserveAspectRatio="xMidYMid slice">
      <rect width="800" height="600" fill="var(--floor)" />
      <path d={toPath(project, [[-7, 0, -w], [l, 0, -w], [l, 0, w], [-7, 0, w]], true)} fill="var(--lilac-deep)" />
      <path d={courtLines(project, 0.08)} fill="var(--violet)" />
      {[-1, 0, 1].map((lane) => (
        <path key={lane} d={toPath(project, floorCircle([-0.8, 0, lane * 2.5], 0.5), true)} fill="var(--floor)" stroke="var(--violet)" strokeWidth="4" />
      ))}
      <path d={netMesh(project, 44, 8)} stroke="var(--violet)" strokeWidth="1" opacity="0.5" fill="none" />
      <path d={toPath(project, [[0, netTop, -w - 0.8], [0, netTop, w + 0.8]])} stroke="var(--violet)" strokeWidth="9" />
      <Ball cx={ball.x} cy={ball.y} r={26} />
    </svg>
  );
}
