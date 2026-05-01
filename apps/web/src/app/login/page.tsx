import { Suspense } from "react";

import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-orange-50 px-4 py-12">
      <Suspense fallback={<div className="text-sm text-zinc-600">Уншиж байна...</div>}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
