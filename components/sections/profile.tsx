import { PhotoHero } from "@/components/portrait/photo-hero";
import { SceneSlot } from "@/components/scenes/scene-slot";
import { FactList } from "@/components/ui/pending";
import { profileFacts, seasonLabel, statFacts } from "@/lib/content/facts";
import first from "@/assets/photos/touma-portrait.jpg";
import portrait from "@/assets/photos/touma-portrait-2.jpg";
import styles from "./sections.module.css";
import type { SectionProps } from "./types";

export function Profile({ content, t, locale }: SectionProps) {
  const stats = statFacts(content.stats, t, locale);
  const hasStats = stats.some((fact) => fact.value !== null);
  const season = seasonLabel(content.stats, t);
  return (
    <section id="profile" className={styles.section} aria-labelledby="profile-title">
      <div className={`${styles.inner} ${styles.profileLayout}`}>
        <div className={styles.profilePhoto}>
          <PhotoHero
            photo={content.media.hero?.src ?? portrait}
            other={first}
            alt={content.media.hero?.alt ?? t.portrait.alt}
            label={t.portrait.label}
          />
        </div>
        <div>
        <h2 id="profile-title" className={styles.title}>{t.sections.profile}</h2>
        <p className={`${styles.lead} ${styles.profileLead}`}>{content.copy.profileIntro}</p>
        <div className={styles.profileGrid}>
          <FactList facts={profileFacts(content.player, t, locale)} pending={t.pending} className={styles.rows} />
          <div>
            <h3 className={styles.blockTitle}>{t.stats.title}</h3>
            {hasStats ? (season ? <p className={styles.note}>{season}</p> : null) : (
              <p className={styles.note}>{t.stats.pending}</p>
            )}
            <FactList facts={stats} pending={t.pending} className={styles.rows} />
          </div>
          <div className={styles.profileNet}>
            <SceneSlot id="stats" className={`${styles.fit} ${styles.profileScene}`} />
            <p className={`${styles.note} ${styles.netNote}`}>{t.stats.net}</p>
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
