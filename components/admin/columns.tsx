"use client";

import { useState, type PointerEvent } from "react";
import type { Column } from "@/lib/admin/dashboard";
import styles from "./dashboard.module.css";

/** One color, one series. The line above reads the bar under the finger; the table holds every number. */
export function Columns({ columns, one, many, unknown, everyLabel = false }: {
  columns: Column[];
  /** The counted thing, for example "visite" and "visites". */
  one: string;
  many: string;
  /** Said of the time before counting began. */
  unknown?: string;
  everyLabel?: boolean;
}) {
  const [active, setActive] = useState<number | null>(null);
  const say = ({ value }: Column) => (value === null ? (unknown ?? "") : `${value} ${value > 1 ? many : one}`);
  const half = axisStep(Math.max(...columns.map((column) => column.value ?? 0)));
  const last = columns.length - 1;
  const labelled = (index: number) => everyLabel || index === 0 || index === last || index === Math.round(last / 2);
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientX - box.left) / box.width) * columns.length);
    setActive(Math.min(last, Math.max(0, index)));
  };
  const shown = active === null ? null : columns[active];

  return (
    <div className={styles.chart}>
      <p className={styles.readout} aria-hidden="true">
        {shown ? <><strong>{say(shown)}</strong> {shown.label}</> : "Touche une barre pour lire son chiffre."}
      </p>
      <div className={styles.plot} aria-hidden="true">
        <div className={styles.axis}><span>{half * 2}</span><span>{half}</span><span>0</span></div>
        <div className={styles.bars} onPointerMove={follow} onPointerDown={follow} onPointerLeave={(event) => event.pointerType === "mouse" && setActive(null)}>
          {columns.map((column, index) => (
            <span key={column.label} className={styles.slot} data-active={index === active}>
              {column.value ? <span className={styles.bar} style={{ height: `${(column.value / (half * 2)) * 100}%` }} /> : null}
            </span>
          ))}
        </div>
        <div className={styles.ticks}>
          {columns.map((column, index) => (labelled(index) ? (
            <span key={column.label} data-edge={everyLabel ? undefined : index === 0 ? "start" : index === last ? "end" : undefined} style={{ gridColumn: index + 1 }}>{column.short}</span>
          ) : null))}
        </div>
      </div>
      <details className={styles.details}>
        <summary>Voir tous les chiffres</summary>
        <table className={styles.table}>
          <thead><tr><th scope="col">Période</th><th scope="col">{many}</th></tr></thead>
          <tbody>
            {columns.toReversed().map((column) => (
              <tr key={column.label}><th scope="row">{column.label}</th><td>{column.value ?? unknown}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

/** A round step so that two of them reach the highest bar: 1, 2, 5, 10, 20, 50… */
function axisStep(max: number): number {
  for (let power = 1; ; power *= 10) {
    for (const base of [1, 2, 5]) if (base * power * 2 >= max) return base * power;
  }
}
