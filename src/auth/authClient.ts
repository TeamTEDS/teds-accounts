import { cloudflareClient } from "better-auth-cloudflare/client";
import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";
import { ac, admin, emailReviewer, user } from "./permissions";

const client = createAuthClient({
  plugins: [
    cloudflareClient(),
    adminClient({
      ac,
      roles: { user, emailReviewer, admin },
    }),
  ],
});

export default client;
