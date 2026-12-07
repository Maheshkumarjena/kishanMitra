import "server-only";
import postgres from "postgres";

type PostgresGlobal = typeof globalThis & {
  __kisanMitraPostgres?: ReturnType<typeof postgres>;
};

const globalForPostgres = globalThis as PostgresGlobal;

export function getDatabase() {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }

  if (!globalForPostgres.__kisanMitraPostgres) {
    globalForPostgres.__kisanMitraPostgres = postgres(connectionString, {
      max: 1,
      idle_timeout: 20,
      connect_timeout: 10,
      prepare: false,
    });
  }

  return globalForPostgres.__kisanMitraPostgres;
}
