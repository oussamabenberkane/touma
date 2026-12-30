import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getSiteContent } from "@/lib/content";
import { ballSeams, courtLines, createCamera } from "@/lib/court/geometry";
import { getDictionary } from "@/lib/i18n";
import { defaultLocale, isLocale } from "@/lib/i18n/config";

export const alt = "Touma";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const floor = "#ffffff";
const violet = "#5b21c4";
const ink = "#26123f";
const ball = "#ffc82e";

const project = createCamera({
  eye: [-12.5, 13.5, 12],
  target: [-0.6, 0, 0],
  focal: 1050,
  center: [800, 330],
});

/** The card shown when the site is shared: name, position, number, court, ball. */
export default async function OpenGraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: requested } = await params;
  const locale = isLocale(requested) ? requested : defaultLocale;
  const [{ player }, font] = await Promise.all([
    getSiteContent(locale),
    readFile(join(process.cwd(), "assets/fonts/bodoni-moda-latin-500-normal.ttf")),
  ]);
  const t = getDictionary(locale);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: floor, fontFamily: "Bodoni Moda" }}>
        <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", top: 0, left: 0 }}>
          <path d={courtLines(project, 0.12)} fill={violet} />
          <g transform="translate(985 165) scale(92)">
            <circle r="1" fill={ball} />
            <path d={ballSeams(0.6, 0.5)} fill="none" stroke={ink} strokeWidth="0.035" />
            <circle r="1" fill="none" stroke={ink} strokeWidth="0.04" />
          </g>
        </svg>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", paddingLeft: 72 }}>
          <div style={{ display: "flex", fontSize: 190, lineHeight: 0.95, color: violet, letterSpacing: -4 }}>
            {player.name}
          </div>
          <div style={{ display: "flex", marginTop: 26, fontSize: 52, color: ink }}>
            {t.position[player.position]}
            {player.jerseyNumber === null ? "" : `, ${t.facts.number.toLowerCase()} ${player.jerseyNumber}`}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Bodoni Moda", data: font, weight: 500, style: "normal" }] },
  );
}
