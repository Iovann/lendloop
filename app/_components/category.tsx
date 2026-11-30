import {
  Drill,
  Flower2,
  Ruler,
  Scissors,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export const categories = [
  "drilling",
  "cutting",
  "fastening",
  "measuring",
  "gardening",
] as const;

export type ToolCategory = (typeof categories)[number];

export const categoryMeta: Record<
  ToolCategory,
  { label: string; icon: LucideIcon }
> = {
  drilling: { label: "Drilling", icon: Drill },
  cutting: { label: "Cutting", icon: Scissors },
  fastening: { label: "Fastening", icon: Wrench },
  measuring: { label: "Measuring", icon: Ruler },
  gardening: { label: "Gardening", icon: Flower2 },
};

export function CategoryGlyph({ category }: { category: ToolCategory }) {
  const Icon = categoryMeta[category].icon;
  return (
    <Icon
      className="size-4 text-muted-foreground transition-colors duration-200 ease-apple group-hover/row:text-signal"
      aria-hidden="true"
    />
  );
}
