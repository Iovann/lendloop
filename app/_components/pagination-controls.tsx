"use client";

import { motion, useReducedMotion } from "motion/react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type LoadStatus =
  | "LoadingFirstPage"
  | "CanLoadMore"
  | "LoadingMore"
  | "Exhausted";

export function ListSkeleton({
  count = 3,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div className="flex flex-col gap-3 motion-safe:animate-pulse">
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className={cn("h-24 rounded-sm", className)} />
      ))}
    </div>
  );
}

export function GridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 motion-safe:animate-pulse">
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className="h-28 rounded-lg" />
      ))}
    </div>
  );
}

export function LoadMoreButton({
  status,
  loadMore,
  pageSize = 6,
}: {
  status: LoadStatus;
  loadMore: (numItems: number) => void;
  pageSize?: number;
}) {
  const reduceMotion = useReducedMotion();

  if (status === "LoadingMore") {
    return (
      <div className="flex justify-center pt-2">
        <Skeleton className="h-11 w-32 rounded-sm motion-safe:animate-pulse" />
      </div>
    );
  }

  if (status !== "CanLoadMore") return null;

  return (
    <div className="flex justify-center pt-2">
      <motion.div
        whileTap={reduceMotion ? undefined : { scale: 0.97 }}
        transition={{ type: "spring", bounce: 0, duration: 0.2 }}
      >
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => loadMore(pageSize)}
        >
          Load more
        </Button>
      </motion.div>
    </div>
  );
}
