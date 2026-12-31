"use client";

import { uploadPresigned } from "@vercel/blob/client";
import Image from "next/image";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { addFile, addVideoLink, deleteMedia, reorder, saveAlt, setHero, setHidden } from "@/app/admin/actions/media";
import ui from "@/components/ui/ui.module.css";
import type { ActionResult } from "@/lib/admin/result";
import type { FieldErrors } from "@/lib/content/schemas";
import type { Pair, StoredMedia } from "@/lib/content/sections";
import { FileProblem, preparePhoto, prepareVideo, type PreparedFile } from "@/lib/media/prepare";
import styles from "./admin.module.css";
import { ConfirmButton } from "./confirm-button";
import { ErrorsContext, TextField } from "./fields";
import { Icon } from "./icon";
import { useUnsaved } from "./unsaved";

type Kind = StoredMedia["kind"];
const offline = { ok: false as const, message: "Ça n’a pas marché. Vérifie ta connexion internet et réessaie.", errors: undefined };
const altLabel = { photo: "Décris la photo", video: "Titre de la vidéo" };
const altHint = {
  photo: "Une phrase courte, pour les personnes qui ne voient pas l’image et pour Google. Par exemple « Touma au bloc pendant un match ».",
  video: "Il s’affiche sous la vidéo. Par exemple « Mes meilleures actions, saison 2026–2027 ».",
};

export function MediaManager({ media, canUpload }: { media: StoredMedia[]; canUpload: boolean }) {
  const hero = media.find((item) => item.hero);
  const photos = media.filter((item) => item.kind === "photo" && !item.hero);
  const videos = media.filter((item) => item.kind === "video");
  return (
    <div className={styles.form}>
      {canUpload ? null : (
        <p className={styles.notice}>
          L’espace de stockage n’est pas encore relié : tu ne peux pas envoyer de photo ni de fichier vidéo pour l’instant. Les liens YouTube et Vimeo marchent.
        </p>
      )}
      <section className={styles.mediaPart}>
        <h2 className={styles.groupTitle}>Photo du profil</h2>
        {hero ? (
          <List items={[hero]} />
        ) : (
          <p className={styles.empty}>
            La partie « Mon profil » montre la photo choisie à la création du site. Pour la remplacer, ajoute une photo plus bas, puis choisis « Mettre dans le profil ».
          </p>
        )}
      </section>
      <section className={styles.mediaPart}>
        <h2 className={styles.groupTitle}>Photos</h2>
        {canUpload ? <AddFile kind="photo" /> : null}
        {photos.length ? <List items={photos} /> : <p className={`${styles.empty} ${styles.add}`}>Aucune photo dans la galerie. Le site montre des vues du terrain en attendant.</p>}
      </section>
      <section className={styles.mediaPart}>
        <h2 className={styles.groupTitle}>Vidéos</h2>
        <p className={styles.intro}>Le site montre une seule vidéo : la première de la liste qui n’est pas masquée.</p>
        <AddLink />
        {canUpload ? <AddFile kind="video" /> : null}
        {videos.length ? <List items={videos} /> : <p className={`${styles.empty} ${styles.add}`}>Aucune vidéo pour l’instant.</p>}
      </section>
    </div>
  );
}

