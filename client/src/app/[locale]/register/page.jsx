"use client";
import { useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
export default function RegisterPage() {
    const router = useRouter();
    const { setSession } = useAppStore();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    const onSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const res = await apiFetch("/auth/register", {
                method: "POST",
                body: JSON.stringify({ name, email, password }),
            });
            setSession(res.user, res.accessToken);
            router.push("/account");
        }
        catch (err) {
            setError(err.message);
        }
        finally {
            setLoading(false);
        }
    };
    return (<main className="mx-auto max-w-md px-4 py-16">
      <Card>
        <div className="bg-[#141D2B] border-b border-rule p-6 text-[#FAF6F0]">
          <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D97752]">
            GoIndia
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-normal tracking-tight text-[#FAF6F0]">
            Create Account
          </h1>
          <p className="mt-1.5 font-body text-sm text-[#FAF6F0]/80">
            Save Indian itineraries, wishlists, and verified trip reviews.
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 p-6">
          {error && (<div role="alert" className="border border-destructive-border bg-destructive-surface px-3 py-2 text-xs font-medium text-destructive-text">
              {error}
            </div>)}
          <div>
            <label htmlFor="register-name" className="mb-1 block text-xs font-bold">
              Full Name
            </label>
            <Input id="register-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name"/>
          </div>
          <div>
            <label htmlFor="register-email" className="mb-1 block text-xs font-bold">
              Email Address
            </label>
            <Input id="register-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address"/>
          </div>
          <div>
            <label htmlFor="register-password" className="mb-1 block text-xs font-bold">
              Password
            </label>
            <Input id="register-password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 8 characters)"/>
          </div>
          <Button type="submit" size="lg" disabled={loading} className="w-full">
            {loading ? "Creating account..." : "Create Account"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Already registered?{" "}
            <Link href="/login" className="font-bold text-link underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Sign in
            </Link>
          </p>
        </form>
      </Card>
    </main>);
}
