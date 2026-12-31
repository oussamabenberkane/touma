import styles from "@/components/admin/admin.module.css";

export default function Loading() {
  return <p className={styles.intro} role="status">Chargement…</p>;
}
