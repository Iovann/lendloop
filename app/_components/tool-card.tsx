"use client";

import { useState } from "react";
import Link from "next/link";

import {
  CategoryGlyph,
  categoryMeta,
  type ToolCategory,
} from "@/app/_components/category";
import {
  StatusMark,
  type ToolAvailability,
} from "@/app/_components/status-mark";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export type ConnectedTool = {
  name: string;
  category: ToolCategory;
  availability: ToolAvailability;
  condition: string;
  neighborhood: string;
  ownerName: string;
  description: string;
};

export function ToolCard({
  tool,
  canBorrow,
  onRequest,
}: {
  tool: ConnectedTool;
  canBorrow: boolean;
  onRequest?: (tool: ConnectedTool) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        nativeButton={false}
        render={
          <Card className="cursor-pointer transition-[box-shadow] duration-200 ease-apple hover:ring-signal" />
        }
      >
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CategoryGlyph category={tool.category} />
            {tool.name}
          </CardTitle>
          <CardDescription className="font-mono text-xs uppercase tracking-widest">
            {categoryMeta[tool.category].label}
          </CardDescription>
          <CardAction>
            <StatusMark availability={tool.availability} />
          </CardAction>
        </CardHeader>
        <CardContent className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
          {tool.condition}
        </CardContent>
      </DialogTrigger>

      <DialogContent className="gap-0 rounded-sm border border-border bg-card p-0 sm:max-w-md">
        <DialogHeader className="border-b border-border p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-sm border border-border bg-background">
                <CategoryGlyph category={tool.category} />
              </span>
              <DialogTitle className="font-heading text-3xl font-bold uppercase leading-none tracking-tight">
                {tool.name}
              </DialogTitle>
            </div>
            <StatusMark availability={tool.availability} />
          </div>
          <DialogDescription className="font-mono text-xs uppercase tracking-widest">
            {categoryMeta[tool.category].label} · {tool.condition}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-6 p-6">
          <p className="border-l-2 border-signal pl-4 text-sm leading-relaxed">
            {tool.description}
          </p>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-5 font-mono text-xs uppercase tracking-wide">
            <div>
              <dt className="text-muted-foreground">Owner</dt>
              <dd className="mt-1.5">{tool.ownerName}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Neighbourhood</dt>
              <dd className="mt-1.5">{tool.neighborhood}</dd>
            </div>
          </dl>
        </div>

        <DialogFooter className="mx-0! mb-0! flex flex-col gap-2 rounded-none border-t border-border bg-muted/40 p-4 sm:flex-row sm:justify-end">
          {canBorrow ? (
            <Button
              variant="signal"
              className="min-h-11"
              onClick={() => {
                onRequest?.(tool);
                setOpen(false);
              }}
            >
              Request to borrow
            </Button>
          ) : (
            <Button
              variant="signal"
              className="min-h-11"
              render={<Link href="/sign-in" />}
            >
              Sign in to request
            </Button>
          )}
          <DialogClose render={<Button variant="ghost" className="min-h-11" />}>
            Close
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
