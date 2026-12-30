"use client";

import ui from "@/components/ui/ui.module.css";

export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" className={`${ui.button} ${ui.primary}`} onClick={() => window.print()}>
      {label}
    </button>
  );
}
