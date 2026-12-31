import { createCamera, toPath, type Vec3 } from "@/lib/court/geometry";
import { CORNER_SHOT, tapeShot } from "../shots";
import { Ball } from "./ball";
import styles from "./fallbacks.module.css";

/** Both views start framed like their live scenes. */
const tape = createCamera(tapeShot(0));
const corner = createCamera(CORNER_SHOT);

const mesh = [
  ...Array.from({ length: 31 }, (_, i): Vec3[] => [[0, -0.4, (i - 15) * 0.2], [0, 2.2, (i - 15) * 0.2]]),
  ...Array.from({ length: 11 }, (_, i): Vec3[] => [[0, 2 - i * 0.2, -4], [0, 2 - i * 0.2, 4]]),
].map((line) => toPath(tape, line)).join("");
const band = toPath(tape, [[0, 2.37, -5], [0, 2.37, 5], [0, 2.11, 5], [0, 2.11, -5]], true);
const onTape = tape([0, 2.73, -1.05]);

const inside = toPath(corner, [[-0.6, 0, -0.6], [5.4, 0, -0.6], [5.4, 0, 5], [-0.6, 0, 5]], true);
const lines = toPath(corner, [[-0.75, 0, 5], [-0.75, 0, -0.75], [5.4, 0, -0.75], [5.4, 0, -0.45], [-0.45, 0, -0.45], [-0.45, 0, 5]], true);
const inCorner = corner([1.8, 0.56, 1.3]);

/** Close views of the court. `variant` picks one. */
export function GalleryFallback({ variant = 0 }: { variant?: number }) {
  return (
    <svg viewBox="0 0 800 600" className={styles.svg} preserveAspectRatio="xMidYMid slice">
      {variant % 3 === 0 ? (
        <>
          <rect width="800" height="600" fill="var(--lilac)" />
          <path d={mesh} fill="none" stroke="var(--violet)" strokeWidth="2.8" />
          <path d={band} fill="var(--violet)" />
          <Ball cx={onTape.x} cy={onTape.y} r={0.36 * onTape.scale} yaw={0.5} pitch={0.6} />
        </>
      ) : variant % 3 === 1 ? (
        <>
          <rect width="800" height="600" fill="var(--lilac-deep)" />
          <path d={inside} fill="var(--floor)" />
          <path d={lines} fill="var(--violet)" />
          <Ball cx={inCorner.x} cy={inCorner.y} r={0.55 * inCorner.scale} yaw={1.2} pitch={0.8} />
        </>
      ) : (
        <>
          <rect width="800" height="600" fill="var(--violet)" />
          <Ball cx={400} cy={300} r={275} yaw={0.75} pitch={0.5} />
        </>
      )}
    </svg>
  );
}
