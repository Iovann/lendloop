import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";

import { api, internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

async function seedUser(
  t: ReturnType<typeof convexTest>,
  clerkId: string,
  role: "user" | "admin" = "user",
) {
  return await t.run(async (ctx) =>
    ctx.db.insert("users", { clerkId, name: clerkId, role, trusted: false }),
  );
}

const toolFields = {
  name: "Cordless drill",
  category: "drilling",
  condition: "Good",
  description: "18V with two batteries.",
  neighborhood: "North side",
} as const;

describe("tools RBAC", () => {
  test("public list projects name and category only", async () => {
    const t = convexTest(schema, modules);
    const owner = await seedUser(t, "owner");
    await t.run((ctx) =>
      ctx.db.insert("tools", { ...toolFields, ownerId: owner, availability: "available" }),
    );

    const tools = await t.query(api.tools.listPublic);
    expect(tools).toHaveLength(1);
    expect(Object.keys(tools[0]).sort()).toEqual(["category", "name"]);
  });

  test("owner writes allowed, non-owner rejected, admin allowed", async () => {
    const t = convexTest(schema, modules);
    const ownerId = await seedUser(t, "owner");
    const strangerId = await seedUser(t, "stranger");
    const adminId = await seedUser(t, "admin", "admin");

    const asOwner = t.withIdentity({ subject: "owner" });
    const toolId = await asOwner.mutation(api.tools.create, toolFields);

    await asOwner.mutation(api.tools.update, {
      toolId,
      ...toolFields,
      name: "Renamed drill",
    });
    const renamed = await asOwner.query(api.tools.mine);
    expect(renamed[0].name).toBe("Renamed drill");

    const asStranger = t.withIdentity({ subject: "stranger" });
    await expect(
      asStranger.mutation(api.tools.update, { toolId, ...toolFields }),
    ).rejects.toThrowError("Forbidden");
    await expect(
      asStranger.mutation(api.tools.remove, { toolId }),
    ).rejects.toThrowError("Forbidden");

    const asAdmin = t.withIdentity({ subject: "admin" });
    await asAdmin.mutation(api.tools.removeByAdmin, { toolId });
    expect(await t.run((ctx) => ctx.db.get(toolId))).toBeNull();
    expect([ownerId, strangerId, adminId].length).toBe(3);
  });
});

describe("loans", () => {
  test("borrower creates, owner approves, overlapping dates rejected", async () => {
    const t = convexTest(schema, modules);
    const ownerId = await seedUser(t, "owner");
    const borrowerId = await seedUser(t, "borrower");
    const toolId = await t.run((ctx) =>
      ctx.db.insert("tools", {
        ...toolFields,
        ownerId,
        availability: "available",
      }),
    );

    const asBorrower = t.withIdentity({ subject: "borrower" });
    const startAt = Date.UTC(2026, 0, 10);
    const endAt = Date.UTC(2026, 0, 12);
    const loanId = await asBorrower.mutation(api.loans.create, {
      toolId,
      startAt,
      endAt,
    });

    await expect(
      asBorrower.mutation(api.loans.create, {
        toolId,
        startAt: endAt - 1000,
        endAt: endAt + 86_400_000,
      }),
    ).rejects.toThrowError("Dates unavailable");

    const asOwner = t.withIdentity({ subject: "owner" });
    await asOwner.mutation(api.loans.respond, {
      loanId,
      decision: "approved",
    });
    const loan = await t.run((ctx) => ctx.db.get(loanId));
    expect(loan?.status).toBe("approved");

    const asStranger = t.withIdentity({ subject: "stranger" });
    await expect(
      asStranger.mutation(api.loans.respond, { loanId, decision: "refused" }),
    ).rejects.toThrowError("Unauthorized");
    expect(borrowerId).toBeDefined();
  });
});

describe("automation write-back", () => {
  test("same event id produces one document", async () => {
    const t = convexTest(schema, modules);
    const ownerId = await seedUser(t, "owner");
    const loanId = await t.run(async (ctx) =>
      ctx.db.insert("loans", {
        toolId: await ctx.db.insert("tools", {
          ...toolFields,
          ownerId,
          availability: "available",
        }),
        ownerId,
        borrowerId: ownerId,
        startAt: 1,
        endAt: 2,
        status: "approved",
      }),
    );

    const event = {
      eventId: "reminder-42",
      kind: "reminder" as const,
      loanId,
      status: "sent" as const,
      sentAt: 1000,
    };
    await t.mutation(internal.automation.recordEvent, event);
    await t.mutation(internal.automation.recordEvent, event);

    const events = await t.run((ctx) =>
      ctx.db.query("automationEvents").collect(),
    );
    expect(events).toHaveLength(1);
  });
});
