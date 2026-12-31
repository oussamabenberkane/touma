"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import styles from "./admin.module.css";
import { Icon } from "./icon";
import { parts } from "./parts";
import { SignOut } from "./sign-out";
import { AdminLink } from "./unsaved";

export function TopBar() {
  const home = usePathname() === "/admin";
  return (
    <header className={styles.top}>
      <AdminLink href="/admin" className={styles.topLink}>
        {home ? "Mon espace" : <><Icon name="back" />Accueil</>}
      </AdminLink>
      <a href="/fr" target="_blank" className={styles.topLink}>
        Voir le site<Icon name="open" />
      </a>
    </header>
  );
}

export function SideBar({ badge }: { badge: ReactNode }) {
  const pathname = usePathname();
  const current = (href: string) => (pathname === href ? "page" : undefined);
  return (
    <aside className={styles.side}>
      <AdminLink href="/admin" className={styles.brand}>Mon espace</AdminLink>
      <nav aria-label="Rubriques">
        <ul className={styles.links}>
          <li><AdminLink href="/admin" aria-current={current("/admin")}>Accueil</AdminLink></li>
          {parts.map((part) => (
            <li key={part.href}>
              <AdminLink href={part.href} aria-current={current(part.href)}>
                {part.name}
                {part.href === "/admin/messages" ? badge : null}
              </AdminLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className={styles.sideEnd}>
        <a href="/fr" target="_blank" className={styles.topLink}>Voir le site<Icon name="open" /></a>
        <SignOut />
      </div>
    </aside>
  );
}
