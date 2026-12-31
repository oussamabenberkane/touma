import Image from "next/image";
import styles from "./fallbacks.module.css";
import picture from "./game.webp";

/** A frame of the game itself: Touma greets the visitor before the first ball. */
export function GameFallback() {
  return <Image src={picture} alt="" fill sizes="(max-width: 60rem) 100vw, 52vw" className={styles.photo} />;
}
