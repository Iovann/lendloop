import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";

import { api, internal } from "./_generated/api";
import { verifyWebhook } from "./lib";
import schema from "./schema";

const modules = {
  "./_generated/api.js": () => import("./_generated/api"),
  "./_generated/server.js": () => import("./_generated/server"),
  "./automation.ts": () => import("./automation"),
  "./http.ts": () => import("./http"),
  "./lib.ts": () => import("./lib"),
  "./loans.ts": () => import("./loans"),
  "./notifications.ts": () => import("./notifications"),
  "./seed.ts": () => import("./seed"),
  "./tools.ts": () => import("./tools"),
  "./users.ts": () => import("./users"),
};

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
    await t.run(async (ctx) => {
      await ctx.db.insert("tools", {
        ...toolFields,
        ownerId: owner,
        availability: "available",
      });
      await ctx.db.insert("tools", {
        ...toolFields,
        name: "Lent drill",
        ownerId: owner,
        availability: "lent_out",
      });
      await ctx.db.insert("tools", {
        ...toolFields,
        name: "Paused drill",
        ownerId: owner,
        availability: "maintenance",
      });
    });

    const tools = await t.query(api.tools.listPublic);
    expect(tools).toHaveLength(1);
    expect(tools[0].name).toBe(toolFields.name);
    expect(Object.keys(tools[0]).sort()).toEqual(["category", "name"]);
  });

  test("owner writes allowed, non-owner rejected, admin allowed", async () => {
    const t = convexTest(schema, modules);
    await seedUser(t, "owner");
    await seedUser(t, "stranger");
    await seedUser(t, "admin", "admin");

    const asOwner = t.withIdentity({ subject: "owner" });
    const toolId = await asOwner.mutation(api.tools.create, toolFields);

    await asOwner.mutation(api.tools.update, {
      toolId,
      ...toolFields,
      name: "Renamed drill",
    });
    const renamed = await asOwner.query(api.tools.mine, {
      paginationOpts: { numItems: 10, cursor: null },
    });
    expect(renamed.page[0].name).toBe("Renamed drill");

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
    const roles = await t.run((ctx) => ctx.db.query("users").collect());
    expect(roles.map((user) => `${user.clerkId}:${user.role}`).sort()).toEqual([
      "admin:admin",
      "owner:user",
      "stranger:user",
    ]);
  });

  test("setAvailability and listAll filters + ownerTrusted work with RBAC", async () => {
    const t = convexTest(schema, modules);
    await seedUser(t, "owner");
    const strangerId = await seedUser(t, "stranger");
    const adminId = await seedUser(t, "admin", "admin");

    const asOwner = t.withIdentity({ subject: "owner" });
    const asStranger = t.withIdentity({ subject: "stranger" });
    const asAdmin = t.withIdentity({ subject: "admin" });

    const drillId = await asOwner.mutation(api.tools.create, toolFields);
    const sawId = await asStranger.mutation(api.tools.create, {
      ...toolFields,
      name: "Circular saw",
      category: "cutting",
    });

    await asOwner.mutation(api.tools.setAvailability, {
      toolId: drillId,
      availability: "maintenance",
    });
    await expect(
      asStranger.mutation(api.tools.setAvailability, {
        toolId: drillId,
        availability: "available",
      }),
    ).rejects.toThrowError("Forbidden");

    // Admin grants trusted status to stranger
    await asAdmin.mutation(api.users.setTrusted, {
      userId: strangerId,
      trusted: true,
    });
    await expect(
      asOwner.mutation(api.users.setTrusted, {
        userId: strangerId,
        trusted: false,
      }),
    ).rejects.toThrowError("Forbidden");

    const cuttingReady = await asOwner.query(api.tools.listAll, {
      paginationOpts: { numItems: 10, cursor: null },
      category: "cutting",
      availability: "available",
    });
    expect(cuttingReady.page).toHaveLength(1);
    expect(cuttingReady.page[0]).toMatchObject({
      _id: sawId,
      ownerTrusted: true,
      isOwner: false,
    });

    const pausedOnly = await asOwner.query(api.tools.listAll, {
      paginationOpts: { numItems: 10, cursor: null },
      availability: "maintenance",
    });
    expect(pausedOnly.page).toHaveLength(1);
    expect(pausedOnly.page[0]._id).toBe(drillId);
    expect(pausedOnly.page[0].ownerTrusted).toBe(false);
    expect(pausedOnly.page[0].isOwner).toBe(true);

    await expect(
      asOwner.mutation(api.loans.create, {
        toolId: drillId,
        startAt: Date.UTC(2026, 2, 1),
        endAt: Date.UTC(2026, 2, 3),
      }),
    ).rejects.toThrowError("Cannot borrow own tool");

    // Admin paginated queries reject non-admins and prevent self-demotion
    await expect(
      asOwner.query(api.users.listPaginated, {
        paginationOpts: { numItems: 10, cursor: null },
      }),
    ).rejects.toThrowError("Forbidden");
    await expect(
      asOwner.query(api.loans.allLoansPaginated, {
        paginationOpts: { numItems: 10, cursor: null },
      }),
    ).rejects.toThrowError("Forbidden");
    await expect(
      asAdmin.mutation(api.users.setRole, { userId: adminId, role: "user" }),
    ).rejects.toThrowError("Cannot demote self");

    const adminUsers = await asAdmin.query(api.users.listPaginated, {
      paginationOpts: { numItems: 10, cursor: null },
    });
    expect(adminUsers.page).toHaveLength(3);

    // Search filters work across listAll, mine, listPaginated, and allLoansPaginated
    const searchedAll = await asOwner.query(api.tools.listAll, {
      paginationOpts: { numItems: 10, cursor: null },
      search: "circular",
    });
    expect(searchedAll.page).toHaveLength(1);
    expect(searchedAll.page[0]._id).toBe(sawId);

    const searchedMine = await asOwner.query(api.tools.mine, {
      paginationOpts: { numItems: 10, cursor: null },
      search: "circular",
    });
    expect(searchedMine.page).toHaveLength(0);

    const searchedMyDrill = await asOwner.query(api.tools.mine, {
      paginationOpts: { numItems: 10, cursor: null },
      search: "cordless",
    });
    expect(searchedMyDrill.page).toHaveLength(1);
    expect(searchedMyDrill.page[0]._id).toBe(drillId);

    const searchedUsers = await asAdmin.query(api.users.listPaginated, {
      paginationOpts: { numItems: 10, cursor: null },
      search: "stranger",
    });
    expect(searchedUsers.page).toHaveLength(1);
    expect(searchedUsers.page[0]._id).toBe(strangerId);

    await asOwner.mutation(api.loans.create, {
      toolId: sawId,
      startAt: Date.UTC(2026, 1, 1),
      endAt: Date.UTC(2026, 1, 3),
    });
    const searchedLoans = await asAdmin.query(api.loans.allLoansPaginated, {
      paginationOpts: { numItems: 10, cursor: null },
      search: "circular",
    });
    expect(searchedLoans.page).toHaveLength(1);
    expect(searchedLoans.page[0].toolName).toBe("Circular saw");

    const searchedLoansByUser = await asAdmin.query(
      api.loans.allLoansPaginated,
      {
        paginationOpts: { numItems: 10, cursor: null },
        search: "owner",
      },
    );
    expect(searchedLoansByUser.page).toHaveLength(1);
  });

  test("setAvailability rejects lent_out transitions and removal blocks active loans", async () => {
    const t = convexTest(schema, modules);
    await seedUser(t, "owner");
    await seedUser(t, "borrower");
    await seedUser(t, "admin", "admin");

    const asOwner = t.withIdentity({ subject: "owner" });
    const asBorrower = t.withIdentity({ subject: "borrower" });
    const asAdmin = t.withIdentity({ subject: "admin" });

    const toolId = await asOwner.mutation(api.tools.create, toolFields);

    // Owner cannot manually set availability to lent_out
    await expect(
      asOwner.mutation(api.tools.setAvailability, {
        toolId,
        availability: "lent_out",
      }),
    ).rejects.toThrowError("Invalid availability transition");

    // Pending loan blocks deletion by owner and admin
    const loanId = await asBorrower.mutation(api.loans.create, {
      toolId,
      startAt: Date.UTC(2026, 3, 1),
      endAt: Date.UTC(2026, 3, 3),
    });
    await expect(
      asOwner.mutation(api.tools.remove, { toolId }),
    ).rejects.toThrowError("Tool has active loans");
    await expect(
      asAdmin.mutation(api.tools.removeByAdmin, { toolId }),
    ).rejects.toThrowError("Tool has active loans");

    // Approved loan makes tool lent_out; cannot toggle availability or remove
    await asOwner.mutation(api.loans.respond, { loanId, decision: "approved" });
    await expect(
      asOwner.mutation(api.tools.setAvailability, {
        toolId,
        availability: "available",
      }),
    ).rejects.toThrowError("Invalid availability transition");
    await expect(
      asOwner.mutation(api.tools.remove, { toolId }),
    ).rejects.toThrowError("Tool has active loans");
    await expect(
      asAdmin.mutation(api.tools.removeByAdmin, { toolId }),
    ).rejects.toThrowError("Tool has active loans");

    // Once returned, removal succeeds and a second removeByAdmin throws Not found
    await asOwner.mutation(api.loans.markReturned, { loanId });
    await asAdmin.mutation(api.tools.removeByAdmin, { toolId });
    expect(await t.run((ctx) => ctx.db.get(toolId))).toBeNull();
    await expect(
      asAdmin.mutation(api.tools.removeByAdmin, { toolId }),
    ).rejects.toThrowError("Not found");

    // Refused loan does not block owner removal
    const tool2Id = await asOwner.mutation(api.tools.create, {
      ...toolFields,
      name: "Hammer drill",
    });
    const refusedLoanId = await asBorrower.mutation(api.loans.create, {
      toolId: tool2Id,
      startAt: Date.UTC(2026, 4, 1),
      endAt: Date.UTC(2026, 4, 3),
    });
    await asOwner.mutation(api.loans.respond, {
      loanId: refusedLoanId,
      decision: "refused",
    });
    await asOwner.mutation(api.tools.remove, { toolId: tool2Id });
    expect(await t.run((ctx) => ctx.db.get(tool2Id))).toBeNull();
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

  test("forMe exposes enriched loans only to the two actors", async () => {
    const t = convexTest(schema, modules);
    const ownerId = await seedUser(t, "owner");
    await seedUser(t, "borrower");
    await seedUser(t, "stranger");
    const toolId = await t.run((ctx) =>
      ctx.db.insert("tools", {
        ...toolFields,
        ownerId,
        availability: "available",
      }),
    );
    const asBorrower = t.withIdentity({ subject: "borrower" });
    await asBorrower.mutation(api.loans.create, {
      toolId,
      startAt: Date.UTC(2026, 0, 10),
      endAt: Date.UTC(2026, 0, 12),
    });

    const borrowerRows = await asBorrower.query(api.loans.forMe, {
      paginationOpts: { numItems: 10, cursor: null },
      isOwner: false,
    });
    expect(borrowerRows.page).toHaveLength(1);
    expect(borrowerRows.page[0]).toMatchObject({
      toolName: toolFields.name,
      counterpartName: "owner",
      isOwner: false,
      status: "pending",
    });

    const ownerRows = await t
      .withIdentity({ subject: "owner" })
      .query(api.loans.forMe, {
        paginationOpts: { numItems: 10, cursor: null },
        isOwner: true,
      });
    expect(ownerRows.page[0]).toMatchObject({
      counterpartName: "borrower",
      isOwner: true,
    });

    const strangerRows = await t
      .withIdentity({ subject: "stranger" })
      .query(api.loans.forMe, {
        paginationOpts: { numItems: 10, cursor: null },
        isOwner: false,
      });
    expect(strangerRows.page).toEqual([]);

    await expect(
      t.withIdentity({ subject: "ghost" }).query(api.loans.forMe, {
        paginationOpts: { numItems: 10, cursor: null },
        isOwner: false,
      }),
    ).rejects.toThrowError("Unauthorized");
  });

  test("loan transitions and actor RBAC enforce owner/borrower rules", async () => {
    const t = convexTest(schema, modules);
    const ownerId = await seedUser(t, "owner");
    await seedUser(t, "borrower");
    await seedUser(t, "stranger");
    const toolId = await t.run((ctx) =>
      ctx.db.insert("tools", {
        ...toolFields,
        ownerId,
        availability: "available",
      }),
    );

    const asOwner = t.withIdentity({ subject: "owner" });
    const asBorrower = t.withIdentity({ subject: "borrower" });
    const asStranger = t.withIdentity({ subject: "stranger" });
    const asGhost = t.withIdentity({ subject: "ghost" });

    const loanId = await asBorrower.mutation(api.loans.create, {
      toolId,
      startAt: Date.UTC(2026, 5, 1),
      endAt: Date.UTC(2026, 5, 3),
    });

    // Unauthenticated/unprofiled, stranger, and borrower cannot respond
    await expect(
      asGhost.mutation(api.loans.respond, { loanId, decision: "refused" }),
    ).rejects.toThrowError("Unauthorized");
    await expect(
      asStranger.mutation(api.loans.respond, { loanId, decision: "approved" }),
    ).rejects.toThrowError("Forbidden");
    await expect(
      asBorrower.mutation(api.loans.respond, { loanId, decision: "approved" }),
    ).rejects.toThrowError("Forbidden");

    // Cannot mark a pending loan returned
    await expect(
      asOwner.mutation(api.loans.markReturned, { loanId }),
    ).rejects.toThrowError("Invalid transition");

    // Owner approves; responding again is rejected
    await asOwner.mutation(api.loans.respond, { loanId, decision: "approved" });
    await expect(
      asOwner.mutation(api.loans.respond, { loanId, decision: "refused" }),
    ).rejects.toThrowError("Invalid transition");

    // Stranger cannot mark returned; owner can mark returned and restores availability
    await expect(
      asStranger.mutation(api.loans.markReturned, { loanId }),
    ).rejects.toThrowError("Forbidden");
    await asOwner.mutation(api.loans.markReturned, { loanId });
    expect((await t.run((ctx) => ctx.db.get(loanId)))?.status).toBe("returned");
    expect((await t.run((ctx) => ctx.db.get(toolId)))?.availability).toBe(
      "available",
    );
    expect(await asBorrower.query(api.notifications.unreadCount)).toBe(2);

    // Returning again is rejected
    await expect(
      asBorrower.mutation(api.loans.markReturned, { loanId }),
    ).rejects.toThrowError("Invalid transition");

    // Refused loan cannot be responded to again or marked returned
    const refusedLoanId = await asBorrower.mutation(api.loans.create, {
      toolId,
      startAt: Date.UTC(2026, 5, 10),
      endAt: Date.UTC(2026, 5, 12),
    });
    await asOwner.mutation(api.loans.respond, {
      loanId: refusedLoanId,
      decision: "refused",
    });
    await expect(
      asOwner.mutation(api.loans.respond, {
        loanId: refusedLoanId,
        decision: "approved",
      }),
    ).rejects.toThrowError("Invalid transition");
    await expect(
      asOwner.mutation(api.loans.markReturned, { loanId: refusedLoanId }),
    ).rejects.toThrowError("Invalid transition");
  });

  test("rejects borrowing paused tools and concurrent overlapping requests", async () => {
    const t = convexTest(schema, modules);
    const ownerId = await seedUser(t, "owner");
    await seedUser(t, "borrower-a");
    await seedUser(t, "borrower-b");
    const toolId = await t.run((ctx) =>
      ctx.db.insert("tools", {
        ...toolFields,
        ownerId,
        availability: "maintenance",
      }),
    );

    const asOwner = t.withIdentity({ subject: "owner" });
    const asBorrowerA = t.withIdentity({ subject: "borrower-a" });
    const asBorrowerB = t.withIdentity({ subject: "borrower-b" });

    // Paused tool cannot be borrowed
    await expect(
      asBorrowerA.mutation(api.loans.create, {
        toolId,
        startAt: Date.UTC(2026, 6, 1),
        endAt: Date.UTC(2026, 6, 3),
      }),
    ).rejects.toThrowError("Tool is paused");

    // Re-enable tool and run overlapping concurrent requests
    await asOwner.mutation(api.tools.setAvailability, {
      toolId,
      availability: "available",
    });

    const results = await Promise.allSettled([
      asBorrowerA.mutation(api.loans.create, {
        toolId,
        startAt: Date.UTC(2026, 6, 1),
        endAt: Date.UTC(2026, 6, 4),
      }),
      asBorrowerB.mutation(api.loans.create, {
        toolId,
        startAt: Date.UTC(2026, 6, 2),
        endAt: Date.UTC(2026, 6, 5),
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toMatchObject({
      message: expect.stringContaining("Dates unavailable"),
    });

    const storedLoans = await t.run((ctx) => ctx.db.query("loans").collect());
    expect(storedLoans).toHaveLength(1);
  });
});

describe("admin bootstrap", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test("first admin can be promoted once, then role changes require admin", async () => {
    const t = convexTest(schema, modules);
    const first = await seedUser(t, "first");
    const second = await seedUser(t, "second");

    await t.mutation(internal.users.bootstrapAdmin, { clerkId: "first" });
    const promoted = await t.run((ctx) => ctx.db.get(first));
    expect(promoted?.role).toBe("admin");
    await expect(
      t.mutation(internal.users.bootstrapAdmin, { clerkId: "second" }),
    ).rejects.toThrowError("Admin already exists");

    const asUser = t.withIdentity({ subject: "second" });
    await expect(
      asUser.mutation(api.users.setRole, { userId: second, role: "admin" }),
    ).rejects.toThrowError("Forbidden");
  });

  test("ensureProfile promotes matching verified INITIAL_ADMIN_EMAIL once", async () => {
    vi.stubEnv("INITIAL_ADMIN_EMAIL", "founder@lendloop.test");
    const t = convexTest(schema, modules);

    // Unverified matching email stays regular user
    const unverifiedId = await t
      .withIdentity({
        subject: "unverified",
        email: "founder@lendloop.test",
        emailVerified: false,
      })
      .mutation(api.users.ensureProfile, { name: "Unverified" });
    expect((await t.run((ctx) => ctx.db.get(unverifiedId)))?.role).toBe("user");

    // Non-matching verified email stays regular user
    const neighborId = await t
      .withIdentity({
        subject: "neighbor",
        email: "neighbor@lendloop.test",
        emailVerified: true,
      })
      .mutation(api.users.ensureProfile, { name: "Neighbor" });
    expect((await t.run((ctx) => ctx.db.get(neighborId)))?.role).toBe("user");

    // Verified matching email becomes admin when no admin exists yet
    const founderId = await t
      .withIdentity({
        subject: "founder",
        email: "Founder@lendloop.test",
        emailVerified: true,
      })
      .mutation(api.users.ensureProfile, { name: "Founder" });
    expect((await t.run((ctx) => ctx.db.get(founderId)))?.role).toBe("admin");

    // Once an admin exists, no second user is auto-promoted even with matching email
    const secondFounderId = await t
      .withIdentity({
        subject: "founder-2",
        email: "founder@lendloop.test",
        emailVerified: true,
      })
      .mutation(api.users.ensureProfile, { name: "Founder 2" });
    expect((await t.run((ctx) => ctx.db.get(secondFounderId)))?.role).toBe(
      "user",
    );
  });
});

describe("webhook signature", () => {
  async function sign(body: string, secret: string, timestamp: string) {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const bytes = await crypto.subtle.sign(
      "HMAC",
      key,
      new TextEncoder().encode(`${timestamp}.${body}`),
    );
    return Array.from(new Uint8Array(bytes))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }

  test("accepts a fresh signature and rejects a wrong secret or stale timestamp", async () => {
    const now = 1_800_000_000_000;
    const timestamp = String(now);
    const body = '{"eventId":"e1"}';
    const signature = await sign(body, "shared-secret", timestamp);
    const request = new Request("https://example.com/automation/event", {
      headers: {
        "x-lendloop-timestamp": timestamp,
        "x-lendloop-signature": `sha256=${signature}`,
      },
    });

    expect(await verifyWebhook(request, "shared-secret", body, now)).toBe(true);
    expect(await verifyWebhook(request, "other-secret", body, now)).toBe(false);
    expect(
      await verifyWebhook(request, "shared-secret", body, now + 6 * 60_000),
    ).toBe(false);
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

  test("claim rejects a replay before any notification", async () => {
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

    const claim = {
      eventId: "request-42",
      kind: "request" as const,
      loanId,
    };
    expect(await t.mutation(internal.automation.claimEvent, claim)).toBe(true);
    expect(await t.mutation(internal.automation.claimEvent, claim)).toBe(false);

    await t.mutation(internal.automation.recordEvent, {
      ...claim,
      status: "sent",
      sentAt: 1000,
    });
    const events = await t.run((ctx) =>
      ctx.db.query("automationEvents").collect(),
    );
    expect(events).toHaveLength(1);
    expect(events[0].status).toBe("sent");
  });

  test("activityForLoan enforces actor RBAC and forMe surfaces overdue and activity", async () => {
    const t = convexTest(schema, modules);
    const ownerId = await seedUser(t, "owner");
    const borrowerId = await seedUser(t, "borrower");
    await seedUser(t, "stranger");
    const toolId = await t.run((ctx) =>
      ctx.db.insert("tools", {
        ...toolFields,
        ownerId,
        availability: "lent_out",
      }),
    );
    const loanId = await t.run((ctx) =>
      ctx.db.insert("loans", {
        toolId,
        ownerId,
        borrowerId,
        startAt: 1,
        endAt: 2,
        status: "approved",
      }),
    );
    await t.mutation(internal.automation.recordEvent, {
      eventId: "overdue:test:1",
      kind: "reminder",
      loanId,
      status: "sent",
      sentAt: 5000,
    });

    const asOwner = t.withIdentity({ subject: "owner" });
    const asBorrower = t.withIdentity({ subject: "borrower" });
    const asStranger = t.withIdentity({ subject: "stranger" });

    expect(
      await asOwner.query(api.automation.activityForLoan, { loanId }),
    ).toMatchObject({ eventId: "overdue:test:1", status: "sent" });
    expect(
      await asBorrower.query(api.automation.activityForLoan, { loanId }),
    ).toMatchObject({ eventId: "overdue:test:1", status: "sent" });
    await expect(
      asStranger.query(api.automation.activityForLoan, { loanId }),
    ).rejects.toThrowError("Forbidden");

    const rows = await asBorrower.query(api.loans.forMe, {
      paginationOpts: { numItems: 10, cursor: null },
      isOwner: false,
    });
    expect(rows.page[0]).toMatchObject({
      isOverdue: true,
      lastAutomation: {
        kind: "reminder",
        status: "sent",
        at: 5000,
      },
    });
  });
});

describe("automation HTTP actions", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  async function signPayload(payload: string, secret: string, timestamp: string) {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const bytes = await crypto.subtle.sign(
      "HMAC",
      key,
      new TextEncoder().encode(`${timestamp}.${payload}`),
    );
    return Array.from(new Uint8Array(bytes))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }

  test("claim, recipient, overdue, and event routes enforce HMAC and idempotence", async () => {
    const secret = "shared-secret";
    vi.stubEnv("AUTOMATION_HMAC_SECRET", secret);

    const t = convexTest(schema, modules);
    const ownerId = await seedUser(t, "owner");
    const borrowerId = await seedUser(t, "borrower");
    const toolId = await t.run((ctx) =>
      ctx.db.insert("tools", {
        ...toolFields,
        ownerId,
        availability: "lent_out",
      }),
    );
    const overdueLoanId = await t.run((ctx) =>
      ctx.db.insert("loans", {
        toolId,
        ownerId,
        borrowerId,
        startAt: 1,
        endAt: Date.now() - 60_000,
        status: "approved",
      }),
    );
    await t.run((ctx) =>
      ctx.db.insert("loans", {
        toolId,
        ownerId,
        borrowerId,
        startAt: Date.now(),
        endAt: Date.now() + 86_400_000,
        status: "approved",
      }),
    );

    const now = String(Date.now());

    // 1. /automation/overdue rejects invalid HMAC and lists only overdue loans
    const badOverdue = await t.fetch("/automation/overdue", {
      headers: {
        "x-lendloop-timestamp": now,
        "x-lendloop-signature": "sha256=bad",
      },
    });
    expect(badOverdue.status).toBe(401);

    const overdueSig = await signPayload("overdue", secret, now);
    const okOverdue = await t.fetch("/automation/overdue", {
      headers: {
        "x-lendloop-timestamp": now,
        "x-lendloop-signature": `sha256=${overdueSig}`,
      },
    });
    expect(okOverdue.status).toBe(200);
    const overdueJson = (await okOverdue.json()) as { loans: Array<{ loanId: string }> };
    expect(overdueJson.loans).toHaveLength(1);
    expect(overdueJson.loans[0].loanId).toBe(overdueLoanId);

    // 2. /automation/claim returns { claimed: true } once, then { claimed: false } on replay
    const claimBody = JSON.stringify({
      eventId: `overdue:${overdueLoanId}:2026-12-01`,
      kind: "reminder",
      loanId: overdueLoanId,
    });
    const claimSig = await signPayload(claimBody, secret, now);
    const firstClaim = await t.fetch("/automation/claim", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-lendloop-timestamp": now,
        "x-lendloop-signature": `sha256=${claimSig}`,
      },
      body: claimBody,
    });
    expect(firstClaim.status).toBe(200);
    expect(await firstClaim.json()).toEqual({ claimed: true });

    const replayClaim = await t.fetch("/automation/claim", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-lendloop-timestamp": now,
        "x-lendloop-signature": `sha256=${claimSig}`,
      },
      body: claimBody,
    });
    expect(replayClaim.status).toBe(200);
    expect(await replayClaim.json()).toEqual({ claimed: false });

    // 3. /automation/recipient verifies `${loanId}.${audience}` and returns no email
    const wrongRecipientSig = await signPayload(
      `loanId=${overdueLoanId}&audience=borrower`,
      secret,
      now,
    );
    const rejectedRecipient = await t.fetch(
      `/automation/recipient?loanId=${overdueLoanId}&audience=borrower`,
      {
        headers: {
          "x-lendloop-timestamp": now,
          "x-lendloop-signature": `sha256=${wrongRecipientSig}`,
        },
      },
    );
    expect(rejectedRecipient.status).toBe(401);

    const recipientSig = await signPayload(`${overdueLoanId}.borrower`, secret, now);
    const okRecipient = await t.fetch(
      `/automation/recipient?loanId=${overdueLoanId}&audience=borrower`,
      {
        headers: {
          "x-lendloop-timestamp": now,
          "x-lendloop-signature": `sha256=${recipientSig}`,
        },
      },
    );
    expect(okRecipient.status).toBe(200);
    const recipientJson = (await okRecipient.json()) as Record<string, unknown>;
    expect(recipientJson).toMatchObject({
      clerkId: "borrower",
      toolName: toolFields.name,
      status: "approved",
    });
    expect("email" in recipientJson).toBe(false);

    // 4. /automation/event updates the claimed document idempotently
    const eventBody = JSON.stringify({
      eventId: `overdue:${overdueLoanId}:2026-12-01`,
      kind: "reminder",
      loanId: overdueLoanId,
      status: "sent",
      sentAt: 123456,
    });
    const eventSig = await signPayload(eventBody, secret, now);
    const okEvent = await t.fetch("/automation/event", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-lendloop-timestamp": now,
        "x-lendloop-signature": `sha256=${eventSig}`,
      },
      body: eventBody,
    });
    expect(okEvent.status).toBe(204);

    const stored = await t.run((ctx) =>
      ctx.db.query("automationEvents").collect(),
    );
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe("sent");
    expect(stored[0].sentAt).toBe(123456);
  });
});

