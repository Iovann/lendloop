"use client";

import { useMemo, useState } from "react";

import {
  categories,
  CategoryGlyph,
  categoryMeta,
  type ToolCategory,
} from "@/app/_components/category";
import { SegmentedFilter } from "@/app/_components/segmented-filter";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";

export type PublicTool = { name: string; category: ToolCategory };

const categoryOptions = [
  { value: "all" as const, label: "All" },
  ...categories.map((category) => ({
    value: category,
    label: categoryMeta[category].label,
  })),
];

export function Toolboard({ tools }: { tools: PublicTool[] }) {
  const [selected, setSelected] = useState<string>("all");

  const visible = useMemo(
    () =>
      selected === "all"
        ? tools
        : tools.filter((tool) => tool.category === selected),
    [tools, selected],
  );

  return (
    <div className="flex flex-col gap-6">
      <SegmentedFilter
        ariaLabel="Filter tools by category"
        layoutId="toolboard-filter-pill"
        value={selected}
        options={categoryOptions}
        onChange={setSelected}
      />

      {visible.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Nothing in this category yet</EmptyTitle>
            <EmptyDescription>
              Try another category, or check back when a neighbour lists a tool.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="pegboard overflow-hidden rounded-lg border border-border">
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((tool, index) => (
              <li
                key={`${tool.category}-${tool.name}-${index}`}
                className="group/row relative flex items-center gap-3 overflow-hidden border-b border-r border-border/70 px-4 py-4 transition-colors duration-200 ease-apple hover:bg-muted/60"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-y-3 left-0 w-0.5 origin-top scale-y-0 rounded-full bg-signal transition-transform duration-200 ease-apple group-hover/row:scale-y-100 motion-reduce:hidden"
                />
                <CategoryGlyph category={tool.category} />
                <span className="truncate font-medium">{tool.name}</span>
                <span className="ml-auto font-mono text-xs uppercase tracking-wide text-muted-foreground">
                  {tool.category}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
