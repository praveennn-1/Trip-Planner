import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { notFound } from "next/navigation";
import {
  Bricolage_Grotesque,
  Source_Serif_4,
} from "next/font/google";
import type { ReactNode } from "react";
import { routing } from "@/i18n/routing";
import { AppProviders } from "@/components/providers";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";

const bricolageGrotesque = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

const sourceSerif4 = Source_Serif_4({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-source-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "GoIndia | Plan India Smarter",
    template: "%s | GoIndia",
  },
  description:
    "Plan India Smarter with GoIndia. Travel guides, interactive street and satellite maps, and honest INR trip budgets across 28 states and 8 union territories.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    siteName: "GoIndia",
    title: "GoIndia | Plan India Smarter",
    description:
      "Plan India Smarter with GoIndia: place notes, rail links, weather, and INR trip budgets across all 28 states and 8 union territories.",
  },
  twitter: {
    card: "summary_large_image",
    title: "GoIndia | Plan India Smarter",
    description:
      "Plan India Smarter with GoIndia: place notes, interactive maps, and INR trip budgets across India.",
  },
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as "en")) {
    notFound();
  }

  const messages = await getMessages();

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${bricolageGrotesque.variable} ${sourceSerif4.variable}`}
    >
      <body
        className="min-h-screen bg-background font-body text-foreground antialiased"
        suppressHydrationWarning
      >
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
