"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, Heart, MessageSquare, Star } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface ReviewItem {
  _id: string;
  userName: string;
  rating: number;
  comment: string;
  photoUrl: string | null;
  photoAttribution: string | null;
  createdAt: string;
}

export function PlaceCommunityPanel({
  placeId,
  placeName,
}: {
  placeId: string;
  placeName: string;
}) {
  const qc = useQueryClient();
  const { user, accessToken, setSession, csrfToken } = useAppStore();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoAttribution, setPhotoAttribution] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isWishlisted = Boolean(user?.wishlistPlaceIds?.includes(placeId));

  const { data } = useQuery({
    queryKey: ["place-reviews", placeId],
    queryFn: () => apiFetch<{ items: ReviewItem[] }>(`/places/${placeId}/reviews`),
  });

  const toggleWishlist = async () => {
    if (!user || !accessToken) return;
    if (isWishlisted) {
      await apiFetch(`/users/me/wishlist/${placeId}`, {
        method: "DELETE",
        token: accessToken,
      });
      setSession(
        {
          ...user,
          wishlistPlaceIds: user.wishlistPlaceIds.filter((id) => id !== placeId),
        },
        accessToken,
        csrfToken,
      );
    } else {
      await apiFetch(`/users/me/wishlist/${placeId}`, {
        method: "POST",
        token: accessToken,
      });
      setSession(
        {
          ...user,
          wishlistPlaceIds: [...(user.wishlistPlaceIds ?? []), placeId],
        },
        accessToken,
        csrfToken,
      );
    }
    qc.invalidateQueries({ queryKey: ["my-wishlist"] });
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await apiFetch(`/places/${placeId}/reviews`, {
        method: "POST",
        token: accessToken,
        body: JSON.stringify({
          rating,
          comment,
          photoUrl: photoUrl.trim() || null,
          photoAttribution: photoAttribution.trim() || null,
        }),
      });
      setComment("");
      setPhotoUrl("");
      setPhotoAttribution("");
      setStatusMsg("Submitted for moderator approval before public display.");
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  };

  return (
    <Card>
      <CardContent className="space-y-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold">
              <MessageSquare className="h-4 w-4 text-brand-teal" />
              Traveler Reviews & Wishlist ({data?.items.length ?? 0})
            </h2>
            <p className="text-xs text-text-secondary">
              Community reviews and attributed photos for {placeName} are moderated before publishing.
            </p>
          </div>
          {user ? (
            <Button
              type="button"
              size="sm"
              variant={isWishlisted ? "saffron" : "outline"}
              onClick={toggleWishlist}
            >
              <Heart className={`h-3.5 w-3.5 ${isWishlisted ? "fill-current" : ""}`} />
              {isWishlisted ? "Saved to Wishlist" : "Save to Wishlist"}
            </Button>
          ) : (
            <Button asChild size="sm" variant="outline">
              <Link href="/login">
                <Heart className="h-3.5 w-3.5" /> Sign in to Wishlist & Review
              </Link>
            </Button>
          )}
        </div>

        {user && (
          <form onSubmit={submitReview} className="grid gap-3 rounded-2xl bg-surface-muted p-4 md:grid-cols-12">
            <div className="md:col-span-3">
              <label className="text-xs font-semibold">Rating</label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="mt-1 h-10 w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} Stars
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-9">
              <label className="text-xs font-semibold">Your Experience</label>
              <Input
                required
                minLength={5}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share helpful timing, entry, or accessibility tips..."
                className="mt-1 bg-surface"
              />
            </div>
            <div className="md:col-span-5">
              <Input
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder="Optional photo URL (https://...)"
                className="bg-surface text-xs"
              />
            </div>
            <div className="md:col-span-4">
              <Input
                value={photoAttribution}
                onChange={(e) => setPhotoAttribution(e.target.value)}
                placeholder="Photo attribution (e.g. CC BY-SA)"
                className="bg-surface text-xs"
              />
            </div>
            <div className="md:col-span-3">
              <Button type="submit" size="sm" className="h-10 w-full">
                <Camera className="h-3.5 w-3.5" /> Submit Review
              </Button>
            </div>
            {statusMsg && (
              <p className="text-xs font-semibold text-emerald-700 md:col-span-12">{statusMsg}</p>
            )}
            {errorMsg && (
              <p className="text-xs font-semibold text-rose-600 md:col-span-12">{errorMsg}</p>
            )}
          </form>
        )}

        <div className="grid gap-3 md:grid-cols-2">
          {(data?.items ?? []).map((rev) => (
            <div key={rev._id} className="rounded-2xl border border-border-subtle p-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold">{rev.userName}</span>
                <Badge variant="tier1">
                  <Star className="mr-1 h-3 w-3 fill-current" /> {rev.rating}/5
                </Badge>
              </div>
              <p className="mt-2 text-text-secondary">{rev.comment}</p>
              {rev.photoUrl && (
                <div className="mt-2 space-y-1">
                  <img
                    src={rev.photoUrl}
                    alt={`${placeName} traveler photo`}
                    className="h-32 w-full rounded-xl object-cover"
                  />
                  {rev.photoAttribution && (
                    <span className="text-[10px] text-text-secondary">
                      Attribution: {rev.photoAttribution}
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
