import { isAdminConfigured } from "@/lib/auth";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { ContactFields } from "./contact-fields";
import styles from "./contact-form.module.css";

/** Messages go to the admin inbox. Without a database the form says it is closed. */
export function ContactForm({ t, locale }: { t: Dictionary["form"]; locale: Locale }) {
  return (
    <div className={styles.form}>
      <h3 id="contact-form-title" className={styles.title}>{t.title}</h3>
      {isAdminConfigured() ? (
        <ContactFields t={t} locale={locale} />
      ) : (
        <>
          <p className={styles.notice}>{t.notConnected}</p>
          <ContactFields t={t} locale={locale} closed />
        </>
      )}
      <p className={styles.privacy}>{t.privacy}</p>
    </div>
  );
}
