"use client";

import { useQuery } from "@tanstack/react-query";
import { Link } from "@/i18n/navigation";
import { apiFetch, type PlaceItem } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { Badge } from "@/components/ui/badge";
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Compare Indian Places</h1>
          <p className="text-sm text-text-secondary">
            Compare up to 4 places side-by-side across verification tier, fees, hours, permits, and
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
          <CardContent className="p-8 text-center text-sm text-text-secondary">
            No places selected for comparison yet. Open any place card and click{" "}
            <strong>Compare</strong>.
            <div className="mt-4">
              <Button asChild variant="saffron">
                <Link href="/">Browse Places</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border-subtle bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border-subtle bg-surface-muted">
              <tr>
                <th className="p-4 font-semibold">Attribute</th>
                {items.map((p) => (
                  <th key={p._id} className="p-4 font-bold">
                    <Link href={`/places/${p.slug}`} className="hover:underline">
                      {p.name.en}
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleCompareSlug(p.slug)}
                      className="ml-2 text-xs font-normal text-text-secondary hover:text-red-600"
                    >
                      Remove
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              <tr>
                <td className="p-4 font-medium">State / District</td>
                {items.map((p) => (
                  <td key={p._id} className="p-4">
                    {p.stateCode} · {p.districtSlug}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium">Verification Tier</td>
                {items.map((p) => (
                  <td key={p._id} className="p-4">
                    <Badge variant="outline">{p.verificationTier.replace(/_/g, " ")}</Badge>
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
