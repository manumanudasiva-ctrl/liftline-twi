"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type AppShellProps = {
  children: ReactNode;
  username: string;
};

const navItems = [
  { label: "Feed", href: "/feed", icon: "◉" },
  { label: "Log", href: "/log", icon: "+" },
  { label: "Check-in", href: "/checkin", icon: "✓" },
  { label: "Compare", href: "/compare", icon: "↕" },
  { label: "Insights", href: "/insights", icon: "✦" },
] as const;

export default function AppShell({ children, username }: AppShellProps) {
  const pathname = usePathname();
  const meHref = `/u/${username}`;

  return (
    <div className="min-h-screen bg-zinc-950">
      <header className="mx-auto flex w-full max-w-[480px] items-center justify-between px-4 pb-3 pt-5">
        <Link className="text-lg font-semibold tracking-tight text-zinc-100" href="/feed">
          Lift<span className="text-lime-400">Line</span>
        </Link>
        <Link className="min-h-11 rounded-lg px-3 py-2 text-sm text-zinc-400 hover:text-zinc-100" href="/settings">
          Settings
        </Link>
      </header>

      <main className="mx-auto w-full max-w-[480px] px-4 pb-28">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur" aria-label="Main navigation">
        <div className="mx-auto grid max-w-[480px] grid-cols-6 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
          {[...navItems, { label: "Me", href: meHref, icon: "●" }].map((item) => {
            const isActive = pathname === item.href || (item.label === "Me" && pathname.startsWith("/u/"));
            return (
              <Link
                className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-xs font-medium transition ${isActive ? "text-lime-400" : "text-zinc-500 hover:text-zinc-200"}`}
                href={item.href}
                key={item.label}
                aria-current={isActive ? "page" : undefined}
              >
                <span className="text-base leading-5" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
