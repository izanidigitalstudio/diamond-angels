import { v } from "convex/values";
import { internalMutation, internalQuery, query } from "./_generated/server";
import { requireAdmin } from "./access";

const inviteStatus = v.union(
  v.literal("active"),
  v.literal("used"),
  v.literal("locked"),
  v.literal("expired"),
  v.literal("revoked")
);

export const listMyInvites = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("accessInvites"),
      name: v.string(),
      email: v.string(),
      phone: v.string(),
      status: inviteStatus,
      mode: v.union(v.literal("activation"), v.literal("reset")),
      role: v.union(v.literal("client"), v.literal("talent")),
      createdAt: v.number(),
      expiresAt: v.number(),
      attempts: v.number(),
    })
  ),
  handler: async (ctx) => {
    const admin = await requireAdmin(ctx);
    const invites = await ctx.db
      .query("accessInvites")
      .withIndex("by_createdBy", (q) => q.eq("createdBy", admin._id))
      .order("desc")
      .take(30);
    const now = Date.now();

    return invites.map((invite) => ({
      _id: invite._id,
      name: invite.name,
      email: invite.email,
      phone: invite.phone,
      status: invite.status === "active" && invite.expiresAt <= now ? "expired" as const : invite.status,
      mode: invite.mode,
      role: invite.role ?? "client",
      createdAt: invite.createdAt,
      expiresAt: invite.expiresAt,
      attempts: invite.attempts,
    }));
  },
});

export const validatePinAttempt = internalMutation({
  args: { email: v.string(), pinHash: v.string() },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const activeInvites = await ctx.db
      .query("accessInvites")
      .withIndex("by_email_status", (q) => q.eq("email", email).eq("status", "active"))
      .collect();
    const invite = activeInvites.find((candidate) => candidate.mode === "activation");
    if (!invite) return false;

    if (invite.expiresAt <= Date.now()) {
      await ctx.db.patch(invite._id, { status: "expired" });
      return false;
    }
    if (invite.attempts >= 5) {
      await ctx.db.patch(invite._id, { status: "locked" });
      return false;
    }

    const matches = invite.pinHash === args.pinHash;
    const attempts = invite.attempts + 1;
    await ctx.db.patch(invite._id, {
      attempts,
      status: !matches && attempts >= 5 ? "locked" : "active",
    });
    return matches;
  },
});

export const storeAccessInvite = internalMutation({
  args: {
    createdBy: v.id("users"),
    name: v.string(),
    email: v.string(),
    phone: v.string(),
    role: v.union(v.literal("client"), v.literal("talent")),
    pinHash: v.string(),
    createdAt: v.number(),
    expiresAt: v.number(),
  },
  returns: v.object({ mode: v.union(v.literal("activation"), v.literal("reset")) }),
  handler: async (ctx, args) => {
    const admin = await ctx.db.get(args.createdBy);
    if (
      !admin ||
      admin.role !== "admin" ||
      admin.accessStatus === "pending" ||
      admin.accessStatus === "rejected" ||
      admin.mustSetPassword
    ) {
      throw new Error("Admin access required");
    }

    const email = args.email.trim().toLowerCase();
    const name = args.name.trim();
    const phone = args.phone.replace(/[^\d+]/g, "");
    if (!name || name.length > 100) throw new Error("Enter a valid name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      throw new Error("Enter a valid email address.");
    }
    if (!/^\+?\d{8,15}$/.test(phone)) throw new Error("Enter a valid phone number.");
    if (!/^[a-f0-9]{64}$/.test(args.pinHash)) throw new Error("Invalid invitation PIN.");

    const oldInvites = await ctx.db
      .query("accessInvites")
      .withIndex("by_email_status", (q) => q.eq("email", email).eq("status", "active"))
      .collect();
    for (const oldInvite of oldInvites) {
      await ctx.db.patch(oldInvite._id, { status: "revoked" });
    }

    const authAccount = await ctx.db
      .query("authAccounts")
      .withIndex("providerAndAccountId", (q) => q.eq("provider", "password").eq("providerAccountId", email))
      .first();
    const mode = authAccount ? "reset" : "activation";

    await ctx.db.insert("accessInvites", {
      createdBy: admin._id,
      name,
      email,
      phone,
      role: args.role,
      pinHash: args.pinHash,
      status: "active",
      mode,
      attempts: 0,
      createdAt: args.createdAt,
      expiresAt: args.expiresAt,
    });

    if (authAccount) {
      const user = await ctx.db.get(authAccount.userId);
      if (!user) throw new Error("The linked account could not be found.");
      await ctx.db.patch(user._id, {
        name: user.name || name,
        phone,
        role: user.role || args.role,
        accessStatus: "approved",
        mustSetPassword: true,
        setupPinHash: args.pinHash,
        setupExpiresAt: args.expiresAt,
      });
    }

    return { mode };
  },
});

export const getPasswordSetupUser = internalQuery({
  args: { userId: v.id("users") },
  returns: v.object({ email: v.string(), setupPinHash: v.string(), setupExpiresAt: v.number() }),
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user?.email || !user.mustSetPassword || !user.setupPinHash || user.setupExpiresAt === undefined) {
      throw new Error("Password setup is not required for this account.");
    }
    if (user.setupExpiresAt <= Date.now()) throw new Error("The setup PIN has expired. Ask the admin for a new one.");
    if (user.accessStatus === "pending" || user.accessStatus === "rejected") {
      throw new Error("This account is not active.");
    }
    return { email: user.email, setupPinHash: user.setupPinHash, setupExpiresAt: user.setupExpiresAt };
  },
});

export const finishPasswordSetup = internalMutation({
  args: { userId: v.id("users") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user?.mustSetPassword || !user.email) {
      throw new Error("Password setup is not required for this account.");
    }

    const activeInvites = await ctx.db
      .query("accessInvites")
      .withIndex("by_email_status", (q) => q.eq("email", user.email!.toLowerCase()).eq("status", "active"))
      .collect();
    for (const invite of activeInvites) {
      await ctx.db.patch(invite._id, { status: "used", usedAt: Date.now(), usedBy: user._id });
    }

    await ctx.db.patch(user._id, { mustSetPassword: false, setupPinHash: undefined, setupExpiresAt: undefined });
    return null;
  },
});
