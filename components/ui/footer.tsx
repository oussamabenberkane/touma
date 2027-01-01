import Link from "next/link";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n";
import styles from "./ui.module.css";

export function Footer({ locale, t, name }: { locale: Locale; t: Dictionary; name: string }) {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <p>{name}</p>
        <Link href={`/${locale}/cv`}>{t.footer.cv}</Link>
        <a href="#top">{t.footer.top}</a>
        <p className={styles.footerNote}>{t.footer.visits}</p>
      </div>
    </footer>
  );
}
