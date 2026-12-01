"use client";

import type { ReactNode } from "react";
import { useUser } from "@clerk/nextjs";
import {
  Authenticated,
  Unauthenticated,
  useMutation,
  useQuery,
} from "convex/react";

import { SignInLink } from "@/app/_components/sign-in-link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";

export function ProfileGate({ children }: { children: ReactNode }) {
  return (
    <>
      <Authenticated>
        <ProfileCheck>{children}</ProfileCheck>
      </Authenticated>
      <Unauthenticated>
        <div className="rounded-lg border border-border p-10 text-center">
          <p className="font-medium">Sign in to see the toolboard.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            The catalogue is public, but requests and owner details are not.
          </p>
          <div className="mt-6 flex justify-center">
            <SignInLink prominent />
          </div>
        </div>
      </Unauthenticated>
    </>
  );
}

function ProfileCheck({ children }: { children: ReactNode }) {
  const profile = useQuery(api.users.me);
  const ensureProfile = useMutation(api.users.ensureProfile);
  const { user } = useUser();

  if (profile === undefined) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-28 rounded-lg" />
        ))}
      </div>
    );
  }

  if (profile === null) {
    const name = user?.fullName ?? user?.username ?? "Neighbour";
    return (
      <div className="rounded-lg border border-border p-10 text-center">
        <p className="font-medium">One last step.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Create your LendLoop profile to list tools and send requests.
        </p>
        <div className="mt-6 flex justify-center">
          <Button
            variant="signal"
            className="min-h-11"
            onClick={() => ensureProfile({ name })}
          >
            Create my profile
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
