import Image from "next/image";
import styles from "./fallbacks.module.css";
import picture from "./game.webp";

/** A frame of the game itself: number 5 and a teammate close the block. */
export function GameFallback() {
  return <Image src={picture} alt="" fill sizes="(max-width: 60rem) 100vw, 52vw" className={styles.photo} />;
}
