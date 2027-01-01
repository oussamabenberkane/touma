import { Ball } from "@/components/scenes/fallbacks/ball";
import type { SectionProps } from "@/components/sections/types";
import { FactList, Pending } from "@/components/ui/pending";
import { availabilityFacts, profileFacts, seasonLabel, statFacts, type Fact } from "@/lib/content/facts";
import { absoluteUrl } from "@/lib/site";
import styles from "./player-cv.module.css";

/** The CV leaves out what is not known yet, where the site marks it. */
const known = (facts: Fact[]) => facts.filter((fact) => fact.value !== null);

/** One A4 page. Everything on it comes from the same content as the site. */
export function PlayerCv({ content, t, locale }: SectionProps) {
  const { player, stats, copy, career, awards, references } = content;
  const season = seasonLabel(stats, t);
  const seasonFacts = known(statFacts(stats, t, locale));
  const url = absoluteUrl(`/${locale}`);
  return (
    <article className={styles.sheet}>
      <header className={styles.head}>
        <div>
          <h1 className={styles.name}>{player.name}</h1>
          <p className={styles.role}>{t.position[player.position]}</p>
          <p className={styles.summary}>{copy.cvSummary}</p>
        </div>
        {player.jerseyNumber === null ? null : (
          <p className={styles.number}>
            <span className={styles.numberLabel}>{t.facts.number}</span> {player.jerseyNumber}
            <svg viewBox="-22 -22 44 44" className={styles.ball} aria-hidden="true">
              <Ball r={20} />
            </svg>
          </p>
        )}
      </header>

      <div className={styles.columns}>
        <section>
          <h2>{t.cv.profile}</h2>
          <FactList facts={known(profileFacts(player, t, locale))} pending={t.pending} className={styles.rows} />
        </section>
        <div>
          {seasonFacts.length > 0 ? (
            <section>
              <h2>{t.cv.stats}</h2>
              {season ? <p>{season}</p> : null}
              <FactList facts={seasonFacts} pending={t.pending} className={styles.rows} />
            </section>
          ) : null}
          <section>
            <h2>{t.cv.availability}</h2>
            <FactList
              facts={known(availabilityFacts(content.availability, t, locale))}
              pending={t.pending}
              className={styles.rows}
            />
          </section>
        </div>
      </div>

      <section>
        <h2>{t.cv.play}</h2>
        <ul className={styles.values}>
          {copy.playValues.map((value) => (
            <li key={value.id}>
              <h3>{value.title}</h3>
              <p>{value.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <div className={styles.columns}>
        <section>
          <h2>{t.cv.career}</h2>
          {career.length + awards.length > 0 ? (
            <ul className={styles.list}>
              {career.map((entry) => (
                <li key={entry.id}>
                  <strong>{entry.club}</strong>, {entry.period}
                  {entry.level ? <>, {entry.level}</> : null}
                </li>
              ))}
              {awards.map((award) => (
                <li key={award}>{award}</li>
              ))}
            </ul>
          ) : (
            <Pending label={t.cv.pending} />
          )}
        </section>
        {references.length > 0 ? (
          <section>
            <h2>{t.cv.references}</h2>
            <ul className={styles.list}>
              {references.map((reference) => (
                <li key={reference.id}>
                  {[reference.name, reference.role, reference.club].filter(Boolean).join(", ")}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      <footer className={styles.foot}>
        <h2>{t.cv.contact}</h2>
        <p>
          {t.cv.contactText} <a href={`${url}#contact`}>{url.replace(/^https?:\/\//, "")}</a>
        </p>
      </footer>
    </article>
  );
}
