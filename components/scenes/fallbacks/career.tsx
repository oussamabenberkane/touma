import { Ball } from "./ball";
import styles from "./fallbacks.module.css";

/** One bounce per season, each higher than the last. */
export function CareerFallback() {
  return (
    <svg viewBox="0 0 1200 420" className={styles.svg} preserveAspectRatio="xMidYMid meet">
      <path d="M0 372H1200" stroke="var(--violet)" strokeWidth="8" />
      <path
        d="M40 366Q130 210 220 366Q350 80 480 366Q650 -60 820 366Q930 40 1068 78"
        fill="none" stroke="var(--violet)" strokeWidth="3" strokeDasharray="2 11" strokeLinecap="round"
      />
      {[40, 220, 480, 820].map((x) => (
        <ellipse key={x} cx={x} cy="372" rx="26" ry="7" fill="var(--violet)" />
      ))}
      <Ball cx={1090} cy={82} r={46} yaw={0.3} pitch={0.4} />
    </svg>
  );
}
