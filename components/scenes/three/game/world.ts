import {
  Color, DetachedBindMode, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, Quaternion, RingGeometry, SkinnedMesh, Sphere, Vector3, CanvasTexture, type PerspectiveCamera,
} from "three";
import type { Kit } from "../kit";
import { athleteGeometry, numberAtlas, numberPatch, type Look } from "./body";
import { Bin, buildHall } from "./hall";
import { openRally } from "./rally";
import { token, toumaFace, toumaHead, toumaLook } from "./touma";

/** Ten different players. Number 5 is Touma; the others are nobody in particular. */
function looks(k: Kit): Look[] {
  const { floor: white, lilacDeep, violet, violetDeep, ink } = k.color;
  const [light, medium, deep, dark, brown] = ["skin-light", "skin-medium", "skin-deep", "hair-dark", "hair-brown"].map(token);
  const ours = { jersey: violet, trim: white, shorts: violetDeep, pads: white, shoes: white, sole: violet, tie: white };
  const theirs = { jersey: white, trim: violet, shorts: ink.clone().lerp(violet, 0.18), pads: ink.clone().lerp(violet, 0.18), shoes: white, sole: lilacDeep, tie: violet };
  const free = { ...theirs, jersey: lilacDeep.clone().lerp(violet, 0.35), trim: white };
  return [
    toumaLook(),
    { ...ours, skin: light, hair: brown, style: "bun", number: 9, build: 1.03 },
    { ...ours, skin: deep, hair: dark, style: "tail", number: 12, build: 0.98 },
    { ...ours, skin: medium, hair: brown, style: "tail", number: 2, build: 0.97 },
    { ...ours, skin: light, hair: dark, style: "bun", number: 7, build: 1 },
    { ...theirs, skin: medium, hair: dark, style: "bun", number: 1, build: 0.97 },
    { ...theirs, skin: deep, hair: dark, style: "bun", number: 14, build: 1.02 },
    { ...theirs, skin: light, hair: brown, style: "tail", number: 8, build: 1.03 },
    { ...theirs, skin: medium, hair: dark, style: "tail", number: 11, build: 1 },
    { ...free, skin: light, hair: dark, style: "tail", number: 3, build: 0.96 },
  ];
}

const flat = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);
const matrix = new Matrix4();
const place = new Vector3();
const size = new Vector3();

function softSpot(bin: Bin, color: Color) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const c = canvas.getContext("2d");
  if (c) {
    const glow = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    const hex = color.getHexString();
    glow.addColorStop(0, `#${hex}88`);
    glow.addColorStop(0.5, `#${hex}3a`);
    glow.addColorStop(1, `#${hex}00`);
    c.fillStyle = glow;
    c.fillRect(0, 0, 64, 64);
  }
  return bin.keep(new CanvasTexture(canvas));
}

/** The hall, the players and the rally, ready to be placed in the scene. */
export class World {
  readonly root = new Group();
  readonly rally = openRally();
  readonly fog;
  private readonly bin = new Bin();
  private readonly hall;
  private readonly spots: InstancedMesh;
  private readonly ring: Mesh<RingGeometry, MeshBasicMaterial>;
  private readonly mark: Mesh<RingGeometry, MeshBasicMaterial>;

  private frame = 0;

