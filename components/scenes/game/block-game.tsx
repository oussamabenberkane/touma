"use client";

import Link from "next/link";
import { useRef, useSyncExternalStore, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import ui from "@/components/ui/ui.module.css";
import type { Dictionary } from "@/lib/i18n/dictionaries/fr";
import { canRender, hasFailed, no, subscribe } from "../store";
import styles from "./block-game.module.css";
import {
  TOTAL, getGame, jump, moveTo, startGame, step, stopGame, subscribeGame, type Game, type Lane,
} from "./game-store";

const idle: Game = { phase: "idle", played: 0, score: 0, last: null };
const serverGame = () => idle;

const laneAt = (event: PointerEvent<HTMLElement>): Lane => {
  const { left, width } = event.currentTarget.getBoundingClientRect();
  return (Math.max(0, Math.min(2, Math.floor(((event.clientX - left) / width) * 3))) - 1) as Lane;
};

/** `children` is the scene slot. The words, score and buttons stay in the page. */
export function BlockGame({ t, children }: { t: Dictionary["game"]; children: ReactNode }) {
  const game = useSyncExternalStore(subscribeGame, getGame, serverGame);
  const failed = useSyncExternalStore(subscribe, hasFailed, no);
  const stage = useRef<HTMLDivElement>(null);
  const playing = game.phase === "playing";
  const score = t.score.replace("{score}", String(game.score)).replace("{total}", String(TOTAL));

  const start = () => {
    if (!canRender()) return;
    startGame();
    stage.current?.focus({ preventScroll: true });
    stage.current?.scrollIntoView({ block: "nearest" });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (!playing) return;
    if (event.key === "ArrowLeft") step(-1);
    else if (event.key === "ArrowRight") step(1);
    else if (event.key === " " || event.key === "ArrowUp") {
      if (!event.repeat) jump();
    } else if (event.key === "Escape") stopGame();
    else return;
    event.preventDefault();
  };

  return (
    <div className={styles.layout}>
      <div>
        <h2 id="game-title" className={styles.title}>{t.title}</h2>
        <p className={styles.intro}>{t.intro}</p>
        <ul className={styles.how}>
          <li>{t.mouse}</li>
          <li>{t.touch}</li>
          <li>{t.keyboard}</li>
        </ul>
        <div className={styles.actions}>
          {failed ? (
            <p>{t.unavailable}</p>
          ) : playing ? (
            <button type="button" className={`${ui.button} ${ui.quiet}`} onClick={stopGame}>{t.stop}</button>
          ) : (
            <button type="button" className={`${ui.button} ${game.phase === "done" ? ui.quiet : ui.primary}`} onClick={start}>
              {game.phase === "done" ? t.again : t.start}
            </button>
          )}
          {game.phase === "done" ? (
            <Link href="#contact" className={`${ui.button} ${ui.primary}`}>{t.contact}</Link>
          ) : null}
        </div>
      </div>
      <div>
        <div
          ref={stage}
          role="group"
          aria-label={t.label}
          tabIndex={playing ? 0 : -1}
          data-playing={playing}
          className={styles.stage}
          onKeyDown={onKeyDown}
          onPointerMove={(event) => {
            if (playing && event.pointerType === "mouse") moveTo(laneAt(event));
          }}
          onPointerDown={(event) => {
            if (!playing || event.button !== 0) return;
            moveTo(laneAt(event));
            jump();
          }}
        >
          {children}
        </div>
        <p className={styles.score} aria-live="polite">
          {game.phase === "idle"
            ? t.ready
            : `${game.last && playing ? `${t.outcomes[game.last]} ` : ""}${score}`}
        </p>
      </div>
    </div>
  );
}
