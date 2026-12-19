import { Password } from "@convex-dev/auth/providers/Password";
import { convexAuth } from "@convex-dev/auth/server";

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    Password({
      profile(params: Record<string, unknown>) {
        return {
          email: params.email as string,
          name: (params.name as string) || undefined,
        };
      },
    }),
  ],
  callbacks: {
    async createOrUpdateUser(ctx, args) {
      if (args.existingUserId) {
        const user = await ctx.db.get(args.existingUserId);
        if (!user) throw new Error("Account not found.");
        if (user.accessStatus === "pending") {
          throw new Error("Your account is pending admin approval.");
        }
        if (user.accessStatus === "rejected") {
          throw new Error("Your access request was declined.");
        }
        return user._id;
      }

      const email =
        typeof args.profile.email === "string"
          ? args.profile.email.trim().toLowerCase()
          : undefined;
      if (!email) throw new Error("A valid email address is required.");

      return await ctx.db.insert("users", {
        email,
        name: typeof args.profile.name === "string" ? args.profile.name.trim() : undefined,
        accessStatus: "pending",
      });
    },
  },
});
