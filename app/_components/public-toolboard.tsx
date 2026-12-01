"use client";

import { useQuery } from "convex/react";

import { GridSkeleton } from "@/app/_components/pagination-controls";
import { Toolboard } from "@/app/_components/toolboard";
import { api } from "@/convex/_generated/api";

export function PublicToolboard() {
  const tools = useQuery(api.tools.listPublic);
  if (tools === undefined) return <GridSkeleton />;
  return <Toolboard tools={tools} />;
}
