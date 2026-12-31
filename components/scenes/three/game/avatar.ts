import {
  CanvasTexture, DetachedBindMode, Group, Matrix4, MeshStandardMaterial, SkinnedMesh, Sphere, Vector3,
  type BufferGeometry, type Material,
} from "three";
import { Athlete, B } from "./athlete";
import { athleteGeometry, numberAtlas, numberPatch } from "./body";
import { POSES } from "./poses";
import { token, toumaFace, toumaHead, toumaLook } from "./touma";

/**
 * Touma on her own, for a scene outside the game. Load it when it is needed:
 *
 *   const { createTouma } = await import("@/components/scenes/three/game/avatar");
 *   const touma = createTouma({ lite });
 *   scene.add(touma.root);
 *
 * Metres, y up. The origin is on the floor between her feet and she faces +x, her right hand on +z.
 * Move, turn and scale `root`. Call `update` with seconds before each frame, and `dispose` at the end.
 * She needs lights; there are no files to wait for.
 */
export interface Touma {
  root: Group;
  update(dt: number): void;
  setPose(pose: ToumaPose): void;
  /** Turns her head towards a point in the world, or straight ahead with null. */
  lookAt(point: Vector3 | null): void;
  /** The point between her eyes, in the world. */
  head(out: Vector3): Vector3;
  dispose(): void;
}
const CHOICES = { stand: POSES.calm, ready: POSES.ready, cheer: POSES.joy };
export type ToumaPose = keyof typeof CHOICES;

/** Between the eyes, measured from the bone of the head. */
const FACE = new Vector3(0.09, 0.1365, 0);

export function createTouma({ lite = false, pose = "stand" }: { lite?: boolean; pose?: ToumaPose } = {}): Touma {
  const root = new Group();
  const look = toumaLook();
  let goal = CHOICES[pose];
  let watched: Vector3 | null = null;
  const body = new Athlete(0, 0, 0, goal);
  const kept: { dispose(): void }[] = [body.skeleton];
  const keep = <T extends { dispose(): void }>(item: T) => {
    kept.push(item);
    return item;
  };
  const wear = (geometry: BufferGeometry, material: Material) => {
    const mesh = new SkinnedMesh(keep(geometry), material);
    // The bones are in her own space, so that `root` can be placed anywhere.
    mesh.bindMode = DetachedBindMode;
    mesh.bind(body.skeleton, new Matrix4());
    mesh.boundingSphere = new Sphere(new Vector3(0, 1, 0), 2);
    mesh.frustumCulled = false;
    root.add(mesh);
    return mesh;
  };
  const face: CanvasTexture = keep(toumaFace(look.skin, look.hair, lite));
  wear(athleteGeometry(look, lite), keep(new MeshStandardMaterial({ vertexColors: true, roughness: 0.68 }))).castShadow = true;
  wear(toumaHead(lite), keep(new MeshStandardMaterial({ map: face, roughness: 0.62 }))).castShadow = true;
  const digits = keep(new MeshStandardMaterial({
    map: keep(numberAtlas(`#${token("floor").getHexString()}`, `#${token("violet-deep").getHexString()}`)),
    transparent: true, roughness: 0.68, depthWrite: false,
  }));
  for (const front of [false, true]) wear(numberPatch(look, false, front), digits).renderOrder = 1;

  const update = (dt: number) => {
    if (watched) root.worldToLocal(body.look.copy(watched));
    else body.look.set(6, 1.7, 0);
    body.aim(goal, 7, dt);
    body.update(dt);
  };
  // Hair and feet come to rest before the first picture.
  for (let i = 0; i < 40; i++) update(1 / 30);

  return {
    root,
    update,
    setPose: (next) => {
      goal = CHOICES[next];
    },
    lookAt: (point) => {
      watched = point ? point.clone() : null;
    },
    head: (out) => {
      root.updateWorldMatrix(true, false);
      return out.copy(FACE).applyMatrix4(body.skeleton.bones[B.head].matrixWorld).applyMatrix4(root.matrixWorld);
    },
    dispose: () => {
      root.removeFromParent();
      kept.forEach((item) => item.dispose());
    },
  };
}
