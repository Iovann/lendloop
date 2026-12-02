"use client";

import { useState } from "react";
import Link from "next/link";
import { XIcon } from "lucide-react";

import {
  CategoryGlyph,
  categoryMeta,
  type ToolCategory,
} from "@/app/_components/category";
import {
  StatusMark,
  TrustedMark,
  type ToolAvailability,
} from "@/app/_components/status-mark";
import { RequestForm } from "@/app/_components/request-form";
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
import type { Id } from "@/convex/_generated/dataModel";

export type ConnectedTool = {
  id: Id<"tools">;
  name: string;
  category: ToolCategory;
  availability: ToolAvailability;
  condition: string;
  neighborhood: string;
  ownerName: string;
  ownerTrusted?: boolean;
  isOwner?: boolean;
  description: string;
};

export function ToolCard({
  tool,
  canBorrow,
}: {
  tool: ConnectedTool;
  canBorrow: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);

  return (
    <>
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
        <CardContent className="break-words font-mono text-xs uppercase tracking-wide text-muted-foreground">
          {tool.condition}
        </CardContent>
      </DialogTrigger>

      <DialogContent
        showCloseButton={false}
        className="gap-0 rounded-sm border border-border bg-card p-0 sm:max-w-md"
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
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-sm border border-border bg-background">
                <CategoryGlyph category={tool.category} />
              </span>
              <DialogTitle className="break-words font-heading text-3xl font-bold uppercase leading-none tracking-tight">
                {tool.name}
              </DialogTitle>
            </div>
            <StatusMark availability={tool.availability} />
          </div>
          <DialogDescription className="break-words font-mono text-xs uppercase tracking-widest">
            {categoryMeta[tool.category].label} · {tool.condition}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-6 p-6">
          <p className="break-words border-l-2 border-signal pl-4 text-sm leading-relaxed">
            {tool.description}
          </p>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-5 font-mono text-xs uppercase tracking-wide">
            <div className="min-w-0">
              <dt className="text-muted-foreground">Owner</dt>
              <dd className="mt-1.5 break-words">{tool.ownerName}</dd>
              {tool.ownerTrusted && (
                <dd className="mt-2">
                  <TrustedMark />
                </dd>
              )}
            </div>
            <div className="min-w-0">
              <dt className="text-muted-foreground">Neighbourhood</dt>
              <dd className="mt-1.5 break-words">{tool.neighborhood}</dd>
            </div>
          </dl>
        </div>

        <DialogFooter className="mx-0! mb-0! flex flex-col gap-2 rounded-none border-t border-border bg-muted/40 p-4 sm:flex-row sm:items-center sm:justify-end">
          {tool.isOwner ? (
            <>
              <span className="mr-auto font-mono text-xs uppercase tracking-widest text-muted-foreground">
                Your tool
              </span>
              <Button
                variant="outline"
                className="min-h-11"
                render={<Link href="/my-tools" />}
              >
                Manage in My tools
              </Button>
            </>
          ) : tool.availability === "maintenance" ? (
            <span className="mr-auto font-mono text-xs uppercase tracking-widest text-muted-foreground">
              Paused by owner
            </span>
          ) : canBorrow ? (
            <Button
              variant="signal"
              className="min-h-11"
              onClick={() => {
                setOpen(false);
                setRequestOpen(true);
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
          <DialogClose render={<Button variant="outline" className="min-h-11" />}>
            Close
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {!tool.isOwner && tool.availability !== "maintenance" && (
      <Dialog open={requestOpen} onOpenChange={setRequestOpen}>
      <DialogContent
        showCloseButton={false}
        className="gap-0 rounded-sm border border-border bg-card p-0 sm:max-w-md"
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
          <DialogTitle className="break-words font-heading text-3xl font-bold uppercase tracking-tight">
            Request {tool.name}
          </DialogTitle>
          <DialogDescription className="font-mono text-xs uppercase tracking-widest">
            {tool.ownerName} lends this tool
          </DialogDescription>
        </DialogHeader>
        <div className="p-6">
          <RequestForm toolId={tool.id} onDone={() => setRequestOpen(false)} />
        </div>
      </DialogContent>
      </Dialog>
    )}
    </>
  );
}
