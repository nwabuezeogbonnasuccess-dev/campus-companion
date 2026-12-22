"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, House, Map, Menu, Store, type LucideIcon } from "lucide-react";
import { LogoMark } from "@/components/LogoMark";
import { brand } from "@/lib/brand";
import { isActive, tabs, type Tab } from "@/lib/nav";

const icons: Record<Tab["icon"], LucideIcon> = {
  home: House,
  map: Map,
  freshers: BookOpen,
  services: Store,
  more: Menu,
};

// Phones: a menu fixed to the bottom of the screen, within thumb reach.
// Computers: the same menu across the top.
export function AppNav() {
  const pathname = usePathname();
  if (pathname === "/unlock") return null; // nothing to visit until the code is typed

  return (
    <>
      <header className="sticky top-0 z-40 hidden border-b border-line bg-page/95 backdrop-blur lg:block">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-8">
          <Link href="/" className="flex items-center gap-2.5 font-display text-lg font-semibold tracking-tight">
            <LogoMark />
            {brand.name}
          </Link>
          <nav aria-label="Main">
            <ul className="flex gap-1">
              {tabs.map((tab) => {
                const Icon = icons[tab.icon];
                const active = isActive(tab, pathname);
                return (
                  <li key={tab.href}>
                    <Link
                      href={tab.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                        active ? "bg-surface text-sunrise-ink" : "text-muted hover:text-ink"
                      }`}
                    >
                      <Icon aria-hidden size={18} strokeWidth={2.25} />
                      {tab.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </header>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-page/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <ul className="mx-auto flex max-w-lg">
          {tabs.map((tab) => {
            const Icon = icons[tab.icon];
            const active = isActive(tab, pathname);
            return (
              <li key={tab.href} className="flex-1">
                <Link
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${
                    active ? "text-sunrise-ink" : "text-muted"
                  }`}
                >
                  <Icon aria-hidden size={22} strokeWidth={active ? 2.5 : 2} />
                  {tab.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
