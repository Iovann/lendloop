"use client";

import { usePaginatedQuery } from "convex/react";

import {
  CategoryGlyph,
  categoryMeta,
} from "@/app/_components/category";
import {
  ListSkeleton,
  LoadMoreButton,
} from "@/app/_components/pagination-controls";
import { Reveal } from "@/app/_components/reveal";
import { StatusMark } from "@/app/_components/status-mark";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { api } from "@/convex/_generated/api";

export function MyToolList() {
  const { results: tools, status, loadMore } = usePaginatedQuery(
    api.tools.mine,
    {},
    { initialNumItems: 8 },
  );

  if (status === "LoadingFirstPage") {
    return <ListSkeleton count={3} className="h-20" />;
  }

  if (tools.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>No tools listed yet</EmptyTitle>
          <EmptyDescription>
            Add a tool from the toolboard to start lending.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {tools.map((tool, index) => (
        <Reveal key={tool._id} delay={Math.min(index * 0.03, 0.2)}>
          <article className="flex flex-wrap items-center justify-between gap-3 border border-border bg-card p-4">
            <div className="flex min-w-0 items-center gap-3">
              <CategoryGlyph category={tool.category} />
              <div className="min-w-0">
                <p className="break-words font-heading text-xl font-bold uppercase tracking-wide">
                  {tool.name}
                </p>
                <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                  {categoryMeta[tool.category].label} · {tool.neighborhood}
                </p>
              </div>
            </div>
            <StatusMark availability={tool.availability} />
          </article>
        </Reveal>
      ))}

      <LoadMoreButton status={status} loadMore={loadMore} pageSize={8} />
    </div>
  );
}
