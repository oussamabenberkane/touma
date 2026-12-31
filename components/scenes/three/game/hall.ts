import {
  BufferAttribute, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DoubleSide, Fog, Group, HemisphereLight,
  InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, PlaneGeometry, BoxGeometry,
  Quaternion, RepeatWrapping, SRGBColorSpace, Vector3, type BufferGeometry, type Material, type Object3D,
} from "three";
import { COURT, type Vec3 } from "@/lib/court/geometry";
import type { Kit } from "../kit";

/** Everything that is made here is thrown away together. */
export class Bin {
  private readonly items = new Set<{ dispose: () => void }>();
  keep<T extends { dispose: () => void }>(item: T): T {
    this.items.add(item);
    return item;
  }
  empty() {
    this.items.forEach((item) => item.dispose());
    this.items.clear();
  }
}

type Block = readonly [at: Vec3, size: Vec3, color: Color];
const one = new Quaternion();

/** Many boxes in one draw call. */
function blocks(bin: Bin, box: BufferGeometry, material: Material, list: readonly Block[]) {
  const mesh = bin.keep(new InstancedMesh(box, material, list.length));
  list.forEach(([at, size, color], i) => {
    mesh.setMatrixAt(i, new Matrix4().compose(new Vector3(...at), one, new Vector3(...size)));
    mesh.setColorAt(i, color);
  });
  mesh.frustumCulled = false;
  return mesh;
}

function drawn(bin: Bin, width: number, height: number, draw: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) draw(context);
  const texture = bin.keep(new CanvasTexture(canvas));
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** Wooden boards, almost white, so the material colour tints them. */
const boards = (bin: Bin) =>
  drawn(bin, 512, 512, (c) => {
    const rows = 32;
    const h = 512 / rows;
    // A fixed pattern, so the floor is the same on every visit.
    const noise = (n: number) => Math.abs(Math.sin(n * 127.1) * 43758.5453) % 1;
    for (let r = 0; r < rows; r++) {
      let x = -noise(r + 3) * 160;
      for (let i = 0; x < 512; i++) {
        const length = 120 + noise(r * 7 + i) * 130;
        const light = 238 + Math.round(noise(r * 31 + i * 3) * 17);
        c.fillStyle = `rgb(${light}, ${light - 2}, ${light})`;
        c.fillRect(x, r * h, length, h);
        c.fillStyle = "rgba(60, 30, 100, 0.16)";
        c.fillRect(x, r * h, 1, h);
        x += length;
      }
      c.fillStyle = "rgba(60, 30, 100, 0.1)";
      c.fillRect(0, r * h, 512, 1);
    }
  });

const { halfLength: L, halfWidth: W, attackLine: A, netTop, netDepth, postOffset } = COURT;

function floor(k: Kit, bin: Bin, box: BufferGeometry) {
  const group = new Group();
  const map = boards(bin);
  const slab = (w: number, d: number, y: number, color: Color, x = 0) => {
    const geometry = bin.keep(new PlaneGeometry(w, d));
    const uv = geometry.getAttribute("uv") as BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 4, (uv.getY(i) * d) / 4);
    const material = bin.keep(new MeshLambertMaterial({ map, color, transparent: true, opacity: 0.86 }));
    const mesh = new Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, 0);
    mesh.receiveShadow = true;
    return mesh;
  };
  const around = k.color.floor.clone().lerp(k.color.lilacDeep, 0.62);
  const court = k.color.lilacDeep.clone().lerp(k.color.violet, 0.17);
  // The free zone is four strips, so nothing lies under the court but its reflection.
  const free = (x: number, z: number, w: number, d: number) => {
    const mesh = slab(w, d, 0, around, x);
    mesh.position.z = z;
    return mesh;
  };
  group.add(slab(2 * L, 2 * W, 0, court), free(0, -W - 3.5, 30, 7), free(0, W + 3.5, 30, 7), free(-L - 3, 0, 6, 2 * W), free(L + 3, 0, 6, 2 * W));
  const line = 0.07;
  const lines: Block[] = [
    ...[-W, W].map((z): Block => [[0, 0.003, z], [2 * L + line, 0.004, line], k.color.violet]),
    ...[-L, -A, 0, A, L].map((x): Block => [[x, 0.003, 0], [line, 0.004, 2 * W], k.color.violet]),
  ];
  const paint = blocks(bin, box, bin.keep(new MeshLambertMaterial({ color: 0xffffff })), lines);
  paint.receiveShadow = true;
  group.add(paint);
  return group;
}

