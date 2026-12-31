import { COURT, courtLines, createCamera, flight, netMesh, toPath } from "@/lib/court/geometry";
import { PASS, contactShot } from "../shots";
import { Ball } from "./ball";
import styles from "./fallbacks.module.css";

const { halfWidth: w, netTop } = COURT;
/** Framed like the end of the live scene. */
const project = createCamera(contactShot());
const serve = flight(PASS.from, PASS.to, PASS.lift);
const ball = project(serve[19]);

/** The ball crosses the net: over to the scout. Sits on violet. */
export function ContactFallback() {
  return (
    <svg viewBox="0 0 800 600" className={styles.svg} preserveAspectRatio="xMidYMid meet">
      <path d={courtLines(project, 0.1)} fill="var(--floor)" />
      <path d={netMesh(project, 30, 6)} stroke="var(--floor)" strokeWidth="1" opacity="0.5" fill="none" />
      <path d={toPath(project, [[0, netTop, -w - 0.8], [0, netTop, w + 0.8]])} stroke="var(--floor)" strokeWidth="6" strokeLinecap="round" />
      {[-1, 1].map((s) => (
        <path key={s} d={toPath(project, [[0, 0, s * (w + 0.8)], [0, netTop + 0.1, s * (w + 0.8)]])} stroke="var(--floor)" strokeWidth="7" strokeLinecap="round" />
      ))}
      <path d={toPath(project, serve.slice(0, 20))} fill="none" stroke="var(--floor)" strokeWidth="3" strokeDasharray="2 11" strokeLinecap="round" />
      <Ball cx={ball.x} cy={ball.y} r={0.6 * ball.scale} yaw={0.9} pitch={0.5} />
    </svg>
  );
}
