import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { env, httpAction } from "./_generated/server";
import { verifyWebhook } from "./lib";

const http = httpRouter();

type EventPayload = {
  eventId: string;
  kind: "request" | "reminder";
  loanId: string;
  status: "sent" | "failed";
  sentAt?: number;
};

function parsePayload(body: string): EventPayload | null {
  const raw: unknown = JSON.parse(body);
  if (typeof raw !== "object" || raw === null) return null;
  const value = raw as Record<string, unknown>;
  const { eventId, kind, loanId, status, sentAt } = value;
  if (
    typeof eventId !== "string" ||
    typeof loanId !== "string" ||
    (kind !== "request" && kind !== "reminder") ||
    (status !== "sent" && status !== "failed")
  ) {
    return null;
  }
  if (sentAt !== undefined && typeof sentAt !== "number") return null;
  return { eventId, kind, loanId, status, sentAt };
}

http.route({
  path: "/automation/event",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const secret = env.AUTOMATION_HMAC_SECRET;
    if (!secret) return new Response("Misconfigured", { status: 500 });
    const body = await request.text();
    if (!(await verifyWebhook(request, secret, body, Date.now()))) {
      return new Response("Invalid signature", { status: 401 });
    }
    let payload: EventPayload | null;
    try {
      payload = parsePayload(body);
    } catch {
      return new Response("Invalid body", { status: 400 });
    }
    if (!payload) return new Response("Invalid body", { status: 400 });

    await ctx.runMutation(internal.automation.recordEvent, {
      eventId: payload.eventId,
      kind: payload.kind,
      loanId: payload.loanId as Id<"loans">,
      status: payload.status,
      sentAt: payload.sentAt,
    });
    return new Response(null, { status: 204 });
  }),
});

http.route({
  path: "/automation/claim",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const secret = env.AUTOMATION_HMAC_SECRET;
    if (!secret) return new Response("Misconfigured", { status: 500 });
    const body = await request.text();
    if (!(await verifyWebhook(request, secret, body, Date.now()))) {
      return new Response("Invalid signature", { status: 401 });
    }
    let raw: unknown;
    try {
      raw = JSON.parse(body);
    } catch {
      return new Response("Invalid body", { status: 400 });
    }
    if (typeof raw !== "object" || raw === null) {
      return new Response("Invalid body", { status: 400 });
    }
    const value = raw as Record<string, unknown>;
    const { eventId, kind, loanId } = value;
    if (
      typeof eventId !== "string" ||
      typeof loanId !== "string" ||
      (kind !== "request" && kind !== "reminder")
    ) {
      return new Response("Invalid body", { status: 400 });
    }
    const claimed = await ctx.runMutation(internal.automation.claimEvent, {
      eventId,
      kind,
      loanId: loanId as Id<"loans">,
    });
    return new Response(JSON.stringify({ claimed }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  }),
});

http.route({
  path: "/automation/recipient",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const secret = env.AUTOMATION_HMAC_SECRET;
    if (!secret) return new Response("Misconfigured", { status: 500 });
    const url = new URL(request.url);
    const loanId = url.searchParams.get("loanId");
    const audience = url.searchParams.get("audience");
    if (!loanId || (audience !== "owner" && audience !== "borrower")) {
      return new Response("Invalid query", { status: 400 });
    }
    const body = `${loanId}.${audience}`;
    if (!(await verifyWebhook(request, secret, body, Date.now()))) {
      return new Response("Invalid signature", { status: 401 });
    }
    const recipient = await ctx.runQuery(
      internal.automation.recipientForLoan,
      { loanId: loanId as Id<"loans">, audience },
    );
    return new Response(JSON.stringify(recipient), {
      headers: { "content-type": "application/json" },
    });
  }),
});

http.route({
  path: "/automation/overdue",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const secret = env.AUTOMATION_HMAC_SECRET;
    if (!secret) return new Response("Misconfigured", { status: 500 });
    if (!(await verifyWebhook(request, secret, "overdue", Date.now()))) {
      return new Response("Invalid signature", { status: 401 });
    }
    const loans = await ctx.runQuery(internal.loans.overdueForAutomation, {
      now: Date.now(),
    });
    return new Response(JSON.stringify({ loans }), {
      headers: { "content-type": "application/json" },
    });
  }),
});

export default http;
