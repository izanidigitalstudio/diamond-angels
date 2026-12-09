"use node";

import { getAuthUserId, modifyAccountCredentials, retrieveAccount } from "@convex-dev/auth/server";
import { action } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { createHash, randomInt } from "node:crypto";

const PIN_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const INVITE_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

function hashPin(pin: string) {
  return createHash("sha256").update(pin).digest("hex");
}

function createPin() {
  return Array.from({ length: 5 }, () => PIN_ALPHABET[randomInt(PIN_ALPHABET.length)]).join("");
}

export const createAccessInvite = action({
  args: {
    name: v.string(),
    email: v.string(),
    phone: v.string(),
    role: v.union(v.literal("client"), v.literal("talent")),
  },
  returns: v.object({
    pin: v.string(),
    expiresAt: v.number(),
    mode: v.union(v.literal("activation"), v.literal("reset")),
    role: v.union(v.literal("client"), v.literal("talent")),
  }),
  handler: async (ctx, args) => {
    const adminId = await getAuthUserId(ctx);
    if (!adminId) throw new Error("Admin access required");

    const name = args.name.trim();
    const email = args.email.trim().toLowerCase();
    const phone = args.phone.replace(/[^\d+]/g, "");
    if (!name || name.length > 100) throw new Error("Enter a valid name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      throw new Error("Enter a valid email address.");
    }
    if (!/^\+?\d{8,15}$/.test(phone)) throw new Error("Enter a valid phone number.");

    const pin = createPin();
    const expiresAt = Date.now() + INVITE_LIFETIME_MS;
    const result = await ctx.runMutation(internal.invites.storeAccessInvite, {
      createdBy: adminId,
      name,
      email,
      phone,
      role: args.role,
      pinHash: hashPin(pin),
      createdAt: Date.now(),
      expiresAt,
    });

    if (result.mode === "reset") {
      await modifyAccountCredentials(ctx, {
        provider: "password",
        account: { id: email, secret: pin },
      });
    }

    return { pin, expiresAt, mode: result.mode, role: args.role };
  },
});

export const completeFirstLogin = action({
  args: { accessPin: v.string(), newPassword: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sign in before setting your password.");

    const accessPin = args.accessPin.trim().toUpperCase();
    if (!/^[A-Z]{5}$/.test(accessPin)) throw new Error("Enter the five-letter access PIN.");
    if (args.newPassword.length < 12 || args.newPassword.length > 128) {
      throw new Error("Use a password between 12 and 128 characters.");
    }

    const setup = await ctx.runQuery(internal.invites.getPasswordSetupUser, { userId });
    if (hashPin(accessPin) !== setup.setupPinHash) {
      throw new Error("The access PIN does not match this setup session.");
    }

    const account = await retrieveAccount(ctx, {
      provider: "password",
      account: { id: setup.email, secret: accessPin },
    });
    if (account.user._id !== userId) throw new Error("The access PIN does not belong to this account.");

    await modifyAccountCredentials(ctx, {
      provider: "password",
      account: { id: setup.email, secret: args.newPassword },
    });
    await ctx.runMutation(internal.invites.finishPasswordSetup, { userId });
    return null;
  },
});
