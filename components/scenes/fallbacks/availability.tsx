import { ballSeams } from "@/lib/court/geometry";
import { Ball } from "./ball";
import styles from "./fallbacks.module.css";

/** A world with volleyball seams, and a ball already on its way around it. */
export function AvailabilityFallback() {
  return (
    <svg viewBox="0 0 640 560" className={styles.svg} preserveAspectRatio="xMidYMid meet">
      <circle cx="330" cy="300" r="205" fill="var(--floor)" />
      <g transform="translate(330 300) scale(205)" fill="none" stroke="var(--violet)" strokeWidth="0.014" strokeLinecap="round">
        <path d={ballSeams(0.75, 0.45)} />
        <circle r="1" strokeWidth="0.02" />
      </g>
      <path
        d="M150 398C60 210 210 30 392 52C470 61 520 96 548 140"
        fill="none" stroke="var(--ink)" strokeWidth="3" strokeDasharray="2 11" strokeLinecap="round"
      />
      <circle cx="150" cy="398" r="10" fill="var(--violet)" />
      <Ball cx={556} cy={156} r={36} yaw={1.1} pitch={0.3} />
    </svg>
  );
}
