import { COURT } from "@/lib/court/geometry";
import { Ball } from "./ball";
import styles from "./fallbacks.module.css";

/** Pixels per metre, floor at y = 760. */
const M = 200;
const y = (metres: number) => 760 - metres * M;
const top = y(COURT.netTop);
const bottom = y(COURT.netTop - COURT.netDepth);

const mesh = (() => {
  let d = "";
  for (let x = 170; x < 600; x += 20) d += `M${x} ${top}V${bottom}`;
  for (let i = 1; i < 10; i++) d += `M150 ${top + i * 20}H600`;
  return d;
})();

/** The net seen face on, with a measuring scale: where a middle blocker works. */
export function StatsFallback() {
  return (
    <svg viewBox="0 0 600 800" className={styles.svg} preserveAspectRatio="xMidYMid slice">
      <rect width="600" height="800" fill="var(--lilac)" />
      <rect y="760" width="600" height="40" fill="var(--lilac-deep)" />
      <path d="M0 760H600" stroke="var(--violet)" strokeWidth="8" />
      <path d={mesh} stroke="var(--violet)" strokeWidth="1.2" opacity="0.45" fill="none" />
      <path d={`M150 ${top}H600`} stroke="var(--violet)" strokeWidth="14" />
      <path d={`M150 ${bottom}H600`} stroke="var(--violet)" strokeWidth="5" />
      <path d={`M150 ${y(COURT.netTop + 0.12)}V760`} stroke="var(--violet)" strokeWidth="12" strokeLinecap="round" />
      <path
        d={`M230 ${bottom}V${y(COURT.netTop + COURT.antenna)}`}
        stroke="var(--violet)" strokeWidth="7" strokeDasharray="20 20"
      />
      {Array.from({ length: 36 }, (_, i) => (
        <path
          key={i}
          d={`M40 ${y(i / 10)}H${i % 10 === 0 ? 92 : i % 5 === 0 ? 74 : 60}`}
          stroke="var(--violet)"
          strokeWidth={i % 10 === 0 ? 4 : 2}
        />
      ))}
      <Ball cx={420} cy={y(2.98)} r={62} yaw={0.9} pitch={0.35} />
    </svg>
  );
}
