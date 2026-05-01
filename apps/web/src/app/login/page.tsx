import { createServerClient } from "@supabase/ssr";
import { LoginForm } from "@/components/auth/LoginForm";
import type { Database } from "@/types/database";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";

export default async function LoginPage() {
  const cookieStore = await cookies();
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/admin");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-950">🍽️ Монгол Хоол AI</h1>
          <p className="mt-2 text-sm font-medium text-gray-500">Admin панел</p>
        </div>
      <Suspense fallback={<div className="text-center text-sm text-gray-500">Уншиж байна...</div>}>
        <LoginForm />
      </Suspense>
      </div>
    </main>
  );
}
