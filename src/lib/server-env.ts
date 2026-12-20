import "server-only";

export interface ServerEnv {
  mongodbUri: string;
  mongodbDbName: string;
  betterAuthSecret: string;
  betterAuthUrl: string;
}

export function normalizeBaseUrl(value: string): string {
  const trimmed = value.trim().replace(/\/+$/, "");
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`Invalid URL "${value}". Expected something like https://example.com`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Invalid URL "${value}". Only http and https are supported.`);
  }
  return trimmed;
}

let cachedEnv: ServerEnv | null = null;

/**
 * Validated server environment, resolved lazily so `next build` never needs
 * real credentials at module-evaluation time. Requests fail loudly if a
 * required variable is missing.
 */
export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;

  const mongodbUri = process.env.MONGODB_URI?.trim() ?? "";
  const mongodbDbName = process.env.MONGODB_DB_NAME?.trim() ?? "";
  const betterAuthSecret = process.env.BETTER_AUTH_SECRET?.trim() ?? "";
  const rawBaseUrl = process.env.BETTER_AUTH_URL?.trim() ?? "";

  const missing = [
    !mongodbUri && "MONGODB_URI",
    !mongodbDbName && "MONGODB_DB_NAME",
    !betterAuthSecret && "BETTER_AUTH_SECRET",
    !rawBaseUrl && "BETTER_AUTH_URL",
  ].filter((name): name is string => Boolean(name));

  if (missing.length > 0) {
    throw new Error(
      `Missing required server environment variable(s): ${missing.join(", ")}. ` +
        "Copy .env.example to .env.local and fill in the values.",
    );
  }

  if (betterAuthSecret.length < 32) {
    throw new Error("BETTER_AUTH_SECRET must be at least 32 characters long.");
  }

  cachedEnv = {
    mongodbUri,
    mongodbDbName,
    betterAuthSecret,
    betterAuthUrl: normalizeBaseUrl(rawBaseUrl),
  };
  return cachedEnv;
}