describe("in-app notifications", () => {
  test("loan lifecycle and overdue claim emit notifications with RBAC and idempotence", async () => {
    const t = convexTest(schema, modules);
    const ownerId = await seedUser(t, "owner");
    await seedUser(t, "borrower");
    await seedUser(t, "stranger");
    const toolId = await t.run((ctx) =>
      ctx.db.insert("tools", {
        ...toolFields,
        ownerId,
        availability: "available",
      }),
    );

    const asOwner = t.withIdentity({ subject: "owner" });
    const asBorrower = t.withIdentity({ subject: "borrower" });
    const asStranger = t.withIdentity({ subject: "stranger" });

    // 1. Borrow request notifies owner
    const loanId = await asBorrower.mutation(api.loans.create, {
      toolId,
      startAt: Date.UTC(2026, 0, 10),
      endAt: Date.UTC(2026, 0, 12),
    });
    expect(await asOwner.query(api.notifications.unreadCount)).toBe(1);
    expect(await asBorrower.query(api.notifications.unreadCount)).toBe(0);

    const ownerList = await asOwner.query(api.notifications.list, {
      paginationOpts: { numItems: 10, cursor: null },
    });
    expect(ownerList.page[0]).toMatchObject({
      kind: "request_received",
      toolName: toolFields.name,
      loanId,
    });

    // Stranger cannot mark owner's notification read
    await expect(
      asStranger.mutation(api.notifications.markRead, {
        notificationId: ownerList.page[0]._id,
      }),
    ).rejects.toThrowError("Forbidden");

    // Owner marks read
    await asOwner.mutation(api.notifications.markRead, {
      notificationId: ownerList.page[0]._id,
    });
    expect(await asOwner.query(api.notifications.unreadCount)).toBe(0);

    // 2. Approval notifies borrower
    await asOwner.mutation(api.loans.respond, {
      loanId,
      decision: "approved",
    });
    expect(await asBorrower.query(api.notifications.unreadCount)).toBe(1);

    // 3. Overdue reminder claim notifies borrower once (replay ignored)
    const reminderEvent = {
      eventId: `overdue:${loanId}:2026-12-01`,
      kind: "reminder" as const,
      loanId,
    };
    expect(await t.mutation(internal.automation.claimEvent, reminderEvent)).toBe(true);
    expect(await t.mutation(internal.automation.claimEvent, reminderEvent)).toBe(false);
    expect(await asBorrower.query(api.notifications.unreadCount)).toBe(2);

    // 4. Returning the tool notifies owner; markAllRead clears borrower's unread only
    await asBorrower.mutation(api.loans.markReturned, { loanId });
    expect(await asOwner.query(api.notifications.unreadCount)).toBe(1);

    await asBorrower.mutation(api.notifications.markAllRead);
    expect(await asBorrower.query(api.notifications.unreadCount)).toBe(0);
    expect(await asOwner.query(api.notifications.unreadCount)).toBe(1);

    // Unauthenticated rejected
    await expect(t.query(api.notifications.unreadCount)).rejects.toThrowError(
      "Unauthorized",
    );
  });
});

