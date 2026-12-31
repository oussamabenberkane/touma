import { BufferAttribute, BufferGeometry, CanvasTexture, Color, SRGBColorSpace } from "three";
import { B, FORE, SHOULDER, UPPER } from "./athlete";
import { toumaHair } from "./touma";

/** What one player wears. Colours come from the tokens. */
export interface Look {
  jersey: Color; trim: Color; shorts: Color; pads: Color; shoes: Color; sole: Color;
  skin: Color; hair: Color; tie: Color;
  /** "touma" leaves the head to `toumaHead`, which has its own painted surface. */
  style: "tail" | "bun" | "touma";
  number: number;
  /** Slightly slimmer or stronger. */
  build: number;
}

type P3 = readonly [number, number, number];
type Weights = readonly (readonly [bone: number, weight: number])[];
/** A cross-section: centre, two radii, and how dark it sits in its own shade. */
interface Ring { at: P3; u: number; v: number; w: Weights; shade?: number; square?: number }

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const swell = (n: number, power: number) => Math.sign(n) * Math.abs(n) ** power;

class Builder {
  position: number[] = [];
  color: number[] = [];
  bone: number[] = [];
  weight: number[] = [];
  index: number[] = [];

  vertex(at: P3, tint: Color, shade: number, w: Weights) {
    this.position.push(at[0], at[1], at[2]);
    this.color.push(tint.r * shade, tint.g * shade, tint.b * shade);
    for (let i = 0; i < 4; i++) {
      this.bone.push(w[i]?.[0] ?? 0);
      this.weight.push(w[i]?.[1] ?? 0);
    }
    return this.position.length / 3 - 1;
  }

  /** A skin drawn over a row of cross-sections, closed at both ends. */
  tube(rings: Ring[], tint: Color, u: P3, v: P3, sides: number) {
    const first = rings[0].at;
    const last = rings[rings.length - 1].at;
    const n = cross(u, v);
    const outward = n[0] * (last[0] - first[0]) + n[1] * (last[1] - first[1]) + n[2] * (last[2] - first[2]) > 0;
    const start = this.position.length / 3;
    for (const { at, u: ru, v: rv, w, shade = 1, square = 2 } of rings) {
      for (let k = 0; k < sides; k++) {
        const angle = (k / sides) * Math.PI * 2;
        const a = ru * swell(Math.cos(angle), 2 / square);
        const b = rv * swell(Math.sin(angle), 2 / square);
        this.vertex([at[0] + u[0] * a + v[0] * b, at[1] + u[1] * a + v[1] * b, at[2] + u[2] * a + v[2] * b], tint, shade, w);
      }
    }
    const face = (a: number, b: number, c: number) => (outward ? this.index.push(a, b, c) : this.index.push(a, c, b));
    for (let r = 0; r + 1 < rings.length; r++) {
      for (let k = 0; k < sides; k++) {
        const a = start + r * sides + k;
        const b = start + r * sides + ((k + 1) % sides);
        face(a, b, b + sides);
        face(a, b + sides, a + sides);
      }
    }
    const lid = (ring: number, flip: boolean) => {
      const { at, w, shade = 1 } = rings[ring];
      const middle = this.vertex(at, tint, shade, w);
      for (let k = 0; k < sides; k++) {
        const a = start + ring * sides + k;
        const b = start + ring * sides + ((k + 1) % sides);
        if (flip) face(middle, b, a);
        else face(middle, a, b);
      }
    };
    lid(0, true);
    lid(rings.length - 1, false);
  }

