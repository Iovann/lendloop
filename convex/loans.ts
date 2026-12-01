import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalQuery, mutation, query, type QueryCtx } from "./_generated/server";
import {
  assertLoanActor,
  isOverdue,
  pushNotification,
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

    const loanId = await ctx.db.insert("loans", {
      toolId: args.toolId,
      ownerId: tool.ownerId,
      borrowerId: user._id,
      startAt: args.startAt,
      endAt: args.endAt,
      status: "pending",
    });
    await pushNotification(ctx, {
      userId: tool.ownerId,
      loanId,
      toolName: tool.name,
      kind: "request_received",
      eventId: `${loanId}:requested`,
    });
    await ctx.scheduler.runAfter(0, internal.automation.dispatchRequestEvent, {
      eventId: `${loanId}:requested`,
      loanId,
      audience: "owner",
    });
    return loanId;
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
    const tool = await ctx.db.get(loan.toolId);
    await pushNotification(ctx, {
      userId: loan.borrowerId,
      loanId: args.loanId,
      toolName: tool?.name ?? "",
      kind:
        args.decision === "approved" ? "request_approved" : "request_refused",
      eventId: `${args.loanId}:${args.decision}`,
    });
    await ctx.scheduler.runAfter(0, internal.automation.dispatchRequestEvent, {
      eventId: `${args.loanId}:${args.decision}`,
      loanId: args.loanId,
      audience: "borrower",
    });
    return null;
  },
});

export const markReturned = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { user, loan } = await assertLoanActor(ctx, args.loanId);
    if (loan.status !== "approved") throw new Error("Invalid transition");
    await ctx.db.patch(args.loanId, { status: "returned" });
    await ctx.db.patch(loan.toolId, { availability: "available" });
    const tool = await ctx.db.get(loan.toolId);
    await pushNotification(ctx, {
      userId: user._id === loan.borrowerId ? loan.ownerId : loan.borrowerId,
      loanId: args.loanId,
      toolName: tool?.name ?? "",
      kind: "loan_returned",
      eventId: `${args.loanId}:returned`,
    });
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

    const now = Date.now();
    return {
      ...result,
      page: await Promise.all(
        result.page.map(async (loan) => {
          const [tool, counterpart, lastEvent] = await Promise.all([
            ctx.db.get(loan.toolId),
            ctx.db.get(args.isOwner ? loan.borrowerId : loan.ownerId),
            ctx.db
              .query("automationEvents")
              .withIndex("by_loan", (q) => q.eq("loanId", loan._id))
              .order("desc")
              .first(),
          ]);
          return {
            _id: loan._id,
            toolId: loan.toolId,
            toolName: tool?.name ?? "",
            counterpartName: counterpart?.name ?? "",
            startAt: loan.startAt,
            endAt: loan.endAt,
            status: loan.status,
            isOwner: args.isOwner,
            isOverdue: isOverdue(loan, now),
            lastAutomation: lastEvent
              ? {
                  kind: lastEvent.kind,
                  status: lastEvent.status,
                  at: lastEvent.sentAt ?? lastEvent._creationTime,
                }
              : null,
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

async function enrichAdminLoans(ctx: QueryCtx, loans: Doc<"loans">[]) {
  const now = Date.now();
  return await Promise.all(
    loans.map(async (loan) => {
      const [tool, owner, borrower] = await Promise.all([
        ctx.db.get(loan.toolId),
        ctx.db.get(loan.ownerId),
        ctx.db.get(loan.borrowerId),
      ]);
      return {
        _id: loan._id,
        toolName: tool?.name ?? "",
        ownerName: owner?.name ?? "",
        borrowerName: borrower?.name ?? "",
        startAt: loan.startAt,
        endAt: loan.endAt,
        status: loan.status,
        isOverdue: isOverdue(loan, now),
      };
    }),
  );
}

export const allLoansPaginated = query({
  args: {
    paginationOpts: paginationOptsValidator,
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const term = args.search?.trim();
    if (term) {
      const [matchedTools, matchedUsers] = await Promise.all([
        ctx.db
          .query("tools")
          .withSearchIndex("search_name", (q) => q.search("name", term))
          .take(50),
        ctx.db
          .query("users")
          .withSearchIndex("search_name", (q) => q.search("name", term))
          .take(50),
      ]);
      const loanGroups = await Promise.all([
        ...matchedTools.map((tool) =>
          ctx.db
            .query("loans")
            .withIndex("by_tool", (q) => q.eq("toolId", tool._id))
            .take(50),
        ),
        ...matchedUsers.flatMap((member) => [
          ctx.db
            .query("loans")
            .withIndex("by_owner", (q) => q.eq("ownerId", member._id))
            .take(50),
          ctx.db
            .query("loans")
            .withIndex("by_borrower", (q) => q.eq("borrowerId", member._id))
            .take(50),
        ]),
      ]);
      const deduped = new Map<Id<"loans">, Doc<"loans">>();
      for (const group of loanGroups) {
        for (const loan of group) {
          deduped.set(loan._id, loan);
        }
      }
      const sorted = Array.from(deduped.values()).sort(
        (a, b) => b._creationTime - a._creationTime,
      );
      const offset = args.paginationOpts.cursor
        ? Number(args.paginationOpts.cursor)
        : 0;
      const safeOffset = Number.isFinite(offset) && offset >= 0 ? offset : 0;
      const slice = sorted.slice(
        safeOffset,
        safeOffset + args.paginationOpts.numItems,
      );
      const nextOffset = safeOffset + slice.length;
      return {
        page: await enrichAdminLoans(ctx, slice),
        isDone: nextOffset >= sorted.length,
        continueCursor: String(nextOffset),
      };
    }

    const result = await ctx.db
      .query("loans")
      .order("desc")
      .paginate(args.paginationOpts);
    return {
      ...result,
      page: await enrichAdminLoans(ctx, result.page),
    };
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
