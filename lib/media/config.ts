export const PHOTO_MAX_BYTES = 10 * 1024 * 1024;
export const VIDEO_MAX_BYTES = 200 * 1024 * 1024;

/** Names are made by the browser helper: a random id, never the original file name. */
export const MEDIA_PATH = /^medias\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\.(jpg|mp4|mov)$/;

export const mediaTypes = {
  jpg: { kind: "photo", type: "image/jpeg", max: PHOTO_MAX_BYTES },
  mp4: { kind: "video", type: "video/mp4", max: VIDEO_MAX_BYTES },
  mov: { kind: "video", type: "video/quicktime", max: VIDEO_MAX_BYTES },
} as const;

export function isStorageConfigured(): boolean {
  return blobHost() !== null;
}

/** The public address of our own file store, and of no other. */
export function blobHost(): string | null {
  // The store id has its own variable, and is also part of the read-write token.
  const id =
    process.env.BLOB_STORE_ID?.trim().replace(/^store_/, "") || process.env.BLOB_READ_WRITE_TOKEN?.split("_")[3];
  return id ? `${id.toLowerCase()}.public.blob.vercel-storage.com` : null;
}
