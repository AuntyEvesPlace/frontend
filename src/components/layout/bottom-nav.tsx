"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navLinks } from "@/components/layout/nav-links";
import { useAuth } from "@/components/providers/auth-provider";
import { cn } from "@/lib/utils";

/** The pages, always in reach on phones. Wider screens have them in the navbar. */
export function BottomNav() {
  const pathname = usePathname();
  const { isAdmin } = useAuth();

  return (
    <nav
      aria-label="Pages"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {navLinks(isAdmin).map(({ href, label, icon: Icon }) => {
        const current = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[13px]",
              current ? "font-semibold text-maroon" : "font-medium text-stone-600",
            )}
          >
            <Icon className="h-6 w-6" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
