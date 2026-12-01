"use client";

import { cn } from "cn";

import {
  categories,
  categoryMeta,
  type ToolCategory,
} from "@/app/_components/category";

export function IconPicker({
  value,
  onChange,
}: {
  value: ToolCategory;
  onChange: (category: ToolCategory) => void;
}) {
  return (
    <div role="group" aria-label="Tool category" className="grid grid-cols-5 gap-2">
      {categories.map((category) => {
        const { label, icon: Icon } = categoryMeta[category];
        const selected = category === value;
        return (
          <button
            key={category}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(category)}
            className={cn(
              "flex min-h-16 flex-col items-center justify-center gap-1 rounded-lg border border-border font-mono text-[10px] uppercase tracking-wide text-muted-foreground transition-colors duration-200 ease-apple hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              selected && "border-signal bg-signal/5 text-foreground",
            )}
          >
            <Icon className="size-5" aria-hidden="true" />
            {label}
          </button>
        );
      })}
    </div>
  );
}
