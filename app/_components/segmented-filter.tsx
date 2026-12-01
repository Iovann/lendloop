"use client";

import { motion, useReducedMotion } from "motion/react";

import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

export type FilterOption<T extends string> = {
  value: T;
  label: string;
};

export function SegmentedFilter<T extends string>({
  label,
  ariaLabel,
  layoutId,
  value,
  options,
  onChange,
  joined = false,
}: {
  label?: string;
  ariaLabel: string;
  layoutId: string;
  value: T;
  options: ReadonlyArray<FilterOption<T>>;
  onChange: (next: T) => void;
  joined?: boolean;
}) {
  const reduceMotion = useReducedMotion() ?? false;

  return (
    <div className="flex flex-wrap items-center gap-3">
      {label && (
        <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          {label}
        </span>
      )}
      <div className="max-w-full overflow-x-auto py-1">
        <ToggleGroup
          className="toolbar-filter"
          value={[value]}
          onValueChange={(values) => {
            const next = values[0];
            if (!next) return;
            const match = options.find((option) => option.value === next);
            if (match) onChange(match.value);
          }}
          variant="outline"
          spacing={joined ? 0 : 2}
          aria-label={ariaLabel}
        >
          {options.map((option) => {
            const active = option.value === value;
            return (
              <ToggleGroupItem
                key={option.value}
                value={option.value}
                className="relative min-h-11 px-3.5 font-mono text-xs uppercase tracking-wider transition-colors duration-200 ease-apple"
              >
                {active && (
                  <motion.span
                    layoutId={layoutId}
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-0 bg-primary",
                      joined ? "rounded-none" : "rounded-lg",
                    )}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { type: "spring", bounce: 0, duration: 0.35 }
                    }
                  />
                )}
                <span
                  className={cn(
                    "relative z-10",
                    active && "text-primary-foreground",
                  )}
                >
                  {option.label}
                </span>
              </ToggleGroupItem>
            );
          })}
        </ToggleGroup>
      </div>
    </div>
  );
}
