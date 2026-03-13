import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

const { Client } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");
const schemaPath = path.join(projectRoot, "sql", "schema.sql");

function parseEnvFile(contents) {
  const entries = [];

  for (const rawLine of contents.split(/\r?\n/u)) {
    const line = rawLine.trim();

    if (!line || line.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf("=");

    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    let value = line.slice(separatorIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    entries.push([key, value]);
  }

  return entries;
}

async function loadLocalEnv() {
  const envFiles = [".env.local", ".env"];

  for (const envFile of envFiles) {
    const envPath = path.join(projectRoot, envFile);

    try {
      const contents = await readFile(envPath, "utf8");

      for (const [key, value] of parseEnvFile(contents)) {
        if (!(key in process.env)) {
          process.env[key] = value;
        }
      }
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
        continue;
      }

      throw error;
    }
  }
}

function quoteIdentifier(identifier) {
  return `"${identifier.replaceAll('"', '""')}"`;
}

async function ensureDatabaseExists(connectionString) {
  const targetUrl = new URL(connectionString);
  const databaseName = targetUrl.pathname.replace(/^\/+/u, "");

  if (!databaseName) {
    throw new Error("DATABASE_URL precisa incluir o nome da base de dados.");
  }

  const adminUrl = new URL(targetUrl);
  adminUrl.pathname = "/postgres";

  const adminClient = new Client({
    connectionString: adminUrl.toString(),
  });

  await adminClient.connect();

  try {
    const result = await adminClient.query(
      "select 1 from pg_database where datname = $1",
      [databaseName],
    );

    if (result.rowCount === 0) {
      await adminClient.query(`create database ${quoteIdentifier(databaseName)}`);
      console.log(`Base criada: ${databaseName}`);
      return;
    }

    console.log(`Base existente: ${databaseName}`);
  } finally {
    await adminClient.end();
  }
}

async function applySchema(connectionString) {
  const schemaSql = await readFile(schemaPath, "utf8");
  const client = new Client({
    connectionString,
  });

  await client.connect();

  try {
    await client.query(schemaSql);
    console.log("Schema aplicado com sucesso.");
  } finally {
    await client.end();
  }
}

async function main() {
  await loadLocalEnv();

  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("Defina DATABASE_URL em .env.local, .env ou nas variaveis de ambiente.");
  }

  await ensureDatabaseExists(connectionString);
  await applySchema(connectionString);
}

main().catch((error) => {
  console.error("Falha ao preparar o banco de dados.");
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
