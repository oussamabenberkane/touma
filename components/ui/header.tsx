import { locales, type Locale } from "@/lib/i18n/config";
import { format, type Dictionary } from "@/lib/i18n";
import { Menu } from "./menu";
import styles from "./ui.module.css";

const languageNames: Record<Locale, string> = { fr: "Français", en: "English" };

// Public links are plain `<a>` on purpose, here and in the other public parts. With Next’s `Link`,
// a section link did nothing the second time, and the kept hidden pages repeated every section id.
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
        <a href={home} className={styles.brand} aria-label={format(t.nav.home, { name })}>
          {name}
        </a>
        <nav aria-label={t.nav.label} className={styles.sections}>
          <ul className={styles.links}>
            {links.map(([href, label]) => (
              <li key={href}>
                <a href={href}>{label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={t.nav.language}>
          <ul className={styles.languages}>
            {locales.map((code) => (
              <li key={code}>
                <a
                  href={`/${code}${path}`}
                  hrefLang={code}
                  lang={code}
                  aria-label={`${code.toUpperCase()}, ${languageNames[code]}`}
                  aria-current={code === locale ? "true" : undefined}
                >
                  {code.toUpperCase()}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <a href={`${home}#contact`} className={`${styles.button} ${styles.primary} ${styles.headerCta}`}>
          {t.nav.contact}
        </a>
        <Menu links={[...allLinks]} label={t.nav.label} button={t.nav.menu} />
      </div>
    </header>
  );
}
