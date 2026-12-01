import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { getContent } from "@/lib/content";
import { seedContent } from "@/lib/seed";
import "./globals.css";
import "./college-detail.css";
import "./contact-channels.css";
import "./theme.css";
import "./experience.css";
import "./premium.css";

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans-loaded",
  display: "swap",
});
const display = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-display-loaded",
  display: "swap",
});

export const viewport: Viewport = { themeColor: "#0e213c" };

export async function generateMetadata(): Promise<Metadata> {
  const { content } = await getContent().catch(() => ({
    content: seedContent,
  }));
  const { title, description, favicon } = content.editor.metadata;
  return {
    title: {
      default: title || content.brand,
      template: `%s | ${content.brand}`,
    },
    description,
    icons: {
      icon: favicon ? [favicon] : [],
      apple: content.brandLogo ? [content.brandLogo] : [],
    },
  };
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`}>
      <body>{children}</body>
    </html>
  );
}
