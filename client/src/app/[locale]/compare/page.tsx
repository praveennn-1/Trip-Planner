"use client";

import { useQuery } from "@tanstack/react-query";
import { Link } from "@/i18n/navigation";
import { apiFetch, type PlaceItem } from "@/lib/api";
import { formatPlaceName, formatPlaceType, formatSlugTitle } from "@/lib/format";
import { useAppStore } from "@/store/useAppStore";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function ComparePlacesPage() {
  const { compareSlugs, toggleCompareSlug, clearCompare } = useAppStore();

  const { data } = useQuery({
    queryKey: ["compare-places", compareSlugs],
    queryFn: () =>
      apiFetch<{ items: PlaceItem[] }>(
        `/places/compare?slugs=${encodeURIComponent(compareSlugs.join(","))}`,
      ),
    enabled: compareSlugs.length > 0,
  });

  const items = data?.items ?? [];

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-rule pb-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Compare Indian Places</h1>
          <p className="mt-1 text-base text-muted-foreground">
            Compare up to 4 places side by side across category, fees, hours, permits, and
            accessibility.
          </p>
        </div>
        {compareSlugs.length > 0 && (
          <Button variant="outline" size="sm" onClick={clearCompare}>
            Clear All
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No places selected for comparison yet. Open any place card and select{" "}
            <strong>Compare</strong>.
            <div className="mt-4">
              <Button asChild variant="saffron">
                <Link href="/">Browse Places</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto border-2 border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b-2 border-border bg-surface-muted">
              <tr>
                <th className="p-4 font-bold">Attribute</th>
                {items.map((p) => (
                  <th key={p._id} className="p-4 font-bold">
                    <Link
                      href={`/places/${p.slug}`}
                      className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {formatPlaceName(p.name.en)}
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleCompareSlug(p.slug)}
                      className="ml-2 cursor-pointer px-1 text-xs font-normal text-muted-foreground hover:text-destructive-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Remove
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <tr>
                <td className="p-4 font-medium">State &amp; District</td>
                {items.map((p) => (
                  <td key={p._id} className="p-4">
                    {p.stateCode} ({formatSlugTitle(p.districtSlug)})
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium">Category</td>
                {items.map((p) => (
                  <td key={p._id} className="p-4">
                    {formatPlaceType(p.type)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium">Entry Fee (Indian Adult)</td>
                {items.map((p) => (
                  <td key={p._id} className="p-4 tabular-nums">
                    {p.keyNotes.entryFees.isUnverified ||
                    p.keyNotes.entryFees.indianAdultInr === null
                      ? "Unverified"
                      : `₹${p.keyNotes.entryFees.indianAdultInr}`}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium">Opening Hours</td>
                {items.map((p) => (
                  <td key={p._id} className="p-4">
                    {p.keyNotes.openingHours.isUnverified || !p.keyNotes.openingHours.value
                      ? "Unverified"
                      : p.keyNotes.openingHours.value}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium">Permits</td>
                {items.map((p) => (
                  <td key={p._id} className="p-4">
                    {p.keyNotes.permits.required
                      ? `${p.keyNotes.permits.permitType} required`
                      : p.keyNotes.permits.permitType}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
