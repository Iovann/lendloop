import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";

import { AuthShell } from "@/app/_components/auth-shell";

export default function SignUpPage() {
  return (
    <AuthShell
      eyebrow="Join the street"
      title="Lend locally."
      description="Create an account to list your tools and keep track of what you borrow."
    >
      <Suspense fallback={<div className="min-h-96" />}>
        <SignUp
          path="/sign-up"
          routing="path"
          signInUrl="/sign-in"
          fallbackRedirectUrl="/tools"
        />
      </Suspense>
    </AuthShell>
  );
}
