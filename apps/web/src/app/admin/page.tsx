import { createClient } from "@/lib/supabase/server";

type StatCardProps = {
  label: string;
  value: number | string;
};

function StatCard({ label, value }: StatCardProps) {
  return (
    <div className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-zinc-200">
      <p className="text-sm font-medium text-zinc-500">{label}</p>
      <p className="mt-3 text-3xl font-semibold text-zinc-950">{value}</p>
    </div>
  );
}

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  const [{ count: recipeCount }, { count: userCount }] = await Promise.all([
    supabase.from("recipes").select("id", { count: "exact", head: true }),
    supabase.from("user_profiles").select("id", { count: "exact", head: true }),
  ]);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-zinc-950">Хянах самбар</h1>
        <p className="mt-2 text-sm text-zinc-600">Системийн үндсэн үзүүлэлтүүд</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Нийт жор" value={recipeCount ?? 0} />
        <StatCard label="Нийт хэрэглэгч" value={userCount ?? 0} />
        <StatCard label="Өнөөдрийн хүсэлт" value="—" />
        <StatCard label="Pro хэрэглэгч" value="—" />
      </div>
    </div>
  );
}
