import dns from "node:dns";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { jwt } from "better-auth/plugins";
import { MongoClient, Db, ObjectId, type Document, type Filter } from "mongodb";
import { mongodbAdapter } from "better-auth/adapters/mongodb";

// Fix Windows/ISP DNS ESERVFAIL on mongodb+srv:// SRV lookups
dns.setServers(["8.8.8.8", "1.1.1.1"]);

export type UserRole = "admin" | "staff" | "customer";

const mongoUri = process.env.MONGODB_URI;
const authDbName = process.env.AUTH_DB_NAME || "finova_db";
const baseURL = process.env.BETTER_AUTH_URL || "http://localhost:3000";

if (!mongoUri) {
  throw new Error("Critical Error: MONGODB_URI environment variable is missing.");
}

// Cache MongoClient across Next.js hot-reloads in development
const globalForMongo = globalThis as unknown as {
  _mongoClient?: MongoClient;
};

const client: MongoClient =
  globalForMongo._mongoClient ?? new MongoClient(mongoUri);

if (process.env.NODE_ENV !== "production") {
  globalForMongo._mongoClient = client;
}

const db: Db = client.db(authDbName);

export const auth = betterAuth({
  database: mongodbAdapter(db),
  baseURL,
  trustedOrigins: [baseURL],

  emailAndPassword: {
    enabled: true,
  },

  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    },
  },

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
                message: "Profile image URL must start with http:// or https://.",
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

  plugins: [jwt()],
});

export type Session = typeof auth.$Infer.Session["session"];
export type User = typeof auth.$Infer.Session["user"];