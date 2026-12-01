import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { internalQuery, mutation, query, type QueryCtx } from "./_generated/server";
import {
  assertLoanActor,
  isOverdue,
  requireAdmin,
  requireUser,
  validRange,
} from "./lib";

export const create = mutation({
  args: {
    toolId: v.id("tools"),
    startAt: v.number(),
    endAt: v.number(),
  },
  returns: v.id("loans"),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool) throw new Error("Not found");
    if (tool.ownerId === user._id) throw new Error("Cannot borrow own tool");
    if (!validRange(args.startAt, args.endAt)) throw new Error("Invalid dates");

    const existing = await ctx.db
      .query("loans")
      .withIndex("by_tool", (q) => q.eq("toolId", args.toolId))
      .collect();
    const overlap = existing.some(
      (loan) =>
        (loan.status === "pending" || loan.status === "approved") &&
        args.startAt < loan.endAt &&
        args.endAt > loan.startAt,
    );
    if (overlap) throw new Error("Dates unavailable");

    return await ctx.db.insert("loans", {
      toolId: args.toolId,
      ownerId: tool.ownerId,
      borrowerId: user._id,
      startAt: args.startAt,
      endAt: args.endAt,
      status: "pending",
    });
  },
});

export const respond = mutation({
  args: {
    loanId: v.id("loans"),
    decision: v.union(v.literal("approved"), v.literal("refused")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { user } = await assertLoanActor(ctx, args.loanId);
    const loan = await ctx.db.get(args.loanId);
    if (!loan || loan.ownerId !== user._id) throw new Error("Forbidden");
    if (loan.status !== "pending") throw new Error("Invalid transition");

    await ctx.db.patch(args.loanId, { status: args.decision });
    if (args.decision === "approved") {
      await ctx.db.patch(loan.toolId, { availability: "lent_out" });
    }
    return null;
  },
});

export const markReturned = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { loan } = await assertLoanActor(ctx, args.loanId);
    if (loan.status !== "approved") throw new Error("Invalid transition");
    await ctx.db.patch(args.loanId, { status: "returned" });
    await ctx.db.patch(loan.toolId, { availability: "available" });
    return null;
  },
});

export const myLoans = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    return await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", user._id))
      .collect();
  },
});

export const incomingLoans = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    return await ctx.db
      .query("loans")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .collect();
  },
});

export const forMe = query({
  args: {
    paginationOpts: paginationOptsValidator,
    isOwner: v.boolean(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const result = args.isOwner
      ? await ctx.db
          .query("loans")
          .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
          .paginate(args.paginationOpts)
      : await ctx.db
          .query("loans")
          .withIndex("by_borrower", (q) => q.eq("borrowerId", user._id))
          .paginate(args.paginationOpts);

    return {
      ...result,
      page: await Promise.all(
        result.page.map(async (loan) => {
          const tool = await ctx.db.get(loan.toolId);
          const counterpartId = args.isOwner ? loan.borrowerId : loan.ownerId;
          const counterpart = await ctx.db.get(counterpartId);
          return {
            _id: loan._id,
            toolId: loan.toolId,
            toolName: tool?.name ?? "",
            counterpartName: counterpart?.name ?? "",
            startAt: loan.startAt,
            endAt: loan.endAt,
            status: loan.status,
            isOwner: args.isOwner,
          };
        }),
      ),
    };
  },
});

export const allLoans = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("loans").collect();
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const loans = await ctx.db.query("loans").collect();
    return loans.filter(
      (loan) => loan.borrowerId === user._id || loan.ownerId === user._id,
    );
  },
});

async function fetchOverdue(ctx: QueryCtx, now: number) {
  const loans = await ctx.db
    .query("loans")
    .withIndex("by_status_end", (q) =>
      q.eq("status", "approved").lt("endAt", now),
    )
    .collect();
  return loans.filter((loan) => isOverdue(loan, now));
}

export const overdue = internalQuery({
  args: { now: v.number() },
  handler: async (ctx, args) => await fetchOverdue(ctx, args.now),
});

export const overdueForAutomation = internalQuery({
  args: { now: v.number() },
  handler: async (ctx, args) => {
    const loans = await fetchOverdue(ctx, args.now);
    return await Promise.all(
      loans.map(async (loan) => {
        const borrower = await ctx.db.get(loan.borrowerId);
        return {
          loanId: loan._id,
          borrowerClerkId: borrower?.clerkId ?? "",
          endAt: loan.endAt,
        };
      }),
    );
  },
});
