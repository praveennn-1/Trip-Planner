import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { notFound } from "next/navigation";
import {
  JetBrains_Mono,
  Noto_Sans_Devanagari,
  Noto_Sans_Tamil,
  Plus_Jakarta_Sans,
  Space_Grotesk,
} from "next/font/google";
import type { ReactNode } from "react";
import { routing } from "@/i18n/routing";
import { AppProviders } from "@/components/providers";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

const notoSansTamil = Noto_Sans_Tamil({
  subsets: ["tamil"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-tamil",
  display: "swap",
});

const notoSansDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "BharatYatra — India Domestic Tourism Platform",
    template: "%s | BharatYatra",
  },
  description:
    "Explore all 28 states and 8 union territories of India with verified Place Key Notes, Street & Satellite MapLibre maps, and transparent INR trip budgets.",
  manifest: "/manifest.webmanifest",
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as "en" | "ta" | "hi")) {
    notFound();
  }

  const messages = await getMessages();

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} ${notoSansTamil.variable} ${notoSansDevanagari.variable}`}
    >
      <body className="min-h-screen bg-canvas font-sans text-text-primary antialiased" suppressHydrationWarning>
        <NextIntlClientProvider messages={messages}>
          <AppProviders>
            <Navbar />
            {children}
            <Footer />
            <MobileBottomNav />
          </AppProviders>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
