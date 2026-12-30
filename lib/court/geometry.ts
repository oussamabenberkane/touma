/**
 * An indoor volleyball court in metres, y up, origin on the floor under the
 * middle of the net. x runs along the court, z across it. The static drawings
 * use it now; 3D scenes can use the same numbers.
 */
export type Vec3 = readonly [x: number, y: number, z: number];

export const COURT = {
  halfLength: 9,
  halfWidth: 4.5,
  attackLine: 3,
  /** Women's senior net height. */
  netTop: 2.24,
  netDepth: 1,
  antenna: 0.8,
  postOffset: 0.8,
} as const;

/** Her team's six rotational positions, on the x < 0 side. Position 3 is hers. */
export const TEAM: Record<1 | 2 | 3 | 4 | 5 | 6, Vec3> = {
  1: [-7, 0, 3],
  2: [-1.5, 0, 3.1],
  3: [-1.3, 0, 0.2],
  4: [-1.9, 0, -3.2],
  5: [-6.6, 0, -2.7],
  6: [-7.9, 0, 0.2],
};

export interface Projected {
  x: number;
  y: number;
  /** Pixels per metre at that depth. */
  scale: number;
}
export type Project = (point: Vec3) => Projected;

export interface CameraOptions {
  eye: Vec3;
  target: Vec3;
  /** Pixels per unit of tangent: larger zooms in. */
  focal: number;
  /** Where the target lands in the drawing. */
  center: readonly [number, number];
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const normalize = (a: Vec3): Vec3 => {
  const length = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / length, a[1] / length, a[2] / length];
};

export function createCamera({ eye, target, focal, center }: CameraOptions): Project {
  const forward = normalize(sub(target, eye));
  const right = normalize(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  return (point) => {
    const relative = sub(point, eye);
    const scale = focal / Math.max(dot(relative, forward), 0.1);
    return {
      x: center[0] + dot(relative, right) * scale,
      y: center[1] - dot(relative, up) * scale,
      scale,
    };
  };
}

const n = (value: number) => Number(value.toFixed(1));

export function toPath(project: Project, points: Vec3[], close = false): string {
  const body = points
    .map((point, index) => {
      const { x, y } = project(point);
      return `${index === 0 ? "M" : "L"}${n(x)} ${n(y)}`;
    })
    .join("");
  return close ? `${body}Z` : body;
}

/** A painted floor line with real width, so it narrows with distance. */
export function floorLine(project: Project, a: Vec3, b: Vec3, width = 0.09): string {
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  const length = Math.hypot(dx, dz);
  const ox = (-dz / length) * (width / 2);
  const oz = (dx / length) * (width / 2);
  return toPath(
    project,
    [
      [a[0] + ox, 0, a[2] + oz],
      [b[0] + ox, 0, b[2] + oz],
      [b[0] - ox, 0, b[2] - oz],
      [a[0] - ox, 0, a[2] - oz],
    ],
    true,
  );
}

export function courtLines(project: Project, width?: number): string {
  const { halfLength: l, halfWidth: w, attackLine: a } = COURT;
  const e = (width ?? 0.09) / 2;
  const segments: [Vec3, Vec3][] = [
    [[-l - e, 0, -w], [l + e, 0, -w]],
    [[-l - e, 0, w], [l + e, 0, w]],
    [[-l, 0, -w], [-l, 0, w]],
    [[l, 0, -w], [l, 0, w]],
    [[-a, 0, -w], [-a, 0, w]],
    [[a, 0, -w], [a, 0, w]],
    [[0, 0, -w], [0, 0, w]],
  ];
  return segments.map(([from, to]) => floorLine(project, from, to, width)).join("");
}

/** A ball flight from a to b, peaking `lift` metres above the straight line. */
export function flight(a: Vec3, b: Vec3, lift: number, steps = 24): Vec3[] {
  return Array.from({ length: steps + 1 }, (_, i): Vec3 => {
    const t = i / steps;
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t + 4 * lift * t * (1 - t),
      a[2] + (b[2] - a[2]) * t,
    ];
  });
}

export function floorCircle(center: Vec3, radius: number, steps = 32): Vec3[] {
  return Array.from({ length: steps }, (_, i): Vec3 => {
    const angle = (i / steps) * Math.PI * 2;
    return [center[0] + Math.cos(angle) * radius, 0, center[2] + Math.sin(angle) * radius];
  });
}

export function netMesh(project: Project, columns = 36, rows = 6): string {
  const { halfWidth, netTop, netDepth } = COURT;
  const parts: string[] = [];
  for (let i = 0; i <= columns; i++) {
    const z = -halfWidth + (2 * halfWidth * i) / columns;
    parts.push(toPath(project, [[0, netTop - netDepth, z], [0, netTop, z]]));
  }
  for (let i = 1; i <= rows; i++) {
    const y = netTop - (netDepth * i) / rows;
    parts.push(toPath(project, [[0, y, -halfWidth], [0, y, halfWidth]]));
  }
  return parts.join("");
}

/**
 * Seams of a real volleyball: a cube blown up to a sphere, three strips per
 * face, each face turned against its neighbours. Unit radius, front half only.
 */
export function ballSeams(yaw: number, pitch: number): string {
  const faces: [Vec3, Vec3, Vec3][] = [
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
  ];
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  const steps = 16;
  let path = "";
  for (const [normal, along, across] of faces) {
    for (const side of [-1, 1]) {
      for (const offset of [-1, -1 / 3, 1 / 3, 1]) {
        let drawing = false;
        for (let i = 0; i <= steps; i++) {
          const t = -1 + (2 * i) / steps;
          const [x, y, z] = normalize([
            normal[0] * side + along[0] * t + across[0] * offset,
            normal[1] * side + along[1] * t + across[1] * offset,
            normal[2] * side + along[2] * t + across[2] * offset,
          ]);
          const x1 = cy * x + sy * z;
          const z1 = -sy * x + cy * z;
          const y1 = cp * y - sp * z1;
          const depth = sp * y + cp * z1;
          if (depth < 0) {
            drawing = false;
            continue;
          }
          path += `${drawing ? "L" : "M"}${x1.toFixed(3)} ${(-y1).toFixed(3)}`;
          drawing = true;
        }
      }
    }
  }
  return path;
}
