"use client";

import Link from "next/link";
import { useRef, useSyncExternalStore, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import ui from "@/components/ui/ui.module.css";
import type { Dictionary } from "@/lib/i18n/dictionaries/fr";
import { canRender, hasFailed, no, subscribe, wakeUp } from "../store";
import styles from "./block-game.module.css";
import {
  TOTAL, getGame, idleGame, isGameBroken, jump, moveTo, startGame, step, stopGame, subscribeGame, type Game,
} from "./game-store";

const serverGame = () => idleGame;

/** The picture covers about this many metres of net. */
const NET_IN_VIEW = 6.8;
const follow = (event: PointerEvent<HTMLElement>) => {
  const { left, width } = event.currentTarget.getBoundingClientRect();
  moveTo(((event.clientX - left) / width - 0.5) * NET_IN_VIEW, event.pointerType === "mouse");
};
/** A finger that lifts asks for a jump once she has arrived. */
const TOUCH_PATIENCE = 0.9;

const fill = (text: string, game: Game) =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => String({ ...game, total: TOTAL }[key as "total"]));

function explain(t: Dictionary["game"], { last, lane }: Game) {
  if (!last) return "";
  return last === "spot" ? [t.missed.left, t.missed.middle, t.missed.right][lane + 1] : t.outcomes[last];
}

/** `children` is the scene slot. The words, score and buttons stay in the page. */
export function BlockGame({ t, children }: { t: Dictionary["game"]; children: ReactNode }) {
  const game = useSyncExternalStore(subscribeGame, getGame, serverGame);
  const noWebgl = useSyncExternalStore(subscribe, hasFailed, no);
  const broken = useSyncExternalStore(subscribeGame, isGameBroken, no);
  const stage = useRef<HTMLDivElement>(null);
  const finger = useRef<number | null>(null);
  const stopped = useRef(false);
  const playing = game.phase === "playing";
  const done = game.phase === "done";
  const waiting = game.phase === "idle";
  const loading = game.phase === "loading";

  const status = noWebgl ? t.unavailable
    : broken ? t.broken
    : loading ? t.loading
    : done ? fill(t.result, game)
    : (playing && explain(t, game)) || t.ready;

  const start = () => {
    if (!canRender()) return;
    startGame();
    wakeUp();
    finger.current = null;
    stage.current?.focus({ preventScroll: true });
    // "nearest" does nothing while the picture is whole, even with the score below the screen.
    const score = stage.current?.nextElementSibling?.getBoundingClientRect();
    const hidden = score !== undefined && score.bottom > window.innerHeight;
    stage.current?.scrollIntoView({ block: hidden ? "end" : "nearest" });
  };

  const stop = () => {
    stopped.current = true;
    stopGame();
  };
  /** After a stop the keyboard is back where it began. */
  const backToStart = (button: HTMLButtonElement | null) => {
    if (button && stopped.current) button.focus({ preventScroll: true });
    if (button) stopped.current = false;
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (!playing && !loading) return;
    if (event.key === "ArrowLeft") step(-1);
    else if (event.key === "ArrowRight") step(1);
    else if (event.key === " " || event.key === "ArrowUp") {
      if (!event.repeat) jump();
    } else if (event.key === "Escape") stop();
    else return;
    event.preventDefault();
  };

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (!playing || event.button !== 0 || !event.isPrimary) return;
    follow(event);
    if (event.pointerType === "mouse") jump();
    else finger.current = event.pointerId;
  };
  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (playing && (event.pointerType === "mouse" || event.pointerId === finger.current)) follow(event);
  };
  const onPointerUp = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerId !== finger.current) return;
    finger.current = null;
    if (playing) jump(TOUCH_PATIENCE);
  };

  return (
    <div className={styles.layout}>
      <div>
        <h2 id="game-title" className={styles.title}>{t.title}</h2>
        <p className={styles.intro}>{t.intro}</p>
        <h3 className={styles.subtitle}>{t.read.title}</h3>
        <ul className={styles.how}>
          <li>{t.read.front}</li>
          <li>{t.read.quick}</li>
          <li>{t.read.back}</li>
        </ul>
        <ul className={`${styles.how} ${styles.controls}`}>
          <li className={styles.fine}>{t.mouse}</li>
          <li className={styles.coarse}>{t.touch}</li>
          <li className={styles.fine}>{t.keyboard}</li>
        </ul>
      </div>
      <div>
        <div
          ref={stage}
          role="group"
          aria-label={t.label}
          tabIndex={waiting ? -1 : 0}
          data-playing={playing}
          className={styles.stage}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            finger.current = null;
          }}
        >
          {children}
          {waiting && !noWebgl && !broken ? (
            <button ref={backToStart} type="button" className={`${ui.button} ${ui.primary} ${styles.start}`} onClick={start}>{t.start}</button>
          ) : null}
        </div>
        <div className={styles.score} aria-live="polite">
          <p className={styles.verdict}>{status}</p>
          {playing && game.played > 0 ? <p className={styles.count}>{fill(t.score, game)}</p> : null}
        </div>
        <div className={styles.actions}>
          {done ? (
            <>
              <Link href="#contact" className={`${ui.button} ${ui.primary}`}>{t.contact}</Link>
              <button type="button" className={`${ui.button} ${ui.quiet}`} onClick={start}>{t.again}</button>
            </>
          ) : waiting ? null : (
            <button type="button" className={`${ui.button} ${ui.quiet}`} onClick={stop}>{t.stop}</button>
          )}
        </div>
      </div>
    </div>
  );
}
