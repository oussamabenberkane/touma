import { BlockGame } from "@/components/scenes/game/block-game";
import { SceneSlot } from "@/components/scenes/scene-slot";
import styles from "./sections.module.css";
import type { SectionProps } from "./types";

/** Optional, and after every recruitment fact. */
export function Game({ t }: SectionProps) {
  return (
    <section id="game" className={`${styles.section} ${styles.lilac}`} aria-labelledby="game-title">
      <div className={styles.inner}>
        <BlockGame t={t.game}>
          <SceneSlot id="game" />
        </BlockGame>
      </div>
    </section>
  );
}
