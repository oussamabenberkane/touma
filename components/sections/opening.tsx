import Image from "next/image";
import Link from "next/link";
import { SceneSlot } from "@/components/scenes/scene-slot";
import { FactList } from "@/components/ui/pending";
import ui from "@/components/ui/ui.module.css";
import { keyFacts } from "@/lib/content/facts";
import styles from "./sections.module.css";
import type { SectionProps } from "./types";

export function Opening({ content, t, locale }: SectionProps) {
  const { player, copy, media } = content;
  return (
    <section className={styles.opening} aria-labelledby="opening-title">
      <div className={`${styles.inner} ${styles.openingGrid}`}>
        <div>
          <h1 id="opening-title">
            <span className={styles.name}>{player.name}</span>{" "}
            <span className={styles.role}>{t.position[player.position]}</span>
          </h1>
          <p className={styles.openingIntro}>{copy.heroIntro}</p>
          <div className={styles.actions}>
            <Link href="#contact" className={`${ui.button} ${ui.primary}`}>{t.hero.cta}</Link>
            <Link href={`/${locale}/cv`} className={`${ui.button} ${ui.quiet}`}>{t.hero.secondary}</Link>
          </div>
        </div>
        <SceneSlot
          id="opening"
          className={styles.openingScene}
          media={
            media.hero ? (
              <Image src={media.hero.src} alt={media.hero.alt} fill preload sizes="(min-width: 60rem) 60vw, 100vw" />
            ) : null
          }
        />
      </div>
      <div className={styles.inner}>
        <div className={styles.facts}>
          <FactList
            facts={keyFacts(content, t, locale)}
            pending={t.pending}
            className={styles.factsList}
            label={t.hero.factsLabel}
          />
        </div>
      </div>
    </section>
  );
}
