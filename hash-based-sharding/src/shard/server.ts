import Fastify from "fastify";

import { pool, shardId } from "./database.js";

import {
  createUser,
  findUser,
  findAllUsers,
  countUsers,
} from "./repository.js";

import type { User } from "../shared/types.js";

const app = Fastify({
  logger: true,
});

const port = 3001 + shardId;

app.get("/health", async (_, reply) => {
  try {
    await pool.query("SELECT 1");

    return {
      status: "healthy",
      shardId,
    };
  } catch {
    return reply.code(503).send({
      status: "unhealthy",
      shardId,
    });
  }
});

app.post<{ Body: User }>("/users", async (request, reply) => {
  const user = await createUser(request.body);

  return reply.code(201).send({
    shardId,
    data: user,
  });
});

app.get<{ Params: { userId: string } }>(
  "/users/:userId",
  async (request, reply) => {
    const user = await findUser(request.params.userId);

    if (!user) {
      return reply.code(404).send({
        message: "User not found",
        shardId,
      });
    }

    return {
      shardId,
      data: user,
    };
  }
);

app.get("/users", async () => {
  return {
    shardId,
    data: await findAllUsers(),
  };
});

app.get("/stats", async () => {
  return {
    shardId,
    totalUsers: await countUsers(),
  };
});

await app.listen({ port, host: "0.0.0.0" });