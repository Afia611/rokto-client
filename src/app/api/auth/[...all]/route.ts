import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

const { GET, POST } = toNextJsHandler(async (request) => {
  const auth = await getAuth();
  return auth.handler(request);
});

export { GET, POST };