"use client";

import Link from "next/link";
import { useEffect, type ComponentProps } from "react";

let unsaved = false;

/** Asks before leaving while something typed is not saved. */
export function useUnsaved(active: boolean) {
  useEffect(() => {
    unsaved = active;
    if (!active) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => {
      unsaved = false;
      window.removeEventListener("beforeunload", warn);
    };
  }, [active]);
}

export function AdminLink(props: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      onNavigate={(event) => {
        if (unsaved && !window.confirm("Tes modifications ne sont pas enregistrées. Quitter quand même ?")) {
          event.preventDefault();
        }
      }}
    />
  );
}
