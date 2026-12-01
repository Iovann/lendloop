import Link from "next/link";

import { AdminNavLink } from "@/app/_components/admin-nav-link";
import { NotificationCenter } from "@/app/_components/notification-center";
import { SignOutButton } from "@/app/_components/sign-out-button";
import { cn } from "@/lib/utils";

const links = [
  { href: "/tools", label: "All tools", key: "tools" },
  { href: "/my-tools", label: "My tools", key: "my-tools" },
  { href: "/requests", label: "Requests", key: "requests" },
] as const;

export type AccountSection = (typeof links)[number]["key"] | "admin";

export function AccountHeader({ current }: { current: AccountSection }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 py-6">
      <Link
        href="/tools"
        className="font-heading text-xl font-bold uppercase tracking-[0.18em] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        LendLoop
      </Link>
      <nav
        aria-label="Account sections"
        className="flex items-center gap-4 font-mono text-xs uppercase tracking-widest text-muted-foreground"
      >
        {links.map((link) => (
          <Link
            key={link.key}
            href={link.href}
            aria-current={current === link.key ? "page" : undefined}
            className={cn(
              "group/nav relative -mx-2 rounded-sm px-2 py-1.5 transition-[color,transform] duration-200 ease-apple hover:text-foreground active:scale-[0.97] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              current === link.key && "text-foreground",
            )}
          >
            {link.label}
            <span
              aria-hidden="true"
              className={cn(
                "absolute inset-x-2 bottom-0 h-px origin-left scale-x-0 bg-signal transition-transform duration-200 ease-apple group-hover/nav:scale-x-100",
                current === link.key && "scale-x-100",
              )}
            />
          </Link>
        ))}
        <AdminNavLink active={current === "admin"} />
      </nav>
      <div className="flex items-center gap-2">
        <NotificationCenter />
        <SignOutButton />
      </div>
    </header>
  );
}
