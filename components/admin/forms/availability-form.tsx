"use client";

import styles from "../admin.module.css";
import { ChoiceField, PairField, TextField } from "../fields";
import { SectionForm, type SectionRecordProps } from "../section-form";

export function AvailabilityForm({ record }: SectionRecordProps<"availability">) {
  return (
    <SectionForm section="availability" record={record} view="#availability">
      {(availability, change) => {
        const set = (part: Partial<typeof availability>) => change({ ...availability, ...part });
        return (
          <div className={styles.group}>
            <ChoiceField
              name="openToAbroad"
              label="Propositions de clubs à l’étranger"
              value={availability.openToAbroad ? "yes" : "no"}
              options={[["yes", "Oui, je suis ouverte"], ["no", "Pas en ce moment"]]}
              onChange={(value) => set({ openToAbroad: value === "yes" })}
            />
            <ChoiceField
              name="availableNow"
              label="Quand es-tu disponible ?"
              hint="Ta disponibilité est aussi écrite dans plusieurs textes du site. Pense à les mettre à jour."
              value={availability.availableNow ? "now" : "later"}
              options={[["now", "Immédiatement"], ["later", "À partir d’une date"]]}
              onChange={(value) => set({ availableNow: value === "now" })}
            />
            {availability.availableNow ? null : (
              <TextField name="availableFrom" label="Disponible à partir du" type="date" value={availability.availableFrom} onChange={(value) => set({ availableFrom: value || null })} />
            )}
            <PairField name="contractStatus" label="Situation actuelle" hint="Par exemple « Au NCB, saison 2026–2027 »." value={availability.contractStatus} onChange={(contractStatus) => set({ contractStatus })} />
            <PairField name="regions" label="Pays ou régions qui t’intéressent" value={availability.regions} onChange={(regions) => set({ regions })} />
          </div>
        );
      }}
    </SectionForm>
  );
}
