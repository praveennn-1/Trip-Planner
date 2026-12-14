"use client";

import { useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api";
import { useAppStore, type AuthUser } from "@/store/useAppStore";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function RegisterPage() {
  const router = useRouter();
  const { setSession } = useAppStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ user: AuthUser; accessToken: string }>("/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password }),
      });
      setSession(res.user, res.accessToken);
      router.push("/account");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <Card className="overflow-hidden">
        <div className="navy-hero-gradient border-b border-[#ADC7E9]/15 p-6 text-center text-[#DCE7F6]">
          <h1 className="text-2xl font-extrabold text-[#ADC7E9]">Create Account</h1>
          <p className="mt-1 text-xs text-[#ADC7E9]/80">
            Save Indian itineraries, wishlists, and verified reviews
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 p-6">
          {error && (
            <div role="alert" className="rounded-2xl border border-rose-500/40 bg-rose-950/60 px-3 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}
          <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
          <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" />
          <Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 8 characters)" />
          <Button type="submit" size="lg" disabled={loading} className="w-full">
            {loading ? "Creating account..." : "Create Account"}
          </Button>
          <p className="text-center text-xs text-text-secondary">
            Already registered?{" "}
            <Link href="/login" className="font-bold text-brand-saffron underline">
              Sign in
            </Link>
          </p>
        </form>
      </Card>
    </main>
  );
}
