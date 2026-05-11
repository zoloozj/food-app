import { NextResponse, type NextRequest } from "next/server";

import { createApiSupabaseClient, getAuthenticatedUser } from "../../_supabase";

export async function GET(req: NextRequest) {
  const supabase = await createApiSupabaseClient(req);
  const user = await getAuthenticatedUser(req, supabase);
  if (!user) return NextResponse.json({ error: "Auth" }, { status: 401 });

  const { data, error } = await supabase
    .from("bookmarks")
    .select("collection")
    .eq("user_id", user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const counts = (data ?? []).reduce<Record<string, number>>((acc, row) => {
    const key = (row as { collection: string }).collection;
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  const collections = Object.entries(counts).map(([name, count]) => ({ name, count }));

  return NextResponse.json({ collections });
}
