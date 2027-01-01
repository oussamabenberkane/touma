import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/i18n";
import { isLocale, locales } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/seo/metadata";
import "../globals.css";

const display = localFont({
  src: "../../assets/fonts/outfit-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-display",
});
const text = localFont({
  src: "../../assets/fonts/figtree-latin-wght-normal.woff2",
  weight: "300 900",
  variable: "--font-text",
});

// "cover" lets the colours reach the edges beside a notch. `--gutter` keeps the words clear of it.
export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? pageMetadata(locale, "") : {};
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale} data-site="public" className={`${display.variable} ${text.variable}`}>
      <body id="top">
        <a href="#main" className="skip">
          {getDictionary(locale).skip}
        </a>
        {children}
      </body>
    </html>
  );
}