describe("request event dispatch", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  async function seedLoan(t: ReturnType<typeof convexTest>) {
    const ownerId = await seedUser(t, "owner");
    const borrowerId = await seedUser(t, "borrower");
    const toolId = await t.run((ctx) =>
      ctx.db.insert("tools", {
        ...toolFields,
        ownerId,
        availability: "available",
      }),
    );
    const loanId = await t.run((ctx) =>
      ctx.db.insert("loans", {
        toolId,
        ownerId,
        borrowerId,
        startAt: Date.UTC(2026, 0, 10),
        endAt: Date.UTC(2026, 0, 12),
        status: "pending",
      }),
    );
    return { ownerId, borrowerId, loanId };
  }

  test("throws when the automation env is missing", async () => {
    const t = convexTest(schema, modules);
    const { loanId } = await seedLoan(t);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      t.action(internal.automation.dispatchRequestEvent, {
        eventId: "loan:requested",
        loanId,
        audience: "owner",
      }),
    ).rejects.toThrowError("Automation misconfigured");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("posts a signed minimal payload to the n8n webhook", async () => {
    const secret = "shared-secret";
    const url = "https://n8n.test/webhook/lendloop-request";
    vi.stubEnv("AUTOMATION_HMAC_SECRET", secret);
    vi.stubEnv("N8N_WEBHOOK_URL", url);
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    const t = convexTest(schema, modules);
    const { loanId } = await seedLoan(t);
    await t.action(internal.automation.dispatchRequestEvent, {
      eventId: `${loanId}:requested`,
      loanId,
      audience: "owner",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl, calledInit] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(calledUrl).toBe(url);
    expect(calledInit.method).toBe("POST");

    const headers = calledInit.headers as Record<string, string>;
    const body = calledInit.body as string;
    expect(JSON.parse(body)).toMatchObject({
      eventId: `${loanId}:requested`,
      kind: "request",
      loanId,
      audience: "owner",
    });
    expect(body).not.toContain("@");

    const request = new Request(url, {
      method: "POST",
      headers: {
        "x-lendloop-timestamp": headers["x-lendloop-timestamp"],
        "x-lendloop-signature": headers["x-lendloop-signature"],
      },
    });
    expect(
      await verifyWebhook(request, secret, body, Date.now()),
    ).toBe(true);
    expect(
      await verifyWebhook(request, "other-secret", body, Date.now()),
    ).toBe(false);
  });

  test("throws when n8n rejects the webhook", async () => {
    vi.stubEnv("AUTOMATION_HMAC_SECRET", "shared-secret");
    vi.stubEnv("N8N_WEBHOOK_URL", "https://n8n.test/webhook/lendloop-request");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("boom", { status: 500 })),
    );

    const t = convexTest(schema, modules);
    const { loanId } = await seedLoan(t);
    await expect(
      t.action(internal.automation.dispatchRequestEvent, {
        eventId: `${loanId}:requested`,
        loanId,
        audience: "owner",
      }),
    ).rejects.toThrowError("Webhook failed with status 500");
  });
});

