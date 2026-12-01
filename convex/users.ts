import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { env, internalMutation, mutation, query } from "./_generated/server";
import { currentUser, requireAdmin } from "./lib";

export const me = query({
  args: {},
  handler: async (ctx) => await currentUser(ctx),
});

export const ensureProfile = mutation({
  args: { name: v.string() },
  returns: v.id("users"),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    const initialEmail = env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
    const matchesInitialAdmin = Boolean(
      initialEmail &&
        identity.emailVerified === true &&
        identity.email?.trim().toLowerCase() === initialEmail,
    );
    const existingAdmin = matchesInitialAdmin
      ? await ctx.db
          .query("users")
          .withIndex("by_role", (q) => q.eq("role", "admin"))
          .first()
      : null;
    const shouldPromote = matchesInitialAdmin && !existingAdmin;

    if (existing) {
      if (shouldPromote && existing.role !== "admin") {
        await ctx.db.patch(existing._id, { role: "admin" });
      }
      return existing._id;
    }

    return await ctx.db.insert("users", {
      clerkId: identity.subject,
      name: args.name,
      role: shouldPromote ? "admin" : "user",
      trusted: false,
    });
  },
});

export const setTrusted = mutation({
  args: { userId: v.id("users"), trusted: v.boolean() },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const target = await ctx.db.get(args.userId);
    if (!target) throw new Error("Not found");
    await ctx.db.patch(args.userId, { trusted: args.trusted });
    return null;
  },
});

export const setRole = mutation({
  args: {
    userId: v.id("users"),
    role: v.union(v.literal("user"), v.literal("admin")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const target = await ctx.db.get(args.userId);
    if (!target) throw new Error("Not found");
    if (target._id === admin._id && args.role !== "admin") {
      throw new Error("Cannot demote self");
    }
    await ctx.db.patch(args.userId, { role: args.role });
    return null;
  },
});

export const bootstrapAdmin = internalMutation({
  args: { clerkId: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const existingAdmin = await ctx.db
      .query("users")
      .withIndex("by_role", (q) => q.eq("role", "admin"))
      .first();
    if (existingAdmin) throw new Error("Admin already exists");
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .unique();
    if (!user) throw new Error("User not found");
    await ctx.db.patch(user._id, { role: "admin" });
    return null;
  },
});

export const listUsers = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("users").collect();
  },
});

export const listPaginated = query({
  args: {
    paginationOpts: paginationOptsValidator,
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const term = args.search?.trim();
    const baseQuery = term
      ? ctx.db
          .query("users")
          .withSearchIndex("search_name", (q) => q.search("name", term))
      : ctx.db.query("users");
    return await baseQuery.paginate(args.paginationOpts);
  },
});