function AddFile({ kind }: { kind: Kind }) {
  const [file, setFile] = useState<(PreparedFile & { preview: string }) | null>(null);
  const [alt, setAlt] = useState<Pair>({ fr: "", en: "" });
  const [state, setState] = useState<"idle" | "reading" | "sending" | "checking" | "done">("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const photo = kind === "photo";
  useUnsaved(file !== null);

  const preview = file?.preview;
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  async function choose(chosen: File) {
    setError("");
    setErrors({});
    setState("reading");
    try {
      const prepared = await (photo ? preparePhoto(chosen) : prepareVideo(chosen));
      setFile({ ...prepared, preview: URL.createObjectURL(prepared.body) });
    } catch (problem) {
      setError(problem instanceof FileProblem ? problem.message : "Ce fichier n’a pas pu être lu. Essaie avec un autre.");
    }
    setState("idle");
  }

  function reset() {
    setFile(null);
    setAlt({ fr: "", en: "" });
    setProgress(0);
    setError("");
    setErrors({});
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!file) return;
    const missing: FieldErrors = {};
    if (!alt.fr.trim()) missing.fr = "Ajoute le texte en français.";
    if (!alt.en.trim()) missing.en = "Ajoute le texte en anglais.";
    setErrors(missing);
    setError("");
    if (missing.fr || missing.en) return;
    setState("sending");
    let result: ActionResult;
    try {
      const { url } = await uploadPresigned(file.pathname, file.body, {
        access: "public",
        handleUploadUrl: "/api/admin/upload",
        contentType: file.body.type,
        // In pieces, so a phone that loses the network does not start over.
        multipart: file.body.size > 20 * 1024 * 1024,
        onUploadProgress: ({ percentage }) => setProgress(percentage),
      });
      setState("checking");
      result = await addFile(url, alt);
    } catch {
      result = { ok: false, message: "L’envoi n’a pas marché. Vérifie ta connexion internet et réessaie." };
    }
    if (result.ok) {
      reset();
      setState("done");
      return;
    }
    // A name is used once: a new try needs a new one.
    setFile({ ...file, pathname: file.pathname.replace(/[^/]+(?=\.)/, crypto.randomUUID()) });
    setError(result.message);
    setErrors(result.errors ?? {});
    setState("idle");
  }

  const busy = state === "sending" || state === "checking";
  return (
    <div className={styles.add}>
      {file ? null : (
        <label className={`${ui.button} ${ui.primary} ${styles.fileButton}`}>
          {state === "reading" ? "Lecture du fichier…" : photo ? "Ajouter une photo" : "Ajouter un fichier vidéo"}
          <input
            type="file"
            accept={photo ? "image/*" : "video/mp4,video/quicktime,.mp4,.mov"}
            disabled={state === "reading"}
            onChange={(event) => {
              const chosen = event.target.files?.[0];
              event.target.value = "";
              if (chosen) void choose(chosen);
            }}
          />
        </label>
      )}
      <div role="status">
        {state === "done" ? <p className={styles.saved}>{photo ? "Photo ajoutée" : "Vidéo ajoutée"}, c’est en ligne.</p> : null}
      </div>
      {error ? <p role="alert" className={styles.error}>{error}</p> : null}
      {file ? (
        <ErrorsContext value={errors}>
          <form className={styles.panel} onSubmit={send} noValidate>
            <div className={styles.frame}>
              {/* eslint-disable-next-line @next/next/no-img-element -- a local file, not yet on the site */}
              {photo ? <img src={file.preview} alt="" /> : <video src={file.preview} controls playsInline />}
            </div>
            {file.warning ? <p className={styles.hint}>{file.warning}</p> : null}
            {photo ? <p className={styles.hint}>Le lieu et la date enregistrés par ton téléphone ont été retirés de la photo.</p> : null}
            <Alt kind={kind} value={alt} onChange={setAlt} />
            {busy ? (
              <div role="status">
                <p className={styles.hint}>{state === "checking" ? "Vérification du fichier…" : `Envoi : ${Math.round(progress)} %. Garde cette page ouverte.`}</p>
                <progress className={styles.progress} max={100} value={state === "checking" ? undefined : progress} aria-label="Envoi" />
              </div>
            ) : null}
            <div className={styles.panelActions}>
              <button type="submit" className={`${ui.button} ${ui.primary} ${styles.busy}`} disabled={busy}>Ajouter au site</button>
              <button type="button" className={`${ui.button} ${ui.quiet} ${styles.busy}`} disabled={busy} onClick={reset}>Annuler</button>
            </div>
          </form>
        </ErrorsContext>
      ) : null}
    </div>
  );
}

/** Field names stay "fr" and "en", as the checks on the server call them. */
function Alt({ kind, value, onChange, prefix = "" }: { kind: Kind; value: Pair; onChange: (value: Pair) => void; prefix?: string }) {
  return (
    <fieldset className={styles.pair}>
      <legend>{altLabel[kind]}</legend>
      <p className={styles.hint}>{altHint[kind]}</p>
      <div className={styles.pairFields}>
        <TextField name={`${prefix}fr`} label="Français" lang="fr" value={value.fr} onChange={(fr) => onChange({ ...value, fr })} />
        <TextField name={`${prefix}en`} label="Anglais" lang="en" value={value.en} onChange={(en) => onChange({ ...value, en })} />
      </div>
    </fieldset>
  );
}

function AddLink() {
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState("");
  const [alt, setAlt] = useState<Pair>({ fr: "", en: "" });
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  if (!open) {
    return (
      <div className={styles.add}>
        <button type="button" className={`${ui.button} ${ui.primary}`} onClick={() => setOpen(true)}>Ajouter un lien YouTube ou Vimeo</button>
        <div role="status">{result?.ok ? <p className={styles.saved}>Vidéo ajoutée, c’est en ligne.</p> : null}</div>
      </div>
    );
  }
  return (
    <ErrorsContext value={result?.ok === false ? (result.errors ?? {}) : {}}>
      <form
        className={styles.panel}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          start(async () => {
            const next = await addVideoLink(link, alt).catch(() => offline);
            setResult(next);
            if (!next.ok) return;
            setLink("");
            setAlt({ fr: "", en: "" });
            setOpen(false);
          });
        }}
      >
        <TextField name="link" label="Lien de la vidéo" type="url" hint="Dans YouTube, touche « Partager », puis « Copier le lien », et colle-le ici." value={link} onChange={setLink} />
        <Alt kind="video" value={alt} onChange={setAlt} />
        {result?.ok === false ? (
          <p role="alert" className={styles.error}>{result.message}</p>
        ) : null}
        <div className={styles.panelActions}>
          <button type="submit" className={`${ui.button} ${ui.primary} ${styles.busy}`} disabled={pending}>{pending ? "Un instant…" : "Ajouter au site"}</button>
          <button type="button" className={`${ui.button} ${ui.quiet}`} onClick={() => { setOpen(false); setResult(null); }}>Annuler</button>
        </div>
      </form>
    </ErrorsContext>
  );
}

