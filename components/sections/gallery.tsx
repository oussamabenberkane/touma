import Image from "next/image";
import { SceneSlot } from "@/components/scenes/scene-slot";
import styles from "./sections.module.css";
import type { SectionProps } from "./types";

const placeholderViews = [0, 1, 2];

export function Gallery({ content, t }: SectionProps) {
  const { gallery } = content.media;
  return (
    <section id="gallery" className={`${styles.section} ${styles.lilac}`} aria-labelledby="gallery-title">
      <div className={styles.inner}>
        <div className={styles.galleryBody}>
          <div className={styles.galleryHead}>
            <h2 id="gallery-title" className={styles.title}>{t.sections.gallery}</h2>
            {gallery.length > 0 ? null : <p className={styles.lead}>{t.gallery.pendingText}</p>}
          </div>
          {gallery.length > 0 ? (
            <ul className={styles.gallery}>
              {gallery.map((image, index) => (
                <li key={image.id}>
                  <SceneSlot
                    id="gallery"
                    variant={index}
                    media={<Image src={image.src} alt={image.alt} fill sizes="(min-width: 48rem) 66vw, 100vw" />}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className={styles.gallery} aria-hidden="true">
              {placeholderViews.map((variant) => (
                <SceneSlot key={variant} id="gallery" variant={variant} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
