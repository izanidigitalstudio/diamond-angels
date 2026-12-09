import { mutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { requireAdmin } from "./access";

/**
 * Exposed mutation to trigger test emails
 * Can be called from client application
 */
export const triggerTestEmails = mutation({
  args: {
    testEmail: v.string(),
  },
  returns: v.array(v.any()),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const testEmail = args.testEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testEmail) || testEmail.length > 254) {
      throw new Error("Enter a valid email address.");
    }
    console.log(`[EMAIL TEST] Triggering test emails to: ${testEmail}`);
    
    const results = await ctx.runAction(internal.email.sendTestEmails, {
      testEmail,
    });

    return results;
  },
});
