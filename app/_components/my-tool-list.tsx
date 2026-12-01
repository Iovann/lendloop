"use client";

import { useDeferredValue, useState } from "react";
import { useMutation, usePaginatedQuery } from "convex/react";
import { XIcon } from "lucide-react";

import {
  CategoryGlyph,
  categoryMeta,
} from "@/app/_components/category";
import {
  ListSkeleton,
  LoadMoreButton,
} from "@/app/_components/pagination-controls";
import { Reveal } from "@/app/_components/reveal";
import { SearchInput } from "@/app/_components/search-input";
import { StatusMark } from "@/app/_components/status-mark";
import { ToolForm, type EditableTool } from "@/app/_components/tool-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { FieldError } from "@/components/ui/field";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

export function MyToolList() {
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const { results: tools, status, loadMore } = usePaginatedQuery(
    api.tools.mine,
    { search: deferredSearch || undefined },
    { initialNumItems: 8 },
  );
  const setAvailability = useMutation(api.tools.setAvailability);
  const remove = useMutation(api.tools.remove);
  const [editing, setEditing] = useState<EditableTool | null>(null);
  const [deleting, setDeleting] = useState<{
    id: Id<"tools">;
    name: string;
  } | null>(null);
  const [error, setError] = useState("");

  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Action failed");
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          label="Search my tools"
          placeholder="Search my tools..."
        />
      </div>

      <FieldError errors={[{ message: error }]} />

      {status === "LoadingFirstPage" ? (
        <ListSkeleton count={3} className="h-20" />
      ) : tools.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>
              {deferredSearch ? "No matching tools" : "No tools listed yet"}
            </EmptyTitle>
            <EmptyDescription>
              {deferredSearch
                ? "No tools in your inventory match that search."
                : "Add a tool from the toolboard to start lending."}
            </EmptyDescription>
          </EmptyHeader>
          {deferredSearch && (
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => setSearch("")}
            >
              Clear search
            </Button>
          )}
        </Empty>
      ) : (
        <div className="flex flex-col gap-3">
          {tools.map((tool, index) => (
            <Reveal key={tool._id} delay={Math.min(index * 0.03, 0.2)}>
              <article className="flex flex-col gap-4 border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <CategoryGlyph category={tool.category} />
                  <div className="min-w-0">
                    <p className="break-words font-heading text-xl font-bold uppercase tracking-wide">
                      {tool.name}
                    </p>
                    <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                      {categoryMeta[tool.category].label} · {tool.neighborhood}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <StatusMark availability={tool.availability} />
                  {tool.availability === "lent_out" ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="min-h-11"
                      disabled
                      title="Availability returns to ready once the active loan is marked returned."
                    >
                      Currently lent
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      className="min-h-11"
                      onClick={() =>
                        run(() =>
                          setAvailability({
                            toolId: tool._id,
                            availability:
                              tool.availability === "available"
                                ? "maintenance"
                                : "available",
                          }),
                        )
                      }
                    >
                      {tool.availability === "available"
                        ? "Pause"
                        : "Mark ready"}
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11"
                    onClick={() =>
                      setEditing({
                        _id: tool._id,
                        name: tool.name,
                        category: tool.category,
                        condition: tool.condition,
                        description: tool.description,
                        neighborhood: tool.neighborhood,
                      })
                    }
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="min-h-11 text-destructive hover:text-destructive"
                    onClick={() =>
                      setDeleting({ id: tool._id, name: tool.name })
                    }
                  >
                    Delete
                  </Button>
                </div>
              </article>
            </Reveal>
          ))}

          <LoadMoreButton status={status} loadMore={loadMore} pageSize={8} />
        </div>
      )}

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
      >
        <DialogContent
          showCloseButton={false}
          className="max-h-[85vh] gap-0 overflow-y-auto rounded-sm border border-border bg-card p-0 sm:max-w-lg"
        >
          <DialogClose
            render={
              <Button
                variant="outline"
                size="icon-sm"
                className="absolute top-4 right-4"
              />
            }
          >
            <XIcon className="size-4" />
            <span className="sr-only">Close</span>
          </DialogClose>
          <DialogHeader className="border-b border-border p-6 pr-14">
            <DialogTitle className="font-heading text-3xl font-bold uppercase tracking-tight">
              Edit tool
            </DialogTitle>
            <DialogDescription className="font-mono text-xs uppercase tracking-widest">
              Update details shown to neighbours.
            </DialogDescription>
          </DialogHeader>
          <div className="p-6">
            {editing && (
              <ToolForm
                key={editing._id}
                tool={editing}
                onDone={() => setEditing(null)}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
      >
        <DialogContent
          showCloseButton={false}
          className="gap-0 rounded-sm border border-border bg-card p-0 sm:max-w-md"
        >
          <DialogHeader className="border-b border-border p-6">
            <DialogTitle className="font-heading text-2xl font-bold uppercase tracking-tight">
              Delete {deleting?.name}?
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              This removes the listing from the toolboard permanently.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mx-0! mb-0! flex flex-col gap-2 rounded-none border-t border-border bg-muted/40 p-4 sm:flex-row sm:justify-end">
            <Button
              variant="destructive"
              className="min-h-11"
              onClick={() => {
                if (!deleting) return;
                const target = deleting.id;
                setDeleting(null);
                run(() => remove({ toolId: target }));
              }}
            >
              Delete tool
            </Button>
            <DialogClose render={<Button variant="outline" className="min-h-11" />}>
              Cancel
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
