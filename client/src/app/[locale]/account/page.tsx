"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Compass, Download, Heart, LogOut, ShieldAlert, Trash2 } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { apiFetch, getApiBaseUrl } from "@/lib/api";
import { useAppStore, type AuthUser } from "@/store/useAppStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface SavedTripSummary {
  _id: string;
  title: string;
  stateCode: string;
  status: string;
  days: Array<{ dayNumber: number }>;
  costEstimate: { perPerson: { low: number; high: number } };
}

interface WishlistPlace {
  _id: string;
  slug: string;
  name: { en: string };
  stateCode: string;
  districtSlug: string;
  type: string;
}

export default function AccountPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const { csrfToken, user, accessToken, setSession, setHomeCity } = useAppStore();
  const [name, setName] = useState(user?.name ?? "");
  const [homeCityInput, setHomeCityInput] = useState(user?.preferences?.homeCity ?? "Bengaluru");
  const [language, setLanguage] = useState<"en" | "ta" | "hi">(user?.preferences?.language ?? "en");
  const [dietary, setDietary] = useState(user?.preferences?.dietary ?? "none");
  const [msg, setMsg] = useState<string | null>(null);

  const { data: tripsData } = useQuery({
    queryKey: ["my-saved-trips", Boolean(accessToken)],
    enabled: Boolean(accessToken),
    queryFn: () => apiFetch<{ items: SavedTripSummary[] }>("/trips", { token: accessToken }),
  });

  const { data: wishlistData } = useQuery({
    queryKey: ["my-wishlist", Boolean(accessToken)],
    enabled: Boolean(accessToken),
    queryFn: () => apiFetch<{ items: WishlistPlace[] }>("/users/me/wishlist", { token: accessToken }),
  });

  if (!user || !accessToken) {
    return (
      <main className="mx-auto max-w-md px-4 py-12">
        <Card className="p-6 text-center">
          <h1 className="text-xl font-bold">Your Account &amp; Saved Trips</h1>
          <p className="mt-2 text-xs text-muted-foreground">
            Sign in to view saved itineraries, wishlists, and personal data controls.
          </p>
          <Button asChild className="mt-4">
            <Link href="/login">Go to Login</Link>
          </Button>
        </Card>
      </main>
    );
  }

  const savePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ user: AuthUser }>("/users/me", {
      method: "PATCH",
      token: accessToken,
      body: JSON.stringify({
        name: name || user.name,
        preferences: {
          homeCity: homeCityInput,
          language,
          dietary,
        },
      }),
    });
    setSession(res.user, accessToken);
    setHomeCity(homeCityInput);
    setMsg("Profile preferences saved.");
  };

  const exportGdpr = async () => {
    const data = await apiFetch<unknown>("/users/me/export", { token: accessToken });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "goindia-ai-gdpr-export.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const deleteAccount = async () => {
    await apiFetch("/users/me", { method: "DELETE", token: accessToken });
    setSession(null, null);
    router.push("/");
  };

  const logout = async () => {
    let token = csrfToken;
    if (!token) {
      const csrfRes = await fetch(`${getApiBaseUrl()}/auth/csrf`, {
        credentials: "include",
      }).catch(() => null);
      if (csrfRes?.ok) {
        const csrfJson = (await csrfRes.json()) as { csrfToken?: string };
        token = csrfJson.csrfToken ?? null;
      }
    }
    await fetch(`${getApiBaseUrl()}/auth/logout`, {
      method: "POST",
      credentials: "include",
      headers: token ? { "x-csrf-token": token } : undefined,
    }).catch(() => undefined);
    setSession(null, null, null);
    router.push("/");
  };

  const selectClass =
    "mt-1 h-10 w-full cursor-pointer rounded-none border-2 border-border bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 pb-24">
      <Card>
        <div className="wayfind-ink-band flex flex-wrap items-center justify-between gap-4 border-b-2 border-border p-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-hero-muted">{user.name}</h1>
            <p className="text-xs text-hero-muted/85">{user.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="tier1">{user.role.toUpperCase()}</Badge>
            <Button size="sm" variant="saffron" onClick={logout}>
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Logout</span>
            </Button>
          </div>
        </div>

        <form onSubmit={savePreferences} className="grid gap-4 p-6 md:grid-cols-4">
          {msg && (
            <p
              role="status"
              className="border-2 border-success-border bg-success-surface px-3 py-2 text-xs font-bold text-success-foreground md:col-span-4"
            >
              {msg}
            </p>
          )}
          <div>
            <label htmlFor="account-name" className="text-xs font-bold">
              Name
            </label>
            <Input
              id="account-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <label htmlFor="account-home-city" className="text-xs font-bold">
              Home Indian City
            </label>
            <Input
              id="account-home-city"
              value={homeCityInput}
              onChange={(e) => setHomeCityInput(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <label htmlFor="account-language" className="text-xs font-bold">
              Preferred Language
            </label>
            <select
              id="account-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as "en" | "ta" | "hi")}
              className={selectClass}
            >
              <option value="en">English (en)</option>
            </select>
          </div>
          <div>
            <label htmlFor="account-dietary" className="text-xs font-bold">
              Dietary Default
            </label>
            <select
              id="account-dietary"
              value={dietary}
              onChange={(e) => setDietary(e.target.value as typeof dietary)}
              className={selectClass}
            >
              <option value="none">No restriction</option>
              <option value="veg">Vegetarian</option>
              <option value="jain">Jain</option>
              <option value="halal">Halal</option>
              <option value="vegan">Vegan</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-2 md:col-span-4">
            <Button type="submit">Save Preferences</Button>
          </div>
        </form>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-bold">
                <Compass className="h-4 w-4 text-link" aria-hidden="true" />
                <span>Saved Trips ({tripsData?.items.length ?? 0})</span>
              </h2>
              <Button asChild size="sm">
                <Link href="/planner">+ Plan Trip</Link>
              </Button>
            </div>
            {(tripsData?.items ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No saved trips yet. Build an itinerary in the Trip Planner while signed in to keep
                it here.
              </p>
            ) : (
              <div className="space-y-2.5">
                {tripsData!.items.map((t) => (
                  <div
                    key={t._id}
                    className="flex items-center justify-between gap-2 border-2 border-border bg-surface-muted p-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold">{t.title}</p>
                      <p className="tabular-nums text-muted-foreground">
                        {t.stateCode}, {t.days.length}d, ₹
                        {t.costEstimate.perPerson.low.toLocaleString("en-IN")} to ₹
                        {t.costEstimate.perPerson.high.toLocaleString("en-IN")}/person
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch(`${getApiBaseUrl()}/trips/${t._id}/export/pdf`, {
                            credentials: "include",
                            headers: { Authorization: `Bearer ${accessToken}` },
                          });
                          if (!res.ok) return;
                          const blob = await res.blob();
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = `goindia-ai-${t._id}.pdf`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className={`cursor-pointer border-2 border-border bg-surface px-2.5 py-1 font-bold hover:bg-background ${focusRing}`}
                      >
                        PDF
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${t.title}`}
                        onClick={async () => {
                          await apiFetch(`/trips/${t._id}`, {
                            method: "DELETE",
                            token: accessToken,
                          });
                          qc.invalidateQueries({ queryKey: ["my-saved-trips"] });
                        }}
                        className={`cursor-pointer border-2 border-transparent p-1 text-destructive-text hover:border-destructive-border hover:bg-destructive-surface ${focusRing}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-5">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Heart className="h-4 w-4 text-destructive-text" aria-hidden="true" />
              <span>India Place Wishlist ({wishlistData?.items.length ?? 0})</span>
            </h2>
            {(wishlistData?.items ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No places saved yet. Open any destination page and choose Save to Wishlist.
              </p>
            ) : (
              <div className="space-y-2.5">
                {wishlistData!.items.map((p) => (
                  <div
                    key={p._id}
                    className="flex items-center justify-between gap-2 border-2 border-border bg-surface-muted p-3 text-xs"
                  >
                    <Link
                      href={`/places/${p.slug}`}
                      className={`truncate font-bold hover:underline ${focusRing}`}
                    >
                      {p.name.en} ({p.stateCode})
                    </Link>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/users/me/wishlist/${p._id}`, {
                          method: "DELETE",
                          token: accessToken,
                        });
                        qc.invalidateQueries({ queryKey: ["my-wishlist"] });
                      }}
                      className={`shrink-0 cursor-pointer px-1.5 py-0.5 font-bold text-destructive-text hover:underline ${focusRing}`}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold">
              <ShieldAlert className="h-4 w-4 text-accent-text" aria-hidden="true" />
              <span>Privacy &amp; Data Controls</span>
            </h2>
            <p className="text-xs text-muted-foreground">
              Download your account data and activity log as JSON, or delete your account
              permanently.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={exportGdpr}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export My Data (JSON)</span>
            </Button>
            <Button type="button" variant="destructive" size="sm" onClick={deleteAccount}>
              Delete Account
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