  /** An egg, optionally pushed into shape point by point. */
  egg(at: P3, r: P3, tint: Color, w: Weights, sides: number, shape?: (n: P3) => P3) {
    const rows = Math.max(4, Math.round(sides * 0.7));
    const start = this.position.length / 3;
    for (let i = 0; i <= rows; i++) {
      const up = Math.cos((i / rows) * Math.PI);
      const round = Math.sin((i / rows) * Math.PI);
      for (let k = 0; k < sides; k++) {
        const angle = (k / sides) * Math.PI * 2;
        const n: P3 = [Math.cos(angle) * round, up, Math.sin(angle) * round];
        const [x, y, z] = shape ? shape(n) : n;
        this.vertex([at[0] + x * r[0], at[1] + y * r[1], at[2] + z * r[2]], tint, 1, w);
      }
    }
    for (let i = 0; i < rows; i++) {
      for (let k = 0; k < sides; k++) {
        const a = start + i * sides + k;
        const b = start + i * sides + ((k + 1) % sides);
        this.index.push(a, b, b + sides, a, b + sides, a + sides);
      }
    }
  }

  build() {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(this.position), 3));
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(this.color), 3));
    geometry.setAttribute("skinIndex", new BufferAttribute(new Uint16Array(this.bone), 4));
    geometry.setAttribute("skinWeight", new BufferAttribute(new Float32Array(this.weight), 4));
    geometry.setIndex(this.index);
    geometry.computeVertexNormals();
    return geometry;
  }
}

/* ---------- Which bones move which part ---------- */

const share = (a: number, b: number, t: number): Weights => (t <= 0 ? [[a, 1]] : t >= 1 ? [[b, 1]] : [[a, 1 - t], [b, t]]);
const torso = (y: number): Weights =>
  y < 1.14 ? share(B.pelvis, B.spine, (y - 1.0) / 0.14) : share(B.spine, B.chest, (y - 1.14) / 0.14);
const soften = (t: number) => {
  const c = clamp(t);
  return c * c * (3 - 2 * c);
};

const UP_X: P3 = [1, 0, 0];
const UP_Y: P3 = [0, 1, 0];
const UP_Z: P3 = [0, 0, 1];

/* ---------- The number, cut from the back or chest of the jersey ---------- */

