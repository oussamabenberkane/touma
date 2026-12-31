"use client";

import Image, { type StaticImageData } from "next/image";
import { useRef, useState } from "react";
import still from "@/assets/photos/touma-avatar.webp";
import { SceneMount } from "@/components/scenes/scene-mount";
import { canRender, wakeSlot } from "@/components/scenes/store";
import styles from "./photo-hero.module.css";

export interface PhotoHeroLabels {
  show: string;
  back: string;
  soon: string;
}

/**
 * Her photo. The same control turns it into the 3D avatar and back. Without WebGL, or with reduced
 * motion, it swaps to a still picture instead. No 3D is asked for before the first press.
 */
export function PhotoHero({
  photo, alt, labels,
}: {
  photo: StaticImageData | string;
  alt: string;
  labels: PhotoHeroLabels;
}) {
  const [avatar, setAvatar] = useState(false);
  const [moving, setMoving] = useState(false);
  const stage = useRef<HTMLSpanElement>(null);

  const toggle = () => {
    if (!moving && !window.matchMedia("(prefers-reduced-motion: reduce)").matches && canRender()) setMoving(true);
    setAvatar(!avatar);
    if (stage.current) wakeSlot(stage.current, 400);
  };

  return (
    <button type="button" className={styles.hero} data-avatar={avatar} data-moving={moving} onClick={toggle}>
      <span className={styles.frame}>
        <Image
          src={photo}
          alt={avatar ? "" : alt}
          fill
          sizes="(min-width: 60rem) 30vw, (min-width: 48rem) 50vw, 90vw"
          className={styles.photo}
        />
        {avatar && !moving ? <Image src={still} alt="" fill sizes="(min-width: 60rem) 30vw, 90vw" className={styles.still} /> : null}
        <span ref={stage} className={styles.stage} data-scene="portrait" data-to={avatar ? "avatar" : "photo"}>
          {moving ? <SceneMount id="portrait" variant={0} /> : null}
        </span>
        {/* Until the user approves the face. Not to be published. */}
        {avatar ? <span className={styles.soon}>{labels.soon}</span> : null}
      </span>
      <span className={styles.label}>{avatar ? labels.back : labels.show}</span>
    </button>
  );
}
