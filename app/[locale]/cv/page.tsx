import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PlayerCv } from "@/components/cv/player-cv";
import styles from "@/components/cv/player-cv.module.css";
import { PrintButton } from "@/components/cv/print-button";
import { Header } from "@/components/ui/header";
import ui from "@/components/ui/ui.module.css";
import { VisitCounter } from "@/components/visits/visit-counter";
import { getSiteContent } from "@/lib/content";
import { getDictionary } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({ params }: PageProps<"/[locale]/cv">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata(locale, "/cv");
}

export default async function CvPage({ params }: PageProps<"/[locale]/cv">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const content = await getSiteContent(locale);
  const t = getDictionary(locale);

  return (
    <>
      <VisitCounter page="cv" locale={locale} />
      <Header locale={locale} t={t} name={content.player.name} path="/cv" />
      <main id="main" tabIndex={-1} className={styles.page}>
        <div className={styles.tools} data-print="hide">
          <PrintButton label={t.cv.print} />
          <Link href={`/${locale}`} className={`${ui.button} ${ui.quiet}`}>
            {t.cv.back}
          </Link>
        </div>
        <PlayerCv content={content} t={t} locale={locale} />
      </main>
    </>
  );
}
