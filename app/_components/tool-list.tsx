"use client";

import { useDeferredValue, useState } from "react";
import { useConvexAuth, usePaginatedQuery } from "convex/react";

import {
  categories,
  categoryMeta,
  type ToolCategory,
} from "@/app/_components/category";
import {
  GridSkeleton,
  LoadMoreButton,
} from "@/app/_components/pagination-controls";
import { Reveal } from "@/app/_components/reveal";
import { SearchInput } from "@/app/_components/search-input";
import {
  SegmentedFilter,
  type FilterOption,
} from "@/app/_components/segmented-filter";
import type { ToolAvailability } from "@/app/_components/status-mark";
import { ToolCard } from "@/app/_components/tool-card";
import { ToolForm } from "@/app/_components/tool-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { api } from "@/convex/_generated/api";

const categoryOptions: ReadonlyArray<FilterOption<"all" | ToolCategory>> = [
  { value: "all", label: "All" },
  ...categories.map((category) => ({
    value: category,
    label: categoryMeta[category].label,
  })),
];

const availabilityOptions: ReadonlyArray<
  FilterOption<"all" | ToolAvailability>
> = [
  { value: "all", label: "All" },
  { value: "available", label: "Ready" },
  { value: "lent_out", label: "On loan" },
  { value: "maintenance", label: "Paused" },
];

export function ToolList() {
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const [category, setCategory] = useState<"all" | ToolCategory>("all");
  const [availability, setAvailability] = useState<"all" | ToolAvailability>(
    "all",
  );
  const { results: tools, status, loadMore } = usePaginatedQuery(
    api.tools.listAll,
    {
      category: category === "all" ? undefined : category,
      availability: availability === "all" ? undefined : availability,
      search: deferredSearch || undefined,
    },
    { initialNumItems: 9 },
  );
  const { isAuthenticated } = useConvexAuth();
  const [formOpen, setFormOpen] = useState(false);

  const hasFilter =
    deferredSearch.length > 0 || category !== "all" || availability !== "all";

  function resetAll() {
    setSearch("");
    setCategory("all");
    setAvailability("all");
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 border-b border-border pb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <SearchInput
            value={search}
            onChange={setSearch}
            label="Search tools"
            placeholder="Search tools by name..."
          />

          <Dialog open={formOpen} onOpenChange={setFormOpen}>
            <DialogTrigger render={<Button variant="signal" className="min-h-11" />}>
              Add a tool
            </DialogTrigger>
            <DialogContent className="max-h-[85vh] gap-0 overflow-y-auto rounded-sm border border-border bg-card p-0 sm:max-w-lg">
              <DialogHeader className="border-b border-border p-6">
                <DialogTitle className="font-heading text-3xl font-bold uppercase tracking-tight">
                  Add a tool
                </DialogTitle>
                <DialogDescription className="font-mono text-xs uppercase tracking-widest">
                  List something you are happy to share with neighbours.
                </DialogDescription>
              </DialogHeader>
              <div className="p-6">
                <ToolForm onDone={() => setFormOpen(false)} />
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <SegmentedFilter
          label="Category"
          ariaLabel="Filter tools by category"
          layoutId="tools-category-pill"
          value={category}
          options={categoryOptions}
          onChange={setCategory}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedFilter
            label="Status"
            ariaLabel="Filter tools by status"
            layoutId="tools-status-pill"
            value={availability}
            options={availabilityOptions}
            onChange={setAvailability}
            joined
          />
          {hasFilter && (
            <Button
              variant="ghost"
              size="sm"
              className="min-h-11 font-mono text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground"
              onClick={resetAll}
            >
              Reset filters
            </Button>
          )}
        </div>
      </div>

      {status === "LoadingFirstPage" ? (
        <GridSkeleton />
      ) : tools.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>
              {hasFilter ? "No matching tools" : "No tools listed yet"}
            </EmptyTitle>
            <EmptyDescription>
              {hasFilter
                ? "Try clearing your search, category, or status filters."
                : "Be the first neighbour to list a tool others can borrow."}
            </EmptyDescription>
          </EmptyHeader>
          {hasFilter && (
            <Button variant="outline" className="min-h-11" onClick={resetAll}>
              Clear filters
            </Button>
          )}
        </Empty>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool, index) => (
            <Reveal key={tool._id} delay={Math.min(index * 0.03, 0.2)}>
              <ToolCard
                tool={{
                  id: tool._id,
                  name: tool.name,
                  category: tool.category,
                  availability: tool.availability,
                  condition: tool.condition,
                  description: tool.description,
                  neighborhood: tool.neighborhood,
                  ownerName: tool.ownerName,
                  ownerTrusted: tool.ownerTrusted,
                  isOwner: tool.isOwner,
                }}
                canBorrow={isAuthenticated}
              />
            </Reveal>
          ))}
        </div>
      )}

      <LoadMoreButton status={status} loadMore={loadMore} pageSize={9} />
    </div>
  );
}
