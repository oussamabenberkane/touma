/**
 * Turns a pasted YouTube or Vimeo address into its player address. Rebuilt from
 * the video id alone, so nothing else from the pasted text reaches the page.
 */
export function toEmbedUrl(input: string): string | null {
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(input.trim()) ? input.trim() : `https://${input.trim()}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);
  if (host === "youtu.be" || host === "youtube.com" || host === "youtube-nocookie.com") {
    const id = host === "youtu.be"
      ? parts[0]
      : ["shorts", "embed", "live"].includes(parts[0]) ? parts[1] : url.searchParams.get("v");
    return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const at = parts.findIndex((part) => /^\d+$/.test(part));
    if (at === -1) return null;
    // Unlisted Vimeo videos carry a second key.
    const key = parts[at + 1] ?? url.searchParams.get("h");
    const suffix = key && /^[0-9a-f]+$/i.test(key) ? `&h=${key}` : "";
    return `https://player.vimeo.com/video/${parts[at]}?dnt=1${suffix}`;
  }
  return null;
}
