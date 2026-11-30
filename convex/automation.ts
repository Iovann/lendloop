import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";
import { assertLoanActor } from "./lib";

export const recordEvent = internalMutation({
  args: {
    eventId: v.string(),
    kind: v.union(v.literal("request"), v.literal("reminder")),
    loanId: v.id("loans"),
    status: v.union(v.literal("sent"), v.literal("failed")),
    sentAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("automationEvents")
      .withIndex("by_event_id", (q) => q.eq("eventId", args.eventId))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, {
        status: args.status,
        sentAt: args.sentAt,
      });
      return existing._id;
    }
    return await ctx.db.insert("automationEvents", args);
  },
});

export const activityForLoan = query({
  args: { loanId: v.id("loans") },
  handler: async (ctx, args) => {
    await assertLoanActor(ctx, args.loanId);
    return await ctx.db
      .query("automationEvents")
      .filter((q) => q.eq(q.field("loanId"), args.loanId))
      .order("desc")
      .first();
  },
});
