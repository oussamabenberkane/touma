import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import styles from "@/components/admin/admin.module.css";
import { SignInForm } from "@/components/admin/door";
import { getAdmin, isAdminConfigured } from "@/lib/auth";

export const metadata: Metadata = { title: "Connexion" };

export default function SignInPage() {
  return (
    <main className={styles.door}>
      <h1>Mon espace</h1>
      {isAdminConfigured() ? (
        <>
          <SignInForm />
          <p className={styles.doorHelp}>Mot de passe oublié ? Demande un nouveau lien à la personne qui t’aide avec le site.</p>
          <Suspense><AlreadySignedIn /></Suspense>
        </>
      ) : (
        <p className={styles.notice}>Cet espace n’est pas encore relié. Il s’ouvrira quand l’installation du site sera terminée.</p>
      )}
    </main>
  );
}

async function AlreadySignedIn() {
  if (await getAdmin()) redirect("/admin");
  return null;
}
