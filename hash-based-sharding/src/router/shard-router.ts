import { hash } from "./hash.js";
import { shards, shardCount } from "./shard-metadata.js";

export function getShard(key: string) {
  const hashValue = hash(key);
  const shardId = hashValue % shardCount;
  const shard = shards[shardId]!;

  return {
    key,
    hashValue,
    shardId,
    url: shard.url,
  };
}