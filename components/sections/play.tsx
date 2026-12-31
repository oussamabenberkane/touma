import { SceneSlot } from "@/components/scenes/scene-slot";
import styles from "./sections.module.css";
import type { SectionProps } from "./types";

export function Play({ content }: SectionProps) {
  const { playTitle, playIntro, playValues } = content.copy;
  return (
    <section id="play" className={`${styles.section} ${styles.lilac}`} aria-labelledby="play-title">
      <div className={styles.inner}>
        <div className={styles.playHead}>
          <div>
            <h2 id="play-title" className={styles.title}>{playTitle}</h2>
            <p className={styles.lead}>{playIntro}</p>
          </div>
          <SceneSlot id="play" className={`${styles.fit} ${styles.playScene}`} />
        </div>
        <ul className={styles.values}>
          {playValues.map((value) => (
            <li key={value.id}>
              <h3 className={styles.subtitle}>{value.title}</h3>
              <p>{value.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
