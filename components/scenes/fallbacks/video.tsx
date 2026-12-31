import { COURT, courtLines, createCamera, flight, netMesh, toPath, type Vec3 } from "@/lib/court/geometry";
import { SERVE, videoShot } from "../shots";
import { Ball } from "./ball";
import styles from "./fallbacks.module.css";

const { halfLength: l, halfWidth: w, netTop } = COURT;
/** The frame the live scene starts from. */
const project = createCamera(videoShot(0));
const posts: Vec3[][] = [-1, 1].map((s) => [[0, 0, s * (w + 0.8)], [0, netTop + 0.1, s * (w + 0.8)]]);
const serve = flight(SERVE.from, SERVE.to, SERVE.lift);
const end = project(SERVE.to);

export function VideoFallback() {
  return (
    <svg viewBox="0 0 1600 900" className={styles.svg} preserveAspectRatio="xMidYMid slice">
      <rect width="1600" height="900" fill="var(--lilac)" />
      <path d={toPath(project, [[-l, 0, -w], [l, 0, -w], [l, 0, w], [-l, 0, w]], true)} fill="var(--floor)" />
      <path d={courtLines(project, 0.1)} fill="var(--violet)" />
      <path d={netMesh(project, 44, 6)} stroke="var(--violet)" strokeWidth="1.4" opacity="0.5" fill="none" />
      <path d={toPath(project, [[0, netTop, -w - 0.8], [0, netTop, w + 0.8]])} stroke="var(--violet)" strokeWidth="9" />
      {posts.map((post, i) => (
        <path key={i} d={toPath(project, post)} stroke="var(--violet)" strokeWidth="11" strokeLinecap="round" />
      ))}
      <path d={toPath(project, serve)} fill="none" stroke="var(--ink)" strokeWidth="4" strokeDasharray="3 15" strokeLinecap="round" />
      <Ball cx={end.x} cy={end.y} r={0.4 * end.scale} yaw={0.2} pitch={0.9} />
    </svg>
  );
}
