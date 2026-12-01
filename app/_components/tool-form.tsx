"use client";

import { useState } from "react";
import { useMutation } from "convex/react";

import type { ToolCategory } from "@/app/_components/category";
import { IconPicker } from "@/app/_components/icon-picker";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/convex/_generated/api";

export function ToolForm({ onDone }: { onDone: () => void }) {
  const create = useMutation(api.tools.create);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<ToolCategory>("drilling");
  const [condition, setCondition] = useState("");
  const [description, setDescription] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      await create({ name, category, condition, description, neighborhood });
      onDone();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not add the tool");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <FieldGroup>
        <FieldSet>
          <FieldLegend>Category</FieldLegend>
          <FieldDescription>Pick the icon that fits the tool.</FieldDescription>
          <IconPicker value={category} onChange={setCategory} />
        </FieldSet>

        <Field>
          <FieldLabel htmlFor="tool-name">Name</FieldLabel>
          <Input
            id="tool-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            maxLength={80}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="tool-condition">Condition</FieldLabel>
          <Input
            id="tool-condition"
            value={condition}
            onChange={(event) => setCondition(event.target.value)}
            required
            maxLength={80}
            placeholder="Good — two batteries"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="tool-neighborhood">Neighbourhood</FieldLabel>
          <Input
            id="tool-neighborhood"
            value={neighborhood}
            onChange={(event) => setNeighborhood(event.target.value)}
            required
            maxLength={80}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="tool-description">Description</FieldLabel>
          <Textarea
            id="tool-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            required
            maxLength={500}
            rows={3}
          />
        </Field>

        <FieldError errors={[{ message: error }]} />
      </FieldGroup>

      <Button type="submit" variant="signal" className="min-h-11">
        Add to the toolboard
      </Button>
    </form>
  );
}
