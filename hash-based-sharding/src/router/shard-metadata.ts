export interface Shard {
  id: number;
  url: string;
}

export const shards: Shard[] = [
  {
    id: 0,
    url: "http://localhost:3001",
  },
  {
    id: 1,
    url: "http://localhost:3002",
  },
  {
    id: 2,
    url: "http://localhost:3003",
  },
];

export const shardCount = shards.length;