const CELLS = 4;
/** Numbers 1 to 15 in white, then the same in dark. */
export function numberAtlas(light: string, dark: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1024;
  const context = canvas.getContext("2d");
  if (context) {
    context.font = `800 104px ${getComputedStyle(document.body).fontFamily}`;
    context.textAlign = "center";
    context.textBaseline = "alphabetic";
    for (let n = 1; n < 32; n++) {
      if (n === 16) continue;
      context.fillStyle = n < 16 ? light : dark;
      context.fillText(String(n % 16), (n % CELLS) * 128 + 64, Math.floor(n / CELLS) * 128 + 101);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Shape of the jersey by height: depth, width, and how far the middle sits forward. */
const JERSEY: readonly (readonly [y: number, u: number, v: number, x: number, shade: number])[] = [
  [0.965, 0.112, 0.168, 0, 0.72], [0.968, 0.126, 0.182, 0, 0.92], [1.0, 0.121, 0.175, 0, 0.98], [1.05, 0.112, 0.16, 0, 1],
  [1.1, 0.105, 0.147, 0.002, 1], [1.16, 0.103, 0.143, 0.004, 1], [1.22, 0.108, 0.147, 0.008, 1], [1.28, 0.117, 0.153, 0.013, 1],
  [1.33, 0.121, 0.159, 0.014, 1], [1.38, 0.114, 0.166, 0.009, 1], [1.425, 0.102, 0.172, 0.003, 1], [1.455, 0.091, 0.17, -0.003, 1],
  [1.48, 0.08, 0.153, -0.007, 1], [1.502, 0.071, 0.122, -0.009, 1], [1.518, 0.065, 0.093, -0.008, 1], [1.528, 0.06, 0.071, -0.006, 1],
];
function jerseyAt(y: number) {
  const i = Math.max(1, JERSEY.findIndex(([top]) => top >= y));
  const a = JERSEY[i - 1];
  const b = JERSEY[i];
  const t = (y - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((c) => a[c] + (b[c] - a[c]) * t);
}

export function numberPatch({ number, build }: Look, dark: boolean, front: boolean) {
  const b = new Builder();
  const uv: number[] = [];
  const white = new Color(1, 1, 1);
  const cols = 8;
  const rows = 6;
  const [low, high, half] = front ? [1.27, 1.385, 0.062] : [1.17, 1.4, 0.115];
  const cell = number + (dark ? 16 : 0);
  const cx = (cell % CELLS) / CELLS;
  const cy = 1 - (Math.floor(cell / CELLS) + 1) / 8;
  for (let r = 0; r <= rows; r++) {
    const y = low + ((high - low) * r) / rows;
    const [u, v, x] = jerseyAt(y);
    for (let c = 0; c <= cols; c++) {
      const across = (c / cols) * 2 - 1;
      const z = across * half * (front ? -1 : 1);
      const deep = u * build * (1 - Math.abs(z / (v * build)) ** 2.3) ** (1 / 2.3) + 0.004;
      b.vertex([x + (front ? deep : -deep), y, z], white, 1, torso(y));
      uv.push(cx + (c / cols) / CELLS, cy + (r / rows) / 8);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      b.index.push(a, a + 1, a + cols + 2, a, a + cols + 2, a + cols + 1);
    }
  }
  const geometry = b.build();
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  return geometry;
}

/* ---------- The player ---------- */

export function athleteGeometry(look: Look, lite: boolean) {
  const b = new Builder();
  const fine = lite ? 12 : 20;
  const mid = lite ? 8 : 12;
  const small = lite ? 5 : 7;
  const g = look.build;
  const { skin, jersey, trim, shorts, pads, shoes, sole } = look;

  /* Torso */
  b.tube(JERSEY.map(([y, u, v, x, shade]) => ({ at: [x, y, 0], u: u * g, v: v * g, w: torso(y), shade, square: 2.3 })), jersey, UP_X, UP_Z, fine);
  b.tube(([[1.518, 0.05, 0.058], [1.52, 0.0645, 0.0755], [1.529, 0.0625, 0.0715], [1.534, 0.0595, 0.0675], [1.534, 0.05, 0.056]] as const).map(([y, u, v]) => ({
    at: [-0.006, y, 0], u, v, w: [[B.chest, 1]], square: 2.3,
  })), trim, UP_X, UP_Z, fine);
  b.tube(([
    [0.83, 0.06, 0.1, 0.8], [0.86, 0.1, 0.16, 0.95], [0.91, 0.117, 0.176, 1], [0.97, 0.114, 0.17, 1], [1.02, 0.1, 0.15, 1],
  ] as const).map(([y, u, v, shade]) => ({ at: [-0.006, y, 0], u: u * g, v: v * g, w: torso(y), shade, square: 2.3 })), shorts, UP_X, UP_Z, fine);

  /* Neck and head */
  b.tube(([[1.49, 0.062, 0.078, 0.86], [1.52, 0.0555, 0.064, 0.92], [1.54, 0.0505, 0.0545, 0.94], [1.57, 0.047, 0.0485, 0.92], [1.6, 0.0465, 0.0475, 0.86], [1.635, 0.048, 0.049, 0.8]] as const)
    .map(([y, u, v, shade]) => ({ at: [-0.004 + (y - 1.47) * 0.08, y, 0], u, v, w: share(B.chest, B.head, (y - 1.51) / 0.09), shade })), skin, UP_X, UP_Z, fine);
  if (look.style === "touma") hairOf(b, look, lite, small);
  else plainHead(b, look, fine, mid, small);

  for (const s of [-1, 1] as const) {
    const upper = s < 0 ? B.upperL : B.upperR;
    const thigh = s < 0 ? B.thighL : B.thighR;
    arm(b, s, upper, look, mid, small);
    leg(b, s, thigh, { skin, shorts, pads, trim, shoes, sole }, g, mid);
  }
  return b.build();
}

function hairOf(b: Builder, { hair, tie }: Look, lite: boolean, small: number) {
  const { position, shade, index, hang } = toumaHair(lite);
  const first = b.position.length / 3;
  shade.forEach((dark, i) => {
    const at: P3 = [position[i * 3], position[i * 3 + 1], position[i * 3 + 2]];
    b.vertex(at, hair, dark, hang[i] < 0 ? [[B.head, 1]] : share(B.tailA, B.tailB, (hang[i] - 0.03) / 0.07));
  });
  for (const i of index) b.index.push(first + i);
  b.egg([-0.102, 1.741, 0], [0.012, 0.017, 0.021], tie, [[B.head, 1]], small + 5);
}

function plainHead(b: Builder, look: Look, fine: number, mid: number, small: number) {
  const { skin, hair } = look;
  const onHead: Weights = [[B.head, 1]];
  b.egg([0.016, 1.7, 0], [0.09, 0.118, 0.073], skin, onHead, fine, ([x, y, z]) => {
    const jaw = y < 0 ? 1 - 0.34 * y * y : 1;
    const chin = y < -0.4 ? (-0.4 - y) * 0.3 : 0;
    return [(x > 0 ? x * 0.94 : x) * (y < 0 ? 1 - 0.16 * y * y : 1) + chin, y, z * jaw];
  });
  b.egg([0.104, 1.688, 0], [0.014, 0.02, 0.01], skin, onHead, small);
  const lip = skin.clone().lerp(new Color(0.42, 0.06, 0.09), 0.42);
  b.egg([0.0955, 1.65, 0], [0.007, 0.0065, 0.019], lip, onHead, small);
  const dark = hair.clone().multiplyScalar(0.55);
  const eyeWhite = new Color(0.86, 0.84, 0.88);
  for (const s of [-1, 1]) {
    b.egg([0.0885, 1.712, s * 0.03], [0.007, 0.0075, 0.0135], eyeWhite, onHead, small);
    b.egg([0.0935, 1.712, s * 0.03], [0.0045, 0.007, 0.0065], dark, onHead, small);
    b.egg([0.0915, 1.733, s * 0.031], [0.006, 0.0032, 0.0165], dark, onHead, small);
    b.egg([0.008, 1.695, s * 0.074], [0.017, 0.026, 0.008], skin, onHead, small);
  }

  /* Hair: pulled back into a ponytail or a bun */
  b.egg([-0.004, 1.729, 0], [0.099, 0.104, 0.0815], hair, onHead, fine, ([x, y, z]) => [x > 0.2 && y < 0.35 ? x * 0.86 : x, y, z * (x > 0.35 ? 0.96 : 1)]);
  b.egg([-0.104, 1.777, 0], [0.018, 0.021, 0.021], look.tie, onHead, mid);
  if (look.style === "bun") {
    b.egg([-0.128, 1.79, 0], [0.043, 0.043, 0.045], hair, onHead, mid);
  } else {
    b.tube(([
      [0, 0.012], [-0.012, 0.02], [-0.05, 0.031], [-0.1, 0.037], [-0.16, 0.036], [-0.22, 0.029], [-0.275, 0.018], [-0.315, 0.004],
    ] as const).map(([y, r]) => ({
      at: [-0.108, 1.775 + y, 0], u: r * 0.85, v: r, w: share(B.tailA, B.tailB, (-y - 0.09) / 0.08), shade: 1 + y * 0.35,
    })), hair, UP_X, UP_Z, mid);
  }
}

function arm(b: Builder, s: 1 | -1, upper: number, look: Look, mid: number, small: number) {
  const { skin, jersey, trim, build: g } = look;
  const [fore, hand, curl] = [upper + 1, upper + 2, upper + 3];
  const at = (d: number, x = 0, y = 0): P3 => [x, SHOULDER.y + y, s * (SHOULDER.z + d)];
  const w = (d: number): Weights =>
    d < UPPER + 0.1 ? share(upper, fore, soften((d - UPPER + 0.045) / 0.09)) : share(fore, hand, soften((d - UPPER - FORE + 0.02) / 0.03));
  const row = (rows: readonly (readonly [d: number, u: number, v: number, shade?: number])[], tint: Color, sides: number) =>
    b.tube(rows.map(([d, u, v, shade]) => ({ at: at(d), u: u * g, v: v * g, w: w(d), shade })), tint, UP_X, UP_Y, sides);
  // The shoulder is a slope that runs on from the jersey, not a ball on top of it.
  const sleeve = (rows: readonly (readonly [d: number, u: number, v: number, inwards: number, shade?: number])[], tint: Color) =>
    b.tube(rows.map(([d, u, v, inwards, shade]) => ({ at: at(d, -0.003, -inwards), u: u * g, v: v * g, w: d < 0.055 ? share(B.chest, upper, soften((d + 0.03) / 0.085)) : w(d), shade })), tint, UP_X, UP_Y, mid + 4);
  sleeve([
    [-0.03, 0.014, 0.012, 0.036], [-0.024, 0.034, 0.024, 0.038], [-0.008, 0.049, 0.034, 0.036], [0.012, 0.0555, 0.042, 0.03], [0.034, 0.0575, 0.049, 0.02],
    [0.058, 0.058, 0.0535, 0.012], [0.088, 0.058, 0.055, 0.006], [0.128, 0.0585, 0.056, 0.002],
  ], jersey);
  sleeve([[0.126, 0.053, 0.051, 0.001], [0.127, 0.0595, 0.057, 0.001], [0.142, 0.0595, 0.057, 0], [0.143, 0.049, 0.047, 0, 0.7]], trim);
  row([
    [0.09, 0.043, 0.043, 0.8], [0.14, 0.046, 0.045, 0.9], [0.18, 0.045, 0.044], [0.23, 0.04, 0.039], [0.262, 0.037, 0.036], [0.285, 0.0365, 0.035],
    [0.308, 0.037, 0.0355], [0.34, 0.039, 0.037], [0.39, 0.0365, 0.034], [0.45, 0.031, 0.028], [0.5, 0.0265, 0.0225], [0.525, 0.025, 0.02], [0.545, 0.0255, 0.0185],
  ], skin, mid);

  /* Hand: palm, four fingers a little apart, thumb */
  const palm: Weights = [[hand, 1]];
  const wrist = UPPER + FORE;
  b.tube(([[-0.012, 0.024, 0.018], [0.015, 0.03, 0.0175], [0.045, 0.041, 0.0165], [0.075, 0.044, 0.0145], [0.096, 0.041, 0.012], [0.102, 0.03, 0.007]] as const)
    .map(([d, u, v]) => ({ at: at(wrist + d, 0.002), u, v, w: palm, square: 2.7 })), skin, UP_X, UP_Y, mid);
  for (const [x, length, fan] of [[0.031, 0.074, 0.016], [0.0105, 0.083, 0.004], [-0.0105, 0.078, -0.005], [-0.0305, 0.061, -0.016]] as const) {
    b.tube(([[-0.015, 0.0098, 0], [0.3, 0.0097, 0.3], [0.6, 0.0092, 0.65], [0.9, 0.008, 0.95], [1, 0.0035, 1]] as const).map(([t, r, f], i) => ({
      at: at(wrist + 0.092 + Math.max(-0.012, t * length), x + fan * f), u: r, v: r * 0.92, w: i ? [[curl, 1]] : [[hand, 0.6], [curl, 0.4]],
    })), skin, UP_X, UP_Y, small);
  }
  b.tube(([[0.012, 0.02, 0.013], [0.04, 0.043, 0.0125], [0.066, 0.06, 0.0105], [0.088, 0.069, 0.009], [0.096, 0.071, 0.004]] as const)
    .map(([d, x, r]) => ({ at: at(wrist + d, x, -0.006), u: r, v: r, w: palm })), skin, UP_X, UP_Y, small);
}

interface Kit { skin: Color; shorts: Color; pads: Color; trim: Color; shoes: Color; sole: Color }
type LegRow = readonly [y: number, u: number, v: number, x?: number, shade?: number];

function leg(b: Builder, s: 1 | -1, thigh: number, kit: Kit, g: number, mid: number) {
  const [shin, foot, toe] = [thigh + 1, thigh + 2, thigh + 3];
  const w = (y: number): Weights =>
    y > 0.35 ? share(thigh, shin, soften((0.565 - y) / 0.13)) : share(shin, foot, soften((0.105 - y) / 0.05));
  const row = (rows: readonly LegRow[], tint: Color, square = 2) =>
    b.tube(rows.map(([y, u, v, x = 0, shade]) => ({ at: [x, y, s * 0.095], u: u * g, v: v * g, w: w(y), shade, square })), tint, UP_X, UP_Z, mid);
  row([[0.975, 0.03, 0.03], [0.96, 0.07, 0.05], [0.925, 0.098, 0.074, -0.006], [0.885, 0.106, 0.084, -0.008], [0.84, 0.103, 0.089, -0.004], [0.79, 0.096, 0.087]], kit.shorts);
  row([[0.795, 0.09, 0.08], [0.794, 0.0975, 0.0885], [0.776, 0.096, 0.087], [0.774, 0.08, 0.074, 0, 0.65]], kit.trim);
  row([
    [0.83, 0.08, 0.075, 0, 0.8], [0.76, 0.088, 0.081, 0, 0.92], [0.7, 0.083, 0.077], [0.64, 0.075, 0.07, 0.002], [0.58, 0.064, 0.06, 0.002], [0.54, 0.058, 0.055, 0.002],
    [0.5, 0.056, 0.053, 0.002], [0.46, 0.053, 0.051], [0.41, 0.054, 0.052, -0.008], [0.35, 0.058, 0.054, -0.015], [0.29, 0.051, 0.047, -0.013], [0.22, 0.039, 0.037, -0.007],
    [0.14, 0.032, 0.03, -0.002], [0.08, 0.034, 0.03],
  ], kit.skin);
  row([
    [0.592, 0.06, 0.056, 0.002, 0.8], [0.59, 0.069, 0.064, 0.002], [0.565, 0.068, 0.063, 0.003], [0.55, 0.074, 0.066, 0.007], [0.5, 0.077, 0.067, 0.01], [0.455, 0.073, 0.064, 0.008],
    [0.44, 0.064, 0.06, 0.001], [0.42, 0.063, 0.06, -0.003], [0.418, 0.05, 0.05, 0, 0.8],
  ], kit.pads, 2.2);
  row([[0.215, 0.034, 0.032, -0.007, 0.8], [0.213, 0.044, 0.041, -0.007], [0.19, 0.042, 0.039, -0.005], [0.13, 0.038, 0.035, -0.002], [0.07, 0.041, 0.036]], kit.pads);

  /* Shoe, heel to toe */
  const step = (x: number): Weights => share(foot, toe, soften((x - 0.095) / 0.05));
  const last = (rows: readonly (readonly [x: number, y: number, u: number, v: number])[], tint: Color) =>
    b.tube(rows.map(([x, y, u, v]) => ({ at: [x, y, s * (0.095 + Math.max(0, x) * 0.05)], u, v, w: step(x), square: 2.6 })), tint, UP_Y, UP_Z, mid);
  last([
    [-0.072, 0.05, 0.02, 0.018], [-0.066, 0.056, 0.038, 0.031], [-0.04, 0.062, 0.05, 0.037], [0, 0.064, 0.05, 0.037], [0.035, 0.056, 0.044, 0.038],
    [0.075, 0.044, 0.034, 0.042], [0.12, 0.035, 0.026, 0.0445], [0.155, 0.031, 0.021, 0.04], [0.178, 0.027, 0.014, 0.027], [0.186, 0.024, 0.006, 0.012],
  ], kit.shoes);
  last([
    [-0.079, 0.015, 0.008, 0.018], [-0.07, 0.015, 0.014, 0.034], [-0.03, 0.014, 0.0145, 0.041], [0.04, 0.014, 0.0145, 0.042], [0.11, 0.014, 0.0145, 0.049],
    [0.16, 0.015, 0.014, 0.043], [0.188, 0.018, 0.01, 0.026], [0.194, 0.019, 0.004, 0.01],
  ], kit.sole);
}
