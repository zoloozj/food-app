import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function DELETE() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return Response.json({ error: "Auth required" }, { status: 401 });
  }

  const admin = await createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(user.id);

  if (error) {
    return Response.json({ error: "Delete failed" }, { status: 500 });
  }

  return Response.json({ success: true });
}
