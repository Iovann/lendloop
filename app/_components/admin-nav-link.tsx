"use client";

import Link from "next/link";
import { Authenticated, useQuery } from "convex/react";

import { api } from "@/convex/_generated/api";
import { cn } from "@/lib/utils";

export function AdminNavLink({ active }: { active: boolean }) {
  return (
    <Authenticated>
      <AdminNavLinkInner active={active} />
    </Authenticated>
  );
}

function AdminNavLinkInner({ active }: { active: boolean }) {
  const me = useQuery(api.users.me);
  if (me?.role !== "admin") return null;

  return (
    <Link
      href="/admin"
      aria-current={active ? "page" : undefined}
      className={cn(
        "group/nav relative -mx-2 rounded-sm px-2 py-1.5 transition-[color,transform] duration-200 ease-apple hover:text-foreground active:scale-[0.97] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        active && "text-foreground",
      )}
    >
      Admin
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-x-2 bottom-0 h-px origin-left scale-x-0 bg-signal transition-transform duration-200 ease-apple group-hover/nav:scale-x-100",
          active && "scale-x-100",
        )}
      />
    </Link>
  );
}
