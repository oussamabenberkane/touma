"use client";

import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import styles from "./photo-hero.module.css";

/** Her photo. A press shows the other one, and the next press comes back. */
export function PhotoHero({
  photo, other, alt, label,
}: {
  photo: StaticImageData | string;
  other: StaticImageData;
  alt: string;
  label: string;
}) {
  const [swapped, setSwapped] = useState(false);
  const sizes = "(min-width: 60rem) 30vw, (min-width: 48rem) 50vw, 90vw";

  return (
    <button type="button" className={styles.hero} aria-pressed={swapped} onClick={() => setSwapped(!swapped)}>
      <span className={styles.frame}>
        <Image src={photo} alt={alt} fill sizes={sizes} className={styles.photo} />
        <Image src={other} alt="" fill sizes={sizes} className={`${styles.photo} ${styles.other}`} />
      </span>
      <span className={styles.label}>{label}</span>
    </button>
  );
}
