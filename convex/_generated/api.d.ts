/* eslint-disable */
/**
 * Generated `api` utility.
 * THIS CODE IS AUTOMATICALLY GENERATED. To regenerate, run `npx convex dev`.
 * @module
 */
import type * as automation from "../automation.js";
import type * as loans from "../loans.js";
import type * as tools from "../tools.js";
import type * as users from "../users.js";
import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  automation: typeof automation;
  loans: typeof loans;
  tools: typeof tools;
  users: typeof users;
}>;

export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;
