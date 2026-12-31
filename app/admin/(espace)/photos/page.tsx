import type { Metadata } from "next";
import styles from "@/components/admin/admin.module.css";
import { MediaManager } from "@/components/admin/media";
import { getMedia } from "@/lib/admin/data";
import { isStorageConfigured } from "@/lib/media/config";

export const metadata: Metadata = { title: "Photos et vidéos" };

/** Waits for the session: nothing private can be shown in advance. */
export const instant = false;

export default async function Page() {
  const media = await getMedia();
  return (
    <>
      <h1>Photos et vidéos</h1>
      <p className={styles.intro}>Vérifie que les personnes reconnaissables et le photographe sont d’accord.</p>
      <MediaManager media={media} canUpload={isStorageConfigured()} />
    </>
  );
}
