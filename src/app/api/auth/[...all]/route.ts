import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

/**
 * Better Auth is hosted same-origin at /api/auth/*. The handler is resolved
 * lazily so `next build` does not require runtime credentials.
 */
const { GET, POST } = toNextJsHandler(async (request) => {
  return getAuth().handler(request);
});

export { GET, POST };
