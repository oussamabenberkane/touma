import { Ball } from "./ball";
import styles from "./fallbacks.module.css";

const mesh = (() => {
  let d = "";
  for (let i = 0; i <= 16; i++) {
    const x = i * 50;
    d += `M${x} 190Q${x + 14} 400 ${x - 6} 620`;
    if (i < 9) d += `M0 ${200 + i * 50}Q400 ${222 + i * 50} 800 ${200 + i * 50}`;
  }
  return d;
})();

/** Close views of the court. `variant` picks one. */
export function GalleryFallback({ variant = 0 }: { variant?: number }) {
  return (
    <svg viewBox="0 0 800 600" className={styles.svg} preserveAspectRatio="xMidYMid slice">
      {variant % 3 === 0 ? (
        <>
          <rect width="800" height="600" fill="var(--lilac)" />
          <path d={mesh} fill="none" stroke="var(--violet)" strokeWidth="4" opacity="0.55" />
          <rect y="150" width="800" height="54" fill="var(--violet)" />
          <Ball cx={545} cy={92} r={78} yaw={0.5} pitch={0.6} />
        </>
      ) : variant % 3 === 1 ? (
        <>
          <rect width="800" height="600" fill="var(--floor)" />
          <path d="M-20 470L560 -30H860V640H-20Z" fill="var(--lilac-deep)" />
          <path d="M-20 470L560 -30" stroke="var(--violet)" strokeWidth="44" />
          <path d="M250 232L760 640" stroke="var(--violet)" strokeWidth="44" />
          <Ball cx={250} cy={440} r={62} yaw={1.2} pitch={0.8} />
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
