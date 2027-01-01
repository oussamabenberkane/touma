"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./ui.module.css";

/** The sections, behind one button. Shown while the header is too narrow for its row of links. */
export function Menu({ links, label, button }: { links: (readonly [href: string, label: string])[]; label: string; button: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const closing = new AbortController();
    const { signal } = closing;
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    }, { signal });
    // A press or the keyboard going anywhere else closes it.
    const leave = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", leave, { signal });
    document.addEventListener("focusin", leave, { signal });
    return () => closing.abort();
  }, [open]);

  return (
    <div ref={root} className={styles.menu}>
      <button
        ref={toggle}
        type="button"
        className={styles.menuButton}
        aria-label={button}
        aria-expanded={open}
        aria-controls="menu-panel"
        onClick={() => setOpen(!open)}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
          <path d={open ? "M5 5l14 14M19 5L5 19" : "M3 6h18M3 12h18M3 18h18"} />
        </svg>
      </button>
      <nav id="menu-panel" aria-label={label} className={styles.menuPanel} hidden={!open}>
        <ul className={styles.menuLinks}>
          {links.map(([href, text]) => (
            <li key={href}>
              <Link href={href} onClick={() => setOpen(false)}>{text}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
