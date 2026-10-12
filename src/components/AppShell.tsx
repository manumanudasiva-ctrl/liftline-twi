"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BarChart3, Camera, Dumbbell, House, Settings, UserRound } from "lucide-react";

type AppShellProps = {
  children: ReactNode;
  username: string;
};

const navItems = [
  { label: "Feed", href: "/feed", icon: House },
  { label: "Log", href: "/log", icon: Dumbbell },
  { label: "Check-in", href: "/checkin", icon: Camera },
  { label: "Compare", href: "/compare", icon: BarChart3 },
] as const;

export default function AppShell({ children, username }: AppShellProps) {
  const pathname = usePathname();
  const meHref = `/u/${username}`;
  const allNavItems = [...navItems, { label: "Me", href: meHref, icon: UserRound }];
  const activeIndex = allNavItems.findIndex((item) => pathname === item.href || (item.label === "Me" && pathname.startsWith("/u/")));

  return (
    <div className="min-h-screen bg-zinc-950">
      <header className="mx-auto flex w-full max-w-[480px] items-center justify-between px-4 pb-3 pt-5">
        <Link className="text-xl font-black tracking-[-0.04em] text-zinc-100" href="/feed">
          Lift<span className="text-lime-400">Line</span>
        </Link>
        <Link className="flex min-h-11 items-center gap-2 rounded-xl px-3 py-2 text-sm text-zinc-400 hover:text-zinc-100" href="/settings">
          <Settings size={17} aria-hidden="true" />
          <span className="sr-only">Settings</span>
        </Link>
      </header>

      <main className="mx-auto w-full max-w-[480px] px-4 pb-28">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur" aria-label="Main navigation">
        <div className="relative mx-auto grid max-w-[480px] grid-cols-5 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
          <span className={`nav-pill pointer-events-none absolute left-2 top-2 h-11 w-[calc((100%-1rem)/5)] rounded-xl bg-lime-400/10 transition-[transform,opacity] duration-300 ${activeIndex < 0 ? "opacity-0" : "opacity-100"}`} data-testid="nav-pill" style={{ transform: `translateX(${Math.max(activeIndex, 0) * 100}%)` }} aria-hidden="true" />
          {allNavItems.map((item) => {
            const isActive = pathname === item.href || (item.label === "Me" && pathname.startsWith("/u/"));
            const Icon = item.icon;
            return (
              <Link
                className={`relative z-10 flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-xs font-medium transition ${isActive ? "text-lime-400" : "text-zinc-500 hover:text-zinc-200"}`}
                href={item.href}
                key={item.label}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon size={20} strokeWidth={isActive ? 2.5 : 2} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
