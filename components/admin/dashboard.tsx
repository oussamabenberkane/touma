import { dayText, type MessageSummary, type Period, type Share, type VisitSummary } from "@/lib/admin/dashboard";
import type { ScoutPoint } from "@/lib/admin/missing";
import admin from "./admin.module.css";
import { Columns } from "./columns";
import styles from "./dashboard.module.css";
import { Icon } from "./icon";
import { AdminLink } from "./unsaved";

const FIRST_POINTS = 3;
const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

export function Dashboard({ messages, points, visits }: {
  messages: MessageSummary;
  points: ScoutPoint[];
  visits: VisitSummary | null;
}) {
  return (
    <div className={styles.board}>
      <MessagesPanel messages={messages} />
      <PointsPanel points={points} />
      <VisitsPanel visits={visits} />
    </div>
  );
}

function MessagesPanel({ messages }: { messages: MessageSummary }) {
  const { unread, read, done, suspects, months, waiting } = messages;
  const todo = unread + read;
  const details = [
    unread ? plural(unread, "nouveau", "nouveaux") : "",
    done ? plural(done, "traité", "traités") : "",
    suspects ? plural(suspects, "suspect à vérifier", "suspects à vérifier") : "",
  ].filter(Boolean).join(", ");
  return (
    <section className={styles.panel} aria-labelledby="messages-title">
      <h2 id="messages-title" className={styles.title}>Messages des clubs</h2>
      {todo + done + suspects === 0 ? (
        <p className={admin.empty}>Aucun message pour l’instant. Envoie l’adresse de ton site à des clubs : leurs messages arriveront ici.</p>
      ) : (
        <>
          <p className={styles.figure}><strong>{todo}</strong> à traiter</p>
          {details ? <p className={styles.note}>{details}</p> : null}
          {waiting.length ? (
            <ul className={styles.rows}>
              {waiting.map((message) => (
                <li key={message.id}>
                  <AdminLink href="/admin/messages" className={styles.row}>
                    <span><span className={styles.rowName}>{message.from}</span><span className={styles.rowText}>Reçu le {dayText(message.date)}</span></span>
                    <Icon name="next" />
                  </AdminLink>
                </li>
              ))}
            </ul>
          ) : null}
          {todo + done ? (
            <>
              <h3 className={styles.subtitle}>Reçus ces six derniers mois</h3>
              <Columns columns={months} one="message" many="messages" everyLabel />
            </>
          ) : null}
        </>
      )}
      <AdminLink href="/admin/messages" className={styles.more}>Ouvrir les messages<Icon name="next" /></AdminLink>
    </section>
  );
}

function PointsPanel({ points }: { points: ScoutPoint[] }) {
  const missing = points.filter((point) => point.missing !== null);
  const ready = points.length - missing.length;
  return (
    <section className={styles.panel} aria-labelledby="points-title">
      <h2 id="points-title" className={styles.title}>Ce que les clubs cherchent</h2>
      <p className={styles.figure}><strong>{ready}</strong> {ready > 1 ? "points complets" : "point complet"} sur {points.length}</p>
      {/* A court line, painted part by part. */}
      <div className={styles.line} aria-hidden="true">
        {points.map((point, index) => <span key={point.name} data-painted={index < ready} />)}
      </div>
      {missing.length ? (
        <>
          <p className={styles.note}>Il manque, le plus utile d’abord :</p>
          <PointList points={missing.slice(0, FIRST_POINTS)} />
          {missing.length > FIRST_POINTS ? (
            <details className={styles.details}>
              <summary>Voir {missing.length === FIRST_POINTS + 1 ? "le dernier point" : `les ${missing.length - FIRST_POINTS} autres`}</summary>
              <PointList points={missing.slice(FIRST_POINTS)} />
            </details>
          ) : null}
        </>
      ) : (
        <p className={styles.note}>Tout est rempli. Pense à mettre tes chiffres à jour pendant la saison.</p>
      )}
    </section>
  );
}

function PointList({ points }: { points: ScoutPoint[] }) {
  return (
    <ul className={styles.rows}>
      {points.map((point) => (
        <li key={point.name}>
          <AdminLink href={point.href} className={styles.row} data-missing="true">
            <span><span className={styles.rowName}>{point.name}</span><span className={styles.rowText}>{point.missing}</span></span>
            <Icon name="next" />
          </AdminLink>
        </li>
      ))}
    </ul>
  );
}

const periods: { period: Period; href: string; name: string }[] = [
  { period: "30j", href: "/admin", name: "30 jours" },
  { period: "12m", href: "/admin?periode=12m", name: "12 mois" },
];

function VisitsPanel({ visits }: { visits: VisitSummary | null }) {
  return (
    <section className={`${styles.panel} ${styles.wide}`} aria-labelledby="visits-title">
      <h2 id="visits-title" className={styles.title}>Visites du site</h2>
      {visits === null ? (
        <p className={admin.empty}>Le comptage des visites n’est pas encore activé. Demande à la personne qui t’aide pour le site de le mettre en route.</p>
      ) : visits.since === null ? (
        <p className={admin.empty}>Aucune visite comptée pour l’instant. Envoie l’adresse de ton site à un club : sa visite apparaîtra ici.</p>
      ) : (
        <Visits visits={visits} since={visits.since} />
      )}
      <p className={styles.note}>
        Seuls des totaux par jour sont gardés, jamais qui est venu. Les appareils connectés à ton espace ne comptent pas.
      </p>
    </section>
  );
}

function Visits({ visits, since }: { visits: VisitSummary; since: string }) {
  const { period, total, previous, columns } = visits;
  return (
    <>
      <nav className={styles.periods} aria-label="Période">
        {periods.map((item) => (
          <AdminLink key={item.period} href={item.href} scroll={false} replace aria-current={item.period === period ? "true" : undefined}>
            {item.name}
          </AdminLink>
        ))}
      </nav>
      <p className={styles.figure}><strong>{total}</strong> {total > 1 ? "visites" : "visite"}</p>
      <p className={styles.note}>
        {previous === null
          ? `Comptées depuis le ${dayText(since)}.`
          : `${compare(total, previous)} ${period === "30j" ? "les 30 jours d’avant" : "les 12 mois d’avant"} (${previous}).`}
      </p>
      {total ? (
        <>
          <Columns key={period} columns={columns} one="visite" many="visites" unknown="Pas encore compté" />
          <div className={styles.shares}>
            <Shares title="Ce qui a été ouvert" items={visits.opened} of={total} />
            <Shares title="Pays" items={visits.countries} of={total} />
            <Shares title="Langue du site" items={visits.languages} of={total} />
          </div>
        </>
      ) : (
        <p className={admin.empty}>Aucune visite sur cette période. C’est le bon moment pour envoyer ton site à des clubs.</p>
      )}
    </>
  );
}

const compare = (now: number, before: number) =>
  now === before ? "Autant que" : now > before ? `${now - before} de plus que` : `${before - now} de moins que`;

function Shares({ title, items, of }: { title: string; items: Share[]; of: number }) {
  return (
    <div>
      <h3 className={styles.subtitle}>{title}</h3>
      <ul className={styles.share}>
        {items.map((item) => (
          <li key={item.name}>
            <span>{item.name}</span><span className={styles.shareValue}>{item.value}</span>
            <span className={styles.track} aria-hidden="true"><span style={{ width: `${Math.min(100, (item.value / of) * 100)}%` }} /></span>
          </li>
        ))}
      </ul>
    </div>
  );
}
