import { PHOTO_MAX_BYTES, VIDEO_MAX_BYTES } from "./config";

/** Runs in the browser, so the original file never leaves the phone. */

export interface PreparedFile {
  body: Blob;
  pathname: string;
  kind: "photo" | "video";
  warning?: string;
}

/** Its message is shown as it is. */
export class FileProblem extends Error {}

const LONGEST_SIDE = 2400;
const newPath = (extension: string) => `medias/${crypto.randomUUID()}.${extension}`;

/** Redraws the photo: smaller, upright, and without place, date or phone model. */
export async function preparePhoto(file: File): Promise<PreparedFile> {
  let picture: ImageBitmap;
  try {
    picture = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new FileProblem("Ton appareil n’arrive pas à lire cette photo. Essaie une photo JPEG ou PNG, ou une capture d’écran de la photo.");
  }
  const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new FileProblem("Ton appareil manque de mémoire. Ferme d’autres applications et réessaie.");
  // A transparent image would turn black in JPEG.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const drawn = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
  if (!drawn) throw new FileProblem("Ton appareil manque de mémoire. Ferme d’autres applications et réessaie.");
  const body = new Blob([withoutMetadata(new Uint8Array(await drawn.arrayBuffer()))], { type: "image/jpeg" });
  if (body.size > PHOTO_MAX_BYTES) throw new FileProblem("Cette photo est trop lourde. Choisis-en une autre.");
  return { body, pathname: newPath("jpg"), kind: "photo" };
}

/** Some browsers write their own Exif block. Drops every JPEG metadata segment. */
export function withoutMetadata(jpeg: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer> {
  const kept: Uint8Array[] = [jpeg.subarray(0, 2)];
  let at = 2;
  while (at + 4 <= jpeg.length && jpeg[at] === 0xff && jpeg[at + 1] !== 0xda) {
    const marker = jpeg[at + 1];
    const end = at + 2 + ((jpeg[at + 2] << 8) | jpeg[at + 3]);
    // E0 is the basic header and E2 the color profile. FE is a comment.
    const metadata = (marker >= 0xe0 && marker <= 0xef && marker !== 0xe0 && marker !== 0xe2) || marker === 0xfe;
    if (!metadata) kept.push(jpeg.subarray(at, end));
    at = end;
  }
  kept.push(jpeg.subarray(at));
  const result = new Uint8Array(kept.reduce((size, part) => size + part.length, 0));
  let offset = 0;
  for (const part of kept) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

export async function prepareVideo(file: File): Promise<PreparedFile> {
  const extension = /\.mov$/i.test(file.name) || file.type === "video/quicktime" ? "mov" : "mp4";
  const type = extension === "mov" ? "video/quicktime" : "video/mp4";
  if (file.type !== type && !/\.(mp4|m4v|mov)$/i.test(file.name)) {
    throw new FileProblem("Choisis une vidéo MP4 ou MOV, ou ajoute plutôt un lien YouTube.");
  }
  if (file.size > VIDEO_MAX_BYTES) {
    throw new FileProblem("Cette vidéo dépasse 200 Mo. Raccourcis-la, ou mets-la sur YouTube et ajoute son lien.");
  }
  const { body, codec } = await withoutPlace(file, type);
  return {
    body,
    pathname: newPath(extension),
    kind: "video",
    warning: codec === "hevc" ? "Certains ordinateurs ne liront pas cette vidéo, car elle est au format HEVC de l’iPhone. Un lien YouTube marchera partout." : undefined,
  };
}

const latin = new TextDecoder("latin1");
/** The way phones write a position, for example +36.7538+003.0588+012.3/ */
const position = /[+-]\d{2,}(?:\.\d+)?[+-]\d{3,}(?:\.\d+)?(?:[+-]\d+(?:\.\d+)?)?\//g;

/** Overwrites the recorded position with zeros. The size never changes, so the video stays valid. */
export async function withoutPlace(file: Blob, type: string): Promise<{ body: Blob; codec: "hevc" | "other" }> {
  const unreadable = new FileProblem("Cette vidéo n’est pas lisible. Essaie de l’enregistrer à nouveau, ou ajoute un lien YouTube.");
  let at = 0;
  while (at + 8 <= file.size) {
    const head = new DataView(await file.slice(at, at + 16).arrayBuffer());
    const name = String.fromCharCode(head.getUint8(4), head.getUint8(5), head.getUint8(6), head.getUint8(7));
    let size = head.getUint32(0);
    if (size === 1 && head.byteLength === 16) size = Number(head.getBigUint64(8));
    if (size === 0) size = file.size - at;
    if (size < 8 || at + size > file.size) throw unreadable;
    if (name === "moov") {
      const bytes = new Uint8Array(await file.slice(at, at + size).arrayBuffer());
      const text = latin.decode(bytes);
      for (const match of text.matchAll(position)) {
        for (let i = match.index; i < match.index + match[0].length; i++) {
          if (bytes[i] >= 0x30 && bytes[i] <= 0x39) bytes[i] = 0x30;
        }
      }
      return {
        body: new Blob([file.slice(0, at), bytes, file.slice(at + size)], { type }),
        codec: /hvc1|hev1/.test(text) ? "hevc" : "other",
      };
    }
    at += size;
  }
  throw unreadable;
}
