import { ballSeams } from "@/lib/court/geometry";

/** A volleyball at (0,0). Size and place it with `cx`, `cy` and `r`. */
export function Ball({
  cx = 0,
  cy = 0,
  r,
  yaw = 0.6,
  pitch = 0.5,
}: {
  cx?: number;
  cy?: number;
  r: number;
  yaw?: number;
  pitch?: number;
}) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${r})`}>
      <circle r="1" fill="var(--ball)" />
      <path
        d={ballSeams(yaw, pitch)}
        fill="none"
        stroke="var(--ink)"
        strokeWidth={Math.max(0.035, 1.1 / r)}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle r="1" fill="none" stroke="var(--ink)" strokeWidth={Math.max(0.04, 1.3 / r)} />
    </g>
  );
}
