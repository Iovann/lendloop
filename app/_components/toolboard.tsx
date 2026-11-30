"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

import {
  categories,
  CategoryGlyph,
  categoryMeta,
} from "@/app/_components/category";
import type { PublicTool } from "@/app/(public)/catalog";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { cn } from "@/lib/utils";

function FilterItem({
  value,
  label,
  active,
  reduceMotion,
}: {
  value: string;
  label: string;
  active: boolean;
  reduceMotion: boolean;
}) {
  return (
    <ToggleGroupItem
      value={value}
      className="relative transition-colors duration-200 ease-apple"
    >
      {active && (
        <motion.span
          layoutId="toolboard-filter-pill"
          aria-hidden="true"
          className="absolute inset-0 rounded-[min(var(--radius-md),10px)] bg-primary"
          transition={
            reduceMotion
              ? { duration: 0 }
              : { type: "spring", bounce: 0, duration: 0.4 }
          }
        />
      )}
      <span className={cn("relative z-10", active && "text-primary-foreground")}>
        {label}
      </span>
    </ToggleGroupItem>
  );
}

export function Toolboard({ tools }: { tools: PublicTool[] }) {
  const [selected, setSelected] = useState("all");
  const reduceMotion = useReducedMotion() ?? false;

  const visible = useMemo(
    () =>
      selected === "all"
        ? tools
        : tools.filter((tool) => tool.category === selected),
    [tools, selected],
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="max-w-full overflow-x-auto py-1">
        <ToggleGroup
          className="toolbar-filter"
          value={[selected]}
          onValueChange={(values) => {
            const next = values[0];
            if (next) setSelected(next);
          }}
          variant="outline"
          size="sm"
          aria-label="Filter tools by category"
        >
          <FilterItem
            value="all"
            label="All"
            active={selected === "all"}
            reduceMotion={reduceMotion}
          />
          {categories.map((category) => (
            <FilterItem
              key={category}
              value={category}
              label={categoryMeta[category].label}
              active={selected === category}
              reduceMotion={reduceMotion}
            />
          ))}
        </ToggleGroup>
      </div>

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
            {visible.map((tool) => (
              <li
                key={tool.name}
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
