import { v } from "convex/values";
import {
  env,
  internalAction,
  internalMutation,
  internalQuery,
  query,
} from "./_generated/server";
import { requestStatusValidator } from "./schema";
import { assertLoanActor, pushNotification, signPayload } from "./lib";

export const claimEvent = internalMutation({
  args: {
    eventId: v.string(),
    kind: v.union(v.literal("request"), v.literal("reminder")),
    loanId: v.id("loans"),
  },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("automationEvents")
      .withIndex("by_event_id", (q) => q.eq("eventId", args.eventId))
      .unique();
    if (existing) return false;
    await ctx.db.insert("automationEvents", {
      eventId: args.eventId,
      kind: args.kind,
      loanId: args.loanId,
      status: "processing",
    });
    if (args.kind === "reminder") {
      const loan = await ctx.db.get(args.loanId);
      if (loan) {
        const tool = await ctx.db.get(loan.toolId);
        await pushNotification(ctx, {
          userId: loan.borrowerId,
          loanId: args.loanId,
          toolName: tool?.name ?? "",
          kind: "loan_overdue",
          eventId: args.eventId,
        });
      }
    }
    return true;
  },
});

export const recipientForLoan = internalQuery({
  args: {
    loanId: v.id("loans"),
    audience: v.union(v.literal("owner"), v.literal("borrower")),
  },
  returns: v.object({
    clerkId: v.string(),
    toolName: v.string(),
    status: requestStatusValidator,
    startAt: v.number(),
    endAt: v.number(),
  }),
  handler: async (ctx, args) => {
    const loan = await ctx.db.get(args.loanId);
    if (!loan) throw new Error("Not found");
    const recipientId =
      args.audience === "owner" ? loan.ownerId : loan.borrowerId;
    const recipient = await ctx.db.get(recipientId);
    const tool = await ctx.db.get(loan.toolId);
    return {
      clerkId: recipient?.clerkId ?? "",
      toolName: tool?.name ?? "",
      status: loan.status,
      startAt: loan.startAt,
      endAt: loan.endAt,
    };
  },
});

export const dispatchRequestEvent = internalAction({
  args: {
    eventId: v.string(),
    loanId: v.id("loans"),
    audience: v.union(v.literal("owner"), v.literal("borrower")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const secret = env.AUTOMATION_HMAC_SECRET;
    const url = env.N8N_WEBHOOK_URL;
    if (!secret || !url) throw new Error("Automation misconfigured");

    const body = JSON.stringify({
      eventId: args.eventId,
      kind: "request",
      loanId: args.loanId,
      audience: args.audience,
      occurredAt: Date.now(),
    });
    const timestamp = String(Date.now());
    const signature = await signPayload(`${timestamp}.${body}`, secret);
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-lendloop-timestamp": timestamp,
        "x-lendloop-signature": `sha256=${signature}`,
      },
      body,
    });
    if (!response.ok) {
      throw new Error(`Webhook failed with status ${response.status}`);
    }
    return null;
  },
});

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
      .withIndex("by_loan", (q) => q.eq("loanId", args.loanId))
      .order("desc")
      .first();
  },
});