/** Tall windows, a gallery of empty seats, wood panels. Seen from the court, so only what shows. */
function walls(k: Kit, bin: Bin, box: BufferGeometry, lite: boolean) {
  const { floor: white, lilac, lilacDeep, violet } = k.color;
  const tone = (from: Color, to: Color, t: number) => from.clone().lerp(to, t);
  const wall = tone(lilac, lilacDeep, 0.55);
  const panel = tone(lilacDeep, violet, 0.2);
  const frame = tone(lilacDeep, violet, 0.12);
  const back = 15;
  const wide = 11.6;
  const solid: Block[] = [
    [[back + 0.2, 4.6, 0], [0.3, 9.2, 2 * wide], wall],
    [[back - 0.02, 1.6, 0], [0.16, 3.2, 2 * wide], panel],
    [[back - 0.1, 3.24, 0], [0.3, 0.1, 2 * wide], white],
  ];
  const glass: Block[] = [];
  const bright = tone(white, lilac, 0.1);
  for (let i = 0; i < 7; i++) {
    const z = (i - 3) * 3.2;
    glass.push([[back - 0.02, 5.6, z], [0.16, 3.9, 2.5], bright]);
    for (const m of [-1.28, -0.42, 0.42, 1.28]) solid.push([[back - 0.12, 5.6, z + m], [0.12, 4, 0.07], frame]);
    for (const y of [3.62, 4.95, 6.25, 7.58]) solid.push([[back - 0.12, y, z], [0.12, 0.07, 2.62], frame]);
  }
  for (const s of [-1, 1]) {
    solid.push([[2, 4.6, s * (wide + 0.1)], [26, 9.2, 0.3], wall], [[2, 1.6, s * wide], [26, 3.2, 0.12], panel]);
    for (let i = 0; i < 6; i++) glass.push([[-7 + i * 3.9, 5.6, s * (wide - 0.04)], [3, 3.9, 0.14], bright]);
  }
  /* Roof beams with lamps between them */
  for (let i = 0; i < 6; i++) {
    const x = -3 + i * 3.4;
    solid.push([[x, 8.3, 0], [0.24, 0.5, 2 * wide], frame]);
    for (const z of [-6, -2, 2, 6]) glass.push([[x + 1.7, 8.2, z], [0.3, 0.06, 2.2], white]);
  }
  solid.push([[2, 9, 0], [26, 0.1, 2 * wide], tone(white, lilac, 0.6)]);
  /* Seats behind the far end line */
  const seats: Block[] = [];
  const rows = lite ? 3 : 4;
  for (let r = 0; r < rows; r++) {
    const x = 12.2 + r * 0.72;
    const y = 0.42 + r * 0.42;
    solid.push([[x, y / 2, 0], [0.72, y, 17], tone(lilacDeep, violet, 0.1 + r * 0.02)]);
    for (let c = 0; c < 28; c++) {
      if (c === 9 || c === 18) continue;
      const z = (c - 13.5) * 0.6;
      const color = (c * 5 + r * 3) % 7 === 0 ? tone(violet, white, 0.2) : tone(violet, lilacDeep, 0.42);
      seats.push([[x + 0.08, y + 0.2, z], [0.36, 0.06, 0.46], color], [[x + 0.27, y + 0.42, z], [0.06, 0.42, 0.46], color]);
    }
  }
  /* Rail in front of the seats */
  solid.push([[11.72, 0.92, 0], [0.05, 0.05, 17], tone(lilacDeep, violet, 0.25)], [[11.72, 0.55, 0], [0.04, 0.5, 17], tone(white, lilacDeep, 0.4)]);
  const matte = bin.keep(new MeshLambertMaterial());
  const lit = bin.keep(new MeshBasicMaterial());
  return [blocks(bin, box, matte, solid), blocks(bin, box, lit, glass), blocks(bin, box, matte, seats)];
}

/** A net that gives when something touches it. */
export class CourtNet {
  readonly root = new Group();
  private readonly soft: { at: BufferAttribute; rest: Float32Array; hold: number }[] = [];
  private force = 0;
  private z = 0;
  private age = 9;

