"use client";

import styles from "../admin.module.css";
import { PairField } from "../fields";
import { ListField, newId } from "../list-field";
import { SectionForm, type SectionRecordProps } from "../section-form";

const blank = { fr: "", en: "" };

export function CopyForm({ record }: SectionRecordProps<"copy">) {
  return (
    <SectionForm section="copy" record={record} view="">
      {(copy, change) => {
        type Text = Exclude<keyof typeof copy, "playValues">;
        const text = (name: Text, label: string, hint?: string, long = true) => (
          <PairField name={name} label={label} hint={hint} long={long} value={copy[name]} onChange={(value) => change({ ...copy, [name]: value })} />
        );
        return (
          <>
            <div className={styles.group}>
              <h2 className={styles.groupTitle}>Haut de la page d’accueil</h2>
              {text("heroIntro", "Présentation", "La première chose que lit un club. Deux phrases suffisent.")}
            </div>
            <div className={styles.group}>
              <h2 className={styles.groupTitle}>Mon profil</h2>
              {text("profileIntro", "Introduction du profil")}
            </div>
            <div className={styles.group}>
              <h2 className={styles.groupTitle}>Mon jeu</h2>
              {text("playTitle", "Titre", undefined, false)}
              {text("playIntro", "Introduction")}
              <h3>Tes points forts</h3>
              <ListField
                items={copy.playValues}
                onChange={(playValues) => change({ ...copy, playValues })}
                create={() => ({ id: newId(), title: blank, text: blank })}
                titleOf={(value) => value.title.fr || "Nouveau point fort"}
                addLabel="Ajouter un point fort"
                noun="ce point fort"
                min={1}
                max={6}
              >
                {(value, update, index) => (
                  <>
                    <PairField name={`playValues.${index}.title`} label="Titre" value={value.title} onChange={(title) => update({ ...value, title })} />
                    <PairField name={`playValues.${index}.text`} label="Texte" long value={value.text} onChange={(next) => update({ ...value, text: next })} />
                  </>
                )}
              </ListField>
            </div>
            <div className={styles.group}>
              <h2 className={styles.groupTitle}>Disponibilité et contact</h2>
              {text("availabilityIntro", "Introduction de la disponibilité")}
              {text("contactIntro", "Invitation à t’écrire", "Juste au-dessus du formulaire.")}
            </div>
            <div className={styles.group}>
              <h2 className={styles.groupTitle}>CV et Google</h2>
              {text("cvSummary", "Résumé du CV", "Le CV tient sur une page : garde une longueur proche de celle-ci.")}
              {text("seoDescription", "Description pour Google et les partages", "Elle s’affiche sous le lien du site. Environ 160 caractères.")}
            </div>
          </>
        );
      }}
    </SectionForm>
  );
}
