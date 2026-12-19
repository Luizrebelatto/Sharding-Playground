import { Pool } from "pg";

export const shardId = Number(process.env.SHARD_ID);

if (![0, 1, 2].includes(shardId)) {
  throw new Error("Invalid SHARD_ID");
}

const databaseUrl = process.env[`SHARD_${shardId}_DATABASE_URL`];

if (!databaseUrl) {
  throw new Error(`Database URL not found for shard ${shardId}`);
}

export const pool = new Pool({ connectionString: databaseUrl });