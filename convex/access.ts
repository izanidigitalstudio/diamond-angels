import { getAuthUserId } from "@convex-dev/auth/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";

type AuthenticatedContext = QueryCtx | MutationCtx;

export async function requireApprovedUser(ctx: AuthenticatedContext) {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new Error("Not authenticated");

  const user = await ctx.db.get(userId);
  if (!user) throw new Error("Not authenticated");
  if (user.accessStatus === "pending") {
    throw new Error("Your account is pending admin approval.");
  }
  if (user.accessStatus === "rejected") {
    throw new Error("Your access request was declined.");
  }
  if (user.mustSetPassword) {
    throw new Error("Complete your password setup before accessing the platform.");
  }
  return user;
}

export async function requireAdmin(ctx: AuthenticatedContext) {
  const user = await requireApprovedUser(ctx);
  if (user.role !== "admin") throw new Error("Admin access required");
  return user;
}
