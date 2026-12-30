import { COURT, courtLines, createCamera, netMesh, toPath, type Vec3 } from "@/lib/court/geometry";
import { Ball } from "./ball";
import styles from "./fallbacks.module.css";

const { halfLength: l, halfWidth: w, netTop } = COURT;
/** From behind the end line, where match video is usually filmed. */
const project = createCamera({ eye: [-17, 5, 0], target: [0, 1.4, 0], focal: 1500, center: [800, 500] });
const posts: Vec3[][] = [-1, 1].map((s) => [[0, 0, s * (w + 0.8)], [0, netTop + 0.1, s * (w + 0.8)]]);

export function VideoFallback() {
  return (
    <svg viewBox="0 0 1600 900" className={styles.svg} preserveAspectRatio="xMidYMid slice">
      <rect width="1600" height="900" fill="var(--lilac)" />
      <path d={toPath(project, [[-l, 0, -w], [l, 0, -w], [l, 0, w], [-l, 0, w]], true)} fill="var(--floor)" />
      <path d={courtLines(project, 0.1)} fill="var(--violet)" />
      <path d={netMesh(project, 44, 6)} stroke="var(--violet)" strokeWidth="1.4" opacity="0.5" fill="none" />
      <path d={toPath(project, [[0, netTop, -w - 0.8], [0, netTop, w + 0.8]])} stroke="var(--violet)" strokeWidth="11" />
      {posts.map((post, i) => (
        <path key={i} d={toPath(project, post)} stroke="var(--violet)" strokeWidth="13" strokeLinecap="round" />
      ))}
      <path d="M380 700Q560 90 1010 212" fill="none" stroke="var(--ink)" strokeWidth="4" strokeDasharray="3 15" strokeLinecap="round" />
      <Ball cx={1010} cy={212} r={58} yaw={0.2} pitch={0.9} />
    </svg>
  );
}
