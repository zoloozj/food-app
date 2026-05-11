"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";

type AdminSidebarProps = Readonly<{
  userEmail: string;
}>;

type NavItem = {
  href: string;
  label: string;
  icon: string;
  exact?: boolean;
};

const navItems: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "📊", exact: true },
  { href: "/admin/recipes", label: "Жорууд", icon: "🍽️" },
  { href: "/admin/generator", label: "AI Generator", icon: "🤖" },
  { href: "/admin/ingredients", label: "Орцнууд", icon: "🥕" },
  { href: "/admin/users", label: "Хэрэглэгчид", icon: "👥" },
  { href: "/admin/api-test", label: "AI тест", icon: "🧪" },
];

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
    <aside className="flex w-56 flex-col border-r border-gray-200 bg-white px-3 py-5">
      <div className="mb-6 px-3">
        <div className="font-semibold text-gray-900 text-sm">🍽️ Chef AI</div>
        <div className="text-xs text-gray-400 mt-0.5">Admin панел</div>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {navItems.map((item) => {
          const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);

          return (
            <Link
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition",
                isActive ? "bg-orange-50 font-medium text-orange-700" : "text-gray-600 hover:bg-gray-50",
              )}
              href={item.href}
              key={item.href}
            >
              <span aria-hidden="true">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-gray-100 pt-4">
        <p className="mb-3 truncate px-3 text-xs text-gray-500">{userEmail}</p>
        <button
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          onClick={handleSignOut}
          type="button"
        >
          Гарах
        </button>
      </div>
    </aside>
  );
}
