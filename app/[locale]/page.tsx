import { notFound } from "next/navigation";
import { SceneLabels } from "@/components/scenes/scene-labels";
import { AvailabilitySection } from "@/components/sections/availability";
import { Career } from "@/components/sections/career";
import { Contact } from "@/components/sections/contact";
import { Game } from "@/components/sections/game";
import { Gallery } from "@/components/sections/gallery";
import { Opening } from "@/components/sections/opening";
import { Play } from "@/components/sections/play";
import { Profile } from "@/components/sections/profile";
import { References } from "@/components/sections/references";
import { Video } from "@/components/sections/video";
import { JsonLd } from "@/components/seo/json-ld";
import { Footer } from "@/components/ui/footer";
import { Header } from "@/components/ui/header";
import { VisitCounter } from "@/components/visits/visit-counter";
import { getSiteContent } from "@/lib/content";
import { getDictionary } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";
import { personJsonLd } from "@/lib/seo/person";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const content = await getSiteContent(locale);
  const t = getDictionary(locale);
  const section = { content, t, locale };

  return (
    <>
      <VisitCounter page="home" locale={locale} />
      <JsonLd data={personJsonLd(content, t, locale)} />
      <Header locale={locale} t={t} name={content.player.name} />
      <main id="main" tabIndex={-1}>
        <SceneLabels labels={t.scenes}>
          <Opening {...section} />
          <Profile {...section} />
          <Play {...section} />
          <Video {...section} />
          <AvailabilitySection {...section} />
          <Career {...section} />
          <Gallery {...section} />
          <References {...section} />
          <Game {...section} />
          <Contact {...section} />
        </SceneLabels>
      </main>
      <Footer locale={locale} t={t} name={content.player.name} />
    </>
  );
}
