import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const categoryValidator = v.union(
  v.literal("drilling"),
  v.literal("cutting"),
  v.literal("fastening"),
  v.literal("measuring"),
  v.literal("gardening"),
);

export const availabilityValidator = v.union(
  v.literal("available"),
  v.literal("lent_out"),
  v.literal("maintenance"),
);

export const requestStatusValidator = v.union(
  v.literal("pending"),
  v.literal("approved"),
  v.literal("refused"),
  v.literal("returned"),
);

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    role: v.union(v.literal("user"), v.literal("admin")),
    trusted: v.boolean(),
  }).index("by_clerk_id", ["clerkId"]),

  tools: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    category: categoryValidator,
    condition: v.string(),
    description: v.string(),
    neighborhood: v.string(),
    availability: availabilityValidator,
  })
    .index("by_owner", ["ownerId"])
    .index("by_category", ["category"])
    .index("by_availability", ["availability"]),

  loans: defineTable({
    toolId: v.id("tools"),
    ownerId: v.id("users"),
    borrowerId: v.id("users"),
    startAt: v.number(),
    endAt: v.number(),
    status: requestStatusValidator,
  })
    .index("by_tool", ["toolId"])
    .index("by_borrower", ["borrowerId"])
    .index("by_owner", ["ownerId"])
    .index("by_status_end", ["status", "endAt"]),

  automationEvents: defineTable({
    eventId: v.string(),
    kind: v.union(v.literal("request"), v.literal("reminder")),
    loanId: v.id("loans"),
    status: v.union(
      v.literal("processing"),
      v.literal("sent"),
      v.literal("failed"),
    ),
    sentAt: v.optional(v.number()),
  })
    .index("by_event_id", ["eventId"])
    .index("by_loan", ["loanId"]),
});
