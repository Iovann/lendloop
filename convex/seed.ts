import { v } from "convex/values";
import { internalMutation } from "./_generated/server";

const seedTools = [
  {
    name: "Cordless drill",
    category: "drilling",
    condition: "Good — two batteries",
    description: "18V drill with a spare battery and a mixed bit set. Ideal for shelves and small fixes.",
    neighborhood: "Bellevue",
    availability: "available",
  },
  {
    name: "Circular saw",
    category: "cutting",
    condition: "Good — blade recently changed",
    description: "Handles straight cuts in plywood up to 18 mm. Bring your own measuring tape.",
    neighborhood: "North Hill",
    availability: "available",
  },
  {
    name: "Socket set",
    category: "fastening",
    condition: "Excellent — complete set",
    description: "1/4 inch sockets, ratchet and extensions. Great for bike and furniture assembly.",
    neighborhood: "Riverside",
    availability: "lent_out",
  },
  {
    name: "Laser measure",
    category: "measuring",
    condition: "Good — new battery",
    description: "Accurate up to 40 m with area and volume modes. Small enough for a pocket.",
    neighborhood: "Bellevue",
    availability: "available",
  },
  {
    name: "Hedge trimmer",
    category: "gardening",
    condition: "Fair — works well",
    description: "Cordless trimmer for hedges and bushes. Please return it charged.",
    neighborhood: "Old Mill",
    availability: "maintenance",
  },
  {
    name: "Impact driver",
    category: "drilling",
    condition: "Excellent",
    description: "Compact impact driver for decking and long screws. Bits included.",
    neighborhood: "North Hill",
    availability: "available",
  },
  {
    name: "Utility knife set",
    category: "cutting",
    condition: "Good — spare blades",
    description: "Three knives and a pack of spare blades for cardboard, carpet and craft work.",
    neighborhood: "Riverside",
    availability: "available",
  },
  {
    name: "Spirit level",
    category: "measuring",
    condition: "Good — 80 cm",
    description: "Stable aluminium level for pictures, shelves and door frames.",
    neighborhood: "Old Mill",
    availability: "available",
  },
] as const;

export const demo = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    if (await ctx.db.query("tools").first()) return null;

    let owner = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", "seed-demo-owner"))
      .unique();

    if (!owner) {
      const ownerId = await ctx.db.insert("users", {
        clerkId: "seed-demo-owner",
        name: "Camille",
        role: "user",
        trusted: true,
      });
      owner = await ctx.db.get(ownerId);
    }

    if (!owner) throw new Error("Seed owner missing");

    for (const tool of seedTools) {
      await ctx.db.insert("tools", { ...tool, ownerId: owner._id });
    }

    return null;
  },
});
