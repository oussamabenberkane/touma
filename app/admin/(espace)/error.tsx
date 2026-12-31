"use client";

import styles from "@/components/admin/admin.module.css";
import ui from "@/components/ui/ui.module.css";

export default function SpaceError() {
  return (
    <>
      <h1>Cette page ne s’ouvre pas</h1>
      <p className={styles.intro}>Rien n’est perdu. Vérifie ta connexion internet, puis recharge la page.</p>
      <div className={styles.homeEnd}>
        <button type="button" className={`${ui.button} ${ui.primary}`} onClick={() => window.location.reload()}>Recharger la page</button>
      </div>
    </>
  );
}
