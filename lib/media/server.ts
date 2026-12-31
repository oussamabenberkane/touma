import "server-only";
import { del, head } from "@vercel/blob";
import sharp from "sharp";
import { MEDIA_PATH, blobHost, mediaTypes } from "./config";

export type CheckedFile =
  | { ok: true; id: string; kind: "photo" | "video"; url: string; width: number | null; height: number | null }
  | { ok: false; message: string };

const refuse = (message: string): CheckedFile => ({ ok: false, message });

/** True for a file in our own store, at a path the upload route can have allowed. */
export function isOwnFile(url: string): boolean {
  if (!URL.canParse(url)) return false;
  const { protocol, host, pathname, search } = new URL(url);
  return protocol === "https:" && host === blobHost() && MEDIA_PATH.test(pathname.slice(1)) && search === "";
}

/**
 * Looks at the uploaded file itself, because the browser that sent it cannot be
 * trusted. A refused file is deleted.
 */
export async function checkUploadedFile(url: string): Promise<CheckedFile> {
  if (!isOwnFile(url)) return refuse("Ce fichier n’a pas été reconnu.");
  const [, id, extension] = MEDIA_PATH.exec(new URL(url).pathname.slice(1))!;
  const expected = mediaTypes[extension as keyof typeof mediaTypes];
  const info = await head(url);
  const result = info.size > expected.max || info.contentType !== expected.type
    ? refuse("Ce fichier n’a pas le bon format ou il est trop lourd.")
    : expected.kind === "photo" ? await checkPhoto(id, url) : await checkVideo(id, url);
  if (!result.ok) await del(url);
  return result;
}

async function checkPhoto(id: string, url: string): Promise<CheckedFile> {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`Uploaded photo answered ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  try {
    const { format, width, height, exif, xmp, iptc } = await sharp(bytes).metadata();
    if (format !== "jpeg" || !width || !height) return refuse("Ce fichier n’est pas une photo lisible.");
    // The browser removes these before sending. This is the check that it did.
    if (exif || xmp || iptc) return refuse("Cette photo contient encore des informations privées. Réessaie de l’ajouter.");
    return { ok: true, id, kind: "photo", url, width, height };
  } catch {
    return refuse("Ce fichier n’est pas une photo lisible.");
  }
}

async function checkVideo(id: string, url: string): Promise<CheckedFile> {
  const response = await fetch(url, { cache: "no-store", headers: { Range: "bytes=0-11" } });
  const start = (await response.body?.getReader().read())?.value;
  const isVideo = start && Buffer.from(start.slice(4, 8)).toString("latin1") === "ftyp";
  if (!isVideo) return refuse("Ce fichier n’est pas une vidéo MP4 ou MOV lisible.");
  return { ok: true, id, kind: "video", url, width: null, height: null };
}

export async function deleteFile(url: string): Promise<void> {
  if (isOwnFile(url)) await del(url);
}
