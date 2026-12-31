import { SceneSlot } from "@/components/scenes/scene-slot";
import { FactList } from "@/components/ui/pending";
import { availabilityFacts } from "@/lib/content/facts";
import styles from "./sections.module.css";
import type { SectionProps } from "./types";

export function AvailabilitySection({ content, t, locale }: SectionProps) {
  return (
    <section id="availability" className={`${styles.section} ${styles.lilac}`} aria-labelledby="availability-title">
      <div className={`${styles.inner} ${styles.split}`}>
        <div>
          <h2 id="availability-title" className={styles.title}>{t.sections.availability}</h2>
          <p className={styles.lead}>{content.copy.availabilityIntro}</p>
          <FactList
            facts={availabilityFacts(content.availability, t, locale)}
            pending={t.pending}
            className={styles.rows}
          />
        </div>
        <SceneSlot id="availability" className={`${styles.fit} ${styles.availabilityScene}`} />
      </div>
    </section>
  );
}
