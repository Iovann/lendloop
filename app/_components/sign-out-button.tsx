"use client";

import { SignOutButton as ClerkSignOutButton } from "@clerk/nextjs";
import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";

export function SignOutButton() {
  return (
    <ClerkSignOutButton redirectUrl="/">
      <Button
        variant="outline"
        size="sm"
        className="group/signout min-h-11 transition-colors duration-200 ease-apple"
      >
        Sign out
        <LogOut
          data-icon="inline-end"
          className="size-3.5 transition-transform duration-200 ease-apple motion-safe:group-hover/signout:translate-x-0.5"
        />
      </Button>
    </ClerkSignOutButton>
  );
}
