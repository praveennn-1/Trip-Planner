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
          <h1 className="text-xl font-extrabold">Your Account & Saved Trips</h1>
          <p className="mt-2 text-xs text-text-secondary">
            Sign in to access saved itineraries, wishlists, and GDPR controls.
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
    a.download = "bharatyatra-gdpr-export.json";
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

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 pb-24">
      <Card className="overflow-hidden">
        <div className="navy-hero-gradient flex flex-wrap items-center justify-between gap-4 border-b border-[#ADC7E9]/15 p-6 text-[#D8E6F7]">
          <div>
            <h1 className="text-2xl font-extrabold text-[#ADC7E9]">{user.name}</h1>
            <p className="text-xs text-[#ADC7E9]/80">{user.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="tier1">{user.role.toUpperCase()}</Badge>
            <Button size="sm" variant="saffron" onClick={logout}>
              <LogOut className="h-3.5 w-3.5" /> Logout
            </Button>
          </div>
        </div>

        <form onSubmit={savePreferences} className="grid gap-4 p-6 md:grid-cols-4">
          {msg && (
            <p className="rounded-xl border border-emerald-500/40 bg-emerald-950/60 px-3 py-2 text-xs font-semibold text-emerald-200 md:col-span-4">
              {msg}
            </p>
          )}
          <div>
            <label className="text-xs font-semibold">Name</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="mt-1" />
          </div>
          <div>
            <label className="text-xs font-semibold">Home Indian City</label>
            <Input value={homeCityInput} onChange={(e) => setHomeCityInput(e.target.value)} className="mt-1" />
          </div>
          <div>
            <label className="text-xs font-semibold">Preferred Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as "en" | "ta" | "hi")}
              className="mt-1 h-10 w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm"
            >
              <option value="en">English (en)</option>
              <option value="ta">தமிழ் (ta)</option>
              <option value="hi">हिन्दी (hi)</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold">Dietary Default</label>
            <select
              value={dietary}
              onChange={(e) => setDietary(e.target.value as typeof dietary)}
              className="mt-1 h-10 w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm"
            >
              <option value="none">No restriction</option>
              <option value="veg">Vegetarian</option>
              <option value="jain">Jain</option>
              <option value="halal">Halal</option>
              <option value="vegan">Vegan</option>
            </select>
          </div>
          <div className="md:col-span-4 flex flex-wrap gap-2">
            <Button type="submit">Save Preferences</Button>
          </div>
        </form>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Saved Trips */}
        <Card>
          <CardContent className="space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-extrabold">
                <Compass className="h-4 w-4 text-brand-teal" />
                Saved Trips ({tripsData?.items.length ?? 0})
              </h2>
              <Button asChild size="sm">
                <Link href="/planner">+ Plan Trip</Link>
              </Button>
            </div>
            {(tripsData?.items ?? []).length === 0 ? (
              <p className="text-xs text-text-secondary">
                No saved trips yet. Generate an itinerary in the Trip Planner while signed in.
              </p>
            ) : (
              <div className="space-y-2.5">
                {tripsData!.items.map((t) => (
                  <div
                    key={t._id}
                    className="flex items-center justify-between gap-2 rounded-2xl bg-surface-muted p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold">{t.title}</p>
                      <p className="text-text-secondary tabular-nums">
                        {t.stateCode} · {t.days.length}d · ₹{t.costEstimate.perPerson.low.toLocaleString("en-IN")}–₹
                        {t.costEstimate.perPerson.high.toLocaleString("en-IN")}/person
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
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
                          a.download = `bharatyatra-${t._id}.pdf`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="rounded-full bg-surface px-2.5 py-1 font-semibold hover:underline"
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
                        className="rounded-full p-1 text-rose-400 hover:bg-rose-950/60"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Wishlist */}
        <Card>
          <CardContent className="space-y-3 p-5">
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <Heart className="h-4 w-4 text-rose-500" />
              India Place Wishlist ({wishlistData?.items.length ?? 0})
            </h2>
            {(wishlistData?.items ?? []).length === 0 ? (
              <p className="text-xs text-text-secondary">
                No places wishlisted yet. Open any Indian destination and click Save to Wishlist.
              </p>
            ) : (
              <div className="space-y-2.5">
                {wishlistData!.items.map((p) => (
                  <div
                    key={p._id}
                    className="flex items-center justify-between gap-2 rounded-2xl bg-surface-muted p-3 text-xs"
                  >
                    <Link href={`/places/${p.slug}`} className="font-bold hover:underline">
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
                      className="text-rose-600 hover:underline"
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

      {/* GDPR Controls */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-extrabold">
              <ShieldAlert className="h-4 w-4 text-brand-saffron" /> Privacy & GDPR Data Controls
            </h2>
            <p className="text-xs text-text-secondary">
              Export all account data & audit logs in JSON or permanently delete your account.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={exportGdpr}>
              <Download className="h-3.5 w-3.5" /> Export My Data (JSON)
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={deleteAccount}
              className="bg-rose-700 text-[#D8E6F7] hover:bg-rose-600"
            >
              Delete Account
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
