"use client";

import { useState } from "react";
import { useMutation } from "convex/react";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

function toUtc(value: string): number {
  return Date.parse(`${value}T00:00:00Z`);
}

export function RequestForm({
  toolId,
  onDone,
}: {
  toolId: Id<"tools">;
  onDone: () => void;
}) {
  const create = useMutation(api.loans.create);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [error, setError] = useState("");
  const today = new Date().toISOString().slice(0, 10);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const startAt = toUtc(start);
    const endAt = toUtc(end);
    if (!Number.isFinite(startAt) || !Number.isFinite(endAt)) {
      setError("Choose both dates");
      return;
    }
    if (startAt >= endAt) {
      setError("The return date must be after the start date");
      return;
    }
    if (endAt - startAt > 30 * 86_400_000) {
      setError("A loan can last up to 30 days");
      return;
    }

    try {
      await create({ toolId, startAt, endAt });
      onDone();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not send the request");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <FieldGroup>
        <FieldDescription className="font-mono text-xs uppercase tracking-widest">
          Pick the dates you need. The owner will approve or refuse.
        </FieldDescription>

        <Field>
          <FieldLabel htmlFor="loan-start">Start date</FieldLabel>
          <Input
            id="loan-start"
            type="date"
            min={today}
            value={start}
            onChange={(event) => setStart(event.target.value)}
            required
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="loan-end">Return date</FieldLabel>
          <Input
            id="loan-end"
            type="date"
            min={start || today}
            value={end}
            onChange={(event) => setEnd(event.target.value)}
            required
          />
        </Field>

        <FieldError errors={[{ message: error }]} />
      </FieldGroup>

      <Button type="submit" variant="signal" className="min-h-11">
        Send request
      </Button>
    </form>
  );
}
