import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/i18n";
import { isLocale, locales } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/seo/metadata";
import "../globals.css";

const display = localFont({
  src: "../../assets/fonts/bodoni-moda-latin-opsz-normal.woff2",
  weight: "400 900",
  variable: "--font-display",
  adjustFontFallback: "Times New Roman",
});
const text = localFont({
  src: "../../assets/fonts/figtree-latin-wght-normal.woff2",
  weight: "300 900",
  variable: "--font-text",
});

export const viewport: Viewport = { themeColor: "#ffffff" };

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
    <html lang={locale} className={`${display.variable} ${text.variable}`}>
      <body id="top">
        <a href="#main" className="skip">
          {getDictionary(locale).skip}
        </a>
        {children}
      </body>
    </html>
  );
}
