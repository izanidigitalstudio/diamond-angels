import { Password } from "@convex-dev/auth/providers/Password";
import { convexAuth } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";

async function hashAccessPin(pin: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pin));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    Password({
      validatePasswordRequirements(password) {
        if (/^[A-Z]{5}$/.test(password)) return;
        if (password.length < 12) {
          throw new Error("Choose a password with at least 12 characters.");
        }
      },
      async profile(params, ctx) {
        const email = typeof params.email === "string" ? params.email.trim().toLowerCase() : "";
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          throw new Error("A valid email address is required.");
        }

        const pin = typeof params.accessPin === "string" ? params.accessPin.trim().toUpperCase() : "";
        const invitationPinHash = /^[A-Z]{5}$/.test(pin) ? await hashAccessPin(pin) : undefined;

        if (params.flow === "signUp") {
          if (!invitationPinHash) {
            throw new Error("Enter the five-letter access PIN supplied by the agency.");
          }
          const validInvite = await ctx.runMutation(internal.invites.validatePinAttempt, {
            email,
            pinHash: invitationPinHash,
          });
          if (!validInvite) {
            throw new Error("That access PIN is invalid, expired, or locked.");
          }
        }

        return {
          email,
          ...(invitationPinHash ? { invitationPinHash } : {}),
          invitationFlow: params.flow === "signUp" ? "signUp" : "signIn",
        };
      },
    }),
  ],
  callbacks: {
    async createOrUpdateUser(ctx, args) {
      if (args.existingUserId) {
        const user = await ctx.db.get(args.existingUserId);
        if (!user) throw new Error("Account not found.");

        if (args.profile.invitationFlow === "signUp") {
          const email = typeof args.profile.email === "string" ? args.profile.email.trim().toLowerCase() : "";
          const pinHash = typeof args.profile.invitationPinHash === "string" ? args.profile.invitationPinHash : "";
          const activeInvites = await ctx.db
            .query("accessInvites")
            .withIndex("by_email_status", (q) => q.eq("email", email).eq("status", "active"))
            .collect();
          const invite = activeInvites.find(
            (candidate) => candidate.mode === "activation" && candidate.pinHash === pinHash && candidate.expiresAt > Date.now()
          );
          if (!email || !pinHash || !invite) throw new Error("That access PIN is invalid or expired.");

          await ctx.db.patch(user._id, {
            name: user.name || invite.name,
            phone: invite.phone,
            role: user.role || invite.role || "client",
            accessStatus: "approved",
            mustSetPassword: true,
            setupPinHash: pinHash,
            setupExpiresAt: invite.expiresAt,
          });
          await ctx.db.patch(invite._id, { status: "used", usedAt: Date.now(), usedBy: user._id });
          return user._id;
        }

        if (user.accessStatus === "pending" || user.accessStatus === "rejected") {
          throw new Error("This account is not active. Contact the agency admin.");
        }
        if (user.mustSetPassword) {
          const pinHash = typeof args.profile.invitationPinHash === "string" ? args.profile.invitationPinHash : "";
          if (!user.setupPinHash || user.setupExpiresAt === undefined || user.setupExpiresAt <= Date.now() || pinHash !== user.setupPinHash) {
            throw new Error("Enter the current, unexpired setup PIN to activate this account.");
          }
        }
        return user._id;
      }

      const email = typeof args.profile.email === "string" ? args.profile.email.trim().toLowerCase() : "";
      const pinHash = typeof args.profile.invitationPinHash === "string" ? args.profile.invitationPinHash : "";
      if (args.profile.invitationFlow !== "signUp" || !email || !pinHash) {
        throw new Error("An active agency invitation is required.");
      }

      const activeInvites = await ctx.db
        .query("accessInvites")
        .withIndex("by_email_status", (q) => q.eq("email", email).eq("status", "active"))
        .collect();
      const invite = activeInvites.find(
        (candidate) => candidate.mode === "activation" && candidate.pinHash === pinHash && candidate.expiresAt > Date.now()
      );
      if (!invite) throw new Error("That access PIN is invalid or expired.");

      const existingUser = await ctx.db
        .query("users")
        .withIndex("email", (q) => q.eq("email", email))
        .first();
      const userId = existingUser
        ? existingUser._id
        : await ctx.db.insert("users", {
            email,
            name: invite.name,
            phone: invite.phone,
            role: invite.role || "client",
            accessStatus: "approved",
            mustSetPassword: true,
            setupPinHash: pinHash,
            setupExpiresAt: invite.expiresAt,
          });

      if (existingUser) {
        await ctx.db.patch(existingUser._id, {
          name: existingUser.name || invite.name,
          phone: invite.phone,
          role: existingUser.role || invite.role || "client",
          accessStatus: "approved",
          mustSetPassword: true,
          setupPinHash: pinHash,
          setupExpiresAt: invite.expiresAt,
        });
      }

      await ctx.db.patch(invite._id, {
        status: "used",
        usedAt: Date.now(),
        usedBy: userId,
      });
      return userId;
    },
  },
});
