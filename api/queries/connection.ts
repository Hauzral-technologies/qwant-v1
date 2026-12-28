import { drizzle } from "drizzle-orm/mysql2";
import { env } from "../lib/env.js";
import * as schema from "../../db/schema.js";
import * as relations from "../../db/relations.js";

const fullSchema = { ...schema, ...relations };

type DbInstance = ReturnType<typeof drizzle<typeof fullSchema>>;

let instance: DbInstance | undefined;

function createMockChain(): unknown {
  const chain: Record<string, unknown> = {
    from: () => chain,
    where: () => chain,
    limit: () => chain,
    offset: () => chain,
    orderBy: () => chain,
    values: () => chain,
    set: () => chain,
    onDuplicateKeyUpdate: () => chain,
    then: (
      onFulfilled?: (value: unknown[]) => unknown,
      onRejected?: (reason: unknown) => unknown,
    ) => Promise.resolve([]).then(onFulfilled, onRejected),
  };
  return chain;
}

function createMockDb(): DbInstance {
  const noOp = {
    findMany: async () => [],
    findFirst: async () => null,
    findUnique: async () => null,
    create: async (d?: { data?: Record<string, unknown> }) => d?.data ?? {},
    update: async (d?: { data?: Record<string, unknown> }) => d?.data ?? {},
    delete: async () => ({}),
  };

  return new Proxy(
    {},
    {
      get: (_, prop) => {
        if (prop === "query") {
          return new Proxy({}, { get: () => noOp });
        }
        if (
          prop === "select" ||
          prop === "insert" ||
          prop === "update" ||
          prop === "delete"
        ) {
          return () => createMockChain();
        }
        return async () => [];
      },
    },
  ) as DbInstance;
}

export function getDb() {
  if (!instance) {
    if (!env.databaseUrl) {
      console.warn("[AI Studio] Database not connected — using mock");
      instance = createMockDb();
    } else {
      try {
        instance = drizzle(env.databaseUrl, {
          mode: "planetscale",
          schema: fullSchema,
        });
      } catch {
        console.warn("[AI Studio] Database not connected — using mock");
        instance = createMockDb();
      }
    }
  }
  return instance;
}
