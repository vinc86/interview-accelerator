"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/warroom", label: "War Room" },
  { href: "/labs", label: "Labs" },
  { href: "/patterns", label: "Patterns" },
];

export function AppNav() {
  const pathname = usePathname();

  return (
    <div className="hidden items-center gap-1 sm:flex">
      {NAV_ITEMS.map((item) => {
        const isActive = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
              isActive
                ? "bg-surface-muted text-text-primary"
                : "text-text-secondary hover:bg-surface-muted hover:text-text-primary"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
