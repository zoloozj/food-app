import { createAdminClient } from "@/lib/supabase/server";

const LIMITS: Record<string, { free: number; pro: number }> = {
  "/api/ai/recommend": { free: 10, pro: 100 },
  "/api/ai/explain": { free: 20, pro: 200 },
  "/api/ai/chat": { free: 30, pro: 300 },
  "/api/ai/search": { free: 30, pro: 200 },
  "/api/ai/fridge": { free: 0, pro: 50 },
  "/api/ai/meal-plan": { free: 0, pro: 10 },
};

type RateLimitProfile = {
  subscription_tier: string | null;
  subscription_expires_at: string | null;
};

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  isPro: boolean;
  proRequired: boolean;
}

function getTodayStart(): string {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
}

function getResetTime(): string {
  const tomorrow = new Date();
  tomorrow.setUTCHours(24, 0, 0, 0);
  return tomorrow.toISOString();
}

function isActiveProProfile(profile: RateLimitProfile | null): boolean {
  if (!profile || (profile.subscription_tier !== "pro" && profile.subscription_tier !== "business")) {
    return false;
  }

  return !profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date();
}

export async function checkRateLimit(userId: string, endpoint: string): Promise<RateLimitResult> {
  const supabase = createAdminClient();

  const { data } = await supabase
    .from("user_profiles")
    .select("subscription_tier, subscription_expires_at")
    .eq("id", userId)
    .maybeSingle();

  const profile = data as RateLimitProfile | null;
  const isPro = isActiveProProfile(profile);
  const config = LIMITS[endpoint];

  if (!config) {
    return {
      allowed: true,
      remaining: 999,
      limit: 999,
      isPro,
      proRequired: false,
    };
  }

  const dailyLimit = isPro ? config.pro : config.free;

  if (dailyLimit === 0) {
    return {
      allowed: false,
      remaining: 0,
      limit: 0,
      isPro,
      proRequired: true,
    };
  }

  const { count } = await supabase
    .from("ai_request_logs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("endpoint", endpoint)
    .gte("created_at", getTodayStart());

  const used = count ?? 0;
  const remaining = Math.max(0, dailyLimit - used);

  return {
    allowed: used < dailyLimit,
    remaining,
    limit: dailyLimit,
    isPro,
    proRequired: false,
  };
}

export async function logAiRequest(userId: string, endpoint: string): Promise<void> {
  const supabase = createAdminClient();

  await supabase.from("ai_request_logs").insert({
    user_id: userId,
    endpoint,
  });
}

export function rateLimitErrorResponse(result: RateLimitResult): Response {
  if (result.proRequired) {
    return Response.json(
      {
        error: "Pro эрх шаардлагатай",
        message: "Энэ үйлдлийг Pro хэрэглэгч ашиглах боломжтой",
        upgrade_url: "/upgrade",
      },
      { status: 403 },
    );
  }

  const reset = getResetTime();

  return Response.json(
    {
      error: "Өдрийн хязгаарт хүрлээ",
      message: `Та өдөрт ${result.limit} удаа ашиглах боломжтой. Маргааш дахин туршина уу.`,
      remaining: 0,
      limit: result.limit,
      reset_at: reset,
    },
    {
      status: 429,
      headers: {
        "X-RateLimit-Limit": result.limit.toString(),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": reset,
      },
    },
  );
}
