import { SceneSlot } from "@/components/scenes/scene-slot";
import { PendingBlock } from "@/components/ui/pending";
import styles from "./sections.module.css";
import type { SectionProps } from "./types";

export function Video({ content, t, locale }: SectionProps) {
  const { video } = content.media;
  return (
    <section id="video" className={styles.section} aria-labelledby="video-title">
      <div className={styles.inner}>
        <div className={styles.videoGrid}>
        <div>
          <h2 id="video-title" className={styles.title}>{t.sections.video}</h2>
          {video ? (
            <p className={styles.caption}>{video.title}</p>
          ) : (
            <PendingBlock title={t.video.pendingTitle} text={t.video.pendingText} />
          )}
        </div>
        <div className={`${styles.videoFrame} ${styles.fit}`}>
          <SceneSlot
            id="video"
            media={
              video?.embed ? (
                <iframe src={video.src} title={video.title} className={styles.embed} loading="lazy" allow="fullscreen; picture-in-picture" allowFullScreen />
              ) : video ? (
                <video controls playsInline preload="metadata" poster={video.posterSrc ?? undefined} aria-label={video.title}>
                  <source src={video.src} />
                  {video.captionsSrc ? (
                    <track kind="captions" src={video.captionsSrc} srcLang={locale} label={t.video.captions} default />
                  ) : null}
                  {t.video.fallback}
                </video>
              ) : null
            }
          />
        </div>
        </div>
      </div>
    </section>
  );
}
