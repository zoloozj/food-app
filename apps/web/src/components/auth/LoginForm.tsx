"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";

import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect");
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsLoading(true);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setIsLoading(false);

    if (signInError) {
      setError("Имэйл эсвэл нууц үг буруу байна");
      return;
    }

    router.push(redirect ?? "/admin");
    router.refresh();
  }

  return (
    <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-sm ring-1 ring-orange-100">
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-semibold text-zinc-950">Админ нэвтрэх</h1>
        <p className="mt-2 text-sm text-zinc-600">Имэйл болон нууц үгээ оруулна уу</p>
      </div>

      <form className="space-y-5" onSubmit={handleSubmit}>
        <div>
          <label className="block text-sm font-medium text-zinc-800" htmlFor="email">
            Имэйл
          </label>
          <input
            autoComplete="email"
            className="mt-2 w-full rounded-md border border-zinc-300 px-3 py-2 text-zinc-950 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
            id="email"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-800" htmlFor="password">
            Нууц үг
          </label>
          <input
            autoComplete="current-password"
            className="mt-2 w-full rounded-md border border-zinc-300 px-3 py-2 text-zinc-950 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
            id="password"
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </div>

        {error ? <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

        <button
          className="w-full rounded-md bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-orange-300"
          disabled={isLoading}
          type="submit"
        >
          {isLoading ? "Нэвтэрч байна..." : "Нэвтрэх"}
        </button>
      </form>
    </div>
  );
}
