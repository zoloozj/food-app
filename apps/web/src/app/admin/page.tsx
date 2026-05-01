import Link from "next/link";
import type { ReactNode } from "react";

import { createClient } from "@/lib/supabase/server";
import { formatMealType } from "@/lib/utils/format";
import type { Database } from "@/types/database";

type StatCardProps = {
  icon: string;
  label: string;
  value: number | string;
};

type RecentRecipe = Pick<
  Database["public"]["Tables"]["recipes"]["Row"],
  "name_mn" | "meal_type" | "is_published" | "created_at"
>;

function StatCard({ icon, label, value }: StatCardProps) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <p className="flex items-center gap-2 text-sm font-medium text-gray-500">
        <span aria-hidden="true">{icon}</span>
        {label}
      </p>
      <p className="mt-3 text-3xl font-semibold text-gray-950">{value}</p>
    </div>
  );
}

export default async function AdminDashboardPage() {
  const supabase = await createClient();
  const today = new Date().toISOString().split("T")[0];

  const [{ count: recipeCount }, { count: userCount }, { count: publishedCount }, { count: todayRequests }, { data }] =
    await Promise.all([
      supabase.from("recipes").select("*", { count: "exact", head: true }),
      supabase.from("user_profiles").select("*", { count: "exact", head: true }),
      supabase.from("recipes").select("*", { count: "exact", head: true }).eq("is_published", true),
      supabase.from("ai_request_logs").select("*", { count: "exact", head: true }).gte("created_at", today),
      supabase
        .from("recipes")
        .select("name_mn, meal_type, is_published, created_at")
        .order("created_at", { ascending: false })
        .limit(5),
    ]);
  const recentRecipes = (data ?? []) as RecentRecipe[];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-gray-950">Хянах самбар</h1>
        <p className="mt-2 text-sm text-gray-600">Админ панелийн үндсэн үзүүлэлтүүд</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <StatCard icon="🍽️" label="Нийт жор" value={recipeCount ?? 0} />
        <StatCard icon="✅" label="Нийтлэгдсэн" value={publishedCount ?? 0} />
        <StatCard icon="👥" label="Хэрэглэгч" value={userCount ?? 0} />
        <StatCard icon="🧠" label="Өнөөдрийн AI хүсэлт" value={todayRequests ?? 0} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-950">Сүүлийн жорууд</h2>
          <div className="mt-4 space-y-3">
            {recentRecipes.map((recipe) => (
              <div className="flex items-center justify-between border-b border-gray-100 pb-3 last:border-0 last:pb-0" key={`${recipe.name_mn}-${recipe.created_at}`}>
                <div>
                  <p className="font-medium text-gray-950">{recipe.name_mn}</p>
                  <p className="mt-1 text-xs text-gray-500">{formatMealType(recipe.meal_type)}</p>
                </div>
                <span className={recipe.is_published ? "text-sm font-medium text-green-700" : "text-sm font-medium text-gray-500"}>
                  {recipe.is_published ? "Нийтлэгдсэн" : "Ноорог"}
                </span>
              </div>
            ))}
            {recentRecipes.length === 0 ? <p className="text-sm text-gray-500">Жор хараахан алга.</p> : null}
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-950">Хурдан үйлдэл</h2>
          <div className="mt-4 grid gap-3">
            <QuickLink href="/admin/recipes/new">Жор нэмэх</QuickLink>
            <QuickLink href="/admin/ingredients/new">Орц нэмэх</QuickLink>
            <QuickLink href="/admin/api-test">AI тест хийх</QuickLink>
          </div>
        </section>
      </div>
    </div>
  );
}

function QuickLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link className="rounded-lg bg-orange-500 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-orange-600" href={href}>
      {children}
    </Link>
  );
}