function List({ items }: { items: StoredMedia[] }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const run = (action: () => Promise<ActionResult>) =>
    start(async () => {
      const result = await action().catch(() => offline);
      setError(result.ok ? "" : result.message);
    });
  const move = (from: number, to: number) => {
    const ids = items.map((item) => item.id);
    ids.splice(to, 0, ...ids.splice(from, 1));
    run(() => reorder(ids));
  };
  return (
    <>
      {error ? <p role="alert" className={styles.error}>{error}</p> : null}
      <ul className={styles.mediaList} aria-busy={pending}>
        {items.map((item, index) => (
          <li key={item.id} className={styles.media}>
            <Preview item={item} />
            <AltEditor item={item} />
            <div className={styles.tools}>
              {items.length > 1 ? (
                <>
                  <button type="button" className={styles.tool} disabled={pending || index === 0} onClick={() => move(index, index - 1)} aria-label={`Placer avant : ${item.alt.fr}`}><Icon name="up" /></button>
                  <button type="button" className={styles.tool} disabled={pending || index === items.length - 1} onClick={() => move(index, index + 1)} aria-label={`Placer après : ${item.alt.fr}`}><Icon name="down" /></button>
                </>
              ) : null}
              {item.kind === "photo" ? (
                <button type="button" className={styles.tool} disabled={pending} onClick={() => run(() => setHero(item.hero ? null : item.id))}>
                  {item.hero ? "Remettre dans la galerie" : "Mettre dans le profil"}
                </button>
              ) : null}
              <button type="button" className={styles.tool} disabled={pending} onClick={() => run(() => setHidden(item.id, !item.hidden))}>
                {item.hidden ? "Afficher" : "Masquer"}
              </button>
              <ConfirmButton
                title={item.kind === "photo" ? "Supprimer cette photo ?" : "Supprimer cette vidéo ?"}
                text="Elle sera effacée du site pour toujours. Pour la retirer un moment seulement, choisis plutôt « Masquer »."
                confirm="Supprimer"
                disabled={pending}
                onConfirm={() => run(() => deleteMedia(item.id))}
              >
                Supprimer
              </ConfirmButton>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

function Preview({ item }: { item: StoredMedia }) {
  return (
    <div className={styles.frame} data-hidden={item.hidden}>
      {item.hidden ? <span className={styles.tag}>Masquée</span> : null}
      {item.kind === "photo" ? (
        <Image src={item.url} alt={item.alt.fr} fill sizes="(min-width: 40rem) 24rem, 100vw" />
      ) : item.source === "embed" ? (
        <iframe src={item.url} title={item.alt.fr} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
      ) : (
        <video src={item.url} controls playsInline preload="metadata" aria-label={item.alt.fr} />
      )}
    </div>
  );
}

function AltEditor({ item }: { item: StoredMedia }) {
  const [open, setOpen] = useState(false);
  const [alt, setAlt] = useState(item.alt);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  if (!open) {
    return (
      <div>
        <p>{item.alt.fr}</p>
        <p className={styles.hint} lang="en">{item.alt.en}</p>
        <button type="button" className={styles.textButton} onClick={() => { setAlt(item.alt); setResult(null); setOpen(true); }}>
          {item.kind === "photo" ? "Modifier la description" : "Modifier le titre"}
        </button>
      </div>
    );
  }
  const prefix = `${item.id}.`;
  const errors = result?.ok === false && result.errors
    ? Object.fromEntries(Object.entries(result.errors).map(([key, text]) => [prefix + key, text]))
    : {};
  return (
    <ErrorsContext value={errors}>
      <form
        className={styles.group}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          start(async () => {
            const next = await saveAlt(item.id, alt).catch(() => offline);
            setResult(next);
            if (next.ok) setOpen(false);
          });
        }}
      >
        <Alt kind={item.kind} value={alt} onChange={setAlt} prefix={prefix} />
        {result?.ok === false ? <p role="alert" className={styles.error}>{result.message}</p> : null}
        <div className={styles.panelActions}>
          <button type="submit" className={`${styles.tool} ${styles.busy}`} disabled={pending}>Enregistrer</button>
          <button type="button" className={styles.tool} onClick={() => setOpen(false)}>Annuler</button>
        </div>
      </form>
    </ErrorsContext>
  );
}
