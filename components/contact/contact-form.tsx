import type { Dictionary } from "@/lib/i18n";
import ui from "@/components/ui/ui.module.css";
import styles from "./contact-form.module.css";

/**
 * A stub. The fields show what a scout will fill in, but the form is disabled
 * and says so. Connecting it means replacing this component only.
 */
export function ContactForm({ t }: { t: Dictionary["form"] }) {
  return (
    <form className={styles.form} aria-labelledby="contact-form-title">
      <h3 id="contact-form-title" className={styles.title}>{t.title}</h3>
      <p id="contact-form-notice" className={styles.notice}>{t.notConnected}</p>
      <fieldset disabled className={styles.fields} aria-describedby="contact-form-notice">
        <div className={styles.field}>
          <label htmlFor="contact-name">{t.name}</label>
          <input id="contact-name" name="name" autoComplete="name" />
        </div>
        <div className={styles.field}>
          <label htmlFor="contact-club">{t.club}</label>
          <input id="contact-club" name="club" autoComplete="organization" />
        </div>
        <div className={styles.field}>
          <label htmlFor="contact-email">{t.email}</label>
          <input id="contact-email" name="email" type="email" autoComplete="email" />
        </div>
        <div className={styles.field}>
          <label htmlFor="contact-message">{t.message}</label>
          <textarea id="contact-message" name="message" rows={4} />
        </div>
        <button type="submit" className={`${ui.button} ${ui.primary}`}>{t.submit}</button>
      </fieldset>
    </form>
  );
}
