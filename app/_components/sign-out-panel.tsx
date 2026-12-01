"use client";

import Link from "next/link";
import { Authenticated, Unauthenticated } from "convex/react";

import { SignOutButton } from "@/app/_components/sign-out-button";
import { Button } from "@/components/ui/button";

export function SignOutPanel() {
  return (
    <div className="flex flex-col items-start gap-5 p-6">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
        Account access
      </p>
      <Authenticated>
        <div className="w-full [&>button]:w-full">
          <SignOutButton />
        </div>
      </Authenticated>
      <Unauthenticated>
        <p className="text-sm text-muted-foreground">You are already signed out.</p>
        <Button
          variant="signal"
          className="min-h-11"
          render={<Link href="/" />}
        >
          Back to the catalogue
        </Button>
      </Unauthenticated>
    </div>
  );
}
