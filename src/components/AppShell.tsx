"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { CalendarCheck, ChartNoAxesCombined, House, Plus } from "lucide-react";
import Avatar from "@/components/Avatar";
import CreateSheet from "@/components/CreateSheet";
import { isPrimaryNavActive, type PrimaryNavKey } from "@/lib/navigation";
import type { ProofVisibility } from "@/lib/proof-visibility";

type AppShellProps = {
  children: ReactNode;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  defaultVisibility: ProofVisibility;
  streak: number;
};

const navItems = [
  { key: "home", label: "Home", href: "/feed", icon: House },
  { key: "plan", label: "Plan", href: "/plan", icon: CalendarCheck },
  { key: "progress", label: "Progress", href: "/progress", icon: ChartNoAxesCombined },
] as const;

export default function AppShell({ children, username, displayName, avatarUrl, defaultVisibility, streak }: AppShellProps) {
  const pathname = usePathname();
  const [createOpen, setCreateOpen] = useState(false);
  const createButtonRef = useRef<HTMLButtonElement>(null);
  const meHref = `/u/${username}`;
  return (
    <div className="min-h-screen bg-bg">
      <main className="mx-auto w-full max-w-[480px] px-4 pb-28 pt-[max(0px,env(safe-area-inset-top))]">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-bg backdrop-blur" aria-label="Main navigation">
        <div className="mx-auto grid max-w-[480px] grid-cols-5 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
          {navItems.slice(0, 2).map((item) => {
            const isActive = isPrimaryNavActive(item.key as PrimaryNavKey, pathname, username);
            const Icon = item.icon;
            return (
              <Link
                className={`relative flex min-h-11 flex-col items-center justify-center gap-0.5 px-1 text-xs font-medium transition-colors before:absolute before:left-1/2 before:top-0 before:h-[3px] before:w-5 before:-translate-x-1/2 before:rounded-full ${isActive ? "text-primary before:bg-accent" : "text-muted before:bg-transparent hover:text-primary"}`}
                href={item.href}
                key={item.label}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon className={isActive ? "text-accent" : undefined} size={20} strokeWidth={2} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <button ref={createButtonRef} className="relative flex min-h-11 flex-col items-center justify-center gap-0.5 px-1 text-xs font-medium text-muted" type="button" aria-haspopup="dialog" aria-expanded={createOpen} onClick={() => setCreateOpen(true)}>
            <span className="flex h-11 w-14 items-center justify-center rounded-2xl bg-accent text-bg shadow-[0_8px_24px_rgb(var(--accent)/0.18)]"><Plus size={26} strokeWidth={2.4} aria-hidden="true" /></span>
            <span className="sr-only">Create</span>
          </button>
          {navItems.slice(2).map((item) => {
            const isActive = isPrimaryNavActive(item.key as PrimaryNavKey, pathname, username);
            const Icon = item.icon;
            return (
              <Link className={`relative flex min-h-11 flex-col items-center justify-center gap-0.5 px-1 text-xs font-medium transition-colors before:absolute before:left-1/2 before:top-0 before:h-[3px] before:w-5 before:-translate-x-1/2 before:rounded-full ${isActive ? "text-primary before:bg-accent" : "text-muted before:bg-transparent hover:text-primary"}`} href={item.href} key={item.label} aria-current={isActive ? "page" : undefined}>
                <Icon className={isActive ? "text-accent" : undefined} size={20} strokeWidth={2} aria-hidden="true" /><span>{item.label}</span>
              </Link>
            );
          })}
          <Link className={`relative flex min-h-11 flex-col items-center justify-center gap-0.5 px-1 text-xs font-medium transition-colors before:absolute before:left-1/2 before:top-0 before:h-[3px] before:w-5 before:-translate-x-1/2 before:rounded-full ${isPrimaryNavActive("profile", pathname, username) ? "text-primary before:bg-accent" : "text-muted before:bg-transparent hover:text-primary"}`} href={meHref} aria-current={isPrimaryNavActive("profile", pathname, username) ? "page" : undefined}>
            <Avatar className={isPrimaryNavActive("profile", pathname, username) ? "ring-2 ring-accent ring-offset-2 ring-offset-bg" : ""} name={displayName} src={avatarUrl} size={28} /><span>Profile</span>
          </Link>
        </div>
      </nav>
      {createOpen && <CreateSheet defaultVisibility={defaultVisibility} onClose={() => setCreateOpen(false)} returnFocusRef={createButtonRef} streak={streak} />}
    </div>
  );
}
