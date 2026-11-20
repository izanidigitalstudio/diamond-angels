import { query, mutation, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const getCurrentUser = query({
  args: {},
  returns: v.union(v.object({
    _id: v.id("users"), name: v.optional(v.string()), email: v.optional(v.string()),
    role: v.optional(v.string()), image: v.optional(v.string()), accountStatus: v.optional(v.string()),
  }), v.null()),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const user = await ctx.db.get(userId);
    if (!user) return null;
    return {
      _id: user._id, name: user.name, email: user.email, role: user.role,
      image: user.image, accountStatus: user.accountStatus,
    };
  },
});

export const requestAccountApproval = mutation({
  args: { name: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const user = await ctx.db.get(userId);
    if (!user) throw new Error("User not found");

    await ctx.db.patch(userId, {
      name: args.name?.trim() || user.name,
      accountStatus: "pending",
      accountStatusReason: undefined,
    });

    await ctx.scheduler.runAfter(0, internal.email.sendNewAccountRequest, {
      adminEmail: "izanidigitalstudio@gmail.com",
      userName: args.name?.trim() || user.name || "New user",
      userEmail: user.email || "Unknown email",
    });
    return null;
  },
});

export const setRole = mutation({
  args: { role: v.string(), adminCode: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const user = await ctx.db.get(userId);
    if (!user) throw new Error("User not found");

    if (args.role === "admin") {
      if (args.adminCode !== "2025") throw new Error("Invalid admin code");
      await ctx.db.patch(user._id, { role: "admin", accountStatus: "approved" });
      return null;
    }

    if (!["client", "talent"].includes(args.role)) throw new Error("Invalid role");
    await ctx.db.patch(user._id, { role: args.role, accountStatus: "pending" });

    await ctx.scheduler.runAfter(0, internal.email.sendNewAccountRequest, {
      adminEmail: "izanidigitalstudio@gmail.com",
      userName: user.name || "New user",
      userEmail: user.email || "Unknown email",
      requestedRole: args.role,
    });
    return null;
  },
});

export const listPendingAccountRequests = query({
  args: {},
  returns: v.array(v.object({
    _id: v.id("users"), name: v.optional(v.string()), email: v.optional(v.string()),
    role: v.optional(v.string()), _creationTime: v.number(),
  })),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const admin = await ctx.db.get(userId);
    if (!admin || admin.role !== "admin" || admin.accountStatus !== "approved") return [];

    const users = await ctx.db.query("users")
      .withIndex("by_accountStatus", (q) => q.eq("accountStatus", "pending"))
      .order("desc").collect();
    return users.map((u) => ({
      _id: u._id, name: u.name, email: u.email, role: u.role, _creationTime: u._creationTime,
    }));
  },
});

export const approveAccount = mutation({
  args: { userId: v.id("users") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const adminId = await getAuthUserId(ctx);
    if (!adminId) throw new Error("Not authenticated");
    const admin = await ctx.db.get(adminId);
    if (!admin || admin.role !== "admin" || admin.accountStatus !== "approved") throw new Error("Admin only");

    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("User not found");
    await ctx.db.patch(args.userId, { accountStatus: "approved", accountStatusReason: undefined });
    await ctx.scheduler.runAfter(0, internal.email.sendAccountApprovedEmail, {
      userEmail: user.email || "", userName: user.name || "Diamond Angels member",
    });
    return null;
  },
});

export const rejectAccount = mutation({
  args: { userId: v.id("users"), reason: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const adminId = await getAuthUserId(ctx);
    if (!adminId) throw new Error("Not authenticated");
    const admin = await ctx.db.get(adminId);
    if (!admin || admin.role !== "admin" || admin.accountStatus !== "approved") throw new Error("Admin only");

    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("User not found");
    await ctx.db.patch(args.userId, {
      accountStatus: "rejected",
      accountStatusReason: args.reason?.trim() || "Your account request was declined.",
    });
    await ctx.scheduler.runAfter(0, internal.email.sendAccountRejectedEmail, {
      userEmail: user.email || "", userName: user.name || "Diamond Angels member",
      reason: args.reason?.trim() || "Your account request was declined.",
    });
    return null;
  },
});

export const checkAndLinkOnboardedTalent = mutation({
  args: {}, returns: v.boolean(),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return false;
    const user = await ctx.db.get(userId);
    if (!user) return false;
    if (user.role) return false;
    if (!user.email) return false;

    const onboardedUsers = await ctx.db.query("users").withIndex("email", (q) => q.eq("email", user.email!)).collect();
    const onboardedUser = onboardedUsers.find((u) => u._id !== userId && u.role === "talent");
    if (!onboardedUser) return false;

    const talentProfile = await ctx.db.query("talentProfiles").withIndex("by_userId", (q) => q.eq("userId", onboardedUser._id)).first();
    if (talentProfile) await ctx.db.patch(talentProfile._id, { userId });

    await ctx.db.patch(userId, {
      role: "talent", name: onboardedUser.name || user.name, accountStatus: "approved",
    });
    await ctx.db.delete(onboardedUser._id);
    return true;
  },
});

export const setupAdmin = internalMutation({
  args: { email: v.string() }, returns: v.number(),
  handler: async (ctx, args) => {
    const users = await ctx.db.query("users").withIndex("email", (q) => q.eq("email", args.email)).collect();
    let count = 0;
    for (const user of users) {
      await ctx.db.patch(user._id, { role: "admin", accountStatus: "approved" });
      count++;
    }
    return count;
  },
});

export const cleanupOrphanedDevUser = mutation({
  args: {}, returns: v.string(),
  handler: async (ctx) => {
    const users = await ctx.db.query("users").withIndex("email", (q: any) => q.eq("email", "leboggg@gmail.com")).collect();
    let deletedAccounts = 0, deletedSessions = 0, deletedUsers = 0;
    for (const user of users) {
      const accounts = await ctx.db.query("authAccounts").collect();
      for (const acc of accounts) {
        if ((acc as any).userId?.toString() === user._id.toString()) { await ctx.db.delete(acc._id); deletedAccounts++; }
      }
      const sessions = await ctx.db.query("authSessions").collect();
      for (const s of sessions) {
        if ((s as any).userId?.toString() === user._id.toString()) { await ctx.db.delete(s._id); deletedSessions++; }
      }
      await ctx.db.delete(user._id); deletedUsers++;
    }
    return `Deleted ${deletedUsers} users, ${deletedAccounts} auth accounts, ${deletedSessions} sessions`;
  },
});
