import { createAdminClient } from "@/lib/supabase/server";
import { formatGoal } from "@/lib/utils/format";
import type { Database } from "@/types/database";

type UserRow = Pick<
  Database["public"]["Tables"]["user_profiles"]["Row"],
  "id" | "goal" | "conditions" | "subscription_tier" | "activity_level" | "created_at"
>;

export default async function UsersPage() {
  const supabase = createAdminClient();
  const { data: users } = await supabase
    .from("user_profiles")
    .select("id, goal, conditions, subscription_tier, activity_level, created_at")
    .order("created_at", { ascending: false });
  const rows = (users ?? []) as UserRow[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-950">Хэрэглэгчид</h1>
        <p className="mt-2 text-sm text-gray-600">Нийт хэрэглэгч: {rows.length}</p>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">ID</th>
              <th className="px-4 py-3">Зорилго</th>
              <th className="px-4 py-3">Өвчин</th>
              <th className="px-4 py-3">Subscription</th>
              <th className="px-4 py-3">Бүртгэсэн</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((user) => (
              <tr key={user.id}>
                <td className="px-4 py-3 font-mono text-gray-600">{user.id.slice(0, 8)}...</td>
                <td className="px-4 py-3 text-gray-700">{user.goal ? formatGoal(user.goal) : "—"}</td>
                <td className="px-4 py-3 text-gray-700">{user.conditions.length > 0 ? user.conditions.join(", ") : "—"}</td>
                <td className="px-4 py-3">
                  <span className={user.subscription_tier === "pro" ? "rounded-full bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-700" : "rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600"}>
                    {user.subscription_tier === "pro" ? "Pro" : "Үнэгүй"}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-700">{user.created_at.slice(0, 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {rows.length === 0 ? <div className="p-8 text-center text-sm text-gray-500">Хэрэглэгч хараахан алга.</div> : null}
      </div>
    </div>
  );
}
