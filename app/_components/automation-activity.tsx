export type AutomationActivityData = {
  kind: "request" | "reminder";
  status: "processing" | "sent" | "failed";
  at: number;
};

const kindLabel: Record<AutomationActivityData["kind"], string> = {
  request: "Notice",
  reminder: "Reminder",
};

const statusLabel: Record<AutomationActivityData["status"], string> = {
  processing: "sending",
  sent: "sent",
  failed: "failed",
};

export function AutomationActivity({
  activity,
}: {
  activity: AutomationActivityData | null;
}) {
  if (!activity) return null;

  const date = new Date(activity.at).toISOString().slice(0, 10);
  const label = `${kindLabel[activity.kind]} ${statusLabel[activity.status]} · ${date}`;

  return (
    <p
      className={
        activity.status === "failed"
          ? "mt-1 font-mono text-xs tabular-nums text-rust"
          : "mt-1 font-mono text-xs tabular-nums text-muted-foreground"
      }
    >
      {label}
    </p>
  );
}
