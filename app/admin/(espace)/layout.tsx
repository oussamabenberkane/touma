import { Suspense } from "react";
import styles from "@/components/admin/admin.module.css";
import { SideBar, TopBar } from "@/components/admin/nav";
import { getUnreadCount } from "@/lib/admin/data";

/** Only the frame. Every page inside checks the session through `lib/admin/data.ts`. */
export default function SpaceLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className={styles.shell}>
      <TopBar />
      <SideBar badge={<Suspense><Unread /></Suspense>} />
      <main className={styles.main}>{children}</main>
    </div>
  );
}

async function Unread() {
  const count = await getUnreadCount();
  return count > 0 ? (
    <span className={styles.badge}>
      {count}<span className={styles.visuallyHidden}> {count > 1 ? "nouveaux" : "nouveau"}</span>
    </span>
  ) : null;
}
