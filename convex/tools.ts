import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx } from "./_generated/server";
import {
  categoryValidator,
  availabilityValidator,
} from "./schema";
import { assertToolOwner, requireAdmin, requireUser } from "./lib";

const toolFields = {
  name: v.string(),
  category: categoryValidator,
  condition: v.string(),
  description: v.string(),
  neighborhood: v.string(),
};

export const listPublic = query({
  args: {},
  handler: async (ctx) => {
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_availability", (q) => q.eq("availability", "available"))
      .take(100);
    return tools.map(({ name, category }) => ({ name, category }));
  },
});

export const listAll = query({
  args: {
    paginationOpts: paginationOptsValidator,
    category: v.optional(categoryValidator),
    availability: v.optional(availabilityValidator),
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const term = args.search?.trim();
    const baseQuery = term
      ? ctx.db.query("tools").withSearchIndex("search_name", (q) => {
          const searched = q.search("name", term);
          if (args.category !== undefined && args.availability !== undefined) {
            return searched
              .eq("category", args.category)
              .eq("availability", args.availability);
          }
          if (args.category !== undefined) {
            return searched.eq("category", args.category);
          }
          if (args.availability !== undefined) {
            return searched.eq("availability", args.availability);
          }
          return searched;
        })
      : args.category !== undefined && args.availability !== undefined
        ? ctx.db
            .query("tools")
            .withIndex("by_category_availability", (q) =>
              q
                .eq("category", args.category!)
                .eq("availability", args.availability!),
            )
        : args.category !== undefined
          ? ctx.db
              .query("tools")
              .withIndex("by_category", (q) => q.eq("category", args.category!))
          : args.availability !== undefined
            ? ctx.db
                .query("tools")
                .withIndex("by_availability", (q) =>
                  q.eq("availability", args.availability!),
                )
            : ctx.db.query("tools");
    const result = await baseQuery.paginate(args.paginationOpts);
    return {
      ...result,
      page: await Promise.all(
        result.page.map(async (tool) => {
          const owner = await ctx.db.get(tool.ownerId);
          return {
            ...tool,
            ownerName: owner?.name ?? "",
            ownerTrusted: owner?.trusted ?? false,
            isOwner: tool.ownerId === user._id,
          };
        }),
      ),
    };
  },
});

export const mine = query({
  args: {
    paginationOpts: paginationOptsValidator,
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const term = args.search?.trim();
    const baseQuery = term
      ? ctx.db
          .query("tools")
          .withSearchIndex("search_name", (q) =>
            q.search("name", term).eq("ownerId", user._id),
          )
      : ctx.db
          .query("tools")
          .withIndex("by_owner", (q) => q.eq("ownerId", user._id));
    return await baseQuery.paginate(args.paginationOpts);
  },
});

export const create = mutation({
  args: toolFields,
  returns: v.id("tools"),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    return await ctx.db.insert("tools", {
      ...args,
      ownerId: user._id,
      availability: "available",
    });
  },
});

export const update = mutation({
  args: { toolId: v.id("tools"), ...toolFields },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { toolId, ...fields } = args;
    await assertToolOwner(ctx, toolId);
    await ctx.db.patch(toolId, fields);
    return null;
  },
});

async function assertNoActiveLoans(ctx: MutationCtx, toolId: Id<"tools">) {
  const loans = await ctx.db
    .query("loans")
    .withIndex("by_tool", (q) => q.eq("toolId", toolId))
    .collect();
  const hasActive = loans.some(
    (loan) => loan.status === "pending" || loan.status === "approved",
  );
  if (hasActive) throw new Error("Tool has active loans");
}

export const remove = mutation({
  args: { toolId: v.id("tools") },
  returns: v.null(),
  handler: async (ctx, args) => {
    await assertToolOwner(ctx, args.toolId);
    await assertNoActiveLoans(ctx, args.toolId);
    await ctx.db.delete(args.toolId);
    return null;
  },
});

export const removeByAdmin = mutation({
  args: { toolId: v.id("tools") },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool) throw new Error("Not found");
    await assertNoActiveLoans(ctx, args.toolId);
    await ctx.db.delete(args.toolId);
    return null;
  },
});

export const setAvailability = mutation({
  args: { toolId: v.id("tools"), availability: availabilityValidator },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { tool } = await assertToolOwner(ctx, args.toolId);
    if (tool.availability === "lent_out" || args.availability === "lent_out") {
      throw new Error("Invalid availability transition");
    }
    await ctx.db.patch(args.toolId, { availability: args.availability });
    return null;
  },
});
