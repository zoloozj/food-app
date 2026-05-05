import { createAdminClient } from "@/lib/supabase/server";

type RateLimitResult = {
  allowed: boolean;
  remaining: number;
};

function getDailyLimit(subscriptionTier?: string | null): number {
  if (subscriptionTier === "pro" || subscriptionTier === "business") {
    return 999;
  }

  const parsedLimit = Number.parseInt(process.env.FREE_TIER_DAILY_LIMIT ?? "10", 10);
  return Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : 10;
}

function getTodayStart(): string {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
}

export async function checkRateLimit(userId: string): Promise<RateLimitResult> {
  const supabase = await createAdminClient();

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("subscription_tier")
    .eq("id", userId)
    .maybeSingle();

  const limit = getDailyLimit(profile?.subscription_tier);

  const { count } = await supabase
    .from("ai_request_logs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", getTodayStart());

  const used = count ?? 0;
  const remaining = Math.max(limit - used, 0);

  return {
    allowed: used < limit,
    remaining,
  };
}

export async function logAiRequest(userId: string, endpoint: string): Promise<void> {
  const supabase = await createAdminClient();

  await supabase.from("ai_request_logs").insert({
    user_id: userId,
    endpoint,
  });
}
