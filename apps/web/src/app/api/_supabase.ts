import { createClient as createSupabaseClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";

import { createClient as createServerSupabaseClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

function getBearerToken(request: NextRequest): string | null {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  return authorization.slice("Bearer ".length).trim() || null;
}

export async function createApiSupabaseClient(request: NextRequest): Promise<SupabaseClient<Database>> {
  const token = getBearerToken(request);

  if (!token) {
    return createServerSupabaseClient();
  }

  return createSupabaseClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "", {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });
}

export async function getAuthenticatedUser(request: NextRequest, supabase: SupabaseClient<Database>): Promise<User | null> {
  const token = getBearerToken(request);

  if (token) {
    const {
      data: { user },
    } = await supabase.auth.getUser(token);

    return user;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user;
}
