import { mutation, query, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { requireAdmin } from "./access";

export const logSms = mutation({
  args: {
    gigId: v.optional(v.id("gigs")),
    recipientIds: v.array(v.id("talentProfiles")),
    recipientCount: v.number(),
    message: v.string(),
    channel: v.string(),
  },
  returns: v.id("smsLog"),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const logs = await ctx.db.query("smsLog").collect();
    return logs
      .filter((l: any) => l.gigId === args.gigId)
      .map((l: any) => ({
        _id: l._id,
        _creationTime: l._creationTime,
        recipientCount: l.recipientCount,
        message: l.message,
        channel: l.channel,
      }));
  },
});
