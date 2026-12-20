"use client";

import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields, jwtClient } from "better-auth/client/plugins";
import type { Auth } from "./auth";

/**
 * Same-origin Better Auth client. No baseURL is configured, so requests go to
 * `/api/auth/*` on the current origin and the session cookie stays first-party.
 */
export const authClient = createAuthClient({
  plugins: [jwtClient(), inferAdditionalFields<Auth>()],
});

export const { signIn, signUp, signOut, useSession } = authClient;