describe("seed demo", () => {
  test("creates one trusted owner and the demo tools once", async () => {
    const t = convexTest(schema, modules);

    await t.mutation(internal.seed.demo, {});
    await t.mutation(internal.seed.demo, {});

    const owner = await t.run((ctx) =>
      ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", "seed-demo-owner"))
        .unique(),
    );
    expect(owner).toMatchObject({ name: "Camille", trusted: true, role: "user" });

    const tools = await t.run((ctx) => ctx.db.query("tools").collect());
    expect(tools).toHaveLength(8);
    expect(tools.every((tool) => tool.ownerId === owner?._id)).toBe(true);
  });
});

describe("current user and recipients", () => {
  test("me returns null without a session and the profile with one", async () => {
    const t = convexTest(schema, modules);
    expect(await t.query(api.users.me)).toBeNull();

    const userId = await seedUser(t, "owner");
    const me = await t
      .withIdentity({ subject: "owner" })
      .query(api.users.me);
    expect(me?._id).toBe(userId);
  });

  test("recipientForLoan rejects a missing loan", async () => {
    const t = convexTest(schema, modules);
    const ownerId = await seedUser(t, "owner");
    const toolId = await t.run((ctx) =>
      ctx.db.insert("tools", {
        ...toolFields,
        ownerId,
        availability: "available",
      }),
    );
    const loanId = await t.run(async (ctx) => {
      const id = await ctx.db.insert("loans", {
        toolId,
        ownerId,
        borrowerId: ownerId,
        startAt: 1,
        endAt: 2,
        status: "pending",
      });
      await ctx.db.delete(id);
      return id;
    });

    await expect(
      t.query(internal.automation.recipientForLoan, {
        loanId,
        audience: "borrower",
      }),
    ).rejects.toThrowError("Not found");
  });
});