  constructor(k: Kit, bin: Bin, box: BufferGeometry) {
    const pieces = 60;
    const width = 2 * W + 0.4;
    const mesh = drawn(bin, 64, 64, (c) => {
      c.strokeStyle = `#${k.color.violetDeep.getHexString()}`;
      c.lineWidth = 7;
      c.strokeRect(0, 0, 64, 64);
    });
    const web = bin.keep(new PlaneGeometry(width, netDepth, pieces, 8));
    web.rotateY(Math.PI / 2);
    web.translate(0, netTop - netDepth / 2, 0);
    const uv = web.getAttribute("uv") as BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width * 10, uv.getY(i) * netDepth * 10);
    const webMesh = new Mesh(web, bin.keep(new MeshBasicMaterial({ map: mesh, transparent: true, opacity: 0.62, side: DoubleSide, depthWrite: false })));
    webMesh.renderOrder = 3;
    const cloth = bin.keep(new MeshStandardMaterial({ color: k.color.violet, roughness: 0.75 }));
    const tape = bin.keep(new BoxGeometry(0.028, 0.07, width, 1, 1, pieces).translate(0, netTop - 0.035, 0));
    const cord = bin.keep(new BoxGeometry(0.02, 0.05, width, 1, 1, pieces).translate(0, netTop - netDepth, 0));
    const tapeMesh = new Mesh(tape, cloth);
    tapeMesh.castShadow = true;
    this.root.add(webMesh, tapeMesh, new Mesh(cord, cloth));
    for (const [geometry, hold] of [[web, 0], [tape, 0], [cord, 0]] as const) {
      const at = geometry.getAttribute("position") as BufferAttribute;
      this.soft.push({ at, rest: new Float32Array(at.array), hold });
    }
    /* Antennas, side bands, posts and ropes */
    const parts: Block[] = [];
    for (const s of [-1, 1]) {
      for (let i = 0; i < 18; i++) {
        parts.push([[-0.02, netTop - netDepth + 0.05 + i * 0.1, s * W], [0.018, 0.1, 0.018], i % 2 ? k.color.floor : k.color.violet]);
      }
      parts.push([[0.004, netTop - netDepth / 2, s * W], [0.03, netDepth, 0.05], k.color.floor]);
      for (const y of [netTop - 0.03, netTop - netDepth]) {
        parts.push([[0, y, s * (W + 0.2 + (postOffset - 0.2) / 2)], [0.012, 0.012, postOffset - 0.2], k.color.violetDeep]);
      }
    }
    this.root.add(blocks(bin, box, bin.keep(new MeshLambertMaterial()), parts));
    const post = bin.keep(new CylinderGeometry(0.09, 0.09, 2, 14));
    const pole = bin.keep(new CylinderGeometry(0.045, 0.045, netTop + 0.12, 10));
    const foam = bin.keep(new MeshStandardMaterial({ color: k.color.violetDeep, roughness: 0.7 }));
    for (const s of [-1, 1]) {
      const pad = new Mesh(post, foam);
      pad.position.set(0, 1, s * (W + postOffset));
      pad.castShadow = true;
      const inner = new Mesh(pole, foam);
      inner.position.set(0, (netTop + 0.12) / 2, s * (W + postOffset));
      this.root.add(pad, inner);
    }
  }

  touch(z: number, force: number) {
    this.z = z;
    this.force = force;
    this.age = 0;
  }

  update(dt: number) {
    if (this.age > 1.8) return;
    this.age += dt;
    const size = this.age > 1.8 ? 0 : 0.2 * this.force * Math.exp(-3.4 * this.age) * Math.sin(this.age * 17 + 0.5);
    for (const { at, rest } of this.soft) {
      for (let i = 0; i < at.count; i++) {
        const away = (rest[i * 3 + 2] - this.z) / 0.85;
        const y = (netTop - rest[i * 3 + 1]) / netDepth;
        at.setX(i, rest[i * 3] + size * Math.exp(-away * away) * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, y * 0.8 + 0.1))));
      }
      at.needsUpdate = true;
    }
  }
}

export interface Hall { root: Object3D; fog: Fog; net: CourtNet; sun: DirectionalLight }

export function buildHall(k: Kit, bin: Bin, lite: boolean): Hall {
  const root = new Group();
  const box = bin.keep(new BoxGeometry(1, 1, 1));
  const around = walls(k, bin, box, lite);
  const net = new CourtNet(k, bin, box);
  root.add(...around, floor(k, bin, box), net.root);
  /* The varnish: the hall once more, upside down, under a floor that lets a little through. */
  const mirror = new Group();
  mirror.scale.y = -1;
  mirror.add(...around.map((mesh) => mesh.clone()));
  root.add(mirror);

  const sky = new HemisphereLight(k.color.floor, k.color.lilacDeep, 1.65);
  const sun = bin.keep(new DirectionalLight(new Color(1, 0.97, 0.93), 2.35));
  sun.position.set(-5, 11, 4.5);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(lite ? 1024 : 1536);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 4;
  const lens = sun.shadow.camera;
  [lens.left, lens.right, lens.top, lens.bottom, lens.near, lens.far] = [-6.5, 6.5, 7, -7, 1, 28];
  /* Daylight from the far windows, along the edges of the players. */
  const rim = new DirectionalLight(k.color.lilac, 0.9);
  rim.position.set(9, 6, -3);
  root.add(sky, sun, sun.target, rim);
  return { root, net, sun, fog: new Fog(k.color.lilac.clone().lerp(k.color.floor, 0.4), 12, 46) };
}
