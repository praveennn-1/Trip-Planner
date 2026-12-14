import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const locales = ["en", "ta", "hi"];
  const paths = ["", "/states", "/trips", "/from-my-city", "/festivals", "/planner", "/compare"];

  return locales.flatMap((loc) =>
    paths.map((p) => ({
      url: `${base}/${loc}${p}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: p === "" ? 1 : 0.8,
    })),
  );
}