describe("automation HTTP signature guard", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test("every route rejects a request without a signature", async () => {
    vi.stubEnv("AUTOMATION_HMAC_SECRET", "shared-secret");
    const t = convexTest(schema, modules);

    const claim = await t.fetch("/automation/claim", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ eventId: "e1", kind: "request", loanId: "x" }),
    });
    expect(claim.status).toBe(401);

    const event = await t.fetch("/automation/event", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    });
    expect(event.status).toBe(401);

    const recipient = await t.fetch(
      "/automation/recipient?loanId=x&audience=borrower",
    );
    expect(recipient.status).toBe(401);

    const overdue = await t.fetch("/automation/overdue");
    expect(overdue.status).toBe(401);
  });

  test("every route rejects a stale timestamp", async () => {
    const secret = "shared-secret";
    vi.stubEnv("AUTOMATION_HMAC_SECRET", secret);
    const t = convexTest(schema, modules);
    const stale = String(Date.now() - 6 * 60_000);

    const signStale = async (payload: string) => {
      const key = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(secret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"],
      );
      const bytes = await crypto.subtle.sign(
        "HMAC",
        key,
        new TextEncoder().encode(`${stale}.${payload}`),
      );
      return Array.from(new Uint8Array(bytes))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
    };

    const overdueSig = await signStale("overdue");
    const staleOverdue = await t.fetch("/automation/overdue", {
      headers: {
        "x-lendloop-timestamp": stale,
        "x-lendloop-signature": `sha256=${overdueSig}`,
      },
    });
    expect(staleOverdue.status).toBe(401);

    const eventBody = JSON.stringify({ eventId: "e1" });
    const eventSig = await signStale(eventBody);
    const staleEvent = await t.fetch("/automation/event", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-lendloop-timestamp": stale,
        "x-lendloop-signature": `sha256=${eventSig}`,
      },
      body: eventBody,
    });
    expect(staleEvent.status).toBe(401);
  });
});
