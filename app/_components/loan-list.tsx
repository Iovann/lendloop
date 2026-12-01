"use client";

import { useState } from "react";
import { useMutation, usePaginatedQuery } from "convex/react";

import {
  ListSkeleton,
  LoadMoreButton,
} from "@/app/_components/pagination-controls";
import { Reveal } from "@/app/_components/reveal";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { FieldError } from "@/components/ui/field";
import { api } from "@/convex/_generated/api";

type LoanStatusValue = "pending" | "approved" | "refused" | "returned";

const statusMeta: Record<LoanStatusValue, { label: string; className: string }> = {
  pending: { label: "PENDING", className: "border-foreground text-foreground" },
  approved: { label: "APPROVED", className: "border-patina text-patina" },
  refused: { label: "REFUSED", className: "border-rust text-rust" },
  returned: {
    label: "RETURNED",
    className: "border-muted-foreground text-muted-foreground",
  },
};

function LoanStatus({ status }: { status: LoanStatusValue }) {
  const meta = statusMeta[status];
  return (
    <span
      className={`inline-flex border-b-2 border-solid pb-1 font-mono text-xs font-medium uppercase tracking-[0.18em] ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}

function utcDate(timestamp: number): string {
  return new Date(timestamp).toISOString().slice(0, 10);
}

export function LoanList({ mode }: { mode: "incoming" | "borrowed" }) {
  const { results: loans, status, loadMore } = usePaginatedQuery(
    api.loans.forMe,
    { isOwner: mode === "incoming" },
    { initialNumItems: 5 },
  );
  const respond = useMutation(api.loans.respond);
  const markReturned = useMutation(api.loans.markReturned);
  const [error, setError] = useState("");

  if (status === "LoadingFirstPage") return <ListSkeleton count={3} />;

  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Action failed");
    }
  }

  if (loans.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>
            {mode === "incoming" ? "No requests yet" : "No loans yet"}
          </EmptyTitle>
          <EmptyDescription>
            {mode === "incoming"
              ? "When a neighbour asks for one of your tools, it will appear here."
              : "Request a tool from the toolboard and follow it here."}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <FieldError errors={[{ message: error }]} />
      {loans.map((loan, index) => (
        <Reveal key={loan._id} delay={Math.min(index * 0.03, 0.2)}>
          <article className="flex flex-col gap-4 border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="break-words font-heading text-xl font-bold uppercase tracking-wide">
                {loan.toolName}
              </p>
              <p className="mt-1 font-mono text-xs uppercase tracking-widest text-muted-foreground">
                {mode === "incoming"
                  ? `Requested by ${loan.counterpartName}`
                  : `Lent by ${loan.counterpartName}`}
              </p>
              <p className="mt-2 font-mono text-xs text-muted-foreground">
                {utcDate(loan.startAt)} → {utcDate(loan.endAt)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <LoanStatus status={loan.status} />
              {mode === "incoming" && loan.status === "pending" && (
                <>
                  <Button
                    variant="signal"
                    className="min-h-11"
                    onClick={() =>
                      run(() =>
                        respond({
                          loanId: loan._id,
                          decision: "approved",
                        }),
                      )
                    }
                  >
                    Approve
                  </Button>
                  <Button
                    variant="outline"
                    className="min-h-11"
                    onClick={() =>
                      run(() =>
                        respond({
                          loanId: loan._id,
                          decision: "refused",
                        }),
                      )
                    }
                  >
                    Refuse
                  </Button>
                </>
              )}
              {mode === "borrowed" && loan.status === "approved" && (
                <Button
                  variant="outline"
                  className="min-h-11"
                  onClick={() => run(() => markReturned({ loanId: loan._id }))}
                >
                  Mark returned
                </Button>
              )}
            </div>
          </article>
        </Reveal>
      ))}

      <LoadMoreButton status={status} loadMore={loadMore} pageSize={5} />
    </div>
  );
}
