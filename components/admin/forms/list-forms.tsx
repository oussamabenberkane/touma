"use client";

import { PairField, TextField } from "../fields";
import { ListField, newId } from "../list-field";
import { SectionForm, type SectionRecordProps } from "../section-form";

const blank = { fr: "", en: "" };

export function CareerForm({ record }: SectionRecordProps<"career">) {
  return (
    <SectionForm section="career" record={record} view="#career">
      {(career, change) => (
        <ListField
          items={career}
          onChange={change}
          create={() => ({ id: newId(), period: "", club: blank, level: null, note: null })}
          titleOf={(entry) => [entry.club.fr, entry.period].filter(Boolean).join(", ") || "Nouvelle étape"}
          addLabel="Ajouter une étape"
          empty="Aucune étape pour l’instant."
          noun="cette étape"
          max={40}
        >
          {(entry, update, index) => (
            <>
              <TextField name={`${index}.period`} label="Période" hint="Par exemple 2025–2026." value={entry.period} onChange={(period) => update({ ...entry, period })} />
              <PairField name={`${index}.club`} label="Club ou équipe" hint="Si le nom est le même en anglais, laisse la case Anglais vide." value={entry.club} onChange={(club) => update({ ...entry, club })} />
              <PairField name={`${index}.level`} label="Niveau ou résultat (facultatif)" value={entry.level} onChange={(level) => update({ ...entry, level })} />
              <PairField name={`${index}.note`} label="Précision (facultatif)" long value={entry.note} onChange={(note) => update({ ...entry, note })} />
            </>
          )}
        </ListField>
      )}
    </SectionForm>
  );
}

export function AwardsForm({ record }: SectionRecordProps<"awards">) {
  return (
    <SectionForm section="awards" record={record} view="#career">
      {(awards, change) => (
        <ListField
          items={awards}
          onChange={change}
          create={() => ({ id: newId(), text: blank })}
          titleOf={(award) => award.text.fr || "Nouvelle distinction"}
          addLabel="Ajouter une distinction"
          empty="Aucune distinction pour l’instant. Cette partie n’apparaît pas sur le site tant qu’elle est vide."
          noun="cette distinction"
          max={40}
        >
          {(award, update, index) => (
            <PairField name={`${index}.text`} label="Distinction" hint="Le titre, la compétition et l’année." value={award.text} onChange={(text) => update({ ...award, text })} />
          )}
        </ListField>
      )}
    </SectionForm>
  );
}

export function ReferencesForm({ record }: SectionRecordProps<"references">) {
  return (
    <SectionForm section="references" record={record} view="#references">
      {(references, change) => (
        <ListField
          items={references}
          onChange={change}
          create={() => ({ id: newId(), name: "", role: blank, club: null, quote: null })}
          titleOf={(reference) => reference.name || "Nouvel avis"}
          addLabel="Ajouter un avis"
          empty="Aucun avis pour l’instant."
          noun="cet avis"
          max={20}
        >
          {(reference, update, index) => (
            <>
              <TextField name={`${index}.name`} label="Nom de l’entraîneur" value={reference.name} onChange={(name) => update({ ...reference, name })} />
              <PairField name={`${index}.role`} label="Rôle" hint="Par exemple « Entraîneur principal » et « Head coach »." value={reference.role} onChange={(role) => update({ ...reference, role })} />
              <TextField name={`${index}.club`} label="Club (facultatif)" value={reference.club} onChange={(club) => update({ ...reference, club })} />
              <PairField name={`${index}.quote`} label="Ce que l’entraîneur dit de toi (facultatif)" hint="Recopie ses mots, sans guillemets, puis traduis-les." long value={reference.quote} onChange={(quote) => update({ ...reference, quote })} />
            </>
          )}
        </ListField>
      )}
    </SectionForm>
  );
}
