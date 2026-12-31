import { SceneSlot } from "@/components/scenes/scene-slot";
import { PendingBlock } from "@/components/ui/pending";
import styles from "./sections.module.css";
import type { SectionProps } from "./types";

export function Career({ content, t }: SectionProps) {
  const { career, awards } = content;
  return (
    <section id="career" className={styles.section} aria-labelledby="career-title">
      <div className={`${styles.inner} ${styles.careerGrid}`}>
        <div>
          <h2 id="career-title" className={styles.title}>{t.sections.career}</h2>
          <SceneSlot id="career" className={styles.careerScene} />
          {awards.length > 0 ? (
            <>
              <h3 className={styles.blockTitle}>{t.career.awards}</h3>
              <ul className={styles.awards}>{awards.map((award) => <li key={award}>{award}</li>)}</ul>
            </>
          ) : null}
        </div>
        {career.length > 0 ? (
          <ol className={styles.entries}>
            {career.map((entry) => (
              <li key={entry.id}>
                <p>{entry.period}</p>
                <div>
                  <h3 className={styles.subtitle}>{entry.club}</h3>
                  {entry.level ? <p>{entry.level}</p> : null}
                  {entry.note ? <p className={styles.note}>{entry.note}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <PendingBlock title={t.career.pendingTitle} text={t.career.pendingText} />
        )}
      </div>
    </section>
  );
}
