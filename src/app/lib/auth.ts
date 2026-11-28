import dns from "node:dns";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { jwt } from "better-auth/plugins";
import { MongoClient, Db, ObjectId, type Document, type Filter } from "mongodb";
import { mongodbAdapter } from "better-auth/adapters/mongodb";

// Fix Windows/ISP DNS ESERVFAIL on mongodb+srv:// SRV lookups locally
if (!process.env.VERCEL) {
  try {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  } catch {
    // Ignore if environment disallows overriding DNS servers
  }
}

export type UserRole = "admin" | "staff" | "customer";

const authDbName = process.env.AUTH_DB_NAME || "finova_db";
const baseURL = (
  process.env.BETTER_AUTH_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000")
).replace(/\/+$/, "");

const trustedOrigins = Array.from(
  new Set(
    [
      baseURL,
      process.env.BETTER_AUTH_URL?.replace(/\/+$/, ""),
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, ""),
      process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
      "https://banking-management-ruby.vercel.app",
      "http://localhost:3000",
    ].filter((origin): origin is string => Boolean(origin))
  )
);

function createAuthInstance(db: Db) {
  return betterAuth({
    database: mongodbAdapter(db),
    baseURL,
    trustedOrigins,

    emailAndPassword: {
      enabled: true,
    },

    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? {
          socialProviders: {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            },
          },
        }
      : {}),

    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "customer",
          input: true, // Allow choosing 'customer' or 'staff' during sign-up
        },
        status: {
          type: "string",
          required: false,
          defaultValue: "active", // Statuses: 'active' | 'deactivated' | 'blocked'
          input: false, // Server-controlled only
        },
        kycVerified: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: false,
        },
        phone: {
          type: "string",
          required: false,
          input: true,
        },
        transactionPinHash: {
          type: "string",
          required: false,
          input: false, // Never accepted from sign-up input
          returned: false, // Never leak PIN hash into client/server session payloads
        },
      },
    },

    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const requestedRole =
              typeof user.role === "string"
                ? user.role.toLowerCase().trim()
                : "customer";

            // 1. Block self-registration of 'admin'
            if (requestedRole === "admin") {
              throw new APIError("FORBIDDEN", {
                message: "Admin accounts cannot be self-registered.",
              });
            }

            // 2. Allowlist only 'staff' or 'customer'
            const safeRole: UserRole =
              requestedRole === "staff" ? "staff" : "customer";

            // 3. Validate optional profile image URL scheme (http:// or https:// only)
            let safeImage = user.image;
            if (typeof safeImage === "string" && safeImage.trim() !== "") {
              const isValidHttpUrl = /^https?:\/\//i.test(safeImage.trim());
              if (!isValidHttpUrl) {
                throw new APIError("BAD_REQUEST", {
                  message:
                    "Profile image URL must start with http:// or https://.",
                });
              }
              safeImage = safeImage.trim();
            }

            return {
              data: {
                ...user,
                image: safeImage,
                role: safeRole,
                status: "active",
                kycVerified: false,
              },
            };
          },
        },
        update: {
          before: async (user) => {
            // Never store oversized base64 data URIs on Better-Auth's `user` table
            if (
              typeof user.image === "string" &&
              (user.image.trim().startsWith("data:") || user.image.length > 2048)
            ) {
              return {
                data: {
                  ...user,
                  image: undefined,
                },
              };
            }
            return { data: user };
          },
        },
      },
      session: {
        create: {
          before: async (session) => {
            const query: Filter<Document> = ObjectId.isValid(session.userId)
              ? {
                  $or: [
                    { _id: new ObjectId(session.userId) },
                    { id: session.userId },
                  ],
                }
              : { id: session.userId };

            const userRecord = await db.collection("user").findOne(query);

            if (
              userRecord?.status === "blocked" ||
              userRecord?.status === "deactivated"
            ) {
              throw new APIError("FORBIDDEN", {
                message: `Account is ${userRecord.status}. Please contact Finova support.`,
              });
            }
          },
        },
      },
    },

    session: {
      expiresIn: 60 * 60 * 24, // 1 day in seconds
    },

    plugins: [
      jwt({
        jwt: {
          // Keep JWTs compact (~300 bytes) so Vercel never returns 494 on Bearer headers
          definePayload: ({ user }) => {
            const typedUser = user as {
              id: string;
              email?: string;
              role?: string;
              status?: string;
            };
            return {
              id: typedUser.id,
              email: typedUser.email,
              role: typedUser.role ?? "customer",
              status: typedUser.status ?? "active",
            };
          },
        },
      }),
    ],
  });
}

type AuthInstance = ReturnType<typeof createAuthInstance>;

interface CachedMongoAuth {
  client: MongoClient;
  db: Db;
  auth: AuthInstance;
  connectPromise: Promise<MongoClient>;
  closed: boolean;
}

const globalForMongo = globalThis as unknown as {
  _finovaMongoAuth?: CachedMongoAuth;
};

export async function getAuth(): Promise<AuthInstance> {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error(
      "Critical Error: MONGODB_URI environment variable is missing."
    );
  }

  let cached = globalForMongo._finovaMongoAuth;

  if (!cached || cached.closed) {
    const client = new MongoClient(mongoUri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 10000,
      maxPoolSize: 10,
    });
    const db = client.db(authDbName);
    const auth = createAuthInstance(db);

    const entry: CachedMongoAuth = {
      client,
      db,
      auth,
      closed: false,
      connectPromise: client.connect(),
    };

    client.on("topologyClosed", () => {
      entry.closed = true;
    });
    client.on("close", () => {
      entry.closed = true;
    });

    globalForMongo._finovaMongoAuth = entry;
    cached = entry;
  }

  try {
    await cached.connectPromise;
    return cached.auth;
  } catch (err) {
    cached.closed = true;
    try {
      await cached.client.close();
    } catch {
      // Ignore cleanup error
    }
    if (globalForMongo._finovaMongoAuth === cached) {
      globalForMongo._finovaMongoAuth = undefined;
    }
    throw err;
  }
}

export type Session = AuthInstance["$Infer"]["Session"]["session"];
export type User = AuthInstance["$Infer"]["Session"]["user"];