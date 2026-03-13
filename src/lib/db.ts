import { Pool } from "pg";

import { serverEnv } from "@/lib/env";

declare global {
  var __impostorPool: Pool | undefined;
}

function createPool() {
  if (!serverEnv.success) {
    throw new Error("DATABASE_URL nao configurada.");
  }

  return new Pool({
    connectionString: serverEnv.data.DATABASE_URL,
  });
}

export const db = global.__impostorPool ?? createPool();

if (process.env.NODE_ENV !== "production") {
  global.__impostorPool = db;
}
