"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { Home, BookOpen, Brain, LineChart, Settings, LogOut } from "lucide-react";
import AIOrb from "./AIOrb";

const NAV = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/subjects", label: "My Subjects", icon: BookOpen },
  { href: "/evaluate", label: "Evaluate Me", icon: Brain },
  { href: "/progress", label: "My Progress", icon: LineChart },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <div className="flex min-h-screen w-full">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-r border-white/[0.06] bg-surface/40 px-5 py-6 backdrop-blur-glass md:flex">
        <div>
          <Link href="/home" className="mb-10 flex items-center gap-2 px-2">
            <AIOrb size={16} />
            <span className="text-lg font-semibold tracking-tight">Ecole</span>
          </Link>
          <nav className="flex flex-col gap-1">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(href + "/");
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
                    active
                      ? "bg-accent/10 text-accent shadow-glow"
                      : "text-ink-muted hover:bg-white/[0.04] hover:text-ink"
                  }`}
                >
                  <Icon size={18} strokeWidth={2} />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex flex-col gap-1">
          <Link
            href="/settings"
            className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-ink-muted transition-colors hover:bg-white/[0.04] hover:text-ink"
          >
            <Settings size={18} />
            Settings
          </Link>
          <div className="mt-2 flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] px-4 py-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/15 text-sm font-semibold text-accent">
              {session?.user?.name?.[0]?.toUpperCase() ?? "?"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{session?.user?.name ?? "Student"}</p>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="text-ink-muted transition-colors hover:text-weak"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="min-h-screen w-full flex-1 pb-24 md:pb-0">{children}</main>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-white/[0.06] bg-surface/80 px-2 py-2 backdrop-blur-glass md:hidden">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium ${
                active ? "text-accent" : "text-ink-muted"
              }`}
            >
              <Icon size={20} />
              {label.split(" ")[0]}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
