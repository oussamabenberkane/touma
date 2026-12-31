import type { Metadata } from "next";
import styles from "@/components/admin/admin.module.css";
import { PlayerForm } from "@/components/admin/forms/player-form";
import { countries } from "@/components/admin/forms/countries";
import { getSection } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Profil" };

export default async function Page() {
  const record = await getSection("player");
  return (
    <>
      <h1>Profil</h1>
      <p className={styles.intro}>Ces informations s’affichent sur le site et sur ton CV.</p>
      <PlayerForm record={record} countries={countries} />
    </>
  );
}
