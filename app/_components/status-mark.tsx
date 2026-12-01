import { cn } from "@/lib/utils";

export type ToolAvailability = "available" | "lent_out" | "maintenance";

const statusByAvailability: Record<
  ToolAvailability,
  { label: string; ruleClassName: string }
> = {
  available: { label: "READY", ruleClassName: "border-solid text-foreground" },
  lent_out: {
    label: "ON LOAN",
    ruleClassName: "border-solid text-muted-foreground",
  },
  maintenance: {
    label: "PAUSED",
    ruleClassName: "border-solid text-zinc",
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
        "inline-flex border-b-2 pb-1 font-mono text-xs font-medium uppercase tracking-[0.18em]",
        status.ruleClassName,
      )}
    >
      {status.label}
    </span>
  );
}

export function TrustedMark() {
  return (
    <span className="inline-flex border-b-2 border-solid border-patina pb-1 font-mono text-xs font-medium uppercase tracking-[0.18em] text-patina">
      Trusted lender
    </span>
  );
}
