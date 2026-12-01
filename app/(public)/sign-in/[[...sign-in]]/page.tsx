import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";

import { AuthShell } from "@/app/_components/auth-shell";

export default function SignInPage() {
  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Borrow nearby."
      description="Sign in to see what your neighbours are lending and to request the tools you need."
    >
      <Suspense fallback={<div className="min-h-96" />}>
        <SignIn
          path="/sign-in"
          routing="path"
          signUpUrl="/sign-up"
          fallbackRedirectUrl="/tools"
        />
      </Suspense>
    </AuthShell>
  );
}
