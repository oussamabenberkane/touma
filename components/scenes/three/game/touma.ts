import { BufferAttribute, BufferGeometry, CanvasTexture, Color, SRGBColorSpace } from "three";
import { B } from "./athlete";
import type { Look } from "./body";

/**
 * Number 5's own head: a stylised likeness, shaped and painted in code from reference photos
 * that are not part of this project. The other players keep the plain head of `body.ts`.
 *
 * Metres, in the modelled body: +x is forwards, y up, her right side on +z.
 */

export const token = (name: string) => new Color(getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim());

/** Her kit and colours, from the tokens. */
export function toumaLook(): Look {
  const [violet, white] = [token("violet"), token("floor")];
  return {
    jersey: violet, trim: white, shorts: token("violet-deep"), pads: white, shoes: white, sole: violet, tie: white,
    skin: token("skin-touma"), hair: token("hair-touma"), style: "touma", number: 5, build: 1.04,
  };
}

type P3 = [number, number, number];
type Table = readonly (readonly number[])[];

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const soften = (n: number, from: number, to: number) => {
  const t = clamp((n - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const bell = (n: number, at: number, wide: number) => Math.exp(-(((n - at) / wide) ** 2));

/** A smooth line through the rows of a table: column `c` at `key`. */
function read(table: Table, key: number, c: number) {
  const last = table.length - 1;
  if (key <= table[0][0]) return table[0][c];
  if (key >= table[last][0]) return table[last][c];
  let i = 1;
  while (table[i][0] < key) i++;
  const slope = (k: number) => {
    const a = table[Math.max(0, k - 1)];
    const b = table[Math.min(last, k + 1)];
    return (b[c] - a[c]) / (b[0] - a[0]);
  };
  const [a, b] = [table[i - 1], table[i]];
  const h = b[0] - a[0];
  const t = (key - a[0]) / h;
  const u = 1 - t;
  return a[c] * u * u * (1 + 2 * t) + slope(i - 1) * h * t * u * u + b[c] * t * t * (3 - 2 * t) - slope(i) * h * t * t * u;
}

/* ---------- The skull ---------- */

const CROWN = 1.752;
const TOP = 0.064;
/** Outline by height: front, back, half width. Without nose, eyes or lips. */
const SKULL: Table = [
  [1.5985, 0.078, 0.052, 0.012], [1.602, 0.0865, 0.036, 0.0225], [1.609, 0.0922, 0.02, 0.0335], [1.62, 0.0942, 0.002, 0.045],
  [1.632, 0.0945, -0.018, 0.0548], [1.646, 0.0955, -0.038, 0.0605], [1.662, 0.0965, -0.056, 0.0645], [1.68, 0.0955, -0.07, 0.0665],
  [1.7, 0.0935, -0.08, 0.068], [1.72, 0.0945, -0.086, 0.069], [1.738, 0.095, -0.089, 0.0702], [1.752, 0.0925, -0.09, 0.071],
];

/** A point of the smooth skull. Angle 0 is the face, half a turn the back; positive is her right. */
function skull(angle: number, y: number, grow = 0): P3 {
  const above = clamp((y - CROWN) / TOP);
  const shrink = Math.sqrt(1 - above * above);
  const row = Math.min(y, CROWN);
  const back = read(SKULL, row, 2) * shrink;
  const front = read(SKULL, row, 1) * (above ? shrink ** 0.82 : 1);
  const half = read(SKULL, row, 3) * shrink;
  const centre = back + (front - back) * 0.46;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const power = c > 0 ? 2 / 2.35 : 1;
  const depth = c > 0 ? front - centre : centre - back;
  return [
    centre + Math.sign(c) * Math.abs(c) ** power * (depth + grow),
    y + grow * above * 0.9,
    Math.sign(s) * Math.abs(s) ** power * (half + grow),
  ];
}

/* ---------- The face ---------- */

const EYE = { y: 1.7065, z: 0.0305 };
const MOUTH = 1.6415;
/** Nose by height: how far it stands out, and how wide. */
const NOSE: Table = [
  [1.6565, 0, 0.0118], [1.6605, 0.008, 0.0118], [1.6655, 0.0182, 0.0112], [1.6715, 0.023, 0.0107], [1.6775, 0.0221, 0.0097],
  [1.688, 0.0178, 0.0082], [1.7, 0.0124, 0.0075], [1.711, 0.0062, 0.0076], [1.722, 0.0012, 0.009], [1.73, 0, 0.01],
];

/** How far the features stand out from the skull. */
function relief(y: number, z: number) {
  const side = Math.abs(z);
  let out = read(NOSE, y, 1) * Math.exp(-(Math.abs(z / read(NOSE, y, 2)) ** 2.3));
  out += 0.0092 * bell(side, 0.0128, 0.0058) * bell(y, 1.6665, 0.0064);
  // Sockets, then the round of the eye and the fold of the lid.
  out -= 0.0085 * bell(side, 0.027, 0.0165) * bell(y, EYE.y + 0.002, 0.0115);
  out += 0.0062 * bell(side, EYE.z, 0.0125) * bell(y, EYE.y - 0.0005, 0.0078);
  out += 0.0022 * bell(side, 0.03, 0.021) * bell(y, 1.7245, 0.0068);
  // Full cheeks.
  out += 0.0072 * bell(side, 0.039, 0.0185) * bell(y, 1.6795, 0.0165);
  out += 0.0022 * bell(side, 0.043, 0.014) * bell(y, 1.655, 0.014);
  // Lips, with a small smile that lifts and tucks the corners.
  const smile = 0.0042 * soften(side, 0.006, 0.026);
  const wide = Math.exp(-((side / 0.0195) ** 4));
  out += 0.0052 * wide * bell(y, MOUTH + 0.0062 + smile * 0.7, 0.0048);
  out += 0.0064 * Math.exp(-((side / 0.0168) ** 4)) * bell(y, MOUTH - 0.0075 + smile * 0.8, 0.0056);
  out -= 0.0042 * wide * bell(y, MOUTH + smile, 0.0017);
  out -= 0.0022 * bell(side, 0.0262, 0.006) * bell(y, MOUTH + 0.0045, 0.0075);
  out -= 0.0022 * bell(z, 0, 0.017) * bell(y, 1.6225, 0.005);
  out -= 0.0012 * bell(z, 0, 0.0035) * bell(y, 1.654, 0.005);
  out += 0.0035 * bell(z, 0, 0.0135) * bell(y, 1.6105, 0.008);
  return out;
}

const PAINT = { z: 0.085, low: 1.592, high: 1.822 };

/** The head without hair. Its colours come from `toumaFace`, laid on from the front. */
export function toumaHead(lite: boolean) {
  const sides = lite ? 44 : 92;
  const rows = lite ? 44 : 92;
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let r = 0; r <= rows; r++) {
    // Rows sit closer together at the chin and the crown, where the outline turns in.
    const t = r / rows;
    const y = 1.5985 + (CROWN + TOP - 1.5985) * (t - Math.sin(t * Math.PI * 2) * 0.05 * (t > 0.5 ? 1.6 : 1));
    for (let k = 0; k < sides; k++) {
      // Most points go to the face.
      const turn = (k / sides) * Math.PI * 2;
      const angle = turn - Math.sin(turn) * 0.52;
      const [x, up, z] = skull(angle, Math.min(y, CROWN + TOP - 1e-5));
      const facing = soften(Math.cos(angle), 0.05, 0.5);
      position.push(x + relief(y, z) * facing, up, z);
      uv.push((z / PAINT.z + 1) / 2, (y - PAINT.low) / (PAINT.high - PAINT.low));
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < sides; k++) {
      const a = r * sides + k;
      const b = r * sides + ((k + 1) % sides);
      index.push(a, b + sides, b, a, a + sides, b + sides);
    }
  }
  const under = position.length / 3;
  position.push(0.064, 1.5985, 0);
  uv.push(0.5, 0.02);
  for (let k = 0; k < sides; k++) index.push(under, k, (k + 1) % sides);
  for (const s of [-1, 1]) {
    // A dish with a rolled rim, wider at the top, standing a little away from the head.
    const around = lite ? 12 : 26;
    const rings = [[1.02, -0.012], [1.03, -0.002], [1, 0.0035], [0.9, 0.0045], [0.78, 0.0015], [0.6, -0.002], [0.34, -0.0045], [0, -0.004]];
    const first = position.length / 3;
    for (const [size, out] of rings) {
      for (let k = 0; k < around; k++) {
        const a = (k / around) * Math.PI * 2;
        const high = Math.sin(a);
        const wide = 0.0158 * (1 + high * 0.2) * size;
        const back = -Math.cos(a) * wide;
        position.push(-0.006 + back - high * size * 0.004, 1.69 + high * 0.0295 * size, s * (0.0715 + out - back * 0.42 + high * size * 0.0025));
        // Its shade comes from a strip of the painting that nothing else uses.
        uv.push(0.5 + 0.02 * high, size < 0.7 ? 0.004 : 0.986);
      }
    }
    for (let r = 0; r + 1 < rings.length; r++) {
      for (let k = 0; k < around; k++) {
        const a = first + r * around + k;
        const b = first + r * around + ((k + 1) % around);
        if (s < 0) index.push(a, b, b + around, a, b + around, a + around);
        else index.push(a, b + around, b, a, a + around, b + around);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  // All of it moves with the head bone.
  const points = position.length / 3;
  geometry.setAttribute("skinIndex", new BufferAttribute(new Uint16Array(points * 4).fill(B.head), 4));
  geometry.setAttribute("skinWeight", new BufferAttribute(new Float32Array(points * 4).map((_, i) => (i % 4 ? 0 : 1)), 4));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Skin, brows, eyes and lips, painted on a canvas so that nothing has to be downloaded. */
export function toumaFace(skin: Color, hair: Color, lite: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = lite ? 512 : 1024;
  canvas.height = canvas.width * 1.5;
  const c = canvas.getContext("2d");
  if (c) {
    const css = (color: Color, alpha = 1) => {
      const { r, g, b } = color.clone().convertLinearToSRGB();
      return `rgba(${[r, g, b].map((n) => Math.round(clamp(n) * 255)).join(",")},${alpha})`;
    };
    const shade = skin.clone().multiply(new Color(0.62, 0.42, 0.36));
    const dark = hair.clone().multiplyScalar(0.7);
    c.fillStyle = css(skin);
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.fillStyle = css(skin.clone().lerp(shade, 0.55));
    c.fillRect(0, canvas.height * 0.99, canvas.width, canvas.height);
    // From here on in millimetres: across from the middle of the face, up from the eyes.
    c.setTransform(
      canvas.width / (PAINT.z * 2000), 0, 0, -canvas.height / ((PAINT.high - PAINT.low) * 1000),
      canvas.width / 2, (canvas.height * (PAINT.high - EYE.y)) / (PAINT.high - PAINT.low),
    );
    const glow = (x: number, y: number, rx: number, ry: number, color: Color, alpha: number) => {
      c.save();
      c.translate(x, y);
      c.scale(rx, ry);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, css(color, alpha));
      g.addColorStop(0.5, css(color, alpha * 0.5));
      g.addColorStop(1, css(color, 0));
      c.fillStyle = g;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    };
    const blush = new Color().setRGB(0.72, 0.25, 0.19);
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      glow(42, -24, 23, 18, blush, 0.42);
      glow(37, -17, 12, 7, new Color(1, 0.74, 0.6), 0.3);
      glow(30, 6, 22, 11, shade, 0.34);
      glow(13, 4, 8, 14, shade, 0.3);
      glow(10.5, -14, 4, 16, shade, 0.12);
      glow(28, -62, 5, 6, shade, 0.4);

      /* Eye: an almond, its outer corner a little higher */
      c.save();
      c.translate(31, 0);
      c.scale(1.12, 1.32);
      c.translate(-31, 0);
      const almond = () => {
        c.beginPath();
        c.moveTo(16.2, -1.9);
        c.bezierCurveTo(20.5, 4.4, 26, 6.6, 32, 6.2);
        c.bezierCurveTo(38, 5.8, 43, 3.6, 45.6, 1.7);
        c.bezierCurveTo(41.5, -3.2, 36, -5.4, 30.5, -5.4);
        c.bezierCurveTo(24.5, -5.4, 19.5, -3.6, 16.2, -1.9);
        c.closePath();
      };
      c.save();
      almond();
      c.fillStyle = "#ece1db";
      c.fill();
      c.clip();
      glow(16.5, -1.5, 5, 4, new Color().setRGB(0.6, 0.2, 0.17), 0.5);
      const iris = c.createRadialGradient(30.4, 1.1, 1, 30.4, 1.1, 6.9);
      iris.addColorStop(0, "#5f3520");
      iris.addColorStop(0.66, "#4a2716");
      iris.addColorStop(1, "#1c0e09");
      c.fillStyle = iris;
      c.beginPath();
      c.ellipse(30.4, 1.1, 6.9, 5.9, 0, 0, 7);
      c.fill();
      c.fillStyle = "#0b0605";
      c.beginPath();
      c.arc(30.4, 1.1, 2.7, 0, 7);
      c.fill();
      glow(31, 7.2, 16, 5, new Color(0.02, 0.008, 0.006), 0.75);
      c.restore();
      // The light comes from one side, so both glints sit on the same side.
      c.fillStyle = "#fff";
      c.beginPath();
      c.arc(30.4 - s * 1.9, 3.1, 1.25, 0, 7);
      c.fill();

      /* Lashes and the fold above */
      c.lineCap = "round";
      c.fillStyle = css(dark);
      c.beginPath();
      c.moveTo(16, -2);
      c.bezierCurveTo(20.5, 4.6, 26, 7, 32, 6.6);
      c.bezierCurveTo(38, 6.2, 43.5, 4.6, 49.4, 5.4);
      c.bezierCurveTo(44, 7.4, 38, 9.2, 32, 9.1);
      c.bezierCurveTo(25.5, 9, 20, 5.6, 16, -2);
      c.fill();
      c.strokeStyle = css(shade, 0.75);
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(17.5, 4.5);
      c.bezierCurveTo(22, 10.6, 28, 12.6, 34, 12.2);
      c.bezierCurveTo(39, 11.8, 44, 10, 47.5, 7.6);
      c.stroke();
      c.strokeStyle = css(dark, 0.5);
      c.lineWidth = 0.75;
      c.beginPath();
      c.moveTo(45.8, 1.6);
      c.bezierCurveTo(41.5, -3.6, 36, -5.9, 28, -5.8);
      c.stroke();

      c.restore();

      /* Brow: thick, nearly straight, with a late arch; it fades in at the inner end */
      const ink = c.createLinearGradient(10, 0, 26, 0);
      ink.addColorStop(0, css(dark, 0.1));
      ink.addColorStop(1, css(dark, 0.56));
      c.fillStyle = ink;
      for (const grow of [1, 0]) {
        c.beginPath();
        c.moveTo(11.5, 16.6 - grow);
        c.bezierCurveTo(18, 17.4 - grow, 29, 20.7 - grow, 38, 22.3 - grow);
        c.bezierCurveTo(44, 22.4 - grow, 49, 19.4, 53 + grow, 15.4);
        c.bezierCurveTo(50, 21 + grow, 45, 25 + grow, 39, 25.8 + grow);
        c.bezierCurveTo(29, 26 + grow, 18, 24.4 + grow, 11.6, 21.6 + grow);
        c.closePath();
        c.fill();
      }
      c.lineWidth = 0.5;
      for (let i = 0; i < 40; i++) {
        const t = i / 39;
        const x = 10.5 + t * 39;
        const y = 17.6 + Math.sin(Math.min(1, t * 1.25) * 1.57) * 5.2 - Math.max(0, t - 0.72) * 14;
        c.strokeStyle = css(dark, 0.2 + 0.32 * Math.min(1, t * 3));
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 1 + t * 4.5, y + 5 * (1 - t * 0.6));
        c.stroke();
      }

      /* Nostril */
      c.save();
      c.translate(7.6, -46.2);
      c.rotate(0.35);
      c.scale(3.6, 1.35);
      c.fillStyle = css(shade.clone().multiplyScalar(0.3), 0.75);
      c.beginPath();
      c.arc(0, 0, 1, 0, 7);
      c.fill();
      c.restore();
      c.restore();
    }

    /* Lips */
    const m = (MOUTH - EYE.y) * 1000;
    const rose = skin.clone().lerp(new Color().setRGB(0.45, 0.07, 0.09), 0.56);
    const seam = (from: number, to: number) => c.bezierCurveTo(from * 0.55, m - 0.9, -from * 0.55, m - 0.9, to, m + 4.4);
    c.fillStyle = css(rose.clone().multiplyScalar(0.84));
    c.beginPath();
    c.moveTo(-21.5, m + 4.4);
    c.bezierCurveTo(-15, m + 8, -8, m + 11.4, -3.8, m + 11.2);
    c.quadraticCurveTo(0, m + 8.8, 3.8, m + 11.2);
    c.bezierCurveTo(8, m + 11.4, 15, m + 8, 21.5, m + 4.4);
    seam(21.5, -21.5);
    c.fill();
    c.fillStyle = css(rose);
    c.beginPath();
    c.moveTo(-21.5, m + 4.4);
    c.bezierCurveTo(-19.5, m - 7.5, -11.5, m - 12, 0, m - 12);
    c.bezierCurveTo(11.5, m - 12, 19.5, m - 7.5, 21.5, m + 4.4);
    seam(21.5, -21.5);
    c.fill();
    glow(0, m - 6.8, 11, 3.6, new Color(1, 0.66, 0.64), 0.34);
    c.strokeStyle = css(rose.clone().multiplyScalar(0.22), 0.7);
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(-23.6, m + 5.4);
    c.quadraticCurveTo(-22.6, m + 4.6, -21.5, m + 4.2);
    c.bezierCurveTo(-11.8, m - 0.9, 11.8, m - 0.9, 21.5, m + 4.2);
    c.quadraticCurveTo(22.6, m + 4.6, 23.6, m + 5.4);
    c.stroke();
    glow(0, m - 19, 15, 4.5, shade, 0.35);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/* ---------- Hair: tied back, short tail, swept fringe ---------- */

/** Where the hair begins, by angle from the face. */
const HAIRLINE: Table = [
  [0, 1.779], [0.3, 1.7765], [0.6, 1.763], [0.85, 1.742], [1.12, 1.718], [1.32, 1.706], [1.5, 1.72], [1.75, 1.717], [2.05, 1.684], [2.5, 1.652], [Math.PI, 1.644],
];
/** Tied low, a little under the bone the tail swings from. */
const TIE: P3 = [-0.1, 1.742, 0];

export interface Strands {
  position: number[]; shade: number[]; index: number[];
  /** Distance below the tie, for the tail's bones. Negative on the head. */
  hang: number[];
}

const rough = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
/** Uneven, soft stripes, so the hair reads as combed strands. */
const comb = (n: number) => {
  const i = Math.floor(n);
  const f = n - i;
  return rough(i) + (rough(i + 1) - rough(i)) * f * f * (3 - 2 * f);
};

export function toumaHair(lite: boolean): Strands {
  const out: Strands = { position: [], shade: [], index: [], hang: [] };
  const add = (at: P3, shade: number, hang = -1) => {
    out.position.push(...at);
    out.shade.push(shade);
    out.hang.push(hang);
    return out.position.length / 3 - 1;
  };

  /* The cap dips under the skin at the hairline, which draws a clean edge. */
  const sides = lite ? 48 : 120;
  const rows = lite ? 28 : 72;
  for (let r = 0; r <= rows; r++) {
    const y = 1.622 + (CROWN + TOP - 1.622) * Math.sin(((r / rows) * Math.PI) / 2) ** 1.15;
    for (let k = 0; k < sides; k++) {
      const angle = (k / sides) * Math.PI * 2 - Math.PI;
      const from = Math.abs(angle);
      // Measured square to the hairline, or the edge would be ragged where it is steep.
      const steep = (read(HAIRLINE, from + 0.03, 1) - read(HAIRLINE, from - 0.03, 1)) / (0.06 * 0.075);
      const edge = (y - read(HAIRLINE, from, 1)) / Math.hypot(1, steep);
      const [x0, y0, z0] = skull(angle, Math.min(y, CROWN + TOP - 1e-5));
      const strand = Math.atan2(y0 - TIE[1] + 0.012, Math.abs(z0) + 0.004) * 9 + (x0 + 0.1) * 26 + (z0 > 0 ? 40 : 0);
      const lock = comb(strand);
      const thick = 0.0095 * soften(edge, 0, 0.03) + 0.0025 * lock * soften(edge, 0.004, 0.02);
      const grow = edge < 0 ? Math.max(-0.012, edge * 0.7) : Math.min(edge * 0.7, thick + 0.0015);
      add(skull(angle, Math.min(y, CROWN + TOP - 1e-5), grow), 0.72 + lock * 0.62);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < sides; k++) {
      const a = r * sides + k;
      const b = r * sides + ((k + 1) % sides);
      out.index.push(a, b + sides, b, a, a + sides, b + sides);
    }
  }

  const top = add([-0.004, CROWN + TOP + 0.0095, 0], 1);
  for (let k = 0; k < sides; k++) out.index.push(top, rows * sides + ((k + 1) % sides), rows * sides + k);

  /** A lock along a line of points, flat like a ribbon and pointed at the end. */
  const lock = (line: P3[], width: number, outward: (at: P3) => P3, shade: number, hang?: (at: P3) => number, root = 0.4) => {
    const round = lite ? 5 : 8;
    const first = out.position.length / 3;
    line.forEach((at, i) => {
      const t = i / (line.length - 1);
      const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
      const n = outward(at);
      const d: P3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const q: P3 = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]];
      const l = Math.hypot(...q) || 1;
      const w = width * (root + (1 - root) * soften(t, 0, 0.3)) * Math.sqrt(1 - t ** 2.6 + 0.0005);
      for (let k = 0; k < round; k++) {
        const angle = (k / round) * Math.PI * 2;
        const u = Math.cos(angle) * w;
        const v = Math.sin(angle) * w * 0.36;
        add([at[0] + (q[0] / l) * u + n[0] * v, at[1] + (q[1] / l) * u + n[1] * v, at[2] + (q[2] / l) * u + n[2] * v],
          shade * (0.82 + 0.3 * rough(k * 3.1 + width * 9e3)), hang?.(at));
      }
    });
    for (let r = 0; r + 1 < line.length; r++) {
      for (let k = 0; k < round; k++) {
        const a = first + r * round + k;
        const b = first + r * round + ((k + 1) % round);
        out.index.push(a, b + round, b, a, a + round, b + round);
      }
    }
  };

  /* Fringe: parted above her left brow, most of it swept to her right */
  const steps = lite ? 7 : 12;
  const strand = (from: readonly [number, number], to: readonly [number, number], width: number, lift: number, shade: number, bend = 0.6) => {
    const line: P3[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const angle = from[0] + (to[0] - from[0]) * t ** bend;
      const y = from[1] + (to[1] - from[1]) * t ** 1.35;
      line.push(skull(angle, y, 0.0085 * (1 - soften(t, 0.25, 0.9)) + 0.003 + lift * Math.sin(t * Math.PI * 0.85)));
    }
    lock(line, width, ([x, , z]) => {
      const l = Math.hypot(x, z) || 1;
      return [x / l, 0, z / l];
    }, shade);
  };
  const PART = -0.12;
  // Roots follow the parting back over the head, so the fringe grows out of the hair.
  const right = lite ? 9 : 22;
  for (let i = 0; i < right; i++) {
    const t = i / (right - 1);
    const jitter = rough(i + 3) - 0.5;
    strand([PART + 0.03 + t * 0.22, 1.789 + t * 0.02], [0.62 + t * 0.66 + jitter * 0.12, 1.722 - t * 0.03 + jitter * 0.022], (lite ? 0.0072 : 0.0044) + rough(i) * 0.0018, 0.005, 0.7 + rough(i + 9) * 0.6, 0.78);
  }
  const left = lite ? 8 : 20;
  for (let i = 0; i < left; i++) {
    const t = i / (left - 1);
    const jitter = rough(i + 21) - 0.5;
    strand([PART - 0.03 - t * 0.22, 1.789 + t * 0.02], [-0.72 - t * 0.56 + jitter * 0.12, 1.722 - t * 0.03 + jitter * 0.022], (lite ? 0.007 : 0.0042) + rough(i + 5) * 0.0018, 0.005, 0.7 + rough(i + 31) * 0.6, 0.78);
  }
  // A few loose hairs over the forehead and in front of the ears.
  strand([-0.12, 1.796], [0.26, 1.727], 0.0015, 0.006, 1, 0.9);
  strand([0.02, 1.797], [0.42, 1.719], 0.0019, 0.007, 1.1, 0.85);
  strand([0.1, 1.796], [0.56, 1.715], 0.0022, 0.007, 0.9, 0.8);
  strand([-0.3, 1.796], [-0.5, 1.722], 0.0018, 0.006, 1, 0.9);
  for (const s of [-1, 1]) {
    strand([s * 1.0, 1.757], [s * 1.17, 1.638], 0.0034, 0.004, 0.95, 1.5);
    strand([s * 1.05, 1.752], [s * 1.22, 1.65], 0.0028, 0.003, 0.8, 1.4);
    strand([s * 1.12, 1.742], [s * 1.31, 1.662], 0.0018, 0.002, 1.1, 1.3);
  }

  /* The tail: shoulder-length hair, so it ends above the collar */
  const locks = lite ? 5 : 11;
  const backward = (): P3 => [-0.92, 0.38, 0];
  for (let i = 0; i < locks; i++) {
    const turn = (i / locks) * Math.PI * 2;
    const core = i === 0;
    const fan = core ? 0 : 0.0165;
    const length = 0.128 - rough(i + 50) * 0.03;
    const line: P3[] = [];
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      const spread = fan * (0.35 + 1.05 * soften(t, 0, 0.45) - 0.55 * soften(t, 0.55, 1));
      const wave = Math.sin(t * 5 + i) * 0.003 * t;
      line.push([TIE[0] - 0.004 - 0.016 * Math.sin(Math.min(1, t * 2.4) * 1.57) + Math.cos(turn) * spread * 0.8, TIE[1] + 0.004 - length * t, Math.sin(turn) * spread + wave]);
    }
    lock(line, core ? 0.02 : 0.0115, backward, 0.75 + rough(i + 70) * 0.55, ([, y]) => Math.max(0, TIE[1] - y), 0.62);
  }
  return out;
}
