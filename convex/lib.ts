import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";

type Ctx = QueryCtx | MutationCtx;

export async function currentUser(ctx: Ctx): Promise<Doc<"users"> | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  return await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
    .unique();
}

export async function requireUser(ctx: Ctx): Promise<Doc<"users">> {
  const user = await currentUser(ctx);
  if (!user) throw new Error("Unauthorized");
  return user;
}

export async function requireAdmin(ctx: Ctx): Promise<Doc<"users">> {
  const user = await requireUser(ctx);
  if (user.role !== "admin") throw new Error("Forbidden");
  return user;
}

export async function assertToolOwner(ctx: Ctx, toolId: Id<"tools">) {
  const user = await requireUser(ctx);
  const tool = await ctx.db.get(toolId);
  if (!tool) throw new Error("Not found");
  if (tool.ownerId !== user._id) throw new Error("Forbidden");
  return { user, tool };
}

export async function assertLoanActor(ctx: Ctx, loanId: Id<"loans">) {
  const user = await requireUser(ctx);
  const loan = await ctx.db.get(loanId);
  if (!loan) throw new Error("Not found");
  if (loan.ownerId !== user._id && loan.borrowerId !== user._id) {
    throw new Error("Forbidden");
  }
  return { user, loan };
}

export const DAY_MS = 86_400_000;

export function isOverdue(loan: Doc<"loans">, now: number): boolean {
  return loan.status === "approved" && loan.endAt < now;
}

export function validRange(startAt: number, endAt: number): boolean {
  return (
    Number.isFinite(startAt) &&
    Number.isFinite(endAt) &&
    startAt < endAt &&
    endAt - startAt <= 30 * DAY_MS
  );
}

export type NotificationKind =
  | "request_received"
  | "request_approved"
  | "request_refused"
  | "loan_returned"
  | "loan_overdue";

export async function pushNotification(
  ctx: MutationCtx,
  input: {
    userId: Id<"users">;
    loanId: Id<"loans">;
    toolName: string;
    kind: NotificationKind;
    eventId?: string;
  },
) {
  if (input.eventId) {
    const existing = await ctx.db
      .query("notifications")
      .withIndex("by_event_id", (q) => q.eq("eventId", input.eventId))
      .unique();
    if (existing) return existing._id;
  }
  return await ctx.db.insert("notifications", {
    userId: input.userId,
    loanId: input.loanId,
    toolName: input.toolName,
    kind: input.kind,
    ...(input.eventId ? { eventId: input.eventId } : {}),
  });
}

export async function signPayload(
  payload: string,
  secret: string,
): Promise<string> {
  return await signature(payload, secret);
}

async function signature(payload: string, secret: string): Promise<string> {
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
    new TextEncoder().encode(payload),
  );
  return Array.from(new Uint8Array(bytes))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function equal(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function verifyWebhook(
  request: Request,
  secret: string,
  body: string,
  now: number,
): Promise<boolean> {
  const timestamp = request.headers.get("x-lendloop-timestamp");
  const provided = request.headers.get("x-lendloop-signature");
  if (!timestamp || !provided) return false;
  const sentAt = Number(timestamp);
  if (!Number.isFinite(sentAt) || Math.abs(now - sentAt) > 5 * 60_000) {
    return false;
  }
  const expected = await signature(`${timestamp}.${body}`, secret);
  return equal(expected, provided.replace(/^sha256=/, ""));
}
