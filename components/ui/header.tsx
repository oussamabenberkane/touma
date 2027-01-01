import Link from "next/link";
import { locales, type Locale } from "@/lib/i18n/config";
import { format, type Dictionary } from "@/lib/i18n";
import { Menu } from "./menu";
import styles from "./ui.module.css";

const languageNames: Record<Locale, string> = { fr: "Français", en: "English" };

export function Header({
  locale, t, name, path = "",
}: {
  locale: Locale;
  t: Dictionary;
  name: string;
  /** The current page without its language, so the switch stays on it. */
  path?: "" | "/cv";
}) {
  const home = `/${locale}`;
  const links = [
    [`${home}#profile`, t.nav.profile],
    [`${home}#play`, t.nav.play],
    [`${home}#video`, t.nav.video],
    [`${home}#availability`, t.nav.availability],
    [`${home}#career`, t.nav.career],
    [`${home}/cv`, t.nav.cv],
  ] as const;
  // The menu has room for every part of the page.
  const allLinks = [
    ...links.slice(0, -1),
    [`${home}#gallery`, t.sections.gallery],
    [`${home}#references`, t.sections.references],
    [`${home}#game`, t.game.title],
    ...links.slice(-1),
  ] as const;

  return (
    <header className={styles.header} data-print="hide">
      <div className={styles.headerInner}>
        <Link href={home} className={styles.brand} aria-label={format(t.nav.home, { name })}>
          {name}
        </Link>
        <nav aria-label={t.nav.label} className={styles.sections}>
          <ul className={styles.links}>
            {links.map(([href, label]) => (
              <li key={href}>
                <Link href={href}>{label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={t.nav.language}>
          <ul className={styles.languages}>
            {locales.map((code) => (
              <li key={code}>
                <Link
                  href={`/${code}${path}`}
                  hrefLang={code}
                  lang={code}
                  aria-label={`${code.toUpperCase()}, ${languageNames[code]}`}
                  aria-current={code === locale ? "true" : undefined}
                >
                  {code.toUpperCase()}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link href={`${home}#contact`} className={`${styles.button} ${styles.primary} ${styles.headerCta}`}>
          {t.nav.contact}
        </Link>
        <Menu links={[...allLinks]} label={t.nav.label} button={t.nav.menu} />
      </div>
    </header>
  );
}
