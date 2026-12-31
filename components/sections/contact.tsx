import { ContactForm } from "@/components/contact/contact-form";
import { SceneSlot } from "@/components/scenes/scene-slot";
import styles from "./sections.module.css";
import type { SectionProps } from "./types";

export function Contact({ content, t, locale }: SectionProps) {
  return (
    <section id="contact" className={`${styles.section} ${styles.contact}`} data-tone="violet" aria-labelledby="contact-title">
      <div className={`${styles.inner} ${styles.split} ${styles.contactGrid}`}>
        <div>
          <h2 id="contact-title" className={styles.title}>{t.sections.contact}</h2>
          <p className={styles.lead}>{content.copy.contactIntro}</p>
          <SceneSlot id="contact" className={`${styles.fit} ${styles.contactScene}`} />
        </div>
        <ContactForm t={t.form} locale={locale} />
      </div>
    </section>
  );
}
