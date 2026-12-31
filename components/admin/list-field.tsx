"use client";

import type { ReactNode } from "react";
import ui from "@/components/ui/ui.module.css";
import styles from "./admin.module.css";
import { ConfirmButton } from "./confirm-button";
import { Icon } from "./icon";

/** A list she can add to, reorder and shorten. `name` is "" at the top level. */
export function ListField<Item extends object>({
  items, onChange, create, titleOf, addLabel, empty, noun, min = 0, max, children,
}: {
  items: Item[];
  onChange: (items: Item[]) => void;
  create: () => Item;
  titleOf: (item: Item, index: number) => string;
  addLabel: string;
  empty?: string;
  /** With its article, for example "cette étape". */
  noun: string;
  min?: number;
  max: number;
  children: (item: Item, change: (next: Item) => void, index: number) => ReactNode;
}) {
  const move = (from: number, to: number) => {
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  };
  return (
    <div>
      {items.length === 0 && empty ? <p className={styles.empty}>{empty}</p> : null}
      <ul className={styles.items}>
        {items.map((item, index) => {
          const title = titleOf(item, index);
          return (
            <li key={"id" in item ? String(item.id) : index} className={styles.item}>
              <div className={styles.itemHead}>
                <p className={styles.itemTitle}>{title}</p>
                <div className={styles.tools}>
                  <button type="button" className={styles.tool} disabled={index === 0} onClick={() => move(index, index - 1)} aria-label={`Monter : ${title}`}>
                    <Icon name="up" />
                  </button>
                  <button type="button" className={styles.tool} disabled={index === items.length - 1} onClick={() => move(index, index + 1)} aria-label={`Descendre : ${title}`}>
                    <Icon name="down" />
                  </button>
                  {items.length > min ? (
                    <ConfirmButton
                      title={`Supprimer ${noun} ?`}
                      text={`« ${title} » disparaîtra du site quand tu enregistreras.`}
                      confirm="Supprimer"
                      onConfirm={() => onChange(items.filter((_, i) => i !== index))}
                    >
                      Supprimer
                    </ConfirmButton>
                  ) : null}
                </div>
              </div>
              {children(item, (next) => onChange(items.map((old, i) => (i === index ? next : old))), index)}
            </li>
          );
        })}
      </ul>
      {items.length < max ? (
        <button type="button" className={`${ui.button} ${ui.quiet} ${styles.add}`} onClick={() => onChange([...items, create()])}>
          {addLabel}
        </button>
      ) : null}
    </div>
  );
}

export const newId = () => `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
