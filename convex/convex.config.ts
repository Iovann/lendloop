import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
  env: {
    CLERK_JWT_ISSUER_DOMAIN: v.string(),
    AUTOMATION_HMAC_SECRET: v.string(),
    N8N_WEBHOOK_URL: v.string(),
    INITIAL_ADMIN_EMAIL: v.optional(v.string()),
  },
});

export default app;
