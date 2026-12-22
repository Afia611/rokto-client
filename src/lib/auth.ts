import "server-only";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { jwt } from "better-auth/plugins";
import { ObjectId, type Filter } from "mongodb";
import { isBloodGroup } from "./blood";
import { isValidDistrict, isValidUpazilaForDistrict } from "./geography";
import { getMongoClient, getMongoDb } from "./mongo";
import { getServerEnv } from "./server-env";

const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 days
const SESSION_UPDATE_AGE_SECONDS = 60 * 60 * 24; // refresh once per day
const JWT_EXPIRATION = "15m";

interface SessionLookupDocument {
  _id: ObjectId | string;
  status?: string | null;
}

function buildUserLookup(id: string): Filter<SessionLookupDocument> {
  const clauses: Record<string, unknown>[] = [{ id }, { _id: id }];
  if (/^[0-9a-fA-F]{24}$/.test(id)) {
    clauses.unshift({ _id: new ObjectId(id) });
  }
  return { $or: clauses } as Filter<SessionLookupDocument>;
}

function createAuth() {
  const env = getServerEnv();
  const db = getMongoDb();

  return betterAuth({
    appName: "Rokto",
    baseURL: env.betterAuthUrl,
    basePath: "/api/auth",
    secret: env.betterAuthSecret,

    
    database: mongodbAdapter(db, { transaction: false }),

    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: true,
    },

    session: {
      expiresIn: SESSION_DURATION_SECONDS,
      updateAge: SESSION_UPDATE_AGE_SECONDS,
      
      cookieCache: { enabled: false },
    },

    user: {
      additionalFields: {
        bloodGroup: { type: "string", required: false, input: true },
        district: { type: "string", required: false, input: true },
        upazila: { type: "string", required: false, input: true },
        avatarUrl: { type: "string", required: false, input: true },
        
        availableForDonation: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: true,
        },
        directoryConsent: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: true,
        },
        
        role: {
          type: "string",
          required: false,
          defaultValue: "donor",
          input: false,
        },
        status: {
          type: "string",
          required: false,
          defaultValue: "active",
          input: false,
        },
      },
    },

    databaseHooks: {
      user: {
        create: {
          
          before: async (user) => {
            const data = user as unknown as Record<string, unknown>;
            if (
              typeof data.bloodGroup !== "string" ||
              !isBloodGroup(data.bloodGroup) ||
              typeof data.district !== "string" ||
              !isValidDistrict(data.district) ||
              typeof data.upazila !== "string" ||
              !isValidUpazilaForDistrict(data.upazila, data.district)
            ) {
              throw new APIError("BAD_REQUEST", { message: "Choose a valid blood group, district and upazila." });
            }
            return { data: { ...user, role: "donor", status: "active" } };
          },
        },
      },
      session: {
        create: {
          
          before: async (session) => {
            const userId = String(session.userId);
            const existing = await db
              .collection<SessionLookupDocument>("user")
              .findOne(buildUserLookup(userId), {
                projection: { _id: 1, status: 1 },
              });

            if (!existing) {
              throw new APIError("UNAUTHORIZED", {
                message: "This account no longer exists.",
              });
            }

            if (existing.status === "blocked") {
              throw new APIError("FORBIDDEN", {
                message:
                  "This account has been blocked. Please contact an administrator.",
              });
            }
          },
        },
      },
    },

    plugins: [
      jwt({
        jwt: {
          
          issuer: env.betterAuthUrl,
          audience: env.betterAuthUrl,
          expirationTime: JWT_EXPIRATION,
        },
        jwks: {
          
          keyPairConfig: { alg: "EdDSA", crv: "Ed25519" },
        },
      }),
      nextCookies(),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;

const globalForAuth = globalThis as typeof globalThis & {
  __roktAuth?: Auth;
};

export async function getAuth(): Promise<Auth> {
  await getMongoClient().connect();

  if (!globalForAuth.__roktAuth) {
    globalForAuth.__roktAuth = createAuth();
  }

  return globalForAuth.__roktAuth;
}
