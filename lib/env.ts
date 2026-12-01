function requireEnv(value: string | undefined, name: string): string {
  if (!value) throw new Error(`Missing ${name}`);
  return value;
}

export const publicEnv = {
  get convexUrl() {
    return requireEnv(
      process.env.NEXT_PUBLIC_CONVEX_URL,
      "NEXT_PUBLIC_CONVEX_URL",
    );
  },
  get clerkPublishableKey() {
    return requireEnv(
      process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
      "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
    );
  },
};

export const serverEnv = {
  get clerkSecretKey() {
    return requireEnv(process.env.CLERK_SECRET_KEY, "CLERK_SECRET_KEY");
  },
};
