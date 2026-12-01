"use client";

import { useState } from "react";
import { useConvexAuth, usePaginatedQuery } from "convex/react";

import {
  GridSkeleton,
  LoadMoreButton,
} from "@/app/_components/pagination-controls";
import { Reveal } from "@/app/_components/reveal";
import { ToolCard } from "@/app/_components/tool-card";
import { ToolForm } from "@/app/_components/tool-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { api } from "@/convex/_generated/api";

export function ToolList() {
  const { results: tools, status, loadMore } = usePaginatedQuery(
    api.tools.listAll,
    {},
    { initialNumItems: 9 },
  );
  const { isAuthenticated } = useConvexAuth();
  const [formOpen, setFormOpen] = useState(false);

  if (status === "LoadingFirstPage") return <GridSkeleton />;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <Dialog open={formOpen} onOpenChange={setFormOpen}>
          <DialogTrigger render={<Button variant="signal" className="min-h-11" />}>
            Add a tool
          </DialogTrigger>
          <DialogContent className="max-h-[85vh] gap-0 overflow-y-auto rounded-sm border border-border bg-card p-0 sm:max-w-lg">
            <DialogHeader className="border-b border-border p-6">
              <DialogTitle className="font-heading text-3xl font-bold uppercase tracking-tight">
                Add a tool
              </DialogTitle>
              <DialogDescription className="font-mono text-xs uppercase tracking-widest">
                List something you are happy to share with neighbours.
              </DialogDescription>
            </DialogHeader>
            <div className="p-6">
              <ToolForm onDone={() => setFormOpen(false)} />
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {tools.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No tools listed yet</EmptyTitle>
            <EmptyDescription>
              Be the first neighbour to list a tool others can borrow.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool, index) => (
            <Reveal key={tool._id} delay={Math.min(index * 0.03, 0.2)}>
              <ToolCard
                tool={{
                  id: tool._id,
                  name: tool.name,
                  category: tool.category,
                  availability: tool.availability,
                  condition: tool.condition,
                  description: tool.description,
                  neighborhood: tool.neighborhood,
                  ownerName: tool.ownerName,
                }}
                canBorrow={isAuthenticated}
              />
            </Reveal>
          ))}
        </div>
      )}

      <LoadMoreButton status={status} loadMore={loadMore} pageSize={9} />
    </div>
  );
}
