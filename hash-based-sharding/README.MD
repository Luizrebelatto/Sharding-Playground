# Hash Based Sharding

An educational proof of concept exploring hash-based sharding, deterministic routing, distributed queries, and failure handling using independent application servers and PostgreSQL instances.

The goal of this project is to demonstrate how data can be distributed across multiple shards and understand the architectural decisions and trade-offs involved in building a sharded system.

### Components Architecture
![Components Arquitecture](./assets/components-arq.png) 

The architecture consists of:
- **API Gateway:** Receives incoming requests and coordinates distributed operations.
- **Shard Router:** Determines the destination shard using a deterministic routing algorithm.
- **Shard Metadata:** Maintains shard identifiers, connection addresses, and topology information.
- **Scatter-Gather:** Executes distributed queries and aggregates their results.
- **Shard Client:** Manages communication, timeouts, retries, and failure handling.
- **Shard Servers:** Execute operations independently.
- **PostgreSQL Instances:** Provide isolated and persistent storage for each shard.

### API Reference

- GET `/health` Gateway health check
- GET `/routing/:key` Inspect deterministic routing
- POST `/users` Create a user
- GET `/users/:userId` Retrieve a specific user
- GET `/users` Retrieve users across all shards
- GET `/stats` Retrieve data distribution
