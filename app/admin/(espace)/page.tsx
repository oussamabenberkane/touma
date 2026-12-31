import styles from "@/components/admin/admin.module.css";
import { Icon } from "@/components/admin/icon";
import { parts } from "@/components/admin/parts";
import { SignOut } from "@/components/admin/sign-out";
import { AdminLink } from "@/components/admin/unsaved";
import { getOverview } from "@/lib/admin/data";
import { partStates } from "@/lib/admin/missing";

export default async function AdminHome() {
  const { admin, sections, media, unread } = await getOverview();
  const states = partStates(sections, media);
  const someMissing = Object.values(states).some((state) => state.missing);
  return (
    <>
      <h1>Bonjour {admin.name}</h1>
      <p className={styles.intro}>Choisis ce que tu veux changer. Dès que tu enregistres, c’est en ligne.</p>
      <ul className={styles.parts}>
        {parts.map(({ href, name }) => {
          const state = href === "/admin/messages"
            ? { missing: false, text: unread === 0 ? "Aucun nouveau message" : unread === 1 ? "1 nouveau message" : `${unread} nouveaux messages` }
            : states[href];
          const highlight = href === "/admin/messages" && unread > 0;
          return (
            <li key={href}>
              <AdminLink href={href} className={`${styles.part} ${highlight ? styles.unread : ""}`} data-missing={state.missing}>
                <span>
                  <span className={styles.partName}>{name}</span>
                  <span className={styles.partState}>{state.text}</span>
                </span>
                <Icon name="next" />
              </AdminLink>
            </li>
          );
        })}
      </ul>
      {someMissing ? <p className={styles.legend}>Ligne en pointillés : il reste quelque chose à compléter.</p> : null}
      <div className={styles.homeEnd}><SignOut /></div>
    </>
  );
}
