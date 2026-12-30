import { PendingBlock } from "@/components/ui/pending";
import styles from "./sections.module.css";
import type { SectionProps } from "./types";

export function References({ content, t }: SectionProps) {
  const { references } = content;
  return (
    <section id="references" className={styles.section} aria-labelledby="references-title">
      <div className={styles.inner}>
        <h2 id="references-title" className={styles.title}>{t.sections.references}</h2>
        {references.length > 0 ? (
          <div className={styles.quotes}>
            {references.map((reference) => (
              <figure key={reference.id}>
                {reference.quote ? <blockquote>{reference.quote}</blockquote> : null}
                <figcaption>
                  {[reference.name, reference.role, reference.club].filter(Boolean).join(", ")}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <PendingBlock title={t.references.pendingTitle} text={t.references.pendingText} />
        )}
      </div>
    </section>
  );
}
