import { defineConfig } from "drizzle-kit";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

function getLocalD1DB() {
  const basePath = path.resolve(".wrangler");
  const dbFile = fs
    .readdirSync(basePath, { encoding: "utf-8", recursive: true })
    .find(f => f.endsWith(".sqlite") && !f.endsWith("metadata.sqlite"));

  if (!dbFile) {
    throw new Error(`.sqlite file not found in ${basePath}`);
  }

  return path.resolve(basePath, dbFile);
}

export default defineConfig({
  dialect: "sqlite",
  schema: "./src/db/index.ts",
  out: "./drizzle",
  ...(process.env.NODE_ENV === "production"
    ? {
        driver: "d1-http",
        dbCredentials: {
          accountId: process.env.CLOUDFLARE_D1_ACCOUNT_ID,
          databaseId: process.env.CLOUDFLARE_DATABASE_ID,
          token: process.env.CLOUDFLARE_D1_API_TOKEN,
        },
      }
    : {
        dbCredentials: {
          url: pathToFileURL(getLocalD1DB()).href,
        },
      }),
});
