"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Users, QrCode, Calculator, History } from "lucide-react";

const tabs = [
  { label: "Groups", href: "/protected", icon: Users },
  { label: "Scan", href: "/protected/scan", icon: QrCode },
  { label: "Calc", href: "/protected/calculator", icon: Calculator },
  { label: "History", href: "/protected/history", icon: History },
];

export function BottomNav() {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/protected" ? pathname === "/protected" : pathname.startsWith(href);

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 w-full max-w-md mx-auto border-t border-border dark:border-zinc-800 bg-background/80 backdrop-blur-md dark:bg-zinc-950/80">
      <div className="flex h-16 items-stretch justify-around">
        {tabs.map((tab) => {
          const active = isActive(tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex flex-1 flex-col items-center justify-center gap-1 transition-colors ${
                active ? "text-primary font-semibold" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-6 w-6" />
              <span className="text-xs font-medium">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
