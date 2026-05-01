"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";

import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect");
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function redirectIfLoggedIn() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (isMounted && session) {
        router.replace("/admin");
        router.refresh();
      }
    }

    void redirectIfLoggedIn();

    return () => {
      isMounted = false;
    };
  }, [router, supabase]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (signInError) {
      setError("Имэйл эсвэл нууц үг буруу байна");
      return;
    }

    router.push(redirect ?? "/admin");
    router.refresh();
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
      <form className="space-y-5" onSubmit={handleSubmit}>
        <div>
          <label className="block text-sm font-medium text-gray-700" htmlFor="email">
            Имэйл
          </label>
          <input
            autoComplete="email"
            className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-950 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
            id="email"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700" htmlFor="password">
            Нууц үг
          </label>
          <input
            autoComplete="current-password"
            className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-950 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
            id="password"
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </div>

        {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

        <button
          className="w-full rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-orange-300"
          disabled={loading}
          type="submit"
        >
          {loading ? "Нэвтэрж байна..." : "Нэвтрэх"}
        </button>
      </form>
    </div>
  );
}
