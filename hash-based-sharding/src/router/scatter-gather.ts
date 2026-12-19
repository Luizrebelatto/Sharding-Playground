import { shards } from "./shard-metadata.js";
import {
  requestShard,
  createShardError,
} from "./shard-client.js";

export async function scatterGather<T>(
  endpoint: string
): Promise<T[]> {
  const results = await Promise.allSettled(
    shards.map(async (shard) => {
      const response = await requestShard<T>(
        shard.id,
        shard.url,
        endpoint
      );

      if (response.status < 200 || response.status >= 300) {
        throw createShardError(
          502,
          `Query failed on shard ${shard.id}`
        );
      }

      return response.data;
    })
  );

  const successful: T[] = [];
  const failedShards: number[] = [];

  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
      successful.push(result.value);
    } else {
      failedShards.push(shards[index]!.id);
    }
  });

  if (failedShards.length > 0) {
    throw createShardError(
      503,
      `Scatter-Gather failed. Shards: ${failedShards.join(", ")}`
    );
  }

  return successful;
}