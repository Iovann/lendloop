"use client";

import { SignInButton } from "@clerk/nextjs";
import { ArrowUpRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function SignInLink({ prominent = false }: { prominent?: boolean }) {
  return (
    <SignInButton mode="modal">
      <Button
        variant={prominent ? "signal" : "outline"}
        size={prominent ? "lg" : "sm"}
        className={cn(
          "group/signin transition-[transform,background-color] duration-200 ease-apple active:scale-[0.97] motion-safe:hover:-translate-y-px",
          prominent && "min-h-11",
        )}
      >
        {prominent ? "Sign in to lend or borrow" : "Sign in"}
        <ArrowUpRight
          data-icon="inline-end"
          className="transition-transform duration-200 ease-apple motion-safe:group-hover/signin:translate-x-0.5 motion-safe:group-hover/signin:-translate-y-0.5"
        />
      </Button>
    </SignInButton>
  );
}
