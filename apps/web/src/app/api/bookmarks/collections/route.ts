import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Auth" }, { status: 401 });

  const { data, error } = await supabase
    .from("bookmarks")
    .select("collection")
    .eq("user_id", user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const counts = (data ?? []).reduce<Record<string, number>>((acc, row) => {
    const key = row.collection as string;
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  const collections = Object.entries(counts).map(([name, count]) => ({ name, count }));

  return NextResponse.json({ collections });
}
