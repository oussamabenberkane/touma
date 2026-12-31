"use client";

import styles from "../admin.module.css";
import { ChoiceField, PairField, TextField, fieldId } from "../fields";
import { ListField } from "../list-field";
import { SectionForm, type SectionRecordProps } from "../section-form";

const cm = "En centimètres, par exemple 183.";

export function PlayerForm({ record, countries }: SectionRecordProps<"player"> & {
  /** Named on the server, so every browser shows the same list. */
  countries: (readonly [string, string])[];
}) {
  return (
    <SectionForm section="player" record={record} view="#profile">
      {(player, change) => {
        const set = (part: Partial<typeof player>) => change({ ...player, ...part });
        return (
          <>
            <div className={styles.group}>
              <h2 className={styles.groupTitle}>Toi</h2>
              <TextField name="name" label="Nom affiché" value={player.name} onChange={(name) => set({ name })} />
              <div className={styles.row}>
                <TextField name="jerseyNumber" label="Numéro de maillot" numeric value={player.jerseyNumber} onChange={(jerseyNumber) => set({ jerseyNumber })} />
                <TextField name="birthYear" label="Année de naissance" numeric value={player.birthYear} onChange={(birthYear) => set({ birthYear })} />
              </div>
              <ChoiceField
                name="dominantHand"
                label="Main dominante"
                value={player.dominantHand ?? "unknown"}
                options={[["right", "Droite"], ["left", "Gauche"], ["both", "Les deux"], ["unknown", "À préciser"]]}
                onChange={(hand) => set({ dominantHand: hand === "unknown" ? null : hand })}
              />
            </div>
            <div className={styles.group}>
              <h2 className={styles.groupTitle}>Taille et allonge</h2>
              <p className={styles.hint}>{cm} Laisse vide ce que tu ne connais pas encore : le site affichera « à venir ».</p>
              <div className={styles.row}>
                <TextField name="heightCm" label="Taille" hint="Ta taille est aussi écrite dans plusieurs textes du site." numeric value={player.heightCm} onChange={(heightCm) => set({ heightCm })} />
                <TextField name="standingReachCm" label="Allonge bras levé" hint="Debout, sans sauter, du sol au bout des doigts." numeric value={player.standingReachCm} onChange={(standingReachCm) => set({ standingReachCm })} />
                <TextField name="attackReachCm" label="Allonge en attaque" hint="Avec élan, une main." numeric value={player.attackReachCm} onChange={(attackReachCm) => set({ attackReachCm })} />
                <TextField name="blockReachCm" label="Allonge au bloc" hint="Sans élan, deux mains." numeric value={player.blockReachCm} onChange={(blockReachCm) => set({ blockReachCm })} />
              </div>
            </div>
            <div className={styles.group}>
              <h2 className={styles.groupTitle}>Nationalité et langues</h2>
              <PairField name="nationality" label="Nationalité" value={player.nationality} onChange={(nationality) => set({ nationality })} />
              <div className={styles.field}>
                <label htmlFor={fieldId("nationalityCode")} className={styles.label}>Pays</label>
                <p className={styles.hint}>Il aide Google à comprendre ta nationalité. Il ne s’affiche pas sur le site.</p>
                <select
                  id={fieldId("nationalityCode")}
                  className={styles.input}
                  value={player.nationalityCode ?? ""}
                  onChange={(event) => set({ nationalityCode: event.target.value || null })}
                >
                  <option value="">Non précisé</option>
                  {countries.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                </select>
              </div>
            </div>
            <div className={styles.group}>
              <h2 className={styles.groupTitle}>Langues parlées</h2>
              <ListField
                items={player.languages}
                onChange={(languages) => set({ languages })}
                create={() => ({ fr: "", en: "" })}
                titleOf={(language) => language.fr || "Nouvelle langue"}
                addLabel="Ajouter une langue"
                empty="Aucune langue pour l’instant."
                noun="cette langue"
                max={12}
              >
                {(language, update, index) => (
                  <PairField name={`languages.${index}`} label="Nom de la langue" hint="Par exemple « Italien » et « Italian »." value={language} onChange={update} />
                )}
              </ListField>
            </div>
          </>
        );
      }}
    </SectionForm>
  );
}
