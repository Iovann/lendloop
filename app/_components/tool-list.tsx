"use client";

import { useState } from "react";
import { useConvexAuth, useQuery } from "convex/react";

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
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";

export function ToolList() {
  const tools = useQuery(api.tools.listAll);
  const { isAuthenticated } = useConvexAuth();
  const [formOpen, setFormOpen] = useState(false);

  if (tools === undefined) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-28 rounded-lg" />
        ))}
      </div>
    );
  }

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
          {tools.map((tool) => (
            <ToolCard
              key={tool._id}
              tool={{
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
          ))}
        </div>
      )}
    </div>
  );
}
