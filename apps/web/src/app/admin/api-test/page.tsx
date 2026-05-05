"use client";

import { useState } from "react";

import { formatCalories, formatGoal, formatMealType } from "@/lib/utils/format";
import type { Goal, MealType, RecommendResponse } from "@/types/database";

type ProfileState = {
  age: number;
  weight: number;
  goal: Goal;
  conditions: string[];
  meal_type: MealType;
};

type SemanticSearchRecipe = {
  id: string;
  name_mn: string;
  suitable_for: string[];
  similarity: number;
};

type SemanticSearchResponse = {
  recipes?: SemanticSearchRecipe[];
  query?: string;
  error?: string;
};

const conditionOptions = [
  { value: "diabetes", label: "Чихрийн шижин" },
  { value: "hypertension", label: "Цусны даралт" },
  { value: "anemia", label: "Цус багадалт" },
  { value: "weight_loss", label: "Жин хасах нөхцөл" },
];

export default function ApiTestPage() {
  const [profile, setProfile] = useState<ProfileState>({ age: 30, weight: 70, goal: "maintain", conditions: [], meal_type: "lunch" });
  const [result, setResult] = useState<RecommendResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [showRaw, setShowRaw] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResult, setSearchResult] = useState<SemanticSearchResponse | null>(null);
  const recipes = result?.recipes ?? result?.recommendations ?? [];
  const searchRecipes = searchResult?.recipes ?? [];

  function toggleCondition(value: string) {
    setProfile((current) => ({
      ...current,
      conditions: current.conditions.includes(value)
        ? current.conditions.filter((condition) => condition !== value)
        : [...current.conditions, value],
    }));
  }

  async function requestRecommendation() {
    setLoading(true);
    try {
      const res = await fetch("/api/ai/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user: { age: profile.age, weightKg: profile.weight, goal: profile.goal, conditions: profile.conditions },
          meal_type: profile.meal_type,
        }),
      });
      const text = await res.text();
      const data = text ? (JSON.parse(text) as RecommendResponse) : ({ error: "Серверээс хоосон хариу ирлээ" } satisfies RecommendResponse);

      setResult(data);
    } catch {
      setResult({ error: "AI хүсэлт боловсруулахад алдаа гарлаа" });
    } finally {
      setLoading(false);
    }
  }

  async function requestSemanticSearch() {
    const query = searchQuery.trim();

    if (!query) {
      setSearchResult({ error: "Хайлтын үг оруулна уу" });
      return;
    }

    setSearchLoading(true);
    try {
      const res = await fetch("/api/ai/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const text = await res.text();
      const data = text ? (JSON.parse(text) as SemanticSearchResponse) : ({ error: "Серверээс хоосон хариу ирлээ" } satisfies SemanticSearchResponse);

      setSearchResult(data);
    } catch {
      setSearchResult({ error: "Semantic хайлт хийхэд алдаа гарлаа" });
    } finally {
      setSearchLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h1 className="text-lg font-semibold text-gray-950">Хэрэглэгчийн профайл</h1>
        <div className="mt-5 space-y-4">
          <NumberInput label="Нас" value={profile.age} onChange={(age) => setProfile({ ...profile, age })} />
          <NumberInput label="Жин кг" value={profile.weight} onChange={(weight) => setProfile({ ...profile, weight })} />
          <Select label="Зорилго" value={profile.goal} onChange={(goal) => setProfile({ ...profile, goal: goal as Goal })}>
            {(["lose_weight", "gain_weight", "maintain", "fitness"] as Goal[]).map((goal) => <option key={goal} value={goal}>{formatGoal(goal)}</option>)}
          </Select>
          <Select label="Хоолны төрөл" value={profile.meal_type} onChange={(meal_type) => setProfile({ ...profile, meal_type: meal_type as MealType })}>
            {(["breakfast", "lunch", "dinner", "snack"] as MealType[]).map((type) => <option key={type} value={type}>{formatMealType(type)}</option>)}
          </Select>
          <div className="space-y-2">
            <p className="text-sm font-medium text-gray-800">Нөхцөл</p>
            {conditionOptions.map((option) => (
              <label className="flex items-center gap-2 text-sm text-gray-700" key={option.value}>
                <input checked={profile.conditions.includes(option.value)} className="h-4 w-4 accent-orange-500" onChange={() => toggleCondition(option.value)} type="checkbox" />
                {option.label}
              </label>
            ))}
          </div>
          <button className="w-full rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:bg-orange-300" disabled={loading} onClick={requestRecommendation} type="button">
            {loading ? "AI шинжилж байна..." : "AI санал авах"}
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-950">Үр дүн</h2>
        {loading ? <div className="mt-8 text-center text-sm text-gray-500">AI шинжилж байна...</div> : null}
        {!loading && !result ? <div className="mt-8 text-center text-sm text-gray-500">Профайл бөглөж AI санал авна уу</div> : null}
        {!loading && result ? (
          <div className="mt-5 space-y-4">
            {recipes.map((recipe, index) => (
              <article className="rounded-lg border border-gray-200 p-4" key={recipe.id ?? `${recipe.name_mn}-${index}`}>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold text-gray-950">{recipe.name_mn}</h3>
                  {typeof recipe.calories === "number" ? <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-700">{formatCalories(recipe.calories)}</span> : null}
                </div>
                {recipe.reason ? <p className="mt-2 text-sm text-gray-700">{recipe.reason}</p> : null}
                {recipe.tip ? <p className="mt-2 text-sm italic text-gray-500">{recipe.tip}</p> : null}
              </article>
            ))}
            <button className="text-sm font-medium text-orange-600" onClick={() => setShowRaw((value) => !value)} type="button">Raw JSON харах</button>
            {showRaw ? <pre className="overflow-auto rounded-lg bg-gray-950 p-4 text-xs text-gray-50">{JSON.stringify(result, null, 2)}</pre> : null}
          </div>
        ) : null}
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm lg:col-span-2">
        <h2 className="text-lg font-semibold text-gray-950">Semantic хайлт</h2>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <label className="flex-1 text-sm font-medium text-gray-800">
            Хайлтын үг
            <input
              className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-orange-500"
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Чихрийн шижинд тохирох хөнгөн өглөөний хоол"
              type="text"
              value={searchQuery}
            />
          </label>
          <button
            className="self-end rounded-lg bg-orange-500 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:bg-orange-300"
            disabled={searchLoading}
            onClick={requestSemanticSearch}
            type="button"
          >
            {searchLoading ? "Хайж байна..." : "Хайх"}
          </button>
        </div>

        {searchResult?.error ? <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{searchResult.error}</p> : null}
        {!searchLoading && searchResult && !searchResult.error && searchRecipes.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">Ижил төстэй жор олдсонгүй.</p>
        ) : null}
        {searchRecipes.length > 0 ? (
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {searchRecipes.map((recipe) => (
              <article className="rounded-lg border border-gray-200 p-4" key={recipe.id}>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold text-gray-950">{recipe.name_mn}</h3>
                  <span className="shrink-0 rounded-full bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-700">
                    Ижил төстэй байдал: {Math.round(recipe.similarity * 100)}%
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {recipe.suitable_for.map((tag) => (
                    <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600" key={tag}>
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}

function NumberInput({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return <label className="block text-sm font-medium text-gray-800">{label}<input className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-orange-500" min={0} onChange={(event) => onChange(Number(event.target.value))} type="number" value={value} /></label>;
}

function Select(props: { label: string; value: string; onChange: (value: string) => void; children: React.ReactNode }) {
  return <label className="block text-sm font-medium text-gray-800">{props.label}<select className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-orange-500" onChange={(event) => props.onChange(event.target.value)} value={props.value}>{props.children}</select></label>;
}
