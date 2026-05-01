import { redirect } from "next/navigation";
import { ReactNode } from "react";

import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { createClient } from "@/lib/supabase/server";

type AdminLayoutProps = {
  children: ReactNode;
};

export default async function AdminLayout({ children }: AdminLayoutProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen bg-zinc-50">
      <AdminSidebar userEmail={user.email ?? ""} />
      <main className="flex-1 px-8 py-8">{children}</main>
    </div>
  );
}
