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
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Separator } from "@/components/ui/separator";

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
    <Drawer open={open} onOpenChange={setOpen} swipeDirection="right">
      <DrawerTrigger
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
      </DrawerTrigger>

      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{tool.name}</DrawerTitle>
          <DrawerDescription>
            {categoryMeta[tool.category].label} · {tool.condition}
          </DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col gap-4 px-4 py-4">
          <Separator />
          <p className="text-sm leading-relaxed">{tool.description}</p>
          <dl className="grid grid-cols-2 gap-4 font-mono text-xs uppercase tracking-wide">
            <div>
              <dt className="text-muted-foreground">Owner</dt>
              <dd className="mt-1">{tool.ownerName}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Neighbourhood</dt>
              <dd className="mt-1">{tool.neighborhood}</dd>
            </div>
          </dl>
          <StatusMark availability={tool.availability} />
        </div>
        <DrawerFooter>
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
          <DrawerClose render={<Button variant="ghost" />}>Close</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
