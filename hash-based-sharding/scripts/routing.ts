import { getShard } from "../src/router/shard-router.js";

const users = [
  "user-001",
  "user-002",
  "user-003",
  "user-004",
  "user-005",
  "user-006",
];

console.table(users.map(getShard));