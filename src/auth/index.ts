import { getCloudflareContext } from "@opennextjs/cloudflare";
import { betterAuth } from "better-auth";
import { withCloudflare } from "better-auth-cloudflare";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { openAPI, admin as adminPlugin } from "better-auth/plugins";
import type { D1Database } from "@cloudflare/workers-types";
import { getDb } from "../db";
import { emailHarmony } from "better-auth-harmony";
import { nextCookies } from "better-auth/next-js";
import { ac, user, emailReviewer, admin } from "@/auth/permissions";

// Define an asynchronous function to build your auth configuration
async function authBuilder() {
  const dbInstance = await getDb();
  const cfCtx = getCloudflareContext();
  return betterAuth({
    ...withCloudflare(
      {
        autoDetectIpAddress: true,
        geolocationTracking: true,
        cf: cfCtx.cf,
        d1: {
          db: dbInstance,
          options: {
            usePlural: true, // Optional: Use plural table names (e.g., "users" instead of "user")
            debugLogs: true, // Optional
          },
        },
        kv: cfCtx.env.KV,
        // R2 configuration for file storage (R2_BUCKET binding from wrangler.toml)
        r2: {
          bucket: getCloudflareContext().env.R2_BUCKET,
          maxFileSize: 2 * 1024 * 1024, // 2MB
          allowedTypes: [".jpg", ".jpeg", ".png", ".gif"],
          additionalFields: {
            category: { type: "string", required: false },
            isPublic: { type: "boolean", required: false },
            description: { type: "string", required: false },
          },
          hooks: {
            upload: {
              before: async (file, ctx) => {
                // Only allow authenticated users to upload files
                if (ctx.session === null) {
                  return null; // Blocks upload
                }

                // Only allow paid users to upload files (for example)
                const isPaidUser = (userId: string) => true; // example
                if (isPaidUser(ctx.session.user.id) === false) {
                  return null; // Blocks upload
                }

                // Allow upload
              },
              after: async (file, ctx) => {
                // Track your analytics (for example)
                console.log("File uploaded:", file);
              },
            },
            download: {
              before: async (file, ctx) => {
                // Only allow user to access their own files (by default all files are public)
                if (file.isPublic === false && file.userId !== ctx.session?.user.id) {
                  return null; // Blocks download
                }
                // Allow download
              },
            },
          },
        },
      },
      {
        baseURL: cfCtx.env.BETTER_AUTH_URL,
        emailAndPassword: {
          enabled: true,
          minPasswordLength: 8,
          maxPasswordLength: 128,
        },
        socialProviders: {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
          }
        },
        trustedOrigins: (cfCtx.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "").split(",").filter(Boolean),
        verification: {
          storeInDatabase: true,
        },
        rateLimit: {
          enabled: true,
          window: 60,
          max: 100,
          storage: "database",
        },
        plugins: [
          openAPI(),
          emailHarmony(), 
          adminPlugin({
            ac,
            roles: {
              user,
              emailReviewer,
              admin
            }
          }),
          nextCookies()],
      }
    ),
  });
}

// Singleton pattern to ensure a single auth instance
let authInstance: Awaited<ReturnType<typeof authBuilder>> | null = null;

// Asynchronously initializes and retrieves the shared auth instance
export async function initAuth() {
  if (!authInstance) {
    authInstance = await authBuilder();
  }
  return authInstance;
}

/* ======================================================================= */
/* Configuration for Schema Generation                                     */
/* ======================================================================= */

// This simplified configuration is used by the Better Auth CLI for schema generation.
// It includes only the options that affect the database schema.
// It's necessary because the main `authBuilder` performs operations (like `getDb()`)
// which use `getCloudflareContext` (not available in a CLI context only on Cloudflare).
// For more details, see: https://www.answeroverflow.com/m/1362463260636479488
export const auth = betterAuth({
  ...withCloudflare(
    {
      autoDetectIpAddress: true,
      geolocationTracking: true,
      cf: {},
      // R2 configuration for schema generation
      r2: {
        bucket: {} as any, // Mock bucket for schema generation
        additionalFields: {
          category: { type: "string", required: false },
          isPublic: { type: "boolean", required: false },
          description: { type: "string", required: false },
        },
      },
    },
    {
      plugins: [
        openAPI(),
        emailHarmony(),
        adminPlugin({
        ac,
        roles: {
          user,
          emailReviewer,
          admin
        }})
      ],
      socialProviders: {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
          }
        },
      account: {
        accountLinking: {
            allowDifferentEmails: true
        }
      },
      verification: {
          storeInDatabase: true,
      },
      rateLimit: {
          enabled: true,
          storage: "database",
      },
    },
  ),

  // Used by the Better Auth CLI for schema generation.
  database: drizzleAdapter({} as D1Database, {
    provider: "sqlite",
    usePlural: true,
    debugLogs: true,
  }),
});
