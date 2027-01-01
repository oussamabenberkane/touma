import styles from "@/components/admin/admin.module.css";
import { Dashboard } from "@/components/admin/dashboard";
import board from "@/components/admin/dashboard.module.css";
import { Icon } from "@/components/admin/icon";
import { parts } from "@/components/admin/parts";
import { SignOut } from "@/components/admin/sign-out";
import { AdminLink } from "@/components/admin/unsaved";
import { toPeriod } from "@/lib/admin/dashboard";
import { getOverview } from "@/lib/admin/data";
import { partStates, scoutPoints } from "@/lib/admin/missing";

/** Waits for the session: nothing private can be shown in advance. */
export const instant = false;

export default async function AdminHome({ searchParams }: PageProps<"/admin">) {
  const { periode } = await searchParams;
  const { admin, sections, media, messages, visits } = await getOverview(toPeriod(periode));
  const states = partStates(sections, media);
  const someMissing = Object.values(states).some((state) => state.missing);
  return (
    <>
      <h1>Bonjour {admin.name}</h1>
      <p className={styles.intro}>Voici où en est ton site.</p>
      <a href="#modifier" className={board.jump}>Modifier le site<Icon name="down" /></a>
      <Dashboard messages={messages} points={scoutPoints(sections, media)} visits={visits} />
      <section id="modifier" className={board.edit} aria-labelledby="edit-title">
        <h2 id="edit-title" className={board.title}>Modifier le site</h2>
        <p className={styles.intro}>Choisis ce que tu veux changer. Dès que tu enregistres, c’est en ligne.</p>
        <ul className={styles.parts}>
          {parts.map(({ href, name }) =>
            // Messages have their own part above.
            href === "/admin/messages" ? null : (
              <li key={href}>
                <AdminLink href={href} className={styles.part} data-missing={states[href].missing}>
                  <span>
                    <span className={styles.partName}>{name}</span>
                    <span className={styles.partState}>{states[href].text}</span>
                  </span>
                  <Icon name="next" />
                </AdminLink>
              </li>
            ),
          )}
        </ul>
        {someMissing ? <p className={styles.legend}>Ligne en pointillés : il reste quelque chose à compléter.</p> : null}
      </section>
      <div className={styles.homeEnd}><SignOut /></div>
    </>
  );
}
