import Fastify from "fastify";
import { getShard } from "./shard-router.js";
import { shards } from "./shard-metadata.js";
import { scatterGather } from "./scatter-gather.js";
import {
  requestShard,
  isShardError,
} from "./shard-client.js";

import type { User } from "../shared/types.js";

const app = Fastify({
  logger: true,
});

app.get("/health", async () => {
  return {
    status: "healthy",
    totalShards: shards.length,
  };
});

app.get<{ Params: { key: string } }>(
  "/routing/:key",
  async (request) => {
    return getShard(request.params.key);
  }
);

app.post<{ Body: User }>(
  "/users",
  async (request, reply) => {
    const user = request.body;

    if (!user || typeof user.userId !== "string" || !user.userId) {
      return reply.code(400).send({
        message: "userId is required",
      });
    }

    const shard = getShard(user.userId);

    request.log.info({
      operation: "WRITE",
      userId: user.userId,
      shardId: shard.shardId,
      hashValue: shard.hashValue,
    });

    const response = await requestShard(
      shard.shardId,
      shard.url,
      "/users",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(user),
      }
    );

    return reply.code(response.status).send(response.data);
  }
);

app.get<{ Params: { userId: string } }>(
  "/users/:userId",
  async (request, reply) => {
    const { userId } = request.params;

    const shard = getShard(userId);

    request.log.info({
      operation: "READ",
      userId,
      shardId: shard.shardId,
      hashValue: shard.hashValue,
    });

    const response = await requestShard(
      shard.shardId,
      shard.url,
      `/users/${encodeURIComponent(userId)}`
    );

    return reply.code(response.status).send(response.data);
  }
);

app.get("/users", async () => {
  const results = await scatterGather<{
    shardId: number;
    data: unknown[];
  }>("/users");

  const users = results.flatMap(
    (result) => result.data
  );

  return {
    totalUsers: users.length,
    data: users,
  };
});

app.get("/stats", async () => {
  const results = await scatterGather<{
    shardId: number;
    totalUsers: number;
  }>("/stats");

  const totalUsers = results.reduce(
    (total, shard) => total + shard.totalUsers,
    0
  );

  return {
    totalShards: results.length,
    totalUsers,
    distribution: results,
  };
});

app.setErrorHandler((error, request, reply) => {
  if (isShardError(error)) {
    request.log.warn(error.message);

    return reply.code(error.statusCode).send({
      error: "Shard operation failed",
      message: error.message,
    });
  }

  return reply.send(error);
});

await app.listen({
  port: 3000,
  host: "0.0.0.0",
});