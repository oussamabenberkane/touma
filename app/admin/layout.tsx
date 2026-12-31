import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import styles from "@/components/admin/admin.module.css";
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

export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export const metadata: Metadata = {
  title: { default: "Mon espace", template: "%s, mon espace" },
  robots: { index: false, follow: false },
};

/** Its own root layout: always French, never indexed. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="fr" className={`${display.variable} ${text.variable}`}>
      <body className={styles.body}>{children}</body>
    </html>
  );
}
