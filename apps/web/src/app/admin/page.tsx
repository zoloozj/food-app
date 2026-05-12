import Link from "next/link";
import type { ReactNode } from "react";

import { createAdminClient } from "@/lib/supabase/server";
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

type RecipeMealInfo = Pick<Database["public"]["Tables"]["recipes"]["Row"], "name_mn" | "meal_type">;

type TopRecipeLog = {
  recipe_id: string | null;
  recipes: RecipeMealInfo | null;
};

type TopRecipeSummary = {
  recipeId: string;
  nameMn: string;
  mealType: RecipeMealInfo["meal_type"];
  count: number;
};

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
  const supabase = createAdminClient();
  const today = new Date().toISOString().split("T")[0];

  const [
    { count: recipeCount },
    { count: userCount },
    { count: publishedCount },
    { count: todayRequests },
    { data },
    { count: dauCount },
    { count: proCount },
    { count: freeCount },
    { data: topRecipesData },
  ] = await Promise.all([
    supabase.from("recipes").select("*", { count: "exact", head: true }),
    supabase.from("user_profiles").select("*", { count: "exact", head: true }),
    supabase.from("recipes").select("*", { count: "exact", head: true }).eq("is_published", true),
    supabase.from("ai_request_logs").select("*", { count: "exact", head: true }).gte("created_at", today),
    supabase.from("recipes").select("name_mn, meal_type, is_published, created_at").order("created_at", { ascending: false }).limit(5),
    supabase.from("meal_logs").select("user_id", { count: "exact", head: true }).gte("created_at", `${today}T00:00:00`),
    supabase.from("user_profiles").select("*", { count: "exact", head: true }).eq("subscription_tier", "pro"),
    supabase.from("user_profiles").select("*", { count: "exact", head: true }).eq("subscription_tier", "free"),
    supabase.from("meal_logs").select("recipe_id, recipes(name_mn, meal_type)").limit(200),
  ]);
  const recentRecipes = (data ?? []) as RecentRecipe[];
  const topRecipeLogs = (topRecipesData ?? []) as TopRecipeLog[];
  const topRecipes = Array.from(
    topRecipeLogs
      .reduce((recipesById, log) => {
        if (!log.recipe_id || !log.recipes) {
          return recipesById;
        }

        const currentRecipe = recipesById.get(log.recipe_id);

        if (currentRecipe) {
          currentRecipe.count += 1;
          return recipesById;
        }

        recipesById.set(log.recipe_id, {
          recipeId: log.recipe_id,
          nameMn: log.recipes.name_mn,
          mealType: log.recipes.meal_type,
          count: 1,
        });

        return recipesById;
      }, new Map<string, TopRecipeSummary>())
      .values(),
  )
    .sort((left, right) => right.count - left.count)
    .slice(0, 10);
  const subscriptionTotal = (proCount ?? 0) + (freeCount ?? 0);
  const proPercent = subscriptionTotal > 0 ? Math.round(((proCount ?? 0) / subscriptionTotal) * 100) : 0;
  const freePercent = subscriptionTotal > 0 ? 100 - proPercent : 0;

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
        <StatCard icon="📅" label="Өдрийн идэвхтэй" value={dauCount ?? 0} />
        <StatCard icon="⭐" label="Pro хэрэглэгч" value={proCount ?? 0} />
        <StatCard icon="🆓" label="Үнэгүй хэрэглэгч" value={freeCount ?? 0} />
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

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-950">Subscription харьцаа</h2>
          <div className="mt-5">
            <div className="flex items-center justify-between text-sm font-medium">
              <span className="text-orange-700">Pro — {proPercent}%</span>
              <span className="text-gray-500">Үнэгүй — {freePercent}%</span>
            </div>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-gray-200" aria-label={`Pro ${proPercent}%, Үнэгүй ${freePercent}%`}>
              <div className="h-full rounded-full bg-orange-500" style={{ width: `${proPercent}%` }} />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-950">Хамгийн их хэрэглэгддэг хоол</h2>
          {topRecipes.length > 0 ? (
            <ol className="mt-4 space-y-3">
              {topRecipes.map((recipe, index) => (
                <li className="flex items-center justify-between gap-3 border-b border-gray-100 pb-3 last:border-0 last:pb-0" key={recipe.recipeId}>
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-50 text-sm font-semibold text-orange-700">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-gray-950">{recipe.nameMn}</p>
                      <span className="mt-1 inline-flex rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                        {formatMealType(recipe.mealType)}
                      </span>
                    </div>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-gray-700">{recipe.count} удаа</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-sm text-gray-500">Энд одоо хоолны лог байхгүй байна</p>
          )}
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
