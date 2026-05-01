"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { createClient } from "@/lib/supabase/client";

type AdminSidebarProps = {
  userEmail: string;
};

const navigationItems = [
  { label: "Dashboard", href: "/admin" },
  { label: "Жорууд", href: "/admin/recipes" },
  { label: "Орцнууд", href: "/admin/ingredients" },
  { label: "Хэрэглэгчид", href: "/admin/users" },
  { label: "AI тест", href: "/admin/api-test" },
] as const;

export function AdminSidebar({ userEmail }: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="flex min-h-screen w-64 flex-col border-r border-zinc-200 bg-white px-4 py-6">
      <div className="mb-8 px-2">
        <p className="text-lg font-semibold text-zinc-950">Food Admin</p>
        <p className="mt-1 truncate text-sm text-zinc-500">{userEmail}</p>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {navigationItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(`${item.href}/`));

          return (
            <Link
              className={`rounded-md px-3 py-2 text-sm font-medium transition ${
                isActive ? "bg-orange-50 text-orange-700" : "text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950"
              }`}
              href={item.href}
              key={item.href}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <button
        className="mt-6 rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700"
        onClick={handleSignOut}
        type="button"
      >
        Гарах
      </button>
    </aside>
  );
}
