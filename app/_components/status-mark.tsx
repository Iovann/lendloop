import { cn } from "@/lib/utils";

export type ToolAvailability = "available" | "lent_out" | "maintenance";

const statusByAvailability: Record<
  ToolAvailability,
  { label: string; ruleClassName: string }
> = {
  available: { label: "READY", ruleClassName: "border-solid text-foreground" },
  lent_out: {
    label: "ON LOAN",
    ruleClassName: "border-dashed text-muted-foreground",
  },
  maintenance: {
    label: "PAUSED",
    ruleClassName: "border-dotted text-muted-foreground",
  },
};

export function StatusMark({
  availability,
}: {
  availability: ToolAvailability;
}) {
  const status = statusByAvailability[availability];

  return (
    <span
      className={cn(
        "inline-flex border-b pb-0.5 font-mono text-[0.65rem] uppercase tracking-widest",
        status.ruleClassName,
      )}
    >
      {status.label}
    </span>
  );
}
