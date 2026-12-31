import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { notFound } from "next/navigation";
import { Cormorant_Garamond, Jost, } from "next/font/google";
import { routing } from "@/i18n/routing";
import { AppProviders } from "@/components/providers";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
const cormorantGaramond = Cormorant_Garamond({
    subsets: ["latin"],
    weight: ["300", "400", "500", "600"],
    style: ["normal", "italic"],
    variable: "--font-cormorant",
    display: "swap",
});
const jost = Jost({
    subsets: ["latin"],
    weight: ["300", "400", "500", "600", "700"],
    variable: "--font-jost",
    display: "swap",
});
export const metadata = {
    title: {
        default: "GoIndia — Plan India Smarter",
        template: "%s | GoIndia",
    },
    description: "GoIndia — plan India smarter. Journeys shaped around the hour, the season and the road.",
    manifest: "/manifest.webmanifest",
    icons: {
        icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
        apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
    openGraph: {
        type: "website",
        siteName: "GoIndia",
        title: "GoIndia | Plan India Smarter",
        description: "Plan India Smarter with GoIndia: place notes, rail links, weather, and INR trip budgets across all 28 states and 8 union territories.",
    },
    twitter: {
        card: "summary_large_image",
        title: "GoIndia | Plan India Smarter",
        description: "Plan India Smarter with GoIndia: place notes, interactive maps, and INR trip budgets across India.",
    },
};
export default async function LocaleLayout({ children, params, }) {
    const { locale } = await params;
    if (!routing.locales.includes(locale)) {
        notFound();
    }
    const messages = await getMessages();
    return (<html lang="en" suppressHydrationWarning className={`${cormorantGaramond.variable} ${jost.variable}`}>
      <body className="min-h-screen bg-background font-body text-foreground antialiased" suppressHydrationWarning>
        <NextIntlClientProvider messages={messages}>
          <AppProviders>
            <Navbar />
            {children}
            <Footer />
            <MobileBottomNav />
          </AppProviders>
        </NextIntlClientProvider>
      </body>
    </html>);
}
