import { COURT, TEAM, courtLines, type Project, type Vec3 } from "@/lib/court/geometry";
import { Ball } from "./ball";
import styles from "./fallbacks.module.css";

/** Straight down, her half filling the drawing. */
const project: Project = ([x, , z]) => ({ x: 640 + x * 66, y: 330 + z * 62, scale: 64 });
const at = (point: Vec3) => project(point);
const setter = at(TEAM[2]);

const arc = (to: { x: number; y: number }, bend: number) =>
  `M${setter.x} ${setter.y}Q${(setter.x + to.x) / 2 + bend} ${(setter.y + to.y) / 2} ${to.x} ${to.y}`;

/** Every option the setter has, and the one that solves the point. */
export function PlayFallback() {
  const target = at([2.2, 0, -1.6]);
  const middle = at(TEAM[3]);
  return (
    <svg viewBox="0 0 960 660" className={styles.svg} preserveAspectRatio="xMidYMid slice">
      <rect width="960" height="660" fill="var(--lilac)" />
      <rect
        x={project([-9, 0, 0]).x} y={project([0, 0, -4.5]).y}
        width={9 * 66} height={9 * 62} fill="var(--floor)"
      />
      <path d={courtLines(project, 0.1)} fill="var(--violet)" />
      <path d={`M640 ${330 - 5.1 * 62}V${330 + 5.1 * 62}`} stroke="var(--violet)" strokeWidth="12" strokeLinecap="round" />
      <g fill="none" stroke="var(--violet)" strokeWidth="2.5" strokeDasharray="2 9" strokeLinecap="round" opacity="0.7">
        <path d={arc(at(TEAM[4]), -90)} />
        <path d={arc(at(TEAM[6]), -20)} />
        <path d={arc(at(TEAM[1]), -10)} />
        <path d={arc(at(TEAM[5]), -30)} />
      </g>
      <path
        d={`${arc(middle, -50)}L${target.x} ${target.y}`}
        fill="none" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"
      />
      {([1, 2, 4, 5, 6] as const).map((position) => {
        const { x, y } = at(TEAM[position]);
        return <circle key={position} cx={x} cy={y} r="21" fill="var(--floor)" stroke="var(--violet)" strokeWidth="4" />;
      })}
      <circle cx={middle.x} cy={middle.y} r={COURT.halfLength * 3.4} fill="var(--violet)" />
      <Ball cx={target.x} cy={target.y} r={32} yaw={0.4} pitch={0.7} />
    </svg>
  );
}
