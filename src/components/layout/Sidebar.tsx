"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";
import {
  MessageSquare,
  Users,
  Zap,
  BarChart2,
  Settings,
  LogOut,
  Building2,
  BookOpen,
  Radio,
} from "lucide-react";

interface SidebarProps {
  user: { id: string; email: string; name: string | null; avatarUrl: string | null };
}

const navItems = [
  { href: "/brands", icon: Building2, label: "Markalar" },
];

const brandNavItems = [
  { href: "inbox", icon: MessageSquare, label: "Inbox" },
  { href: "contacts", icon: Users, label: "Contacts" },
  { href: "flows", icon: Zap, label: "Flows" },
  { href: "rules", icon: BookOpen, label: "Kurallar" },
  { href: "broadcasts", icon: Radio, label: "Broadcast" },
  { href: "analytics", icon: BarChart2, label: "Analitik" },
  { href: "settings", icon: Settings, label: "Ayarlar" },
];

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  // Extract brandId from path if present
  const brandMatch = pathname.match(/\/brands\/([^/]+)/);
  const brandId = brandMatch?.[1];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  return (
    <aside className="w-60 bg-gray-900 border-r border-gray-800 flex flex-col shrink-0">
      {/* Logo */}
      <div className="px-5 py-4 border-b border-gray-800">
        <Link href="/brands" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center shrink-0">
            <MessageSquare className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-white text-base">Dmflow</span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {/* Top level */}
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ${
                isActive
                  ? "bg-indigo-600/20 text-indigo-400"
                  : "text-gray-400 hover:text-white hover:bg-gray-800"
              }`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}

        {/* Brand-specific navigation */}
        {brandId && (
          <>
            <div className="pt-3 pb-1 px-3">
              <p className="text-xs text-gray-600 uppercase tracking-wider">Marka</p>
            </div>
            {brandNavItems.map((item) => {
              const href = `/brands/${brandId}/${item.href}`;
              const isActive = pathname.startsWith(href);
              return (
                <Link
                  key={item.href}
                  href={href}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ${
                    isActive
                      ? "bg-indigo-600/20 text-indigo-400"
                      : "text-gray-400 hover:text-white hover:bg-gray-800"
                  }`}
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </>
        )}
      </nav>

      {/* User */}
      <div className="px-3 py-4 border-t border-gray-800">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center shrink-0 text-xs font-bold text-white">
            {(user.name || user.email)[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-white truncate">{user.name || "Kullanıcı"}</p>
            <p className="text-xs text-gray-500 truncate">{user.email}</p>
          </div>
          <button onClick={handleLogout} className="text-gray-500 hover:text-white transition">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
