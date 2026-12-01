"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Authenticated,
  useMutation,
  usePaginatedQuery,
  useQuery,
} from "convex/react";
import { ArrowUpRight, Bell, Check, XIcon } from "lucide-react";

import {
  ListSkeleton,
  LoadMoreButton,
} from "@/app/_components/pagination-controls";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { FieldError } from "@/components/ui/field";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import type { NotificationKind } from "@/convex/lib";
import { cn } from "@/lib/utils";

const notificationMeta: Record<
  NotificationKind,
  { badge: string; ruleClassName: string; summary: (toolName: string) => string }
> = {
  request_received: {
    badge: "NEW REQUEST",
    ruleClassName: "border-solid border-foreground text-foreground",
    summary: (toolName) => `A neighbour asked to borrow ${toolName}.`,
  },
  request_approved: {
    badge: "APPROVED",
    ruleClassName: "border-solid border-patina text-patina",
    summary: (toolName) => `Your request for ${toolName} was approved.`,
  },
  request_refused: {
    badge: "REFUSED",
    ruleClassName: "border-dotted border-rust text-rust",
    summary: (toolName) => `Your request for ${toolName} was declined.`,
  },
  loan_returned: {
    badge: "RETURNED",
    ruleClassName: "border-solid border-muted-foreground text-muted-foreground",
    summary: (toolName) => `${toolName} has been marked returned.`,
  },
  loan_overdue: {
    badge: "OVERDUE",
    ruleClassName: "border-dashed border-rust text-rust",
    summary: (toolName) => `${toolName} is past its due date.`,
  },
};

function utcDate(timestamp: number): string {
  return new Date(timestamp).toISOString().slice(0, 10);
}

export function NotificationCenter() {
  return (
    <Authenticated>
      <NotificationProfileCheck />
    </Authenticated>
  );
}

function NotificationProfileCheck() {
  const profile = useQuery(api.users.me);
  if (!profile) return null;
  return <NotificationSheet />;
}

function NotificationSheet() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const unreadCount = useQuery(api.notifications.unreadCount) ?? 0;
  const markRead = useMutation(api.notifications.markRead);
  const markAllRead = useMutation(api.notifications.markAllRead);
  const { results, status, loadMore } = usePaginatedQuery(
    api.notifications.list,
    {},
    { initialNumItems: 8 },
  );

  const countLabel = unreadCount >= 100 ? "99+" : String(unreadCount);

  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Action failed");
    }
  }

  async function openRequestRow(
    notificationId: Id<"notifications">,
    isUnread: boolean,
  ) {
    if (isUnread) {
      await run(() => markRead({ notificationId }));
    }
    setOpen(false);
  }

  return (
    <Drawer swipeDirection="right" open={open} onOpenChange={setOpen}>
      <DrawerTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            className="relative size-11 transition-colors duration-200 ease-apple"
            aria-label={
              unreadCount > 0
                ? `Notifications (${countLabel} unread)`
                : "Notifications"
            }
          />
        }
      >
        <Bell className="size-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 rounded-sm bg-signal px-1.5 py-0.5 font-mono text-[11px] font-medium leading-none tabular-nums text-accent-foreground">
            {countLabel}
          </span>
        )}
      </DrawerTrigger>

      <DrawerContent className="rounded-none border-l border-border bg-card data-[swipe-axis=x]:[--drawer-content-width:min(94vw,34rem)] data-[swipe-axis=x]:sm:[--drawer-content-width:34rem]">
        <DrawerHeader className="gap-3 border-b border-border p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-muted-foreground">
                Activity
              </p>
              <DrawerTitle className="mt-2 font-heading text-3xl font-bold uppercase tracking-tight">
                Notifications
              </DrawerTitle>
              <DrawerDescription className="mt-1 text-sm text-muted-foreground">
                Requests, decisions, and return reminders.
              </DrawerDescription>
            </div>
            <DrawerClose
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11 shrink-0"
                />
              }
            >
              <XIcon className="size-4" />
              <span className="sr-only">Close</span>
            </DrawerClose>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="font-mono text-xs uppercase tracking-widest tabular-nums text-muted-foreground">
              {unreadCount > 0 ? `${countLabel} unread` : "All caught up"}
            </span>
            {unreadCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="min-h-11 gap-1.5"
                onClick={() => run(() => markAllRead({}))}
              >
                <Check className="size-3.5" />
                Mark all read
              </Button>
            )}
          </div>
        </DrawerHeader>

        <div className="flex flex-1 flex-col overflow-y-auto">
          {error && (
            <div className="border-b border-border px-6 py-3">
              <FieldError errors={[{ message: error }]} />
            </div>
          )}

          {status === "LoadingFirstPage" ? (
            <div className="p-6">
              <ListSkeleton count={4} className="h-20" />
            </div>
          ) : results.length === 0 ? (
            <div className="p-6">
              <Empty className="border">
                <EmptyHeader>
                  <EmptyTitle>No notifications yet</EmptyTitle>
                  <EmptyDescription>
                    Borrow requests, approvals, and overdue reminders appear here.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-border">
                {results.map((item) => {
                  const meta = notificationMeta[item.kind];
                  const isUnread = item.readAt === undefined;
                  return (
                    <li
                      key={item._id}
                      className={cn(
                        "flex flex-col gap-3 px-6 py-5 transition-colors duration-150",
                        isUnread
                          ? "border-l-2 border-l-signal bg-background/70"
                          : "bg-card",
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <span
                            className={cn(
                              "inline-flex border-b-2 pb-1 font-mono text-xs font-medium uppercase tracking-[0.18em]",
                              meta.ruleClassName,
                            )}
                          >
                            {meta.badge}
                          </span>
                          {isUnread && (
                            <span className="font-mono text-xs font-medium uppercase tracking-widest text-signal">
                              New
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-xs tabular-nums text-muted-foreground">
                          {utcDate(item._creationTime)}
                        </span>
                      </div>

                      <p className="text-[15px] leading-relaxed text-foreground">
                        {meta.summary(item.toolName)}
                      </p>

                      <div className="flex flex-wrap items-center gap-3">
                        <Link
                          href="/requests"
                          onClick={() => openRequestRow(item._id, isUnread)}
                          className="inline-flex min-h-11 items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-foreground underline underline-offset-4 transition-colors duration-200 ease-apple hover:text-signal focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                        >
                          View request
                          <ArrowUpRight className="size-3.5" />
                        </Link>
                        {isUnread && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="min-h-11 text-muted-foreground hover:text-foreground"
                            onClick={() =>
                              run(() => markRead({ notificationId: item._id }))
                            }
                          >
                            Mark read
                          </Button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
              {(status === "CanLoadMore" || status === "LoadingMore") && (
                <div className="border-t border-border p-6">
                  <LoadMoreButton
                    status={status}
                    loadMore={loadMore}
                    pageSize={8}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
