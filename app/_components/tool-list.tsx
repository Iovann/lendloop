"use client";

import { useConvexAuth, useQuery } from "convex/react";

import { ToolCard } from "@/app/_components/tool-card";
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

  if (tools === undefined) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-28 rounded-lg" />
        ))}
      </div>
    );
  }

  if (tools.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>No tools listed yet</EmptyTitle>
          <EmptyDescription>
            Be the first neighbour to list a tool others can borrow.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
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
  );
}
