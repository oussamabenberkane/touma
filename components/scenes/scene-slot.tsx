import type { ComponentType, ReactNode } from "react";
import { AvailabilityFallback } from "./fallbacks/availability";
import { CareerFallback } from "./fallbacks/career";
import { ContactFallback } from "./fallbacks/contact";
import { GalleryFallback } from "./fallbacks/gallery";
import { GameFallback } from "./fallbacks/game";
import { OpeningFallback } from "./fallbacks/opening";
import { PlayFallback } from "./fallbacks/play";
import { StatsFallback } from "./fallbacks/stats";
import { VideoFallback } from "./fallbacks/video";
import { SceneMount } from "./scene-mount";
import styles from "./scene-slot.module.css";

export type SceneId =
  | "opening" | "stats" | "play" | "video" | "availability" | "gallery" | "career" | "contact" | "game" | "portrait";

/** The space each scene reserves, and its still picture. */
const scenes: Record<SceneId, { ratio: string; Fallback: ComponentType<{ variant?: number }> }> = {
  opening: { ratio: "1000 / 860", Fallback: OpeningFallback },
  stats: { ratio: "3 / 4", Fallback: StatsFallback },
  play: { ratio: "16 / 11", Fallback: PlayFallback },
  video: { ratio: "16 / 9", Fallback: VideoFallback },
  availability: { ratio: "8 / 7", Fallback: AvailabilityFallback },
  gallery: { ratio: "4 / 3", Fallback: GalleryFallback },
  career: { ratio: "20 / 7", Fallback: CareerFallback },
  contact: { ratio: "4 / 3", Fallback: ContactFallback },
  game: { ratio: "4 / 3", Fallback: GameFallback },
  // Her photo is its still picture: `PhotoHero` mounts this one itself.
  portrait: { ratio: "3 / 4", Fallback: () => null },
};

/**
 * A reserved visual area. It shows `media` when real media exists and the scene
 * otherwise. The size never depends on what is inside, so nothing shifts.
 */
export function SceneSlot({
  id,
  variant = 0,
  media = null,
  className,
}: {
  id: SceneId;
  variant?: number;
  media?: ReactNode;
  className?: string;
}) {
  const { ratio, Fallback } = scenes[id];
  return (
    <div
      data-scene={id}
      data-variant={variant}
      data-filled={media ? "media" : "scene"}
      className={className ? `${styles.slot} ${className}` : styles.slot}
      style={{ aspectRatio: ratio }}
    >
      {media ?? (
        <>
          <div className={styles.fill} aria-hidden="true">
            <Fallback variant={variant} />
          </div>
          <SceneMount id={id} variant={variant} />
        </>
      )}
    </div>
  );
}
