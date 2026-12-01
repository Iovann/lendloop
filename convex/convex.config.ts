import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
  env: {
    CLERK_JWT_ISSUER_DOMAIN: v.string(),
    AUTOMATION_HMAC_SECRET: v.string(),
  },
});

export default app;
