import type { Metadata } from "next";
import styles from "@/components/admin/admin.module.css";
import { WelcomeForm } from "@/components/admin/door";

export const metadata: Metadata = { title: "Bienvenue" };

export default function WelcomePage() {
  return (
    <main className={styles.door}>
      <h1>Bienvenue</h1>
      <WelcomeForm />
    </main>
  );
}
