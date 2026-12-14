import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { routing } from "@/i18n/routing";
import { AppProviders } from "@/components/providers";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";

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
    <html lang={locale} suppressHydrationWarning>
      <body className="min-h-screen bg-canvas text-text-primary antialiased" suppressHydrationWarning>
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
