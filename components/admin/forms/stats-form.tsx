"use client";

import styles from "../admin.module.css";
import { TextField } from "../fields";
import { SectionForm, type SectionRecordProps } from "../section-form";

export function StatsForm({ record }: SectionRecordProps<"stats">) {
  return (
    <SectionForm section="stats" record={record} view="#profile">
      {(stats, change) => {
        const set = (part: Partial<typeof stats>) => change({ ...stats, ...part });
        return (
          <div className={styles.group}>
            <TextField name="season" label="Saison" hint="Par exemple 2026–2027." value={stats.season} onChange={(season) => set({ season })} />
            <div className={styles.row}>
              <TextField name="setsPlayed" label="Sets joués" numeric value={stats.setsPlayed} onChange={(setsPlayed) => set({ setsPlayed })} />
              <TextField name="blocksPerSet" label="Blocs par set" hint="Nombre de blocs gagnants divisé par les sets joués. Par exemple 0,65." numeric value={stats.blocksPerSet} onChange={(blocksPerSet) => set({ blocksPerSet })} />
              <TextField name="attackEfficiencyPct" label="Efficacité en attaque (%)" hint="Points moins fautes et attaques bloquées, divisé par toutes les attaques. Par exemple 32." numeric value={stats.attackEfficiencyPct} onChange={(attackEfficiencyPct) => set({ attackEfficiencyPct })} />
              <TextField name="acesPerSet" label="Aces par set" hint="Par exemple 0,20." numeric value={stats.acesPerSet} onChange={(acesPerSet) => set({ acesPerSet })} />
            </div>
          </div>
        );
      }}
    </SectionForm>
  );
}
