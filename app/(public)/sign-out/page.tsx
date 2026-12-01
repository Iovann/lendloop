import { Suspense } from "react";

import { AuthShell } from "@/app/_components/auth-shell";
import { SignOutPanel } from "@/app/_components/sign-out-panel";

export default function SignOutPage() {
  return (
    <AuthShell
      eyebrow="End of session"
      title="See you soon."
      description="Thanks for sharing what you have. Your tools stay listed for the next neighbour."
    >
      <Suspense fallback={<div className="min-h-48" />}>
        <SignOutPanel />
      </Suspense>
    </AuthShell>
  );
}
