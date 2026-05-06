import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { createApiSupabaseClient, getAuthenticatedUser } from "../../_supabase";

const profileSchema = z.object({
  age: z.number().int().min(15).max(80).nullable().optional(),
  weight_kg: z.number().min(30).max(200).nullable().optional(),
  height_cm: z.number().min(100).max(250).nullable().optional(),
  activity_level: z.enum(["low", "medium", "high"]).nullable().optional(),
  goal: z.enum(["lose_weight", "gain_weight", "maintain", "fitness", "general"]).nullable().optional(),
  food_style: z.enum(["mongol", "vegan", "vegetarian", "mixed", "any"]).nullable().optional(),
  skill_level: z.enum(["beginner", "intermediate", "advanced"]).nullable().optional(),
  household_size: z.number().int().min(1).max(20).nullable().optional(),
  allergies: z.array(z.string()).optional(),
  conditions: z.array(z.string()).optional(),
  onboarded_at: z.string().nullable().optional(),
});

export async function PUT(request: NextRequest) {
  const supabase = await createApiSupabaseClient(request);
  const user = await getAuthenticatedUser(request, supabase);

  if (!user) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Өгөгдөл буруу байна", details: parsed.error.flatten() }, { status: 422 });
  }

  const update = parsed.data;
  const payload = {
    id: user.id,
    ...update,
    onboarded_at: update.onboarded_at ?? new Date().toISOString(),
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: profile, error } = await (supabase as any)
    .from("user_profiles")
    .upsert(payload)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ profile });
}