  constructor(k: Kit, private readonly lite: boolean) {
    const { bin, rally } = this;
    this.hall = buildHall(k, bin, lite);
    this.fog = this.hall.fog;
    this.root.add(this.hall.root);

    const cloth = bin.keep(new MeshStandardMaterial({ vertexColors: true, roughness: 0.68 }));
    const under = bin.keep(new MeshBasicMaterial({ vertexColors: true }));
    const digits = bin.keep(new MeshStandardMaterial({
      map: bin.keep(numberAtlas(`#${k.color.floor.getHexString()}`, `#${k.color.violetDeep.getHexString()}`)),
      transparent: true, roughness: 0.68, depthWrite: false,
    }));
    looks(k).forEach((look, i) => {
      const { skeleton } = rally.everyone[i];
      const rest = new Matrix4();
      const dressed = (mesh: SkinnedMesh) => {
        mesh.bind(skeleton, rest);
        mesh.frustumCulled = false;
        // Only used for sorting; working it out from the pose would be slow.
        mesh.boundingSphere = new Sphere(new Vector3(), 20);
        this.root.add(mesh);
        return mesh;
      };
      const geometry = bin.keep(athleteGeometry(look, lite));
      dressed(new SkinnedMesh(geometry, cloth)).castShadow = true;
      const ours = i < 5;
      dressed(new SkinnedMesh(bin.keep(numberPatch(look, !ours, !ours)), digits)).renderOrder = 1;
      const mirror = (mesh: SkinnedMesh) => {
        const mirrored = dressed(mesh);
        mirrored.bindMode = DetachedBindMode;
        mirrored.scale.y = -1;
      };
      if (!lite) mirror(new SkinnedMesh(geometry, under));
      if (look.style === "touma") {
        const head = bin.keep(toumaHead(lite));
        const map = bin.keep(toumaFace(look.skin, look.hair, lite));
        dressed(new SkinnedMesh(head, bin.keep(new MeshStandardMaterial({ map, roughness: 0.62 })))).castShadow = true;
        if (!lite) mirror(new SkinnedMesh(head, bin.keep(new MeshBasicMaterial({ map }))));
        // She turns to the visitor before and after the game, so she has a number in front too.
        dressed(new SkinnedMesh(bin.keep(numberPatch(look, false, true)), digits)).renderOrder = 1;
      }
      bin.keep(skeleton);
    });

    const spot = bin.keep(new MeshBasicMaterial({ map: softSpot(bin, k.color.violetDeep), transparent: true, depthWrite: false }));
    this.spots = bin.keep(new InstancedMesh(bin.keep(new PlaneGeometry(1, 1)), spot, rally.everyone.length + 1));
    this.spots.frustumCulled = false;
    this.spots.renderOrder = 1;
    this.ring = new Mesh(
      bin.keep(new RingGeometry(0.88, 1, 48)),
      bin.keep(new MeshBasicMaterial({ color: k.color.violet, transparent: true, depthWrite: false, side: DoubleSide })),
    );
    this.ring.renderOrder = 4;
    this.mark = new Mesh(
      bin.keep(new RingGeometry(0.33, 0.37, 40)),
      bin.keep(new MeshBasicMaterial({ color: k.color.violet, transparent: true, depthWrite: false })),
    );
    this.mark.quaternion.copy(flat);
    this.mark.renderOrder = 1;
    this.root.add(this.spots, this.ring, this.mark);
  }

  update(dt: number, camera: PerspectiveCamera, calm: boolean) {
    const { rally, hall } = this;
    rally.calm = calm;
    rally.update(dt);
    if (rally.ripple.force > 0) {
      hall.net.touch(rally.ripple.z, rally.ripple.force);
      rally.ripple.force = 0;
    }
    hall.net.update(dt * rally.pace);
    // Phones redraw the shadows every other frame.
    hall.sun.shadow.autoUpdate = !this.lite;
    hall.sun.shadow.needsUpdate = this.frame++ % 2 === 0;
    // The light follows the play along the net, in whole steps so shadow edges stay still.
    const z = Math.round(rally.five.z * 0.5);
    hall.sun.position.z = 4.5 + z;
    hall.sun.target.position.set(1, 0, z);
    hall.sun.target.updateMatrixWorld();

    rally.everyone.forEach((one, i) => {
      const wide = 0.95 / (1 + one.air * 0.9);
      this.spots.setMatrixAt(i, matrix.compose(place.set(one.x, 0.008, one.z), flat, size.set(wide, wide, 1)));
    });
    const { ball } = rally;
    const near = ball.visible ? 0.42 / (1 + ball.at.y * 0.8) : 0;
    this.spots.setMatrixAt(rally.everyone.length, matrix.compose(place.set(ball.at.x, 0.009, ball.at.z), flat, size.set(near, near, 1)));
    this.spots.instanceMatrix.needsUpdate = true;

    const { impact } = rally;
    const age = impact.age / 0.42;
    this.ring.visible = age < 1 && impact.strength > 0;
    if (this.ring.visible) {
      const open = 1 - (1 - age) ** 3;
      this.ring.position.copy(impact.at);
      this.ring.quaternion.copy(camera.quaternion);
      this.ring.scale.setScalar(0.12 + open * 0.75 * impact.strength);
      this.ring.material.opacity = (1 - age) * 0.85;
    }
    this.mark.visible = rally.playing && !rally.outcome;
    this.mark.position.set(-0.5, 0.012, rally.goal);
    this.mark.material.opacity = 0.55;
  }

  dispose() {
    this.bin.empty();
  }
}
